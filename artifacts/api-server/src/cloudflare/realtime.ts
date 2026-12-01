import { createHash,randomBytes } from "node:crypto";
import { ApiError,blocked,json,rows,type Database } from "./runtime";
import { mentionRecipients } from "./social";
import { sendIncomingCallPush, type WebPushEnv } from "./web-push";
export interface RealtimeNamespace {
  idFromName(name:string):unknown;
  get(id:unknown):{fetch(request:Request):Promise<Response>};
}
interface RealtimeEnv extends WebPushEnv {REALTIME:RealtimeNamespace}
interface Socket extends WebSocket {serializeAttachment(value:unknown):void;deserializeAttachment():unknown}
interface DurableStorage {
  getAlarm():Promise<number|null>;
  setAlarm(scheduledTime:number|Date):Promise<void>;
  deleteAlarm():Promise<void>;
}
interface ObjectState {
  acceptWebSocket(socket:Socket,tags?:string[]):void;
  getWebSockets():Socket[];
  setWebSocketAutoResponse(pair:unknown):void;
  storage:DurableStorage;
}
declare const WebSocketPair:{new():{0:Socket;1:Socket}};
declare const WebSocketRequestResponsePair:{new(request:string,response:string):unknown};
const digest=(value:string)=>createHash("sha256").update(value).digest("hex");
const sessionHash=(request:Request)=>digest((request.headers.get("authorization")??"").replace(/^Bearer\s+/i,"").trim());
export async function realtimeTicket(request:Request,env:RealtimeEnv,userId:string){
  const ticket=randomBytes(24).toString("base64url"),hash=sessionHash(request),now=Date.now(),expiresAt=now+60000;
  const result=await env.DB.batch([
    env.DB.prepare("DELETE FROM realtime_tickets WHERE user_id=? AND expires_at<=?").bind(userId,now),
    env.DB.prepare(`INSERT INTO realtime_tickets(token_hash,user_id,session_hash,expires_at)
      SELECT ?,?,?,? WHERE EXISTS(SELECT 1 FROM sessions WHERE token_hash=? AND user_id=? AND expires_at>?)`)
      .bind(digest(ticket),userId,hash,expiresAt,hash,userId,now),
  ]);
  if(result[1].meta?.changes!==1)throw new ApiError(401,"Your session has expired. Sign in again.");
  return json({ticket,expiresAt});
}
export async function realtimeUpgrade(request:Request,env:RealtimeEnv){
  if(request.headers.get("upgrade")?.toLowerCase()!=="websocket")throw new ApiError(400,"We couldn’t connect to live updates. Please reconnect.");
  const ticket=new URL(request.url).searchParams.get("ticket")??"";
  if(!/^[A-Za-z0-9_-]{32}$/.test(ticket))throw new ApiError(401,"A fresh connection ticket is required.");
  const row=await env.DB.prepare(`DELETE FROM realtime_tickets WHERE token_hash=? AND expires_at>?
    AND EXISTS(SELECT 1 FROM sessions s WHERE s.token_hash=realtime_tickets.session_hash AND s.user_id=realtime_tickets.user_id AND s.expires_at>?)
    RETURNING user_id,session_hash`).bind(digest(ticket),Date.now(),Date.now()).first<{user_id:string;session_hash:string}>();
  if(!row)throw new ApiError(401,"This connection ticket expired or was already used.");
  const headers=new Headers(request.headers);
  headers.set("X-Oldtime-User",row.user_id);headers.set("X-Oldtime-Session",row.session_hash);
  return env.REALTIME.get(env.REALTIME.idFromName(row.user_id)).fetch(new Request("https://oldtime-realtime.internal/connect",{headers}));
}
export async function dispatchRealtime(env:RealtimeEnv,userId:string,chatId?:string|null){
  const response=await env.REALTIME.get(env.REALTIME.idFromName(userId)).fetch(new Request("https://oldtime-realtime.internal/update",{
    method:"POST",body:JSON.stringify({userId,chatId}),
  }));
  if(!response.ok)throw new Error("A real-time update could not be delivered.");
}
type CallSignalType=
  |"invite"|"ringing"|"answer"|"accept"|"reject"|"end"|"ice"|"ice-restart-request"
  |"run-invite"|"run-accept"|"run-decline"|"run-pos"|"run-end"|"run-schedule";
