// 1:1 WebRTC voice and video. Prefer direct peer-to-peer media; TURN is an
// explicit fallback. Signaling is separate, and video reuses this same session.

import { api, mutate } from "../store.js";
import { iceServers, turnConfig } from "./config.js";
import { createIceRestartAnswer, createIceRestartOffer } from "./ice-recovery.js";
import { callMediaConstraints, callVideoConstraints, capCallSender } from "./media-policy.js";
import { callAccountIdFor, localCallUserIdFor } from "./call-identifiers.js";
import {
  publish as sendCallSignal, subscribe, reportCallTransport,
  setCallTransportActive, waitForCallSignaling,
} from "./signaling.js";
import { selectedIceTransport } from "./transport.js";
import { showIncomingCallNotification } from "./call-notifications.js";

const RING_MS = 45000;
const ICE_RESTART_GRACE_MS = 2500;
const ICE_RESTART_TIMEOUT_MS = 15000;
const MAX_ICE_RESTART_ATTEMPTS = 1;
let session = null;
let completedCall = null;
let unsub = null;
const changeListeners = new Set();
let history = () => {};
let onEnded = () => {};
let incomingAudioContext = null;
let incomingRingTimer = null;

function notifyChange() {
  for (const fn of changeListeners) {
    try { fn(); } catch {}
  }
}

export function onCallChange(fn) {
  if (typeof fn !== "function") return () => {};
  changeListeners.add(fn);
  return () => changeListeners.delete(fn);
}
const onChange = notifyChange;
export function onCallHistory(fn) { history = fn; }
export function onCallEnded(fn) { onEnded = fn; }
export function currentCall() { return session; }

function publish(type, callId, to, payload = {}, convoId = session?.convoId) {
  return sendCallSignal(type, callId, to, payload, convoId);
}

export function installSignaling() {
  if (unsub) return;
  unsub = subscribe(onSignal);
  document.addEventListener("pointerdown", unlockIncomingRingtone, { passive: true });
  document.addEventListener("keydown", unlockIncomingRingtone);
  window.addEventListener("online", () => {
    note("Network back");
    if (session?.pc && ["disconnected", "failed"].includes(session.pc.connectionState)) {
      void requestIceRestart(session.pc);
    }
  });
  window.addEventListener("offline", () => note("Network lost"));
  document.addEventListener("visibilitychange", () => {
    if (session) session.background = document.hidden;
    onChange();
  });
}

function note(text) {
  if (!session) return;
  session.detail = text;
  onChange();
}

export async function startCall(convoId, video) {
  const me = api.me();
  const conversation = api.db().convos.find(item => item.id === convoId);
  if (!me || !conversation) throw new Error("Chat unavailable.");
  if (conversation.members.length !== 2) throw new Error("Calls are available in one-to-one chats.");
  const peerLocalId = conversation.members.find(id => id !== me.id);
  if (!peerLocalId || api.blocked(me.id, peerLocalId)) throw new Error("You can no longer call this contact.");
  const peer = callAccountIdFor(peerLocalId, id => api.user(id));
  if (!peer) throw new Error("This contact is not linked to an online account for calls.");
  if (session && session.phase !== "ended") throw new Error("You are already on a call.");

  completedCall = null;
  const active = blank(convoId, peer, video, "outgoing");
  active.peerLocalId = peerLocalId;
  session = active;
  setCallTransportActive(true);
  onChange();

  try {
    await waitAll([
      attachMedia(video, active),
      waitForCallSignaling(),
      api.ensureCloudChat(conversation),
    ]);
    if (session !== active) return;
    active.pc = makePc();
    wirePc(active.pc);
    await addTracks(active);
    if (session !== active) return;
    const offer = await active.pc.createOffer();
    await active.pc.setLocalDescription(offer);
    if (session !== active) return;
    if (!publish("invite", active.id, peer, { convoId, video, offer })) {
      throw new Error("The call connection dropped. Please try again.");
    }
    flushOutgoingIce();
    active.timer = setTimeout(timeout, RING_MS);
  } catch (error) {
    if (session !== active) {
      cleanupStream(active.localStream);
      return;
    }
    active.phase = "failed";
    active.detail = error?.name === "NotAllowedError"
      ? "Microphone or camera permission denied"
      : (error.message || "Could not start the call.");
    setCallTransportActive(false);
    cleanupMedia();
    onChange();
  }
}

