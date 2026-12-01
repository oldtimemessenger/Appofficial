import { hasPermanentBlueBadge } from "@workspace/api-zod/account-policy";
import { json, object, publicDetails, rows, uuid, type Database } from "./runtime";

export const DAILY_AIRTIME_LIMIT_SECONDS = 1080; // 18 minutes/day for unverified users
export const HEARTBEAT_INTERVAL_MS = 30_000;     // 30-second server-authoritative tick
export const WARNING_THRESHOLD_SECONDS = 30;     // Smooth 30-second fade-out warning
export const MAX_SPEAKERS = 4;                   // Host + up to 3 invited guest speakers
// Bound roster payloads, not how many listeners may join.
export const LISTENER_ROSTER_PREVIEW_SIZE = 40;

export type RadioRole = "host" | "speaker" | "listener";

export const ALLOWED_STICKER_IDS = new Set([
  "fire",
  "skull",
  "100",
  "cap",
  "mic-drop",
  "clap",
  "airhorn",
  "heart",
  "crown",
  "mindblown",
]);

export interface RadioRoomNamespace {
  idFromName(name: string): unknown;
  get(id: unknown): { fetch(request: Request): Promise<Response> };
}

export interface RadioRoomEnv {
  DB: Database;
  RADIO_ROOM_DO: RadioRoomNamespace;
}

export interface RadioChatMessage {
  id: string;
  userId: string;
  username: string;
  displayName: string;
  avatar: string;
  role: RadioRole;
  isVerified: boolean;
  text: string;
  sentAt: number;
}

export interface RadioPinnedTopic {
  text: string;
  pinnedBy: string;
  updatedAt: number;
}

export interface RadioSocketAttachment {
  userId: string;
  sessionHash: string;
  stationId: string;
  role: RadioRole;
  isVerified: boolean;
  displayName: string;
  username: string;
  avatar: string;
  handRaised: boolean;
  isMuted: boolean;
  joinedAt: number;
  lastTickAt: number;
  warningSent: boolean;
  reactionWindowStart: number;
  reactionCount: number;
  chatWindowStart: number;
  chatCount: number;
  sfuSessionId?: string;
  sfuTrackName?: string;
  lastAudioLevelAt?: number;
  lastAudioSpeaking?: boolean;
}

export interface RadioSocketLike {
  readyState: number;
  send(data: string): void;
  close(code?: number, reason?: string): void;
  serializeAttachment?(value: unknown): void;
  deserializeAttachment?(): unknown;
}

interface DurableObjectStorageLike {
  getAlarm(): Promise<number | null>;
  setAlarm(scheduledTime: number | Date): Promise<void>;
  deleteAlarm(): Promise<void>;
}

interface DurableObjectStateLike {
  storage: DurableObjectStorageLike;
  acceptWebSocket(socket: RadioSocketLike, tags?: string[]): void;
  getWebSockets(): RadioSocketLike[];
  setWebSocketAutoResponse(pair: unknown): void;
}

declare const WebSocketPair: { new (): { 0: RadioSocketLike; 1: RadioSocketLike } };
declare const WebSocketRequestResponsePair: { new (request: string, response: string): unknown };

export function todayDateKey(now = Date.now()): string {
  return new Date(now).toISOString().slice(0, 10);
}

export async function resolveRadioVerification(db: Database, userId: string): Promise<boolean> {
  if (hasPermanentBlueBadge(userId)) return true;
  const now = Date.now();
  const [badge, usage] = await Promise.all([
    db.prepare(`SELECT state, expires_at, revoked_at, grace_expires_at FROM blue_badge_entitlements
      WHERE user_id = ? LIMIT 1`)
      .bind(userId)
      .first<{ state?: string; expires_at?: number; revoked_at?: number | null; grace_expires_at?: number | null }>(),
    db.prepare(`SELECT is_verified FROM daily_usage WHERE user_id = ? AND is_verified = 1 LIMIT 1`)
      .bind(userId)
      .first<{ is_verified: number }>(),
  ]);
  const activeUntil = Math.max(
    Number(badge?.expires_at ?? 0),
    Number(badge?.grace_expires_at ?? 0),
  );
  const badgeActive = Boolean(
    badge &&
    badge.state !== "revoked" &&
    badge.state !== "expired" &&
    !badge.revoked_at &&
    activeUntil > now,
  );
  return badgeActive || Number(usage?.is_verified || 0) === 1;
}

