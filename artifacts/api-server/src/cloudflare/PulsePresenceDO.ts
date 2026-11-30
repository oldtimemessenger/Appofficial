import { randomUUID } from "node:crypto";
import { blocked, json, type Database } from "./runtime";

export interface PulseSocketLike {
  send(data: string): void;
  close(code?: number, reason?: string): void;
  accept?: () => void;
  addEventListener?: (type: string, listener: (event: unknown) => void) => void;
}

export interface PulsePresenceStub {
  fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>;
}

export interface PulsePresenceNamespace {
  idFromName(name: string): unknown;
  get(id: unknown): PulsePresenceStub;
}

export interface PulseDoEnv {
  DB: Database;
}

interface ConnectedPeer {
  ws: PulseSocketLike;
  userId: string;
  username: string;
  displayName: string;
  avatar: string;
  sessionHash: string;
  connectedAt: number;
  lastPttAt: number;
  lastStrikeAt: number;
}

const MAX_AUDIO_CHUNK_B64 = 160_000; // ~120 KB encoded Opus/PCM frame cap
const VALID_STRIKES = new Set(["slam", "kiss", "heart"]);
const VALID_SOUNDBOARD_IDS = new Set([
  "airhorn",
  "vine-boom",
  "rimshot",
  "laser",
  "hype",
  "custom-clip",
]);

function extractAvatarFromState(raw: string | null | undefined): string {
  if (!raw) return "";
  try {
    const parsed = JSON.parse(raw) as { avatar?: string; profile?: { avatar?: string } };
    const candidate = parsed?.profile?.avatar || parsed?.avatar || "";
    if (typeof candidate === "string" && candidate.length <= 500 && !candidate.startsWith("javascript:")) {
      return candidate;
    }
  } catch {}
  return "";
}

async function loadPeerProfile(db: Database, userId: string) {
  const row = await db.prepare(`
    SELECT u.id, u.username, u.display_name, a.data
    FROM users u
    LEFT JOIN account_state a ON a.user_id = u.id
    WHERE u.id = ?
    LIMIT 1
  `).bind(userId).first<{ id: string; username: string; display_name: string; data: string | null }>();
  if (!row) return null;
  return {
    userId: row.id,
    username: row.username,
    displayName: row.display_name || row.username,
    avatar: extractAvatarFromState(row.data),
  };
}

export async function canDeliverWalkieTo(
  db: Database,
  senderId: string,
  recipientId: string,
): Promise<{ allowed: true } | { allowed: false; reason: "blocked" | "muted" | "dnd" | "permission" }> {
  if (senderId === recipientId) return { allowed: true };
  if (await blocked(db, senderId, recipientId)) return { allowed: false, reason: "blocked" };

  const [settings, perm] = await Promise.all([
    db.prepare(`SELECT walkie_live, respect_dnd, dnd_active FROM pulse_user_settings WHERE user_id = ? LIMIT 1`)
      .bind(recipientId)
      .first<{ walkie_live: number; respect_dnd: number; dnd_active: number }>(),
    db.prepare(`SELECT can_walkie_talkie FROM pulse_friend_permissions WHERE owner_id = ? AND friend_id = ? LIMIT 1`)
      .bind(recipientId, senderId)
      .first<{ can_walkie_talkie: number }>(),
  ]);

  if (perm && Number(perm.can_walkie_talkie) === 0) return { allowed: false, reason: "permission" };
  if (settings && Number(settings.walkie_live) === 0) return { allowed: false, reason: "muted" };
  if (settings && Number(settings.respect_dnd) === 1 && Number(settings.dnd_active) === 1) {
    return { allowed: false, reason: "dnd" };
  }
  return { allowed: true };
}