export function accept() {
  if (!session || session.phase !== "incoming") return;
  const active = session;
  stopIncomingRingtone();
  clearTimeout(active.timer);
  active.phase = "connecting";
  onChange();
  acceptAsync(active).catch(error => {
    if (session !== active) return;
    active.phase = "failed";
    active.detail = error?.name === "NotAllowedError"
      ? "Microphone or camera permission denied"
      : (error.message || "Could not answer the call.");
    publish("reject", active.id, active.peer, { reason: "failed" });
    cleanupMedia();
    setCallTransportActive(false);
    onChange();
  });
}

async function acceptAsync(active) {
  await waitAll([attachMedia(active.video, active), waitForCallSignaling()]);
  if (session !== active) return;
  active.pc = makePc();
  wirePc(active.pc);
  await addTracks(active);
  if (session !== active) return;
  await active.pc.setRemoteDescription(active.remoteOffer);
  active.pendingIce.forEach(candidate => active.pc.addIceCandidate(candidate).catch(() => {}));
  active.pendingIce = [];
  const answer = await active.pc.createAnswer();
  await active.pc.setLocalDescription(answer);
  if (session !== active) return;
  if (!publish("answer", active.id, active.peer, { answer })) {
    throw new Error("The call connection dropped. Please try again.");
  }
  flushOutgoingIce();
  publish("accept", active.id, active.peer, {});
}

export function decline() {
  if (!session) return;
  publish("reject", session.id, session.peer, { reason: "declined" });
  endLocal("declined", false);
}

export function hangup() {
  if (!session) return;
  if (session.started) reportTransport("ended");
  publish("end", session.id, session.peer, {});
  endLocal("ended", true);
}

export function toggleMute() {
  if (!session) return;
  session.muted = !session.muted;
  session.localStream?.getAudioTracks().forEach(t => t.enabled = !session.muted);
  onChange();
}

export function toggleCamera() {
  if (!session) return;
  const tracks = session.localStream?.getVideoTracks().filter(track => track.readyState === "live") || [];
  if (!tracks.length) {
    if (session.video) void addVideo().catch(error => {
      if (!session) return;
      session.detail = error.message || "Camera could not be added.";
      onChange();
    });
    return;
  }
  session.cameraOn = !session.cameraOn;
  tracks.forEach(t => t.enabled = session.cameraOn);
  session.processedStream?.getVideoTracks().forEach(t => t.enabled = session.cameraOn);
  onChange();
}

export async function setProcessedVideoStream(processedStream) {
  if (!session) return;
  const active = session;
  active.processedStream = processedStream || null;
  if (active.screenSharing) {
    onChange();
    return;
  }
  const nextTrack =
    (active.processedStream?.getVideoTracks()?.find(t => t.readyState === "live")) ||
    (active.localStream?.getVideoTracks()?.find(t => t.readyState === "live")) ||
    null;
  if (nextTrack) nextTrack.enabled = !!active.cameraOn;
  const videoTransceiver = active.pc?.getTransceivers?.().find(item =>
    item.receiver?.track?.kind === "video" && !item.stopped
  );
  if (videoTransceiver?.sender && nextTrack && videoTransceiver.sender.track !== nextTrack) {
    try {
      await videoTransceiver.sender.replaceTrack(nextTrack);
    } catch {}
  }
  onChange();
}

export async function flipCamera() {
  if (!session?.video) return;
  session.facing = session.facing === "user" ? "environment" : "user";
  const active = session;
  const cam = await navigator.mediaDevices.getUserMedia({ video: callVideoConstraints(active.facing), audio: false });
  const next = cam.getVideoTracks()[0];
  if (session !== active || !active.pc) {
    next.stop();
    return;
  }
  const videoTransceiver = active.pc.getTransceivers().find(item =>
    item.receiver.track.kind === "video" && !item.stopped
  );
  const outgoingTrack = active.processedStream?.getVideoTracks()?.find(t => t.readyState === "live") || next;
  if (videoTransceiver && !active.screenSharing) await videoTransceiver.sender.replaceTrack(outgoingTrack);
  active.localStream?.getVideoTracks().forEach(t => t.stop());
  if (active.localStream) active.localStream.addTrack(next);
  active.video = true;
  active.cameraOn = true;
  onChange();
}