export async function getUserDailyAirTime(db: Database, userId: string, now = Date.now()) {
  const dateKey = todayDateKey(now);
  const [verified, row] = await Promise.all([
    resolveRadioVerification(db, userId),
    db.prepare(`SELECT seconds_used, is_verified FROM daily_usage WHERE user_id = ? AND date_key = ?`)
      .bind(userId, dateKey)
      .first<{ seconds_used: number; is_verified: number }>(),
  ]);
  const isVerified = verified || Number(row?.is_verified || 0) === 1;
  const secondsUsed = Math.max(0, Number(row?.seconds_used || 0));
  const remainingSeconds = isVerified ? null : Math.max(0, DAILY_AIRTIME_LIMIT_SECONDS - secondsUsed);
  return {
    dateKey,
    secondsUsed,
    limitSeconds: DAILY_AIRTIME_LIMIT_SECONDS,
    remainingSeconds,
    isVerified,
  };
}

export async function incrementUserDailyAirTime(
  db: Database,
  userId: string,
  deltaSeconds: number,
  isVerified: boolean,
  now = Date.now(),
): Promise<{ secondsUsed: number; remainingSeconds: number | null; isVerified: boolean }> {
  const dateKey = todayDateKey(now);
  const safeDelta = Math.max(0, Math.min(120, Math.round(deltaSeconds)));
  const row = await db.prepare(`
    INSERT INTO daily_usage (user_id, date_key, seconds_used, is_verified, updated_at)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT (user_id, date_key) DO UPDATE SET
      seconds_used = daily_usage.seconds_used + excluded.seconds_used,
      is_verified = CASE WHEN daily_usage.is_verified = 1 OR excluded.is_verified = 1 THEN 1 ELSE 0 END,
      updated_at = excluded.updated_at
    RETURNING seconds_used, is_verified
  `).bind(userId, dateKey, safeDelta, isVerified ? 1 : 0, now).first<{ seconds_used: number; is_verified: number }>();

  const secondsUsed = Math.max(0, Number(row?.seconds_used || safeDelta));
  const verifiedNow = isVerified || Number(row?.is_verified || 0) === 1;
  return {
    secondsUsed,
    remainingSeconds: verifiedNow ? null : Math.max(0, DAILY_AIRTIME_LIMIT_SECONDS - secondsUsed),
    isVerified: verifiedNow,
  };
}