interface CallSignal {callId:string;type:CallSignalType;to:string;conversationId:string;payload:Record<string,unknown>}
const uuidPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const chatIdPattern=/^cv[a-zA-Z0-9-]{1,78}$/;
const callSignalTypes=new Set<CallSignalType>([
  "invite","ringing","answer","accept","reject","end","ice","ice-restart-request",
  "run-invite","run-accept","run-decline","run-pos","run-end","run-schedule",
]);
const maxSignalBytes=24_000;
const isRecord=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==="object"&&!Array.isArray(value);
const isShortStr=(value:unknown,max=160)=>typeof value==="string"&&value.length<=max;
const isOptShortStr=(value:unknown,max=160)=>value===undefined||value===null||isShortStr(value,max);
const isOptFiniteNum=(value:unknown)=>value===undefined||value===null||(typeof value==="number"&&Number.isFinite(value));
function validDescription(value:unknown,type:"offer"|"answer"){
  return isRecord(value)&&value.type===type&&typeof value.sdp==="string"&&value.sdp.length>0&&value.sdp.length<=18_000
    &&Object.keys(value).every(key=>key==="type"||key==="sdp");
}
function validCandidate(value:unknown){
  return isRecord(value)&&typeof value.candidate==="string"&&value.candidate.length<=4096
    &&(value.sdpMid===undefined||value.sdpMid===null||typeof value.sdpMid==="string"&&value.sdpMid.length<=256)
    &&(value.sdpMLineIndex===undefined||value.sdpMLineIndex===null||Number.isInteger(value.sdpMLineIndex)&&Number(value.sdpMLineIndex)>=0&&Number(value.sdpMLineIndex)<=65535)
    &&(value.usernameFragment===undefined||value.usernameFragment===null||typeof value.usernameFragment==="string"&&value.usernameFragment.length<=256)
    &&Object.keys(value).every(key=>["candidate","sdpMid","sdpMLineIndex","usernameFragment"].includes(key));
}
function validCallSignal(value:unknown):value is CallSignal {
  if(!isRecord(value)||!uuidPattern.test(String(value.callId??""))||!uuidPattern.test(String(value.to??""))
    ||!chatIdPattern.test(String(value.conversationId??""))||typeof value.type!=="string"||!callSignalTypes.has(value.type as CallSignalType)
    ||!isRecord(value.payload))return false;
  const payload=value.payload,keys=Object.keys(payload);
  if(JSON.stringify(payload).length>20_000)return false;
  switch(value.type as CallSignalType){
    case "invite":
      return payload.convoId===value.conversationId&&typeof payload.video==="boolean"
        &&(payload.retry===undefined||typeof payload.retry==="boolean")&&validDescription(payload.offer,"offer")
        &&keys.every(key=>["convoId","video","retry","offer"].includes(key));
    case "answer":
      return validDescription(payload.answer,"answer")&&keys.length===1&&keys[0]==="answer";
    case "ice":
      return validCandidate(payload.candidate)&&keys.length===1&&keys[0]==="candidate";
    case "reject":
      return typeof payload.reason==="string"&&payload.reason.length<=80&&keys.length===1&&keys[0]==="reason";
    case "end":
      return (payload.reason===undefined||typeof payload.reason==="string"&&payload.reason.length<=80)
        &&keys.every(key=>key==="reason");
    case "run-invite":
      return isShortStr(payload.sport,20)&&isOptShortStr(payload.title,80)&&isOptShortStr(payload.note,180)
        &&isOptShortStr(payload.senderName,80)&&isOptShortStr(payload.senderAvatar,400)
        &&isOptFiniteNum(payload.targetMiles)&&isOptFiniteNum(payload.lng)&&isOptFiniteNum(payload.lat)
        &&keys.every(key=>["sport","title","note","senderName","senderAvatar","targetMiles","lng","lat"].includes(key));
    case "run-accept":
      return isOptShortStr(payload.sport,20)&&isOptShortStr(payload.senderName,80)&&isOptShortStr(payload.senderAvatar,400)
        &&isOptFiniteNum(payload.lng)&&isOptFiniteNum(payload.lat)
        &&keys.every(key=>["sport","senderName","senderAvatar","lng","lat"].includes(key));
    case "run-decline":
      return isOptShortStr(payload.reason,80)&&keys.every(key=>key==="reason");
    case "run-pos":
      return typeof payload.lng==="number"&&Number.isFinite(payload.lng)&&Math.abs(payload.lng)<=180
        &&typeof payload.lat==="number"&&Number.isFinite(payload.lat)&&Math.abs(payload.lat)<=90
        &&isOptFiniteNum(payload.alt)&&isOptFiniteNum(payload.heading)&&isOptFiniteNum(payload.distance)
        &&isOptFiniteNum(payload.paceSec)&&isOptFiniteNum(payload.speedMph)&&isOptFiniteNum(payload.elapsedSec)
        &&(payload.paused===undefined||typeof payload.paused==="boolean")
        &&isOptShortStr(payload.senderName,80)&&isOptShortStr(payload.senderAvatar,400)
        &&keys.every(key=>["lng","lat","alt","heading","distance","paceSec","speedMph","elapsedSec","paused","senderName","senderAvatar"].includes(key));
    case "run-end":
      return isOptFiniteNum(payload.distance)&&isOptFiniteNum(payload.duration)&&isOptFiniteNum(payload.paceSec)
        &&isOptShortStr(payload.reason,80)
        &&keys.every(key=>["distance","duration","paceSec","reason"].includes(key));
    case "run-schedule":
      return isShortStr(payload.scheduleId,64)&&isShortStr(payload.title,80)&&isShortStr(payload.sport,20)
        &&isShortStr(payload.scheduledAt,40)&&isOptFiniteNum(payload.targetMiles)
        &&isOptShortStr(payload.location,120)&&isOptShortStr(payload.note,180)
        &&isOptShortStr(payload.senderName,80)&&isOptShortStr(payload.senderAvatar,400)
        &&isOptShortStr(payload.status,24)
        &&keys.every(key=>["scheduleId","title","sport","scheduledAt","targetMiles","location","note","senderName","senderAvatar","status"].includes(key));
    default:
      return keys.length===0;
  }
}
export function parseCallSignalMessage(raw:string|ArrayBuffer):CallSignal|null{
  const text=typeof raw==="string"?raw:new TextDecoder().decode(raw);
  if(new TextEncoder().encode(text).byteLength>maxSignalBytes)return null;
  try{
    const envelope=JSON.parse(text) as {event?:unknown;data?:unknown};
    return envelope?.event==="call:signal"&&validCallSignal(envelope.data)?envelope.data:null;
  }catch{return null;}
}
async function validCallPair(db:Database,conversationId:string,from:string,to:string){
  if(from===to)return false;
  const members=await rows<{user_id:string}>(db,"SELECT user_id FROM chat_members WHERE conversation_id=? LIMIT 3",conversationId);
  return members.length===2&&members.some(member=>member.user_id===from)&&members.some(member=>member.user_id===to)
    &&!await blocked(db,from,to);
}
function sendCallError(socket:Socket,signal:CallSignal,message:string){
  try{socket.send(JSON.stringify({event:"call:signal",data:{
    callId:signal.callId,type:"transport-error",from:"server",to:"",conversationId:signal.conversationId,
    payload:{message:message.slice(0,160)},
  }}));}catch{}
}