export async function bumpCloseFriendStreak(db: Database, userA: string, userB: string, now = Date.now()) {
  if (!userA || !userB || userA === userB) return;
  const today = new Date(now).toISOString().slice(0, 10);
  const yesterday = new Date(now - 86_400_000).toISOString().slice(0, 10);
  const pairs: Array<[string, string]> = [[userA, userB], [userB, userA]];
  for (const [ownerId, friendId] of pairs) {
    const existing = await db.prepare(`
      SELECT streak_count, last_interaction_date FROM pulse_friend_permissions
      WHERE owner_id = ? AND friend_id = ? LIMIT 1
    `).bind(ownerId, friendId).first<{ streak_count: number; last_interaction_date: string | null }>();
    if (!existing) {
      await db.prepare(`
        INSERT INTO pulse_friend_permissions (owner_id, friend_id, can_walkie_talkie, show_on_widget, streak_count, last_interaction_date, updated_at)
        VALUES (?, ?, 1, 1, 1, ?, ?)
      `).bind(ownerId, friendId, today, now).run();
    } else if (existing.last_interaction_date !== today) {
      const nextStreak = existing.last_interaction_date === yesterday ? Number(existing.streak_count || 0) + 1 : 1;
      await db.prepare(`
        UPDATE pulse_friend_permissions
        SET streak_count = ?, last_interaction_date = ?, updated_at = ?
        WHERE owner_id = ? AND friend_id = ?
      `).bind(nextStreak, today, now, ownerId, friendId).run();
    }
  }
}

/**
 * Shared real-time Presence, Ghost Co-Presence, Walkie-Talkie PTT relay,
 * Soundboard drop, and Haptic Strike engine used by both Cloudflare Durable Objects
 * (`PulsePresenceDO`) and the local Node.js WebSocket server (`server.ts`).
 */
export class PulsePresenceCore {
  private readonly peersBySocket = new Map<PulseSocketLike, ConnectedPeer>();
  private readonly socketsByUser = new Map<string, Set<PulseSocketLike>>();

  constructor(private readonly db: Database) {}

  private safeSend(ws: PulseSocketLike, payload: unknown) {
    try {
      ws.send(JSON.stringify(payload));
    } catch {}
  }

  public sendToUser(userId: string, event: string, data: Record<string, unknown>) {
    const sockets = this.socketsByUser.get(userId);
    if (!sockets) return false;
    const wire = JSON.stringify({ event, data });
    let delivered = false;
    for (const ws of sockets) {
      try {
        ws.send(wire);
        delivered = true;
      } catch {}
    }
    return delivered;
  }

  public broadcastPresence() {
    const onlineUsers = Array.from(this.socketsByUser.entries())
      .map(([, set]) => {
        const first = set.values().next().value;
        return first ? this.peersBySocket.get(first) : null;
      })
      .filter((p): p is ConnectedPeer => Boolean(p))
      .map(p => ({
        userId: p.userId,
        username: p.username,
        displayName: p.displayName,
        avatar: p.avatar,
        connectedAt: p.connectedAt,
      }));

    const wire = JSON.stringify({
      event: "pulse:presence",
      data: {
        online: onlineUsers,
        coPresentCount: onlineUsers.length,
        at: Date.now(),
      },
    });
    for (const ws of this.peersBySocket.keys()) {
      try { ws.send(wire); } catch {}
    }
  }

  async attachSocket(
    ws: PulseSocketLike,
    auth: { userId: string; sessionHash: string },
  ): Promise<{ ok: true } | { ok: false; error: string }> {
    const profile = await loadPeerProfile(this.db, auth.userId);
    if (!profile) return { ok: false, error: "Account not found." };

    const peer: ConnectedPeer = {
      ws,
      userId: profile.userId,
      username: profile.username,
      displayName: profile.displayName,
      avatar: profile.avatar,
      sessionHash: auth.sessionHash,
      connectedAt: Date.now(),
      lastPttAt: 0,
      lastStrikeAt: 0,
    };

    this.peersBySocket.set(ws, peer);
    let set = this.socketsByUser.get(peer.userId);
    if (!set) {
      set = new Set();
      this.socketsByUser.set(peer.userId, set);
    }
    set.add(ws);

    this.broadcastPresence();
    return { ok: true };
  }

  async handleMessage(ws: PulseSocketLike, raw: string) {
    const peer = this.peersBySocket.get(ws);
    if (!peer) return;
    let msg: { type?: string; [key: string]: unknown };
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }

    const now = Date.now();
    switch (msg.type) {
      case "ping": {
        this.safeSend(ws, { event: "pong", data: { now } });
        return;
      }

      case "ptt:start": {
        const recipientId = String(msg.recipientId || "").trim();
        if (!recipientId) return;
        const perm = await canDeliverWalkieTo(this.db, peer.userId, recipientId);
        if (!perm.allowed) {
          this.safeSend(ws, { event: "ptt:blocked", data: { recipientId, reason: perm.reason } });
          return;
        }
        const sessionId = randomUUID();
        await this.db.prepare(`
          INSERT INTO walkie_sessions (id, sender_id, recipient_id, status, started_at)
          VALUES (?, ?, ?, 'active', ?)
        `).bind(sessionId, peer.userId, recipientId, now).run();
        await bumpCloseFriendStreak(this.db, peer.userId, recipientId, now);

        const delivered = this.sendToUser(recipientId, "ptt:incoming-start", {
          sessionId,
          sender: {
            userId: peer.userId,
            username: peer.username,
            displayName: peer.displayName,
            avatar: peer.avatar,
          },
          startedAt: now,
        });
        this.safeSend(ws, { event: "ptt:started", data: { sessionId, recipientId, recipientOnline: delivered } });
        return;
      }

      case "ptt:chunk": {
        const recipientId = String(msg.recipientId || "").trim();
        const audioBase64 = typeof msg.audioBase64 === "string" ? msg.audioBase64 : "";
        const mimeType = typeof msg.mimeType === "string" ? msg.mimeType.slice(0, 48) : "audio/webm;codecs=opus";
        const level = Math.max(0, Math.min(1, Number(msg.level) || 0));
        if (!recipientId || !audioBase64 || audioBase64.length > MAX_AUDIO_CHUNK_B64) return;
        if (now - peer.lastPttAt < 60) return;
        peer.lastPttAt = now;

        const perm = await canDeliverWalkieTo(this.db, peer.userId, recipientId);
        if (!perm.allowed) {
          this.safeSend(ws, { event: "ptt:blocked", data: { recipientId, reason: perm.reason } });
          return;
        }
        this.sendToUser(recipientId, "ptt:chunk", {
          senderId: peer.userId,
          senderName: peer.displayName,
          audioBase64,
          mimeType,
          level,
          sentAt: now,
        });
        return;
      }

      case "ptt:stop": {
        const recipientId = String(msg.recipientId || "").trim();
        const sessionId = String(msg.sessionId || "").trim();
        if (sessionId) {
          await this.db.prepare(`UPDATE walkie_sessions SET status = 'ended', ended_at = ? WHERE id = ? AND sender_id = ?`)
            .bind(now, sessionId, peer.userId).run();
        }
        if (recipientId) {
          this.sendToUser(recipientId, "ptt:incoming-stop", { senderId: peer.userId, sessionId, endedAt: now });
        }
        return;
      }

      case "soundboard:drop": {
        const recipientId = String(msg.recipientId || "").trim();
        const soundId = String(msg.soundId || "").trim();
        const customAudioBase64 = typeof msg.customAudioBase64 === "string" && msg.customAudioBase64.length <= MAX_AUDIO_CHUNK_B64
          ? msg.customAudioBase64
          : null;
        if (!recipientId || !VALID_SOUNDBOARD_IDS.has(soundId)) return;
        const perm = await canDeliverWalkieTo(this.db, peer.userId, recipientId);
        if (!perm.allowed) {
          this.safeSend(ws, { event: "ptt:blocked", data: { recipientId, reason: perm.reason } });
          return;
        }
        this.sendToUser(recipientId, "soundboard:drop", {
          id: randomUUID(),
          soundId,
          customAudioBase64,
          sender: {
            userId: peer.userId,
            displayName: peer.displayName,
            avatar: peer.avatar,
          },
          sentAt: now,
        });
        return;
      }

      case "strike:send": {
        const recipientId = String(msg.recipientId || "").trim();
        const strikeType = String(msg.strikeType || "").trim();
        if (!recipientId || !VALID_STRIKES.has(strikeType)) return;
        if (now - peer.lastStrikeAt < 650) return;
        peer.lastStrikeAt = now;

        if (recipientId !== peer.userId && await blocked(this.db, peer.userId, recipientId)) return;
        const strikeId = randomUUID();
        await this.db.prepare(`
          INSERT INTO haptic_strikes (id, sender_id, recipient_id, strike_type, created_at)
          VALUES (?, ?, ?, ?, ?)
        `).bind(strikeId, peer.userId, recipientId, strikeType, now).run();
        await bumpCloseFriendStreak(this.db, peer.userId, recipientId, now);

        const payload = {
          id: strikeId,
          strikeType,
          sender: {
            userId: peer.userId,
            username: peer.username,
            displayName: peer.displayName,
            avatar: peer.avatar,
          },
          recipientId,
          createdAt: now,
        };
        this.sendToUser(recipientId, "strike:received", payload);
        if (recipientId !== peer.userId) {
          this.safeSend(ws, { event: "strike:sent", data: payload });
        }
        return;
      }

      case "ambient:update": {
        const batteryPct = msg.batteryPct === null || msg.batteryPct === undefined
          ? null
          : Math.max(0, Math.min(100, Math.round(Number(msg.batteryPct))));
        const isCharging = msg.isCharging ? 1 : 0;
        const nowPlaying = String(msg.nowPlaying || "").trim().slice(0, 90);
        const activityRaw = String(msg.activityState || "chilling");
        const activityState = ["chilling", "walking", "driving", "working", "offline"].includes(activityRaw)
          ? activityRaw
          : "chilling";

        await this.db.prepare(`
          INSERT INTO pulse_user_settings (user_id, battery_pct, is_charging, now_playing, activity_state, updated_at)
          VALUES (?, ?, ?, ?, ?, ?)
          ON CONFLICT(user_id) DO UPDATE SET
            battery_pct = excluded.battery_pct,
            is_charging = excluded.is_charging,
            now_playing = excluded.now_playing,
            activity_state = excluded.activity_state,
            updated_at = excluded.updated_at
        `).bind(peer.userId, batteryPct, isCharging, nowPlaying, activityState, now).run();

        const wire = JSON.stringify({
          event: "ambient:updated",
          data: { userId: peer.userId, batteryPct, isCharging: Boolean(isCharging), nowPlaying, activityState, updatedAt: now },
        });
        for (const s of this.peersBySocket.keys()) {
          try { s.send(wire); } catch {}
        }
        return;
      }
    }
  }

  handleClose(ws: PulseSocketLike) {
    const peer = this.peersBySocket.get(ws);
    if (!peer) return;
    this.peersBySocket.delete(ws);
    const set = this.socketsByUser.get(peer.userId);
    if (set) {
      set.delete(ws);
      if (set.size === 0) this.socketsByUser.delete(peer.userId);
    }
    this.broadcastPresence();
  }
}