export async function loadParticipantProfile(db: Database, userId: string) {
  const row = await db.prepare(`
    SELECT u.id, u.username, u.display_name, a.data
    FROM users u
    LEFT JOIN account_state a ON a.user_id = u.id
    WHERE u.id = ?
    LIMIT 1
  `).bind(userId).first<{ id: string; username: string; display_name: string; data?: string }>();
  const details = publicDetails(row?.data);
  return {
    userId,
    username: row?.username || "member",
    displayName: row?.display_name || row?.username || "Member",
    avatar: typeof details.avatar === "string" ? details.avatar : "",
  };
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  Boolean(v) && typeof v === "object" && !Array.isArray(v);

/**
 * Shared server-authoritative room state & message engine.
 * Used identically by Cloudflare Durable Object (`RadioRoomDO`) and local Node WebSocket server.
 */
export class RadioRoomCore {
  private attachments = new WeakMap<RadioSocketLike, RadioSocketAttachment>();
  private sockets = new Set<RadioSocketLike>();
  private stationId: string | null = null;
  private hostId: string | null = null;
  private chatMessages: RadioChatMessage[] = [];
  private pinnedTopic: RadioPinnedTopic | null = null;
  private lastStateBroadcastAt = 0;
  private stateBroadcastTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private db: Database,
    private getSocketsFn?: () => RadioSocketLike[],
    private scheduleAlarmFn?: (whenMs: number) => Promise<void>,
  ) {}

  private listOpenSockets(): RadioSocketLike[] {
    const raw = this.getSocketsFn ? this.getSocketsFn() : [...this.sockets];
    return raw.filter(s => s.readyState === 1);
  }

  private getMeta(socket: RadioSocketLike): RadioSocketAttachment | null {
    if (socket.deserializeAttachment) {
      const att = socket.deserializeAttachment() as RadioSocketAttachment | null;
      if (att && typeof att.userId === "string") return att;
    }
    return this.attachments.get(socket) ?? null;
  }

  private setMeta(socket: RadioSocketLike, meta: RadioSocketAttachment) {
    this.attachments.set(socket, meta);
    if (socket.serializeAttachment) {
      socket.serializeAttachment(meta);
    }
  }

  private sendTo(socket: RadioSocketLike, event: string, data: unknown) {
    if (socket.readyState !== 1) return;
    try {
      socket.send(JSON.stringify({ event, data }));
    } catch {
      // Ignore broken socket during write; close handler cleans up
    }
  }

  private broadcast(event: string, data: unknown, excludeUserId?: string) {
    const payload = JSON.stringify({ event, data });
    for (const socket of this.listOpenSockets()) {
      const meta = this.getMeta(socket);
      if (excludeUserId && meta?.userId === excludeUserId) continue;
      try {
        socket.send(payload);
      } catch {
        // Ignore broken sockets
      }
    }
  }

  private buildRoomSnapshot() {
    const open = this.listOpenSockets();
    const byUser = new Map<string, RadioSocketAttachment>();
    for (const sock of open) {
      const meta = this.getMeta(sock);
      if (meta) byUser.set(meta.userId, meta);
    }
    const all = [...byUser.values()];
    const speakers = all
      .filter(p => p.role === "host" || p.role === "speaker")
      .sort((a, b) => (a.role === "host" ? -1 : b.role === "host" ? 1 : a.joinedAt - b.joinedAt))
      .map(p => ({
        userId: p.userId,
        username: p.username,
        displayName: p.displayName,
        avatar: p.avatar,
        role: p.role,
        isMuted: p.isMuted,
        isVerified: p.isVerified,
        sfuSessionId: p.sfuSessionId || null,
        sfuTrackName: p.sfuTrackName || null,
      }));
    const listeners = all
      .filter(p => p.role === "listener")
      .sort((a, b) => Number(b.handRaised) - Number(a.handRaised) || a.joinedAt - b.joinedAt)
      .map(p => ({
        userId: p.userId,
        username: p.username,
        displayName: p.displayName,
        avatar: p.avatar,
        role: p.role,
        handRaised: p.handRaised,
        isVerified: p.isVerified,
      }));
    const handRaiseQueue = listeners.filter(l => l.handRaised);
    return {
      stationId: this.stationId,
      speakers,
      listeners: listeners.slice(0, LISTENER_ROSTER_PREVIEW_SIZE),
      handRaiseQueue: handRaiseQueue.slice(0, 64),
      speakerCount: speakers.length,
      listenerCount: listeners.length,
      totalCount: all.length,
      maxSpeakers: MAX_SPEAKERS,
      maxListeners: null,
    };
  }

  async broadcastState() {
    const snapshot = this.buildRoomSnapshot();
    // Batch join/leave bursts for large audiences rather than sending the
    // entire room another state frame for every single listener.
    const elapsed = Date.now() - this.lastStateBroadcastAt;
    if (snapshot.listenerCount > LISTENER_ROSTER_PREVIEW_SIZE && elapsed < 1000) {
      if (!this.stateBroadcastTimer) {
        this.stateBroadcastTimer = setTimeout(() => {
          this.stateBroadcastTimer = null;
          void this.broadcastState();
        }, 1000 - elapsed);
      }
      return;
    }
    this.lastStateBroadcastAt = Date.now();
    this.broadcast("room:state", snapshot);
    if (this.stationId && snapshot.totalCount > 0) {
      await this.db.prepare(`
        UPDATE stations
        SET peak_listeners = CASE WHEN peak_listeners < ? THEN ? ELSE peak_listeners END
        WHERE id = ?
      `).bind(snapshot.totalCount, snapshot.totalCount, this.stationId).run().catch(() => {});
    }
  }

  broadcastStationCover(coverUrl: string) {
    if (!this.stationId || !coverUrl) return;
    this.broadcast("station:cover", { stationId: this.stationId, coverUrl });
  }

  async attachSocket(socket: RadioSocketLike, params: {
    stationId: string;
    userId: string;
    sessionHash: string;
  }): Promise<{ ok: true } | { ok: false; status: number; code?: string; error: string }> {
    const now = Date.now();
    const station = await this.db.prepare(`
      SELECT id, host_id, title, cover_url, visibility, status, record_enabled, started_at
      FROM stations
      WHERE id = ? AND status = 'live'
      LIMIT 1
    `).bind(params.stationId).first<{
      id: string;
      host_id: string;
      title: string;
      cover_url: string;
      visibility: "friends" | "public";
      status: string;
      record_enabled: number;
      started_at: number;
    }>();
    if (!station) {
      return { ok: false, status: 404, error: "This live station has ended." };
    }
    this.stationId = station.id;
    this.hostId = station.host_id;

    // Enforce 18-minute daily air-time limit for unverified users
    const usage = await getUserDailyAirTime(this.db, params.userId, now);
    if (!usage.isVerified && (usage.remainingSeconds ?? 0) <= 0) {
      return {
        ok: false,
        status: 429,
        code: "DAILY_AIRTIME_LIMIT",
        error: "You have used your 18 minutes of daily live air time. Verify your account for unlimited air time.",
      };
    }

    // Disconnect any duplicate socket for the same user in this room
    const open = this.listOpenSockets();
    let existingRole: RadioRole | null = null;
    let existingMuted: boolean | null = null;
    const previousParticipant = await this.db.prepare(`
      SELECT role FROM station_participants
      WHERE station_id = ? AND user_id = ? AND last_heartbeat_at >= ?
      LIMIT 1
    `).bind(station.id, params.userId, now - 90_000).first<{ role: RadioRole }>();
    if (previousParticipant) existingRole = previousParticipant.role;
    for (const sock of open) {
      const meta = this.getMeta(sock);
      if (meta?.userId === params.userId) {
        existingRole = meta.role;
        existingMuted = meta.isMuted;
        this.sockets.delete(sock);
        try { sock.close(4001, "Connected from another tab."); } catch {}
      }
    }

    const currentSnapshot = this.buildRoomSnapshot();
    const isHost = station.host_id === params.userId;
    const role: RadioRole = isHost
      ? "host"
      : existingRole === "speaker" && currentSnapshot.speakerCount < MAX_SPEAKERS
        ? "speaker"
        : "listener";

    const profile = await loadParticipantProfile(this.db, params.userId);
    const meta: RadioSocketAttachment = {
      userId: params.userId,
      sessionHash: params.sessionHash,
      stationId: station.id,
      role,
      isVerified: usage.isVerified,
      displayName: profile.displayName,
      username: profile.username,
      avatar: profile.avatar,
      handRaised: false,
      isMuted: role === "listener" || existingMuted === true,
      joinedAt: now,
      lastTickAt: now,
      warningSent: !usage.isVerified && (usage.remainingSeconds ?? 0) <= WARNING_THRESHOLD_SECONDS,
      reactionWindowStart: now,
      reactionCount: 0,
      chatWindowStart: now,
      chatCount: 0,
    };

    this.sockets.add(socket);
    this.setMeta(socket, meta);

    await this.db.prepare(`
      INSERT INTO station_participants (station_id, user_id, role, hand_raised, is_muted, joined_at, last_heartbeat_at)
      VALUES (?, ?, ?, 0, ?, ?, ?)
      ON CONFLICT (station_id, user_id) DO UPDATE SET
        role = excluded.role,
        hand_raised = 0,
        is_muted = excluded.is_muted,
        last_heartbeat_at = excluded.last_heartbeat_at
    `).bind(station.id, params.userId, role, meta.isMuted ? 1 : 0, now, now).run();

    // Send initial sync + authoritative usage immediately
    this.sendTo(socket, "room:welcome", {
      station: {
        id: station.id,
        hostId: station.host_id,
        title: station.title,
        coverUrl: station.cover_url,
        visibility: station.visibility,
        recordEnabled: Boolean(station.record_enabled),
        startedAt: station.started_at,
      },
      self: {
        userId: meta.userId,
        role: meta.role,
        isMuted: meta.isMuted,
        handRaised: meta.handRaised,
        isVerified: meta.isVerified,
      },
      usage,
      recentMessages: this.chatMessages.slice(-80),
      pinnedTopic: this.pinnedTopic,
    });

    if (meta.warningSent) {
      this.sendTo(socket, "usage:warning", {
        remainingSeconds: usage.remainingSeconds ?? 0,
        secondsUsed: usage.secondsUsed,
        limitSeconds: DAILY_AIRTIME_LIMIT_SECONDS,
      });
    }

    this.sendTo(socket, "room:state", this.buildRoomSnapshot());
    await this.broadcastState();
    if (this.scheduleAlarmFn) {
      await this.scheduleAlarmFn(now + HEARTBEAT_INTERVAL_MS);
    }
    return { ok: true };
  }

  async handleMessage(socket: RadioSocketLike, raw: string | ArrayBuffer) {
    if (raw === "ping") {
      this.sendTo(socket, "pong", { t: Date.now() });
      return;
    }
    const text = typeof raw === "string" ? raw : new TextDecoder().decode(raw);
    if (text.length > 20_000) return;
    let envelope: unknown;
    try {
      envelope = JSON.parse(text);
    } catch {
      return;
    }
    if (!isRecord(envelope) || typeof envelope.event !== "string") return;

    const meta = this.getMeta(socket);
    if (!meta) return;
    const data = isRecord(envelope.data) ? envelope.data : {};
    const now = Date.now();

    if (envelope.event === "ping") {
      this.sendTo(socket, "pong", { t: now });
      return;
    }

    if (envelope.event === "hand:raise" || envelope.event === "hand:lower") {
      if (meta.role !== "listener") return;
      const next = envelope.event === "hand:raise";
      if (meta.handRaised === next) return;
      meta.handRaised = next;
      this.setMeta(socket, meta);
      await this.db.prepare(`
        UPDATE station_participants SET hand_raised = ? WHERE station_id = ? AND user_id = ?
      `).bind(next ? 1 : 0, meta.stationId, meta.userId).run();
      await this.broadcastState();
      return;
    }

    if (envelope.event === "self:mute") {
      if (meta.role === "listener") return;
      meta.isMuted = Boolean(data.muted);
      this.setMeta(socket, meta);
      await this.db.prepare(`
        UPDATE station_participants SET is_muted = ? WHERE station_id = ? AND user_id = ?
      `).bind(meta.isMuted ? 1 : 0, meta.stationId, meta.userId).run();
      await this.broadcastState();
      return;
    }

    if (envelope.event === "speaker:promote") {
      if (meta.role !== "host") {
        this.sendTo(socket, "room:error", { error: "Only the host can invite speakers to the stage." });
        return;
      }
      const targetId = String(data.userId || "");
      if (!uuid.test(targetId) || targetId === meta.userId) return;
      const open = this.listOpenSockets();
      const speakerCount = open.filter(s => {
        const m = this.getMeta(s);
        return m && (m.role === "host" || m.role === "speaker");
      }).length;
      if (speakerCount >= MAX_SPEAKERS) {
        this.sendTo(socket, "room:error", { error: `Stage is full (${MAX_SPEAKERS} speakers max).` });
        return;
      }
      const targetSock = open.find(s => this.getMeta(s)?.userId === targetId);
      if (!targetSock) return;
      const targetMeta = this.getMeta(targetSock)!;
      if (targetMeta.role !== "listener") {
        this.sendTo(socket, "room:error", { error: "Only listeners can be invited to the stage." });
        return;
      }
      targetMeta.role = "speaker";
      targetMeta.handRaised = false;
      targetMeta.isMuted = false;
      targetMeta.sfuSessionId = undefined;
      targetMeta.sfuTrackName = undefined;
      this.setMeta(targetSock, targetMeta);
      await this.db.prepare(`
        UPDATE station_participants SET role = 'speaker', hand_raised = 0, is_muted = 0
        WHERE station_id = ? AND user_id = ?
      `).bind(meta.stationId, targetId).run();
      this.sendTo(targetSock, "role:changed", { role: "speaker", isMuted: false });
      await this.broadcastState();
      return;
    }

    if (envelope.event === "speaker:decline_request") {
      if (meta.role !== "host") {
        this.sendTo(socket, "room:error", { error: "Only the host can respond to speaker requests." });
        return;
      }
      const targetId = String(data.userId || "");
      if (!uuid.test(targetId) || targetId === meta.userId) return;
      const targetSock = this.listOpenSockets().find(s => this.getMeta(s)?.userId === targetId);
      if (!targetSock) return;
      const targetMeta = this.getMeta(targetSock)!;
      if (targetMeta.role !== "listener" || !targetMeta.handRaised) return;
      targetMeta.handRaised = false;
      this.setMeta(targetSock, targetMeta);
      await this.db.prepare(`
        UPDATE station_participants SET hand_raised = 0 WHERE station_id = ? AND user_id = ?
      `).bind(meta.stationId, targetId).run();
      this.sendTo(targetSock, "speaker:request_declined", {});
      await this.broadcastState();
      return;
    }

    if (envelope.event === "speaker:demote") {
      const targetId = String(data.userId || "");
      if (!uuid.test(targetId)) return;
      const isSelfStepDown = targetId === meta.userId && meta.role === "speaker";
      if (meta.role !== "host" && !isSelfStepDown) return;
      const targetSock = this.listOpenSockets().find(s => this.getMeta(s)?.userId === targetId);
      if (!targetSock) return;
      const targetMeta = this.getMeta(targetSock)!;
      if (targetMeta.role === "host") return;
      targetMeta.role = "listener";
      targetMeta.handRaised = false;
      targetMeta.isMuted = true;
      targetMeta.sfuTrackName = undefined;
      this.setMeta(targetSock, targetMeta);
      await this.db.prepare(`
        UPDATE station_participants SET role = 'listener', hand_raised = 0, is_muted = 1
        WHERE station_id = ? AND user_id = ?
      `).bind(meta.stationId, targetId).run();
      this.sendTo(targetSock, "role:changed", { role: "listener", isMuted: true });
      await this.broadcastState();
      return;
    }

    if (envelope.event === "speaker:mute") {
      if (meta.role !== "host") return;
      const targetId = String(data.userId || "");
      if (!uuid.test(targetId)) return;
      const targetSock = this.listOpenSockets().find(s => this.getMeta(s)?.userId === targetId);
      if (!targetSock) return;
      const targetMeta = this.getMeta(targetSock)!;
      if (targetMeta.role === "listener") return;
      targetMeta.isMuted = Boolean(data.muted ?? true);
      this.setMeta(targetSock, targetMeta);
      await this.db.prepare(`
        UPDATE station_participants SET is_muted = ? WHERE station_id = ? AND user_id = ?
      `).bind(targetMeta.isMuted ? 1 : 0, meta.stationId, targetId).run();
      this.sendTo(targetSock, "host:muted", { muted: targetMeta.isMuted });
      await this.broadcastState();
      return;
    }

    if (envelope.event === "reaction:send") {
      const stickerId = String(data.stickerId || "");
      if (!ALLOWED_STICKER_IDS.has(stickerId)) return;
      if (now - meta.reactionWindowStart > 10_000) {
        meta.reactionWindowStart = now;
        meta.reactionCount = 0;
      }
      meta.reactionCount += 1;
      this.setMeta(socket, meta);
      if (meta.reactionCount > 12) return; // Anti-spam rate cap: 12 reactions / 10s
      this.broadcast("reaction:burst", {
        id: `${now}-${Math.random().toString(36).slice(2, 8)}`,
        stickerId,
        userId: meta.userId,
        displayName: meta.displayName,
        x: Math.max(10, Math.min(90, Number(data.x) || (16 + Math.random() * 68))),
        sentAt: now,
      });
      return;
    }

    if (envelope.event === "chat:send") {
      const rawText = typeof data.text === "string" ? data.text.replace(/\s+/g, " ").trim() : "";
      if (!rawText) return;
      const safeText = rawText.slice(0, 280);
      if (now - meta.chatWindowStart > 10_000) {
        meta.chatWindowStart = now;
        meta.chatCount = 0;
      }
      meta.chatCount += 1;
      this.setMeta(socket, meta);
      if (meta.chatCount > 10) {
        this.sendTo(socket, "room:error", { error: "Slow down a bit before sending another chat message." });
        return;
      }
      const clientId = typeof data.clientId === "string" && /^[a-z0-9_-]{6,64}$/i.test(data.clientId)
        ? data.clientId
        : `${now}-${Math.random().toString(36).slice(2, 9)}`;
      if (this.chatMessages.some(m => m.id === clientId)) return;
      const message: RadioChatMessage = {
        id: clientId,
        userId: meta.userId,
        username: meta.username,
        displayName: meta.displayName,
        avatar: meta.avatar,
        role: meta.role,
        isVerified: meta.isVerified,
        text: safeText,
        sentAt: now,
      };
      this.chatMessages.push(message);
      if (this.chatMessages.length > 80) {
        this.chatMessages = this.chatMessages.slice(-80);
      }
      this.broadcast("chat:message", message);
      return;
    }

    if (envelope.event === "topic:pin") {
      if (meta.role !== "host") {
        this.sendTo(socket, "room:error", { error: "Only the host can pin a topic." });
        return;
      }
      const rawText = typeof data.text === "string" ? data.text.replace(/\s+/g, " ").trim() : "";
      if (!rawText) {
        this.pinnedTopic = null;
      } else {
        this.pinnedTopic = {
          text: rawText.slice(0, 180),
          pinnedBy: meta.displayName,
          updatedAt: now,
        };
      }
      this.broadcast("topic:updated", { pinnedTopic: this.pinnedTopic });
      return;
    }

    if (envelope.event === "audio:level") {
      if (meta.role === "listener") return;
      const level = Math.max(0, Math.min(1, Number(data.level) || 0));
      const speaking = level > 0.06 && !meta.isMuted;
      if (now - (meta.lastAudioLevelAt || 0) < 500 || meta.lastAudioSpeaking === speaking) return;
      meta.lastAudioLevelAt = now;
      meta.lastAudioSpeaking = speaking;
      this.setMeta(socket, meta);
      this.broadcast("audio:level", {
        userId: meta.userId,
        level,
        speaking,
      }, meta.userId);
      return;
    }

    if (envelope.event === "sfu:track_published") {
      if (meta.role === "listener") return;
      if (data.kind && data.kind !== "audio") {
        this.sendTo(socket, "room:error", { error: "Live rooms are audio-only." });
        return;
      }
      const sessionId = typeof data.sessionId === "string" ? data.sessionId.slice(0, 160) : "";
      const trackName = typeof data.trackName === "string" ? data.trackName.slice(0, 160) : "";
      if (!sessionId || !trackName) return;
      meta.sfuSessionId = sessionId;
      meta.sfuTrackName = trackName;
      this.setMeta(socket, meta);
      this.broadcast("sfu:track_published", {
        userId: meta.userId,
        sessionId,
        trackName,
        kind: "audio",
      }, meta.userId);
      await this.broadcastState();
      return;
    }

    if (envelope.event === "webrtc:signal") {
      const targetId = String(data.to || "");
      if (!uuid.test(targetId) || !isRecord(data.signal)) return;
      const targetSock = this.listOpenSockets().find(s => this.getMeta(s)?.userId === targetId);
      if (!targetSock) return;
      this.sendTo(targetSock, "webrtc:signal", {
        from: meta.userId,
        signal: data.signal,
      });
    }
  }

  async handleClose(socket: RadioSocketLike) {
    const meta = this.getMeta(socket);
    this.sockets.delete(socket);
    if (!meta) return;
    const now = Date.now();
    const elapsedSec = Math.max(0, Math.min(45, Math.round((now - meta.lastTickAt) / 1000)));
    if (elapsedSec > 0) {
      await incrementUserDailyAirTime(this.db, meta.userId, elapsedSec, meta.isVerified, now).catch(() => {});
    }
    // Keep the already-authorized role briefly so a mobile network switch
    // doesn't turn an invited guest into a listener when they reconnect.
    await this.db.prepare(`
      UPDATE station_participants SET last_heartbeat_at = ?
      WHERE station_id = ? AND user_id = ?
    `).bind(now, meta.stationId, meta.userId).run().catch(() => {});
    await this.broadcastState();
  }

  /**
   * 30-second server-authoritative heartbeat:
   * Updates daily_usage.seconds_used in D1, sends 30s fade-out warnings,
   * and disconnects unverified users at exactly 1,080 seconds (18 minutes).
   */
  async runHeartbeat(): Promise<boolean> {
    const open = this.listOpenSockets();
    if (!open.length) return false;
    const now = Date.now();
    let changed = false;

    const processParticipant = async (sock: RadioSocketLike) => {
      const meta = this.getMeta(sock);
      if (!meta) return;
      const deltaSec = Math.max(1, Math.min(60, Math.round((now - meta.lastTickAt) / 1000)));
      meta.lastTickAt = now;

      const updated = await incrementUserDailyAirTime(this.db, meta.userId, deltaSec, meta.isVerified, now);
      meta.isVerified = updated.isVerified;

      await this.db.prepare(`
        UPDATE station_participants SET last_heartbeat_at = ? WHERE station_id = ? AND user_id = ?
      `).bind(now, meta.stationId, meta.userId).run().catch(() => {});

      if (!updated.isVerified && (updated.remainingSeconds ?? 0) <= 0) {
        this.sendTo(sock, "usage:limit_reached", {
          code: "DAILY_AIRTIME_LIMIT",
          secondsUsed: updated.secondsUsed,
          remainingSeconds: 0,
          limitSeconds: DAILY_AIRTIME_LIMIT_SECONDS,
        });
        this.sockets.delete(sock);
        try { sock.close(4029, "Daily 18-minute air-time limit reached."); } catch {}
        await this.db.prepare(`
          DELETE FROM station_participants WHERE station_id = ? AND user_id = ?
        `).bind(meta.stationId, meta.userId).run().catch(() => {});
        changed = true;
        return;
      }

      this.sendTo(sock, "usage:tick", {
        secondsUsed: updated.secondsUsed,
        remainingSeconds: updated.remainingSeconds,
        limitSeconds: DAILY_AIRTIME_LIMIT_SECONDS,
        isVerified: updated.isVerified,
      });

      if (!updated.isVerified && (updated.remainingSeconds ?? 999) <= WARNING_THRESHOLD_SECONDS && !meta.warningSent) {
        meta.warningSent = true;
        this.sendTo(sock, "usage:warning", {
          remainingSeconds: updated.remainingSeconds ?? 0,
          secondsUsed: updated.secondsUsed,
          limitSeconds: DAILY_AIRTIME_LIMIT_SECONDS,
        });
      }

      this.setMeta(sock, meta);
    };
    // Avoid thousands of sequential database round trips, while bounding
    // concurrency so live media doesn't compete with an unbounded write burst.
    for (let offset = 0; offset < open.length; offset += 5) {
      await Promise.all(open.slice(offset, offset + 5).map(processParticipant));
    }
    await this.db.prepare("DELETE FROM station_participants WHERE station_id = ? AND last_heartbeat_at < ?")
      .bind(this.stationId, now - 90_000).run().catch(() => {});

    if (changed) {
      await this.broadcastState();
    }
    return this.listOpenSockets().length > 0;
  }

  async closeStation(reason = "Broadcast ended by host.") {
    if (this.stateBroadcastTimer) {
      clearTimeout(this.stateBroadcastTimer);
      this.stateBroadcastTimer = null;
    }
    const open = this.listOpenSockets();
    for (const sock of open) {
      this.sendTo(sock, "station:ended", { stationId: this.stationId, reason });
      try { sock.close(1000, reason); } catch {}
    }
    this.sockets.clear();
    if (this.stationId) {
      await this.db.prepare(`DELETE FROM station_participants WHERE station_id = ?`).bind(this.stationId).run().catch(() => {});
    }
  }
}