// One object per account; voice/video media stays peer-to-peer and signaling is transient.
// Hibernation and automatic heartbeats keep idle connections from consuming CPU.
export class OldtimeRealtime {
  constructor(private state:ObjectState,private env:RealtimeEnv){
    state.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping","pong"));
  }
  async fetch(request:Request){
    if(request.method==="GET"&&request.headers.get("upgrade")?.toLowerCase()==="websocket"){
      const userId=request.headers.get("X-Oldtime-User"),hash=request.headers.get("X-Oldtime-Session");
      if(!userId||!hash||!/^[a-f0-9]{64}$/.test(hash))return json({error:"Unauthorized connection."},401);
      const active=await this.env.DB.prepare("SELECT id FROM sessions WHERE user_id=? AND token_hash=? AND expires_at>?").bind(userId,hash,Date.now()).first();
      if(!active)return json({error:"Your session expired."},401);
      if(this.state.getWebSockets().filter(s=>s.readyState===1).length>=12)return json({error:"Too many open connections. Close an unused Oldtime tab."},429);
      const pair=new WebSocketPair();this.state.acceptWebSocket(pair[1]);
      pair[1].serializeAttachment({sessionHash:hash,userId});
      try{
        const pending=await this.env.DB.prepare(
          "SELECT call_id,caller_id,conversation_id,payload FROM pending_call_invites WHERE recipient_id=? AND expires_at>? ORDER BY created_at LIMIT 12",
        ).bind(userId,Date.now()).all<{call_id:string;caller_id:string;conversation_id:string;payload:string}>();
        for(const invite of pending.results||[]){
          try{
            const signal:CallSignal={
              callId:invite.call_id,type:"invite",to:userId,conversationId:invite.conversation_id,
              payload:{...(JSON.parse(invite.payload) as Record<string,unknown>),convoId:invite.conversation_id},
            };
            pair[1].send(JSON.stringify({event:"call:signal",data:{
              ...signal,from:invite.caller_id,to:userId,convoId:invite.conversation_id,
            }}));
          }catch{try{pair[1].close(1011,"Reconnect to receive calls.");}catch{}break;}
        }
      }catch{
        // A missing optional queue must not prevent ordinary realtime connections.
      }
      return new Response(null,{status:101,webSocket:pair[0]} as ResponseInit&{webSocket:Socket});
    }
    if(request.method==="POST"&&new URL(request.url).pathname==="/call-relay")return this.relayCall(request);
    if(request.method!=="POST"||new URL(request.url).pathname!=="/update")return json({error:"Method not allowed."},405);
    const sockets=this.state.getWebSockets();if(!sockets.length)return new Response(null,{status:204});
    const input=await request.json() as {userId:string;chatId?:string|null};
    const active=new Set((await rows<{token_hash:string}>(this.env.DB,"SELECT token_hash FROM sessions WHERE user_id=? AND expires_at>?",input.userId,Date.now())).map(s=>s.token_hash));
    for(const socket of sockets){
      if(socket.readyState!==1)continue;
      const attachment=socket.deserializeAttachment() as {sessionHash?:string}|null;
      try{
        if(!attachment?.sessionHash||!active.has(attachment.sessionHash)){
          socket.send(JSON.stringify({event:"session:expired"}));
          socket.close(1008,"Your session expired.");continue;
        }
        if(input.chatId!==undefined)socket.send(JSON.stringify({event:"chat:changed",data:{conversationId:input.chatId}}));
        socket.send(JSON.stringify({event:"notifications:changed"}));
      }catch{try{socket.close(1011,"Reconnect to receive updates.");}catch{}}
    }
    return new Response(null,{status:204});
  }
  private async relayCall(request:Request){
    const text=await request.text();
    if(new TextEncoder().encode(text).byteLength>maxSignalBytes+512)return json({error:"Invalid call signal."},400);
    let body:unknown;try{body=JSON.parse(text);}catch{return json({error:"Invalid call signal."},400);}
    if(!isRecord(body)||!validCallSignal(body.signal)||!uuidPattern.test(String(body.from??""))
      ||typeof body.fromSessionHash!=="string"||!/^[a-f0-9]{64}$/.test(body.fromSessionHash))return json({error:"Invalid call signal."},400);
    const signal=body.signal,from=body.from as string;
    const senderActive=await this.env.DB.prepare("SELECT 1 FROM sessions WHERE user_id=? AND token_hash=? AND expires_at>?")
      .bind(from,body.fromSessionHash,Date.now()).first();
    if(!senderActive||!await validCallPair(this.env.DB,signal.conversationId,from,signal.to))return json({error:"Call is no longer available."},403);
    const isNewInvite=signal.type==="invite"&&!signal.payload.retry;
    let queued=false;
    if(isNewInvite){
      const now=Date.now(),expiresAt=now+45_000;
      try{
        await this.env.DB.prepare(
          `INSERT INTO pending_call_invites(call_id,recipient_id,caller_id,conversation_id,payload,created_at,expires_at)
           VALUES(?,?,?,?,?,?,?) ON CONFLICT(call_id) DO UPDATE SET
           recipient_id=excluded.recipient_id,caller_id=excluded.caller_id,conversation_id=excluded.conversation_id,
           payload=excluded.payload,created_at=excluded.created_at,expires_at=excluded.expires_at`,
        ).bind(signal.callId,signal.to,from,signal.conversationId,JSON.stringify(signal.payload),now,expiresAt).run();
        queued=true;
      }catch{
        // Keep foreground calls working if the optional background queue is unavailable.
      }
      if(queued){
        try{
          const nextAlarm=await this.state.storage.getAlarm();
          if(nextAlarm===null||nextAlarm>expiresAt)await this.state.storage.setAlarm(expiresAt);
        }catch{}
      }
    }
    for(const socket of this.state.getWebSockets()){
      if(socket.readyState!==1)continue;
      const attachment=socket.deserializeAttachment() as {sessionHash?:string;userId?:string}|null;
      if(attachment?.userId!==signal.to||!attachment.sessionHash)continue;
      const targetActive=await this.env.DB.prepare("SELECT 1 FROM sessions WHERE user_id=? AND token_hash=? AND expires_at>?")
        .bind(signal.to,attachment.sessionHash,Date.now()).first();
      if(!targetActive){
        try{socket.send(JSON.stringify({event:"session:expired"}));socket.close(1008,"Your session expired.");}catch{}
        continue;
      }
       try{socket.send(JSON.stringify({event:"call:signal",data:{
        ...signal,from,to:signal.to,convoId:signal.conversationId,
       }}));}catch{try{socket.close(1011,"Reconnect to receive updates.");}catch{}}
    }
    if(isNewInvite&&queued){
      await sendIncomingCallPush(this.env,signal.to,signal.callId).catch(()=>{});
    }else if(["ringing","answer","accept","reject","end"].includes(signal.type)){
      await this.env.DB.prepare("DELETE FROM pending_call_invites WHERE call_id=?").bind(signal.callId).run().catch(()=>{});
    }
    return new Response(null,{status:204});
  }
  async webSocketMessage(socket:Socket,message:string|ArrayBuffer){
    if(message==="ping")return;
    const signal=parseCallSignalMessage(message);
    if(!signal){socket.close(1008,"Invalid call signal.");return;}
    const attachment=socket.deserializeAttachment() as {
      sessionHash?:string;userId?:string;signalWindowStart?:number;signalCount?:number;
      inviteWindowStart?:number;inviteCount?:number;
    }|null;
    if(!attachment?.userId||!attachment.sessionHash){socket.close(1008,"Reconnect to call.");return;}
    const now=Date.now();
    const active=await this.env.DB.prepare("SELECT 1 FROM sessions WHERE user_id=? AND token_hash=? AND expires_at>?")
      .bind(attachment.userId,attachment.sessionHash,now).first();
    if(!active){
      try{socket.send(JSON.stringify({event:"session:expired"}));}catch{}
      socket.close(1008,"Your session expired.");return;
    }
    const windowStart=Number(attachment.signalWindowStart)||now;
    const signalCount=now-windowStart>10_000?1:(Number(attachment.signalCount)||0)+1;
    const nextWindowStart=now-windowStart>10_000?now:windowStart;
    if(signalCount>120){socket.close(1008,"Too many call signals.");return;}
    let inviteWindowStart=Number(attachment.inviteWindowStart)||now;
    let inviteCount=Number(attachment.inviteCount)||0;
    if(signal.type==="invite"&&!signal.payload.retry){
      if(now-inviteWindowStart>60_000){inviteWindowStart=now;inviteCount=0;}
      inviteCount++;
      if(inviteCount>5){socket.close(1008,"Too many call attempts.");return;}
    }
    socket.serializeAttachment({...attachment,signalWindowStart:nextWindowStart,signalCount,
      inviteWindowStart,inviteCount});
    if(!await validCallPair(this.env.DB,signal.conversationId,attachment.userId,signal.to)){
      sendCallError(socket,signal,"Calls are only available between chat members.");
      return;
    }
    const target=this.env.REALTIME.get(this.env.REALTIME.idFromName(signal.to));
    try{
      const response=await target.fetch(new Request("https://oldtime-realtime.internal/call-relay",{
        method:"POST",headers:{"content-type":"application/json"},
        body:JSON.stringify({signal,from:attachment.userId,fromSessionHash:attachment.sessionHash}),
      }));
      if(!response.ok)sendCallError(socket,signal,"Could not connect this call. Please try again.");
    }catch{sendCallError(socket,signal,"Could not connect this call. Please try again.");}
  }
  // Acknowledge peer close frames explicitly so the hibernating socket finishes
  // its close handshake instead of leaving the client stuck in CLOSING.
  webSocketClose(socket:Socket,code:number,reason:string){socket.close(code===1005?1000:code,reason.slice(0,100));}
  webSocketError(socket:Socket){socket.close(1011,"Reconnect to receive updates.");}
  async alarm(){
    const now=Date.now();
    await this.env.DB.prepare("DELETE FROM pending_call_invites WHERE expires_at<=?").bind(now).run();
    const next=await this.env.DB.prepare(
      "SELECT MIN(expires_at) AS expires_at FROM pending_call_invites WHERE expires_at>?",
    ).bind(now).first<{expires_at:number|null}>();
    if(next?.expires_at)await this.state.storage.setAlarm(next.expires_at);
    else await this.state.storage.deleteAlarm();
  }
}
export async function notifyRealtime(request:Request,response:Response,env:RealtimeEnv){
  const path=new URL(request.url).pathname.replace(/^\/api(?=\/|$)/,"");
  if(!/^\/(chats(?:\/|$)|posts(?:\/|$)|relationships\/|stories(?:\/|$)|notifications(?:\/|$)|creator\/content(?:\/|$))/.test(path))return;
  // Clone only bodies needed for recipient selection, before the first await.
  // Consume that branch immediately; never tee large account/media responses.
  const details=(path==="/chats"||path==="/posts"||/\/comments$/.test(path)&&request.method==="POST")
    ?response.clone().json().catch(()=>({})):Promise.resolve({});
  const user=await env.DB.prepare("SELECT user_id FROM sessions WHERE token_hash=? AND expires_at>?").bind(sessionHash(request),Date.now()).first<{user_id:string}>();
  if(!user)return;
  const recipients=new Map<string,string|null|undefined>([[user.user_id,undefined]]);
  const chat=/^\/chats\/([^/]+)/.exec(path),post=/^\/posts\/([^/]+)/.exec(path),story=/^\/stories\/([^/]+)/.exec(path);
  if(path==="/chats"||chat){
    const input=path==="/chats"?await details as {chat?:{id?:string}}:null,id=chat?.[1]??input?.chat?.id;
    if(id){
      const peers=await rows<{user_id:string}>(env.DB,"SELECT user_id FROM chat_members WHERE conversation_id=? LIMIT 200",id);
      for(const peer of peers)if(!path.endsWith("/state")||peer.user_id===user.user_id)recipients.set(peer.user_id,id);
    }
  }else if(post){
    const owner=await env.DB.prepare("SELECT author_id,visibility FROM posts WHERE id=?").bind(post[1]).first<{author_id:string;visibility:string}>();
    if(owner)recipients.set(owner.author_id,undefined);
    if(/\/comments$/.test(path)&&request.method==="POST"){
      const comment=await details as {body?:string;parentId?:string};
      if(owner&&comment.body)for(const recipient of await mentionRecipients(env.DB,user.user_id,comment.body,owner.visibility,owner.author_id))recipients.set(recipient.id,undefined);
      if(comment.parentId){
        const parent=await env.DB.prepare("SELECT user_id FROM post_comments WHERE id=? AND post_id=?").bind(comment.parentId,post[1]).first<{user_id:string}>();
        if(parent)recipients.set(parent.user_id,undefined);
      }
    }
  }else if(story){
    const owner=await env.DB.prepare("SELECT author_id FROM stories WHERE id=?").bind(story[1]).first<{author_id:string}>();
    if(owner)recipients.set(owner.author_id,undefined);
  }else if(path==="/posts"&&request.method==="POST"){
    const input=await details as {post?:{text?:string;visibility?:string}};
    if(input.post?.text)for(const recipient of await mentionRecipients(env.DB,user.user_id,input.post.text,input.post.visibility??"close-friends"))recipients.set(recipient.id,undefined);
  }else{
    const relationship=/^\/relationships\/(?:follow|follow-requests|friend-requests|friends)\/([^/]+)/.exec(path);
    if(relationship)recipients.set(relationship[1],undefined);
  }
  await Promise.all([...recipients].slice(0,200).map(([id,chatId])=>dispatchRealtime(env,id,chatId)));
}