/**
 * Cloudflare Durable Object managing live Close-Friends Pulse connections,
 * Ghost Co-Presence detection, sub-500ms Walkie-Talkie PTT forwarding,
 * Soundboard drops, and Haptic Strikes.
 */
export class PulsePresenceDO {
  private readonly core: PulsePresenceCore;

  constructor(private readonly state: unknown, private readonly env: PulseDoEnv) {
    this.core = new PulsePresenceCore(env.DB);
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/connect" && request.headers.get("upgrade")?.toLowerCase() === "websocket") {
      const userId = request.headers.get("x-pulse-user-id") || "";
      const sessionHash = request.headers.get("x-pulse-session-hash") || "";
      if (!userId || !sessionHash) return json({ error: "Missing Pulse session identity." }, 401);

      const WebSocketPairCtor = (globalThis as unknown as { WebSocketPair: new () => { 0: PulseSocketLike; 1: PulseSocketLike } }).WebSocketPair;
      const pair = new WebSocketPairCtor();
      const client = pair[0];
      const server = pair[1];
      server.accept?.();

      const attached = await this.core.attachSocket(server, { userId, sessionHash });
      if (!attached.ok) {
        try { server.close(4003, attached.error); } catch {}
        return json({ error: attached.error }, 403);
      }

      server.addEventListener?.("message", (evt: unknown) => {
        const data = (evt as { data?: unknown })?.data;
        if (typeof data === "string") void this.core.handleMessage(server, data);
      });
      server.addEventListener?.("close", () => this.core.handleClose(server));
      server.addEventListener?.("error", () => this.core.handleClose(server));

      return new Response(null, { status: 101, webSocket: client } as ResponseInit & { webSocket: PulseSocketLike });
    }

    if (url.pathname === "/notify" && request.method === "POST") {
      const body = await request.json() as { userIds?: string[]; event?: string; data?: Record<string, unknown> };
      const userIds = Array.isArray(body.userIds) ? body.userIds : [];
      if (body.event && body.data) {
        for (const uid of userIds) {
          this.core.sendToUser(uid, body.event, body.data);
        }
      }
      return new Response(null, { status: 204 });
    }

    return json({ error: "Not found." }, 404);
  }
}
