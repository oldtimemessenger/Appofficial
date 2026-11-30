import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import test from "node:test";
import WebSocket, { WebSocketServer } from "ws";
import { createLocalPreviewRealtimeGateway } from "../src/local-preview-realtime.ts";

const digest = value => createHash("sha256").update(value).digest("hex");

function fakeDatabase({ tickets, sessions, members }) {
  return {
    prepare(sql) {
      let values = [];
      return {
        bind(...input) {
          values = input;
          return this;
        },
        async first() {
          if (sql.includes("DELETE FROM realtime_tickets")) {
            const ticket = tickets.get(values[0]);
            if (!ticket || ticket.expires_at <= values[1] ||
                !sessions.has(`${ticket.user_id}:${ticket.session_hash}`)) return null;
            tickets.delete(values[0]);
            return { user_id: ticket.user_id, session_hash: ticket.session_hash };
          }
          if (sql.includes("FROM sessions")) {
            return sessions.has(`${values[0]}:${values[1]}`) ? { active: 1 } : null;
          }
          if (sql.includes("FROM account_blocks")) return null;
          throw new Error(`Unexpected local realtime query: ${sql}`);
        },
        async all() {
          if (sql.includes("FROM chat_members")) return { results: members };
          throw new Error(`Unexpected local realtime query: ${sql}`);
        },
      };
    },
  };
}

function waitForMessage(socket) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Timed out waiting for call signal.")), 2000);
    socket.once("message", value => {
      clearTimeout(timer);
      resolve(value.toString());
    });
    socket.once("error", error => {
      clearTimeout(timer);
      reject(error);
    });
  });
}

test("local preview authenticates realtime sockets and relays video-call offers", { timeout: 10_000 }, async t => {
  const userA = "123e4567-e89b-42d3-a456-426614174001";
  const userB = "123e4567-e89b-42d3-a456-426614174002";
  const conversationId = "cv123e4567-e89b-42d3-a456-426614174003";
  const callId = "123e4567-e89b-42d3-a456-426614174004";
  const tokenA = "session-token-a";
  const tokenB = "session-token-b";
  const ticketA = "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";
  const ticketB = "BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB";
  const hashA = digest(tokenA);
  const hashB = digest(tokenB);
  const tickets = new Map([
    [digest(ticketA), { user_id: userA, session_hash: hashA, expires_at: Date.now() + 60_000 }],
    [digest(ticketB), { user_id: userB, session_hash: hashB, expires_at: Date.now() + 60_000 }],
  ]);
  const sessions = new Set([`${userA}:${hashA}`, `${userB}:${hashB}`]);
  const db = fakeDatabase({ tickets, sessions, members: [{ user_id: userA }, { user_id: userB }] });
  const server = createServer();
  const wss = new WebSocketServer({ noServer: true });
  const gateway = createLocalPreviewRealtimeGateway(db, wss);
  server.on("upgrade", (request, socket, head) => {
    const url = new URL(request.url || "/", `http://${request.headers.host}`);
    void gateway.handleUpgrade(request, socket, head, url).then(handled => {
      if (!handled) socket.destroy();
    });
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  let socketA;
  let socketB;
  t.after(async () => {
    const closeSocket = async socket => {
      if (!socket || socket.readyState === WebSocket.CLOSED) return;
      await new Promise(resolve => {
        socket.once("close", resolve);
        socket.close();
      });
    };
    await Promise.all([closeSocket(socketA), closeSocket(socketB)]);
    await new Promise(resolve => wss.close(resolve));
    await new Promise(resolve => server.close(resolve));
  });

  const address = server.address();
  const base = `ws://127.0.0.1:${address.port}/api/realtime?ticket=`;
  const connect = ticket => new Promise((resolve, reject) => {
    const socket = new WebSocket(`${base}${ticket}`);
    socket.once("open", () => resolve(socket));
    socket.once("error", reject);
  });
  socketA = await connect(ticketA);
  socketB = await connect(ticketB);

  const relay = async (sender, receiver, from, to, type, payload = {}) => {
    const received = waitForMessage(receiver);
    sender.send(JSON.stringify({
      event: "call:signal",
      data: { callId, type, to, conversationId, payload },
    }));
    const message = JSON.parse(await received);
    assert.equal(message.event, "call:signal");
    assert.equal(message.data.type, type);
    assert.equal(message.data.from, from);
    assert.equal(message.data.to, to);
    return message.data;
  };

  const invite = await relay(socketA, socketB, userA, userB, "invite", {
    convoId: conversationId,
    video: true,
    offer: { type: "offer", sdp: "v=0\r\n" },
  });
  assert.equal(invite.payload.video, true);
  assert.equal(invite.payload.offer.type, "offer");

  await relay(socketB, socketA, userB, userA, "ringing");
  const answer = await relay(socketB, socketA, userB, userA, "answer", {
    answer: { type: "answer", sdp: "v=0\r\n" },
  });
  assert.equal(answer.payload.answer.type, "answer");
  await relay(socketA, socketB, userA, userB, "ice", {
    candidate: {
      candidate: "candidate:1 1 UDP 123 192.0.2.1 1234 typ host",
      sdpMid: "0",
      sdpMLineIndex: 0,
    },
  });
  await relay(socketB, socketA, userB, userA, "accept");
  await relay(socketA, socketB, userA, userB, "end");
});