export async function addVideo() {
  if (!session || session.localStream?.getVideoTracks().some(track => track.readyState === "live")) return;
  const active = session;
  const cam = await navigator.mediaDevices.getUserMedia({ video: callVideoConstraints(active.facing), audio: false });
  const track = cam.getVideoTracks()[0];
  if (session !== active || !active.pc || !active.localStream) {
    track.stop();
    return;
  }
  active.localStream.addTrack(track);
  const videoTransceiver = active.pc.getTransceivers().find(item =>
    item.receiver.track.kind === "video" && !item.stopped
  );
  if (!videoTransceiver) {
    active.localStream.removeTrack(track);
    track.stop();
    throw new Error("This call cannot add video. End the call and start a video call instead.");
  }
  const sender = videoTransceiver.sender;
  await sender.replaceTrack(track);
  await capCallSender(sender, "video");
  active.video = true;
  active.cameraOn = true;
  onChange();
}

export function toggleSpeaker() {
  if (!session) return;
  session.speaker = !session.speaker;
  const el = document.querySelector("#ot-remote-audio") || document.querySelector("#ot-remote");
  if (el?.setSinkId) {
    el.setSinkId(session.speaker ? "default" : "communications").catch(() => {});
  }
  onChange();
}

export function setMinimized(v) {
  if (!session) return;
  session.minimized = v;
  onChange();
}

export async function toggleScreenShare() {
  if (!session) return false;
  const active = session;
  if (active.screenSharing) {
    await stopScreenShareInternal(active);
    onChange();
    return false;
  }
  if (!navigator.mediaDevices?.getDisplayMedia) {
    throw new Error("Screen sharing is not supported in this browser.");
  }
  const displayStream = await navigator.mediaDevices.getDisplayMedia({
    video: { cursor: "always" },
    audio: false,
  });
  const screenTrack = displayStream.getVideoTracks()[0];
  if (!screenTrack || session !== active) {
    cleanupStream(displayStream);
    return false;
  }
  active.screenStream = displayStream;
  active.screenSharing = true;
  active.video = true;

  const videoTransceiver = active.pc?.getTransceivers?.().find(item =>
    item.receiver?.track?.kind === "video" && !item.stopped
  );
  if (videoTransceiver?.sender) {
    active.prevCameraTrack = videoTransceiver.sender.track || active.localStream?.getVideoTracks()?.[0] || null;
    try {
      await videoTransceiver.sender.replaceTrack(screenTrack);
    } catch {}
  }

  screenTrack.onended = () => {
    if (session === active && active.screenSharing) {
      void stopScreenShareInternal(active).then(() => onChange());
    }
  };
  onChange();
  return true;
}

async function stopScreenShareInternal(active) {
  if (!active) return;
  cleanupStream(active.screenStream);
  active.screenStream = null;
  active.screenSharing = false;
  const videoTransceiver = active.pc?.getTransceivers?.().find(item =>
    item.receiver?.track?.kind === "video" && !item.stopped
  );
  if (videoTransceiver?.sender) {
    const restoreTrack =
      active.processedStream?.getVideoTracks()?.find(t => t.readyState === "live") ||
      (active.prevCameraTrack && active.prevCameraTrack.readyState === "live" ? active.prevCameraTrack : null) ||
      (active.localStream?.getVideoTracks()?.find(t => t.readyState === "live") || null);
    try {
      await videoTransceiver.sender.replaceTrack(restoreTrack);
    } catch {}
  }
  active.prevCameraTrack = null;
}