/**
 * Cloudflare Durable Object for Live Radio Rooms.
 * Bound as `RADIO_ROOM_DO` in wrangler.toml.
 */
export class RadioRoomDO {
  private core: RadioRoomCore;

  constructor(private state: DurableObjectStateLike, private env: RadioRoomEnv) {
    this.state.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
    this.core = new RadioRoomCore(
      this.env.DB,
      () => this.state.getWebSockets(),
      async (whenMs: number) => {
        const existing = await this.state.storage.getAlarm();
        if (!existing || existing > whenMs) {
          await this.state.storage.setAlarm(whenMs);
        }
      },
    );
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    if (request.method === "GET" && url.pathname === "/connect" && request.headers.get("upgrade")?.toLowerCase() === "websocket") {
      const userId = request.headers.get("X-Radio-User") ?? "";
      const sessionHash = request.headers.get("X-Radio-Session") ?? "";
      const stationId = request.headers.get("X-Radio-Station") ?? "";
      if (!uuid.test(userId) || !uuid.test(stationId) || !/^[a-f0-9]{64}$/.test(sessionHash)) {
        return json({ error: "Unauthorized station connection." }, 401);
      }

      const pair = new WebSocketPair();
      const [client, server] = [pair[0], pair[1]];
      this.state.acceptWebSocket(server, [stationId]);

      const attached = await this.core.attachSocket(server, { stationId, userId, sessionHash });
      if (!attached.ok) {
        try { server.close(attached.status === 429 ? 4029 : 4003, attached.error); } catch {}
        return json({ error: attached.error, ...(attached.code ? { code: attached.code } : {}) }, attached.status);
      }
      return new Response(null, { status: 101, webSocket: client } as ResponseInit & { webSocket: RadioSocketLike });
    }

    if (request.method === "POST" && url.pathname === "/close") {
      await this.core.closeStation();
      await this.state.storage.deleteAlarm().catch(() => {});
      return new Response(null, { status: 204 });
    }

    if (request.method === "POST" && url.pathname === "/cover") {
      const input = await request.json().catch(() => ({})) as { coverUrl?: unknown };
      const coverUrl = typeof input.coverUrl === "string" ? input.coverUrl.trim().slice(0, 500) : "";
      if (!coverUrl) return json({ error: "A cover URL is required." }, 400);
      this.core.broadcastStationCover(coverUrl);
      return new Response(null, { status: 204 });
    }

    return json({ error: "Method not allowed." }, 405);
  }

