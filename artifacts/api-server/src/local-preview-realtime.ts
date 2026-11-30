import { createHash } from "node:crypto";
import type { IncomingMessage } from "node:http";
import type { Duplex } from "node:stream";
import type { RawData, WebSocket, WebSocketServer } from "ws";
import { blocked, type Database } from "./cloudflare/runtime";
import { parseCallSignalMessage } from "./cloudflare/realtime";

type UserSession = { userId: string; sessionHash: string };
type SocketState = UserSession & {
  signalWindowStart: number;
  signalCount: number;
  inviteWindowStart: number;
  inviteCount: number;
};

const OPEN = 1;
const digest = (value: string) => createHash("sha256").update(value).digest("hex");

function rejectUpgrade(socket: Duplex, status: number, label: string) {
  if (socket.destroyed) return;
  socket.end(`HTTP/1.1 ${status} ${label}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`);
}

function sendCallError(socket: WebSocket, signal: NonNullable<ReturnType<typeof parseCallSignalMessage>>, message: string) {
  try {
    socket.send(JSON.stringify({
      event: "call:signal",
      data: {
        callId: signal.callId,
        type: "transport-error",
        from: "server",
        to: "",
        conversationId: signal.conversationId,
        payload: { message: message.slice(0, 160) },
      },
    }));
  } catch {}
}

/**
 * Adds the authenticated call-signaling WebSocket used by the Replit preview.
 * Production continues to use the Cloudflare Durable Object implementation.
 */
export function createLocalPreviewRealtimeGateway(db: Database, wss: WebSocketServer) {
  const socketsByUser = new Map<string, Set<WebSocket>>();
  const socketState = new WeakMap<WebSocket, SocketState>();

  const sessionIsActive = async ({ userId, sessionHash }: UserSession) => !!await db.prepare(
    "SELECT 1 FROM sessions WHERE user_id=? AND token_hash=? AND expires_at>?",
  ).bind(userId, sessionHash, Date.now()).first();

  const validCallPair = async (conversationId: string, from: string, to: string) => {
    if (from === to) return false;
    const result = await db.prepare(
      "SELECT user_id FROM chat_members WHERE conversation_id=? LIMIT 3",
    ).bind(conversationId).all<{ user_id: string }>();
    const members = result.results || [];
    return members.length === 2 &&
      members.some(member => member.user_id === from) &&
      members.some(member => member.user_id === to) &&
      !await blocked(db, from, to);
  };

  const removeSocket = (ws: WebSocket) => {
    const state = socketState.get(ws);
    if (!state) return;
    const sockets = socketsByUser.get(state.userId);
    sockets?.delete(ws);
    if (!sockets?.size) socketsByUser.delete(state.userId);
    socketState.delete(ws);
  };

  const handleMessage = async (ws: WebSocket, raw: RawData) => {
    const text = typeof raw === "string"
      ? raw
      : raw instanceof ArrayBuffer
        ? new TextDecoder().decode(raw)
        : Array.isArray(raw)
          ? Buffer.concat(raw).toString("utf8")
        : Buffer.isBuffer(raw)
          ? raw.toString("utf8")
          : String(raw);
    if (text === "ping") {
      if (ws.readyState === OPEN) ws.send("pong");
      return;
    }

    const signal = parseCallSignalMessage(text);
    const state = socketState.get(ws);
    if (!signal || !state) {
      ws.close(1008, "Invalid call signal.");
      return;
    }

    const now = Date.now();
    const resetSignalWindow = now - state.signalWindowStart > 10_000;
    state.signalWindowStart = resetSignalWindow ? now : state.signalWindowStart;
    state.signalCount = resetSignalWindow ? 1 : state.signalCount + 1;
    if (state.signalCount > 120) {
      ws.close(1008, "Too many call signals.");
      return;
    }

    if (signal.type === "invite" && !signal.payload.retry) {
      if (now - state.inviteWindowStart > 60_000) {
        state.inviteWindowStart = now;
        state.inviteCount = 0;
      }
      state.inviteCount += 1;
      if (state.inviteCount > 5) {
        ws.close(1008, "Too many call attempts.");
        return;
      }
    }

    if (!await sessionIsActive(state)) {
      try { ws.send(JSON.stringify({ event: "session:expired" })); } catch {}
      ws.close(1008, "Your session expired.");
      return;
    }
    if (!await validCallPair(signal.conversationId, state.userId, signal.to)) {
      sendCallError(ws, signal, "Calls are only available between chat members.");
      return;
    }

    for (const target of socketsByUser.get(signal.to) || []) {
      if (target.readyState !== OPEN) continue;
      const targetState = socketState.get(target);
      if (!targetState || !await sessionIsActive(targetState)) {
        try { target.send(JSON.stringify({ event: "session:expired" })); } catch {}
        try { target.close(1008, "Your session expired."); } catch {}
        continue;
      }
      try {
        target.send(JSON.stringify({
          event: "call:signal",
          data: {
            ...signal,
            from: state.userId,
            to: signal.to,
            convoId: signal.conversationId,
          },
        }));
      } catch {
        try { target.close(1011, "Reconnect to receive calls."); } catch {}
      }
    }
  };

  return {
    async handleUpgrade(
      request: IncomingMessage,
      socket: Duplex,
      head: Buffer,
      url: URL,
    ): Promise<boolean> {
      if (url.pathname !== "/api/realtime") return false;
      const ticket = url.searchParams.get("ticket") || "";
      if (!/^[A-Za-z0-9_-]{32}$/.test(ticket)) {
        rejectUpgrade(socket, 401, "Unauthorized");
        return true;
      }

      try {
        const now = Date.now();
        const row = await db.prepare(`DELETE FROM realtime_tickets
          WHERE token_hash=? AND expires_at>?
            AND EXISTS (
              SELECT 1 FROM sessions s
              WHERE s.token_hash=realtime_tickets.session_hash
                AND s.user_id=realtime_tickets.user_id
                AND s.expires_at>?
            )
          RETURNING user_id,session_hash`)
          .bind(digest(ticket), now, now)
          .first<{ user_id: string; session_hash: string }>();
        if (!row) {
          rejectUpgrade(socket, 401, "Unauthorized");
          return true;
        }

        const existing = socketsByUser.get(row.user_id);
        if (existing && [...existing].filter(ws => ws.readyState === OPEN).length >= 12) {
          rejectUpgrade(socket, 429, "Too Many Requests");
          return true;
        }

        wss.handleUpgrade(request, socket, head, ws => {
          const state: SocketState = {
            userId: row.user_id,
            sessionHash: row.session_hash,
            signalWindowStart: now,
            signalCount: 0,
            inviteWindowStart: now,
            inviteCount: 0,
          };
          socketState.set(ws, state);
          const userSockets = socketsByUser.get(state.userId) || new Set<WebSocket>();
          userSockets.add(ws);
          socketsByUser.set(state.userId, userSockets);
          ws.on("message", raw => {
            void handleMessage(ws, raw).catch(() => {
              try { ws.close(1011, "Reconnect to receive calls."); } catch {}
            });
          });
          ws.on("close", () => removeSocket(ws));
          ws.on("error", () => removeSocket(ws));
        });
      } catch {
        rejectUpgrade(socket, 503, "Service Unavailable");
      }
      return true;
    },
  };
}