function buildCallRecordingStream(active) {
  const combined = new MediaStream();
  const preferredVideo =
    active.screenStream?.getVideoTracks()?.find(t => t.readyState === "live") ||
    active.remoteStream?.getVideoTracks()?.find(t => t.readyState === "live") ||
    active.processedStream?.getVideoTracks()?.find(t => t.readyState === "live") ||
    active.localStream?.getVideoTracks()?.find(t => t.readyState === "live") ||
    null;

  let stopCanvas = null;
  if (preferredVideo) {
    combined.addTrack(preferredVideo.clone ? preferredVideo.clone() : preferredVideo);
  } else {
    // Voice call / audio-only fallback: capture a crisp live status canvas so recording always outputs valid media
    const canvas = document.createElement("canvas");
    canvas.width = 720;
    canvas.height = 720;
    const ctx = canvas.getContext("2d");
    let alive = true;
    const peerName = api.user(active.peerLocalId || active.peer)?.name || api.user(active.peer)?.name || "Call";
    const paint = () => {
      if (!alive || !ctx) return;
      ctx.fillStyle = "#0e1015";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const grad = ctx.createRadialGradient(360, 310, 30, 360, 310, 340);
      grad.addColorStop(0, "rgba(56, 189, 248, 0.24)");
      grad.addColorStop(1, "rgba(14, 16, 21, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 720, 720);
      ctx.fillStyle = "#ffffff";
      ctx.font = "700 44px -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(peerName, 360, 330);
      ctx.fillStyle = "rgba(255,255,255,0.72)";
      ctx.font = "600 28px -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.fillText(active.started ? fmt(Math.round((Date.now() - active.started) / 1000)) : "Recording…", 360, 390);
      requestAnimationFrame(paint);
    };
    paint();
    const cStream = canvas.captureStream ? canvas.captureStream(12) : null;
    if (cStream) cStream.getVideoTracks().forEach(t => combined.addTrack(t));
    stopCanvas = () => {
      alive = false;
      cStream?.getTracks().forEach(t => t.stop());
    };
  }

  // Mix available audio tracks (local + remote)
  let audioCtx = null;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const localAudio = active.localStream?.getAudioTracks()?.filter(t => t.readyState === "live") || [];
    const remoteAudio = active.remoteStream?.getAudioTracks()?.filter(t => t.readyState === "live") || [];
    if (AudioCtx && (localAudio.length || remoteAudio.length)) {
      audioCtx = new AudioCtx();
      const dest = audioCtx.createMediaStreamDestination();
      if (localAudio.length) {
        audioCtx.createMediaStreamSource(new MediaStream(localAudio)).connect(dest);
      }
      if (remoteAudio.length) {
        audioCtx.createMediaStreamSource(new MediaStream(remoteAudio)).connect(dest);
      }
      dest.stream.getAudioTracks().forEach(t => combined.addTrack(t));
    }
  } catch {}

  return { stream: combined, audioCtx, stopCanvas };
}