  async webSocketMessage(socket: RadioSocketLike, raw: string | ArrayBuffer) {
    await this.core.handleMessage(socket, raw);
  }

  async webSocketClose(socket: RadioSocketLike) {
    await this.core.handleClose(socket);
  }

  async webSocketError(socket: RadioSocketLike) {
    await this.core.handleClose(socket);
  }

  async alarm() {
    const hasConnections = await this.core.runHeartbeat();
    if (hasConnections) {
      await this.state.storage.setAlarm(Date.now() + HEARTBEAT_INTERVAL_MS);
    }
  }
}

export async function listActiveStationCounts(db: Database, stationIds: string[]) {
  if (!stationIds.length) return new Map<string, { speakers: number; listeners: number; total: number }>();
  const placeholders = stationIds.map(() => "?").join(",");
  const results = await rows<{ station_id: string; role: string; cnt: number }>(
    db,
    `SELECT station_id, role, COUNT(*) AS cnt
     FROM station_participants
     WHERE station_id IN (${placeholders})
     GROUP BY station_id, role`,
    ...stationIds,
  );
  const map = new Map<string, { speakers: number; listeners: number; total: number }>();
  for (const row of results) {
    const cur = map.get(row.station_id) ?? { speakers: 0, listeners: 0, total: 0 };
    const n = Number(row.cnt || 0);
    if (row.role === "host" || row.role === "speaker") cur.speakers += n;
    else cur.listeners += n;
    cur.total += n;
    map.set(row.station_id, cur);
  }
  return map;
}