export async function toggleScreenRecording() {
  if (!session) return false;
  const active = session;
  if (active.recording) {
    stopRecordingInternal(active);
    onChange();
    return false;
  }
  if (typeof MediaRecorder === "undefined") {
    throw new Error("Screen recording is not supported in this browser.");
  }
  const { stream, audioCtx, stopCanvas } = buildCallRecordingStream(active);
  const candidates = [
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm",
  ];
  const mimeType = candidates.find(m => MediaRecorder.isTypeSupported?.(m)) || "";
  const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
  const chunks = [];
  recorder.ondataavailable = e => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };
  recorder.onstop = () => {
    try { stopCanvas?.(); } catch {}
    try { audioCtx?.close?.(); } catch {}
    stream.getTracks().forEach(t => {
      if (!active.localStream?.getTracks()?.includes(t) && !active.remoteStream?.getTracks()?.includes(t) && !active.screenStream?.getTracks()?.includes(t)) {
        try { t.stop(); } catch {}
      }
    });
    if (chunks.length) {
      const blob = new Blob(chunks, { type: mimeType || "video/webm" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `call-recording-${new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19)}.webm`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    }
  };
  active.recorder = recorder;
  active.recordingChunks = chunks;
  active.recordingAudioCtx = audioCtx;
  active.recordingCanvasStop = stopCanvas;
  active.recording = true;
  active.recordingStarted = Date.now();
  recorder.start(1000);
  onChange();
  return true;
}

function stopRecordingInternal(active) {
  if (!active) return;
  active.recording = false;
  active.recordingStarted = 0;
  if (active.recorder && active.recorder.state !== "inactive") {
    try { active.recorder.stop(); } catch {}
  }
  active.recorder = null;
}

export function recordingDuration() {
  if (!session?.recording || !session?.recordingStarted) return "0:00";
  return fmt(Math.max(0, Math.round((Date.now() - session.recordingStarted) / 1000)));
}

async function onSignal(row) {
  if (row.type === "transport-error") {
    if (session && row.callId === session.id) {
      clearTimeout(session.timer);
      clearIceRecoveryTimers(session);
      session.phase = "failed";
      session.detail = String(row.payload?.message || "Call signaling is unavailable.");
      session.pc?.close();
      session.pc = null;
      cleanupMedia();
      setCallTransportActive(false);
      onChange();
    }
    return;
  }
  if (row.type === "invite") {
    if (row.payload?.retry === true) return answerIceRestart(row);
    return incoming(row);
  }
  if (!session || row.callId !== session.id) return;
  if (row.from !== session.peer) return;
  if (row.type === "ice-restart-request") {
    if (session.isInitiator) void beginIceRestart(session, session.pc);
    return;
  }
  if (row.type === "answer" && session.pc) {
    await session.pc.setRemoteDescription(row.payload.answer);
    if (session.iceRestarting) session.iceRestarting = false;
    await flushPendingIce(session);
    session.iceRestartRequested = false;
    if (!session.started) session.phase = "connecting";
  }
  if (row.type === "ice" && row.payload.candidate) {
    const cand = new RTCIceCandidate(row.payload.candidate);
    const currentUfrag = remoteIceUfrag(session.pc?.remoteDescription?.sdp);
    const candidateUfrag = iceUsernameFragment(cand);
    const belongsToCurrentDescription = !candidateUfrag || !currentUfrag || candidateUfrag === currentUfrag;
    if (session.pc?.remoteDescription && !session.iceRestarting && belongsToCurrentDescription) {
      session.pc.addIceCandidate(cand).catch(() => {});
    } else {
      session.pendingIce.push(cand);
    }
  }
  if (row.type === "ringing") session.phase = "ringing";
  if (row.type === "accept") session.phase = "connecting";
  if (row.type === "reject") endLocal(row.payload.reason === "busy" ? "busy" : "declined", false);
  if (row.type === "end") endLocal("ended", true);
  onChange();
}

function incoming(row) {
  const me = api.me();
  if (!me || row.to !== (api.cloudAccountId() || me.id)) return;
  if (!row.from || api.blocked(me.id, localCallUserIdFor(row.from, api.db().users))) return;
  const peerLocalId = localCallUserIdFor(row.from, api.db().users);
  if (session?.id === row.callId && session.phase === "incoming") return;
  if (session && session.phase !== "ended") {
    publish("reject", row.callId, row.from, { reason: "busy" }, row.payload?.convoId);
    return;
  }
  if (typeof row.payload?.convoId !== "string") return;
  if (!api.db().convos.some(room => room.id === row.payload.convoId)) mutate(db => {
    db.convos.push({
      id: row.payload.convoId, members: [me.id, peerLocalId], messages: [], draft: "",
      pinnedIds: [], cloudBacked: true, disappear: "off", mutedUntil: 0, wallpaper: "", locked: false,
    });
  });
  session = blank(row.payload.convoId, row.from, !!row.payload.video, "incoming");
  session.peerLocalId = peerLocalId;
  setCallTransportActive(true);
  session.id = row.callId;
  session.remoteOffer = row.payload.offer;
  startIncomingRingtone(session.id);
  publish("ringing", session.id, session.peer, {});
  session.timer = setTimeout(() => {
    publish("reject", session.id, session.peer, { reason: "timeout" });
    endLocal("missed", false);
  }, RING_MS);
  const activeCallId = session.id;
  // Render the answer controls before attempting the optional OS notification.
  // Some mobile browsers expose Notification but throw when its constructor is
  // used from a page that is not installed as an app.
  onChange();
  if (document.hidden) {
    const who = api.user(row.from)?.name || "Someone";
    showIncomingCallNotification({
      name: who,
      onOpen: () => {
        try { window.focus(); } catch {}
        if (session?.id !== activeCallId) return;
        session.minimized = false;
        onChange();
      },
    });
  }
}

function blank(convoId, peer, video, phase) {
  return {
    id: crypto.randomUUID(), convoId, peer, video, phase,
    isInitiator: phase === "outgoing",
    muted: false, cameraOn: !!video, speaker: true, facing: "user",
    screenSharing: false, screenStream: null, prevCameraTrack: null,
    recording: false, recordingStarted: 0, recorder: null, recordingChunks: [],
    recordingAudioCtx: null, recordingCanvasStop: null,
    minimized: false, background: document.hidden, started: 0,
    detail: "", localStream: null, processedStream: null, remoteStream: new MediaStream(),
    pc: null, pendingIce: [], outgoingIce: [], signalingReady: false, remoteOffer: null, timer: null,
    transport: "unknown", iceRestartTimer: null, iceRecoveryTimeout: null,
    iceRestartAttempts: 0, iceRestarting: false, iceRestartRequested: false
  };
}

function makePc() {
  const pc = new RTCPeerConnection(iceServers({ allowTurnFallback: true }));
  // Reserve an SDP video section for voice calls too. No camera permission or
  // video packets are used until a participant explicitly adds their camera.
  pc.addTransceiver("video", { direction: "sendrecv" });
  return pc;
}

function wirePc(pc) {
  pc.onicecandidate = (e) => {
    if (!session || session.pc !== pc || !e.candidate) return;
    if (!session.signalingReady) session.outgoingIce.push(e.candidate);
    else publish("ice", session.id, session.peer, { candidate: e.candidate });
  };
  pc.ontrack = (e) => {
    const active = session;
    if (!active || active.pc !== pc) return;
    const incomingTracks = e.streams.length
      ? e.streams.flatMap(stream => stream.getTracks())
      : [e.track];
    incomingTracks.forEach(track => {
      if (!active.remoteStream.getTracks().includes(track)) active.remoteStream.addTrack(track);
    });
    e.track.onunmute = () => {
      if (session !== active || active.pc !== pc) return;
      if (e.track.kind === "video") active.video = true;
      onChange();
    };
    onChange();
  };
  pc.onconnectionstatechange = () => {
    if (!session || session.pc !== pc) return;
    const s = pc.connectionState;
    if (s === "connected") {
      session.phase = "connected";
      session.started = session.started || Date.now();
      session.detail = "Connected";
      clearTimeout(session.timer);
      clearIceRecoveryTimers(session);
      session.iceRestartAttempts = 0;
      session.iceRestartRequested = false;
      session.iceRestarting = false;
      void updateTransport(pc);
    }
    if (s === "disconnected") {
      session.detail = "Reconnecting";
      scheduleIceRestart(pc);
    }
    if (s === "failed") void requestIceRestart(pc);
    onChange();
  };
  pc.oniceconnectionstatechange = () => {
    if (pc.iceConnectionState === "connected" || pc.iceConnectionState === "completed") {
      void updateTransport(pc);
    }
  };
}

function flushOutgoingIce() {
  if (!session) return;
  session.signalingReady = true;
  for (const candidate of session.outgoingIce.splice(0)) publish("ice", session.id, session.peer, { candidate });
}

function scheduleIceRestart(pc) {
  if (!session || session.pc !== pc || !session.started) return;
  clearTimeout(session.iceRestartTimer);
  session.iceRestartTimer = setTimeout(() => {
    if (session?.pc === pc && pc.connectionState === "disconnected") {
      void requestIceRestart(pc);
    }
  }, ICE_RESTART_GRACE_MS);
}

function requestIceRestart(pc) {
  const active = session;
  if (!active || active.pc !== pc || !active.started || active.phase === "ended" || active.phase === "failed") return;
  clearTimeout(active.iceRestartTimer);
  active.detail = "Reconnecting";

  if (active.isInitiator) {
    void beginIceRestart(active, pc);
  } else if (!active.iceRestartRequested && !active.iceRestarting) {
    active.iceRestartRequested = true;
    active.iceRecoveryTimeout = setTimeout(() => failDirectConnection(pc), ICE_RESTART_TIMEOUT_MS);
    try {
      publish("ice-restart-request", active.id, active.peer, {});
    } catch {
      active.iceRestartRequested = false;
      active.detail = "Reconnecting; signaling is unavailable";
    }
  }
  onChange();
}

async function beginIceRestart(active, pc) {
  if (!active || session !== active || active.pc !== pc || !active.started || active.iceRestarting) return;
  if (active.iceRestartAttempts >= MAX_ICE_RESTART_ATTEMPTS) {
    failDirectConnection(pc);
    return;
  }

  active.iceRestartAttempts += 1;
  active.iceRestarting = true;
  active.iceRestartRequested = false;
  active.pendingIce = [];
  active.detail = "Reconnecting";
  clearTimeout(active.iceRestartTimer);
  clearTimeout(active.iceRecoveryTimeout);
  active.iceRecoveryTimeout = setTimeout(() => failDirectConnection(pc), ICE_RESTART_TIMEOUT_MS);
  onChange();

  try {
    const offer = await createIceRestartOffer(pc);
    if (session !== active || active.pc !== pc) return;
    publish("invite", active.id, active.peer, {
      convoId: active.convoId,
      video: !!active.video,
      offer,
      retry: true,
    });
  } catch {
    failDirectConnection(pc);
  }
}

async function answerIceRestart(row) {
  const active = session;
  if (!active || active.id !== row.callId || active.peer !== row.from || active.isInitiator || !active.pc || !active.started || active.phase === "failed" || active.phase === "ended") return;
  active.iceRestarting = true;
  active.iceRestartRequested = false;
  active.pendingIce = [];
  active.detail = "Reconnecting";
  clearTimeout(active.iceRestartTimer);
  clearTimeout(active.iceRecoveryTimeout);
  active.iceRecoveryTimeout = setTimeout(() => failDirectConnection(active.pc), ICE_RESTART_TIMEOUT_MS);
  onChange();

  try {
    const answer = await createIceRestartAnswer(active.pc, row.payload.offer);
    active.iceRestarting = false;
    await flushPendingIce(active);
    publish("answer", active.id, active.peer, { answer });
  } catch {
    failDirectConnection(active.pc);
  }
}

async function flushPendingIce(active) {
  if (!active?.pc?.remoteDescription || !active.pendingIce.length) return;
  const currentUfrag = remoteIceUfrag(active.pc.remoteDescription.sdp);
  const pending = active.pendingIce;
  active.pendingIce = [];
  for (const candidate of pending) {
    const candidateUfrag = iceUsernameFragment(candidate);
    if (candidateUfrag && currentUfrag && candidateUfrag !== currentUfrag) {
      active.pendingIce.push(candidate);
      continue;
    }
    await active.pc.addIceCandidate(candidate).catch(() => {});
  }
}

function iceUsernameFragment(candidate) {
  if (typeof candidate?.usernameFragment === "string" && candidate.usernameFragment) return candidate.usernameFragment;
  if (typeof candidate?.candidate !== "string") return "";
  return candidate.candidate.match(/\bufrag\s+([^\s]+)/)?.[1] || "";
}

function remoteIceUfrag(sdp) {
  return typeof sdp === "string" ? sdp.match(/(?:^|\r?\n)a=ice-ufrag:([^\r\n]+)/)?.[1] || "" : "";
}

function clearIceRecoveryTimers(active) {
  clearTimeout(active?.iceRestartTimer);
  clearTimeout(active?.iceRecoveryTimeout);
  if (active) {
    active.iceRestartTimer = null;
    active.iceRecoveryTimeout = null;
  }
}

async function updateTransport(pc) {
  if (!session || session.pc !== pc || session.phase !== "connected") return;
  let selected = "unknown";
  try {
    selected = selectedIceTransport(await pc.getStats());
  } catch {}
  if (!session || session.pc !== pc || session.phase !== "connected") return;
  if (selected === "unknown") return;
  session.transport = selected;
  session.detail = selected === "relay"
    ? "Connected through a TURN relay"
    : "Connected peer-to-peer";
  onChange();
}

function reportTransport(stage, failure) {
  if (!session) return;
  const rawNetworkType = navigator.connection?.effectiveType;
  const networkType = ["slow-2g", "2g", "3g", "4g"].includes(rawNetworkType)
    ? rawNetworkType
    : "unknown";
  reportCallTransport({
    callId: session.id,
    stage,
    transport: session.transport,
    video: !!session.video,
    durationSeconds: session.started ? Math.floor((Date.now() - session.started) / 1000) : 0,
    networkType,
    ...(failure ? { failure } : {}),
  });
}

function failDirectConnection(pc) {
  if (!session || session.pc !== pc || session.phase === "failed" || session.phase === "ended") return;
  clearTimeout(session.timer);
  clearIceRecoveryTimers(session);
  session.phase = "failed";
  session.detail = turnConfig()
    ? "Direct and relay connections failed. Check your network and try again."
    : "Could not reconnect directly. This network may block peer-to-peer calls; no TURN fallback is configured.";
  reportTransport("failed", "ice-failed");
  try {
    publish("end", session.id, session.peer, { reason: "direct-connection-failed" });
  } catch {}
  pc.close();
  session.pc = null;
  cleanupMedia();
  setCallTransportActive(false);
  cleanupMedia();
  onChange();
}

async function attachMedia(video, active = session) {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error("Calls need a secure browser with microphone access.");
  let stream = null;
  try {
    stream = await navigator.mediaDevices.getUserMedia(callMediaConstraints(video));
  } catch (err) {
    if (video) {
      try {
        stream = await navigator.mediaDevices.getUserMedia(callMediaConstraints(false));
        if (session === active) {
          active.video = false;
          active.cameraOn = false;
          onChange();
        }
      } catch (audioErr) {
        throw audioErr;
      }
    } else {
      throw err;
    }
  }
  if (session !== active) {
    cleanupStream(stream);
    return;
  }
  active.localStream = stream;
  active.cameraOn = !!active.video;
}

async function waitAll(tasks) {
  const results = await Promise.allSettled(tasks);
  const failure = results.find(result => result.status === "rejected");
  if (failure) throw failure.reason;
}

async function addTracks(active = session) {
  if (!active?.localStream || !active.pc) throw new Error("Call media is not ready.");
  await Promise.all(active.localStream.getTracks().map(async track => {
    const sender = active.pc.addTrack(track, active.localStream);
    await capCallSender(sender, track.kind);
  }));
}

function timeout() {
  if (!session || session.phase === "connected") return;
  publish("end", session.id, session.peer, { reason: "timeout" });
  endLocal("no answer", true);
}

function endLocal(reason, log) {
  if (!session) return;
  stopIncomingRingtone();
  clearTimeout(session.timer);
  const snap = session;
  session = null;
  setCallTransportActive(false);
  clearIceRecoveryTimers(snap);
  stopRecordingInternal(snap);
  cleanupStream(snap.screenStream);
  snap.processedStream = null;
  snap.pc?.close();
  cleanupStream(snap.localStream);
  const isUnanswered = ["no answer", "declined", "busy"].includes(reason);
  if (log && snap.started) {
    const sec = Math.round((Date.now() - snap.started) / 1000);
    const label = (snap.video ? "Video call ended" : "Audio call ended") + " · " + fmt(sec);
    history(snap.convoId, label);
    completedCall = {
      id: snap.id,
      convoId: snap.convoId,
      peer: snap.peer,
      peerLocalId: snap.peerLocalId,
      video: snap.video,
      seconds: sec,
      duration: fmt(sec),
      endedAt: Date.now(),
      outcome: "ended",
    };
    onEnded(completedCall);
  } else if (!snap.started && snap.isInitiator && isUnanswered) {
    history(snap.convoId, snap.video ? "Missed video call" : "Missed audio call");
    completedCall = {
      id: snap.id,
      convoId: snap.convoId,
      peer: snap.peer,
      peerLocalId: snap.peerLocalId,
      video: snap.video,
      seconds: 0,
      duration: "0:00",
      endedAt: Date.now(),
      outcome: "no-answer",
      reason,
    };
    onEnded(completedCall);
  } else if (!snap.started && reason === "missed") {
    history(snap.convoId, snap.video ? "Missed video call" : "Missed audio call");
  } else if (log) {
    history(
      snap.convoId,
      reason === "ended" && !snap.started
        ? (snap.video ? "Missed video call" : "Missed audio call")
        : (snap.video ? "Video call" : "Audio call") + " · " + reason,
    );
  }
  onChange();
}

function unlockIncomingRingtone() {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return;
  try {
    incomingAudioContext ||= new Context();
    if (incomingAudioContext.state === "suspended") void incomingAudioContext.resume();
  } catch {}
}

function playIncomingRingtoneBurst(callId) {
  const context = incomingAudioContext;
  if (!context || context.state !== "running" || session?.id !== callId || session.phase !== "incoming") return;
  const startAt = context.currentTime;
  [0, 0.38].forEach(offset => {
    const begin = startAt + offset;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.001, begin);
    gain.gain.linearRampToValueAtTime(0.055, begin + 0.025);
    gain.gain.setValueAtTime(0.055, begin + 0.20);
    gain.gain.linearRampToValueAtTime(0.001, begin + 0.26);
    gain.connect(context.destination);
    [440, 480].forEach(frequency => {
      const oscillator = context.createOscillator();
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(frequency, begin);
      oscillator.connect(gain);
      oscillator.start(begin);
      oscillator.stop(begin + 0.27);
    });
  });
}

function startIncomingRingtone(callId) {
  stopIncomingRingtone();
  playIncomingRingtoneBurst(callId);
  incomingRingTimer = setInterval(() => playIncomingRingtoneBurst(callId), 2500);
}

function stopIncomingRingtone() {
  clearInterval(incomingRingTimer);
  incomingRingTimer = null;
}

function cleanupMedia() {
  cleanupStream(session?.localStream);
}
function cleanupStream(stream) { stream?.getTracks().forEach(t => t.stop()); }
function fmt(s) { return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }

export function duration() {
  if (!session?.started) return "0:00";
  return fmt(Math.round((Date.now() - session.started) / 1000));
}
