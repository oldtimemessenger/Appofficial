import { createHash, createHmac, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { constrainRadioAudioSdp, hasNonAudioMedia, RADIO_AUDIO_BITRATE_BPS } from "@workspace/api-zod/radio-audio-policy";
import {
  ApiError,
  blocked,
  body as readBody,
  bytes as readBytes,
  json,
  publicDetails,
  rows,
  uuid,
  type Database,
  type MediaBucket,
} from "./runtime";
import {
  DAILY_AIRTIME_LIMIT_SECONDS,
  getUserDailyAirTime,
  listActiveStationCounts,
  type RadioRoomNamespace,
} from "./RadioRoomDO";
import {
  radioRecordingPlayback,
  radioRecordingSocialRequest,
  type RecordingAudience,
} from "./radio-recordings";

export interface RadioWorkerEnv {
  DB: Database;
  MEDIA: MediaBucket;
  R2_BUCKET?: MediaBucket;
  RADIO_ROOM_DO: RadioRoomNamespace;
  SFU_APP_ID?: string;
  SFU_API_TOKEN?: string;
  RADIO_UPLOAD_SIGNING_SECRET?: string;
  R2_ACCOUNT_ID?: string;
  R2_ACCESS_KEY_ID?: string;
  R2_SECRET_ACCESS_KEY?: string;
  R2_BUCKET_NAME?: string;
}

const MAX_RECORDING_BYTES = 30 * 1024 * 1024; // 30 MB (~64kbps for ~60 min)
const ALLOWED_AUDIO_MIMES = new Set([
  "audio/webm",
  "audio/ogg",
  "audio/mp4",
  "audio/m4a",
  "audio/x-m4a",
  "audio/mpeg",
  "audio/aac",
]);

let fallbackSigningKey: string | undefined;
const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

function signingSecret(env: RadioWorkerEnv): string {
  const configured = (env.RADIO_UPLOAD_SIGNING_SECRET || "").trim();
  if (configured.length >= 16) return configured;
  fallbackSigningKey ??= randomBytes(32).toString("hex");
  return fallbackSigningKey;
}

function signUploadToken(env: RadioWorkerEnv, stationId: string, exp: number): string {
  return createHmac("sha256", signingSecret(env))
    .update(`radio-upload:${stationId}:${exp}`)
    .digest("base64url");
}

function verifyUploadToken(env: RadioWorkerEnv, stationId: string, exp: number, sig: string): boolean {
  if (!Number.isFinite(exp) || exp < Date.now() || !sig) return false;
  const expected = Buffer.from(signUploadToken(env, stationId, exp));
  const actual = Buffer.from(sig);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

function r2Bucket(env: RadioWorkerEnv): MediaBucket {
  return env.R2_BUCKET ?? env.MEDIA;
}

function sanitizeCoverUrl(raw: unknown): string {
  const value = String(raw || "").trim();
  if (!value) return "/radio-covers/midnight-fm.jpg";
  if (
    value.startsWith("/radio-covers/") ||
    value.startsWith("/api/radio/covers/") ||
    value.startsWith("/assets/") ||
    value.startsWith("oldtime-media:") ||
    /^https:\/\/[^\s<>"'()\\]+$/i.test(value)
  ) {
    return value.slice(0, 500);
  }
  return "/radio-covers/midnight-fm.jpg";
}

function sanitizeWaveform(raw: unknown): number[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(0, 96)
    .map(n => Math.max(0.05, Math.min(1, Number(n) || 0.1)))
    .map(n => Math.round(n * 100) / 100);
}

export function isRadioPath(path: string): boolean {
  return path === "/radio" || path.startsWith("/radio/");
}

export async function canViewStation(
  db: Database,
  viewerId: string,
  station: {
    host_id: string;
    visibility: "friends" | "public";
    close_friends_only?: number;
  },
): Promise<boolean> {
  if (station.host_id === viewerId) return true;
  if (await blocked(db, viewerId, station.host_id)) return false;

  if (Number(station.close_friends_only) === 1) {
    return Boolean(await db.prepare(`
      SELECT 1 FROM close_friend_members
      WHERE owner_id = ? AND member_id = ?
      LIMIT 1
    `).bind(station.host_id, viewerId).first());
  }
  if (station.visibility === "public") return true;

  // Friends-only: mutual follow, friendship row, or close friend membership
  const relation = await db.prepare(`
    SELECT 1 FROM friendships
    WHERE (member_low_id = ? AND member_high_id = ?) OR (member_high_id = ? AND member_low_id = ?)
    UNION ALL
    SELECT 1 FROM close_friend_members
    WHERE owner_id = ? AND member_id = ?
    UNION ALL
    SELECT 1 FROM user_follows f1
    JOIN user_follows f2 ON f2.follower_id = f1.followed_id AND f2.followed_id = f1.follower_id
    WHERE f1.follower_id = ? AND f1.followed_id = ?
    LIMIT 1
  `).bind(
    viewerId, station.host_id,
    viewerId, station.host_id,
    station.host_id, viewerId,
    viewerId, station.host_id,
  ).first();

  return Boolean(relation);
}

export { canViewRecording };

export async function radioWebSocketUpgrade(request: Request, env: RadioWorkerEnv, path: string): Promise<Response> {
  const match = /^\/radio\/stations\/([a-f0-9-]{36})\/ws$/i.exec(path);
  if (!match) throw new ApiError(404, "Station not found.");
  if (request.headers.get("upgrade")?.toLowerCase() !== "websocket") {
    throw new ApiError(400, "A live station requires a WebSocket upgrade.");
  }
  const stationId = match[1];
  const ticket = new URL(request.url).searchParams.get("ticket") ?? "";
  if (!/^[A-Za-z0-9_-]{32,128}$/.test(ticket)) {
    throw new ApiError(401, "A valid station ticket is required.");
  }
  const now = Date.now();
  const row = await env.DB.prepare(`
    DELETE FROM radio_room_tickets
    WHERE token_hash = ? AND station_id = ? AND expires_at > ?
      AND EXISTS (
        SELECT 1 FROM sessions s
        WHERE s.token_hash = radio_room_tickets.session_hash
          AND s.user_id = radio_room_tickets.user_id
          AND s.expires_at > ?
      )
    RETURNING station_id, user_id, session_hash
  `).bind(sha256(ticket), stationId, now, now)
    .first<{ station_id: string; user_id: string; session_hash: string }>();

  if (!row) {
    throw new ApiError(401, "This station ticket expired or was already used.");
  }

  const headers = new Headers(request.headers);
  headers.set("X-Radio-User", row.user_id);
  headers.set("X-Radio-Session", row.session_hash);
  headers.set("X-Radio-Station", row.station_id);
  return env.RADIO_ROOM_DO
    .get(env.RADIO_ROOM_DO.idFromName(row.station_id))
    .fetch(new Request("https://radio-room.internal/connect", { headers }));
}

export async function radioSignedRecordingUpload(request: Request, env: RadioWorkerEnv, path: string): Promise<Response> {
  const match = /^\/radio\/recordings\/([a-f0-9-]{36})\/upload$/i.exec(path);
  if (!match || request.method !== "PUT") throw new ApiError(404, "Upload endpoint not found.");
  const stationId = match[1];
  const url = new URL(request.url);
  const exp = Number(url.searchParams.get("exp") || 0);
  const sig = url.searchParams.get("sig") || "";
  if (!verifyUploadToken(env, stationId, exp, sig)) {
    throw new ApiError(403, "Recording upload link has expired or is invalid.");
  }

  const rawType = (request.headers.get("content-type") || "audio/webm").split(";")[0].trim().toLowerCase();
  const contentType = ALLOWED_AUDIO_MIMES.has(rawType) ? rawType : "audio/webm";
  const payload = await readBytes(request, MAX_RECORDING_BYTES);
  if (!payload.byteLength) throw new ApiError(400, "Recording file is empty.");

  const objectKey = `radio-recordings/${stationId}.audio`;
  await r2Bucket(env).put(objectKey, payload, {
    httpMetadata: { contentType, cacheControl: "public, max-age=31536000, immutable" },
  });

  const recordingUrl = `/api/radio/recordings/${stationId}/audio`;
  await env.DB.prepare(`
    UPDATE stations SET recording_url = ?, recording_mime = ? WHERE id = ?
  `).bind(recordingUrl, contentType, stationId).run();

  return json({ ok: true, recordingUrl, size: payload.byteLength, contentType });
}

export async function radioCoverPlayback(request: Request, env: RadioWorkerEnv, path: string): Promise<Response> {
  const match = /^\/radio\/covers\/([a-f0-9-]{36})\/image$/i.exec(path);
  if (!match || !["GET", "HEAD"].includes(request.method)) throw new ApiError(404, "Cover not found.");
  const coverId = match[1];
  const objectKey = `radio-covers/${coverId}.img`;
  const obj = await r2Bucket(env).get(objectKey);
  if (!obj) throw new ApiError(404, "Cover image not found.");
  const contentType = obj.httpMetadata?.contentType || "image/jpeg";
  const headers = new Headers({
    "content-type": contentType,
    "cache-control": "public, max-age=31536000, immutable",
    "x-content-type-options": "nosniff",
  });
  if (request.method === "HEAD") return new Response(null, { status: 200, headers });
  return new Response(obj.body, { status: 200, headers });
}

async function callCloudflareSfu(
  env: RadioWorkerEnv,
  endpointPath: string,
  payload: unknown,
  method = "POST",
): Promise<Record<string, unknown>> {
  const appId = (env.SFU_APP_ID || "").trim();
  const apiToken = (env.SFU_API_TOKEN || "").trim();
  const url = `https://rtc.live.cloudflare.com/v1/apps/${encodeURIComponent(appId)}${endpointPath}`;
  const res = await fetch(url, {
    method,
    headers: {
      authorization: `Bearer ${apiToken}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  const parsed = await res.json().catch(() => ({})) as Record<string, unknown>;
  const trackFailure = Array.isArray(parsed.tracks)
    ? parsed.tracks.find(track => isRecord(track) && track.errorCode)
    : null;
  if (!res.ok || parsed.errorCode || trackFailure) {
    const failure = isRecord(trackFailure) ? trackFailure : parsed;
    throw new ApiError(502, typeof failure.errorDescription === "string"
      ? failure.errorDescription
      : "Live media edge server could not negotiate tracks.");
  }
  return parsed;
}

export async function radioRequest(
  request: Request,
  env: RadioWorkerEnv,
  userId: string,
  path: string,
): Promise<Response> {
  const recordingMatch = /^\/radio\/recordings\/[a-f0-9-]{36}\/audio$/i.test(path);
  if (recordingMatch && ["GET", "HEAD"].includes(request.method)) {
    return radioRecordingPlayback(request, env, path, userId);
  }
  const recordingResponse = await radioRecordingSocialRequest(request, env, userId, path);
  if (recordingResponse) return recordingResponse;

  // 1. Daily Air-Time Usage
  if (path === "/radio/usage" && request.method === "GET") {
    const usage = await getUserDailyAirTime(env.DB, userId);
    return json(usage);
  }

  // 1b. Upload Custom On Air Station Cover Art
  if (path === "/radio/covers" && request.method === "POST") {
    const input = (await readBody(request)) as Record<string, unknown>;
    const imageDataUrl = typeof input?.imageDataUrl === "string" ? input.imageDataUrl : "";
    const match = /^data:(image\/(?:jpeg|jpg|webp|png));base64,([A-Za-z0-9+/=]+)$/.exec(imageDataUrl);
    if (!match) throw new ApiError(400, "Choose a JPEG, PNG, or WebP cover image.");
    const contentType = match[1] === "image/jpg" ? "image/jpeg" : match[1];
    const binary = Buffer.from(match[2], "base64");
    if (binary.byteLength === 0 || binary.byteLength > 4 * 1024 * 1024) {
      throw new ApiError(413, "Cover image must be under 4 MB.");
    }
    const coverId = randomUUID();
    await r2Bucket(env).put(`radio-covers/${coverId}.img`, binary, {
      httpMetadata: { contentType, cacheControl: "public, max-age=31536000, immutable" },
    });
    return json({ coverUrl: `/api/radio/covers/${coverId}/image` }, 201);
  }

  // 2. List Active Live Stations + Recorded Episodes
  if (path === "/radio/stations" && request.method === "GET") {
    const url = new URL(request.url);
    const filter = url.searchParams.get("visibility") || "all"; // all | friends | close-friends | public

    const allStations = await rows<{
      id: string;
      host_id: string;
      title: string;
      cover_url: string;
      visibility: "friends" | "public";
      close_friends_only: number;
      status: "live" | "ended";
      recording_visibility: RecordingAudience;
      record_enabled: number;
      recording_url: string | null;
      recording_duration_sec: number;
      waveform_json: string | null;
      peak_listeners: number;
      started_at: number;
      ended_at: number | null;
      host_username: string;
      host_display_name: string;
      host_state: string | null;
    }>(
      env.DB,
      `SELECT
        s.id, s.host_id, s.title, s.cover_url, s.visibility, s.close_friends_only, s.status, s.recording_visibility,
        s.record_enabled, s.recording_url, s.recording_duration_sec, s.waveform_json,
        s.peak_listeners, s.started_at, s.ended_at,
        u.username AS host_username, u.display_name AS host_display_name, a.data AS host_state
       FROM stations s
       JOIN users u ON u.id = s.host_id
       LEFT JOIN account_state a ON a.user_id = s.host_id
        WHERE s.status = 'live'
       ORDER BY CASE WHEN s.status = 'live' THEN 0 ELSE 1 END, s.started_at DESC
       LIMIT 40`,
    );

    const visible: typeof allStations = [];
    for (const st of allStations) {
      const audience = st.close_friends_only ? "close-friends" : st.visibility;
      if (filter === "public" && audience !== "public") continue;
      if (filter === "close-friends" && audience !== "close-friends") continue;
      if (filter === "friends" && audience === "public") continue;
      if (await canViewStation(env.DB, userId, st)) visible.push(st);
    }

    const liveIds = visible.filter(s => s.status === "live").map(s => s.id);
    const counts = await listActiveStationCounts(env.DB, liveIds);

    const serialize = (st: (typeof allStations)[number]) => {
      const details = publicDetails(st.host_state);
      const count = counts.get(st.id) ?? { speakers: 1, listeners: 0, total: 1 };
      let waveform: number[] = [];
      if (st.waveform_json) {
        try {
          const parsed = JSON.parse(st.waveform_json);
          if (Array.isArray(parsed)) waveform = parsed;
        } catch {}
      }
      return {
        id: st.id,
        hostId: st.host_id,
        host: {
          id: st.host_id,
          username: st.host_username,
          displayName: st.host_display_name || st.host_username,
          avatar: typeof details.avatar === "string" ? details.avatar : "",
        },
        title: st.title,
        coverUrl: st.cover_url || "/radio-covers/midnight-fm.jpg",
        visibility: st.close_friends_only ? "close-friends" : st.visibility,
        recordingVisibility: st.recording_visibility || "private",
        status: st.status,
        recordEnabled: Boolean(st.record_enabled),
        recordingUrl: st.recording_url,
        recordingDurationSec: Number(st.recording_duration_sec || 0),
        waveform,
        speakerCount: st.status === "live" ? Math.max(1, count.speakers) : 0,
        listenerCount: st.status === "live" ? count.listeners : 0,
        tunedInCount: st.status === "live" ? Math.max(1, count.total) : Number(st.peak_listeners || 1),
        startedAt: st.started_at,
        endedAt: st.ended_at,
      };
    };

    const liveStations = visible.map(serialize);
    const episodes: ReturnType<typeof serialize>[] = [];
    const usage = await getUserDailyAirTime(env.DB, userId);

    return json({ liveStations, episodes, usage });
  }

  // 3. Create Station & Go On Air
  if (path === "/radio/stations" && request.method === "POST") {
    const usage = await getUserDailyAirTime(env.DB, userId);
    if (!usage.isVerified && (usage.remainingSeconds ?? 0) <= 0) {
      return json({
        code: "DAILY_AIRTIME_LIMIT",
        error: "You have used your 18 minutes of daily live air time. Verify your account for unlimited air time.",
        usage,
      }, 429);
    }

    const input = await readBody(request, 16_384) as Record<string, unknown>;
    const title = String(input?.title || "").trim().slice(0, 80) || "Live now";
    const visibility: "friends" | "close-friends" | "public" =
      input?.visibility === "close-friends" ? "close-friends" :
      input?.visibility === "friends" ? "friends" : "public";
    const closeFriendsOnly = visibility === "close-friends";
    if (closeFriendsOnly) {
      const hasCloseFriends = await env.DB.prepare(`
        SELECT 1 FROM close_friend_members WHERE owner_id = ? LIMIT 1
      `).bind(userId).first();
      if (!hasCloseFriends) {
        throw new ApiError(409, "Add people to Close Friends before going live to them.");
      }
    }
    const recordingVisibility: RecordingAudience = "private";
    const coverUrl = sanitizeCoverUrl(input?.coverUrl);
    const recordEnabled = false;
    const now = Date.now();
    const id = randomUUID();

    // End any previous live station by the same host so each host has 1 active broadcast
    const priorLive = await rows<{ id: string }>(
      env.DB,
      `SELECT id FROM stations WHERE host_id = ? AND status = 'live'`,
      userId,
    );
    for (const prev of priorLive) {
      await env.DB.prepare(`UPDATE stations SET status = 'ended', ended_at = ? WHERE id = ?`)
        .bind(now, prev.id).run();
      await env.DB.prepare(`DELETE FROM station_participants WHERE station_id = ?`).bind(prev.id).run();
      await env.RADIO_ROOM_DO
        .get(env.RADIO_ROOM_DO.idFromName(prev.id))
        .fetch(new Request("https://radio-room.internal/close", { method: "POST" }))
        .catch(() => {});
    }

    await env.DB.prepare(`
      INSERT INTO stations (id, host_id, title, cover_url, visibility, close_friends_only, recording_visibility, status, record_enabled, peak_listeners, started_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'live', ?, 1, ?)
    `).bind(
      id,
      userId,
      title,
      coverUrl,
      closeFriendsOnly ? "friends" : visibility,
      closeFriendsOnly ? 1 : 0,
      recordingVisibility,
      recordEnabled ? 1 : 0,
      now,
    ).run();

    await env.DB.prepare(`
      INSERT INTO station_participants (station_id, user_id, role, hand_raised, is_muted, joined_at, last_heartbeat_at)
      VALUES (?, ?, 'host', 0, 0, ?, ?)
    `).bind(id, userId, now, now).run();

    return json({
      station: {
        id,
        hostId: userId,
        title,
        coverUrl,
        visibility,
        recordingVisibility,
        status: "live",
        recordEnabled,
        startedAt: now,
        tunedInCount: 1,
      },
      usage,
    }, 201);
  }

  // Hosts can replace the cover art while a broadcast is live.
  const coverMatch = /^\/radio\/stations\/([a-f0-9-]{36})\/cover$/i.exec(path);
  if (coverMatch && request.method === "PATCH") {
    const stationId = coverMatch[1];
    const station = await env.DB.prepare(`
      SELECT id, host_id, status FROM stations WHERE id = ? LIMIT 1
    `).bind(stationId).first<{ id: string; host_id: string; status: string }>();
    if (!station || station.host_id !== userId || station.status !== "live") {
      throw new ApiError(404, "Live broadcast not found.");
    }

    const input = await readBody(request, 2_048) as Record<string, unknown>;
    const coverUrl = sanitizeCoverUrl(input?.coverUrl);
    await env.DB.prepare(`
      UPDATE stations SET cover_url = ? WHERE id = ? AND host_id = ? AND status = 'live'
    `).bind(coverUrl, stationId, userId).run();

    const roomResponse = await env.RADIO_ROOM_DO
      .get(env.RADIO_ROOM_DO.idFromName(stationId))
      .fetch(new Request("https://radio-room.internal/cover", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ coverUrl }),
      }));
    if (!roomResponse.ok) {
      throw new ApiError(502, "The cover was saved, but live listeners could not be updated. Try again.");
    }
    return json({ coverUrl });
  }

  // 4. Issue Single-Use WebSocket Room Ticket
  const ticketMatch = /^\/radio\/stations\/([a-f0-9-]{36})\/ticket$/i.exec(path);
  if (ticketMatch && request.method === "POST") {
    const stationId = ticketMatch[1];
    const station = await env.DB.prepare(`
      SELECT id, host_id, visibility, close_friends_only, status FROM stations WHERE id = ? LIMIT 1
    `).bind(stationId).first<{
      id: string;
      host_id: string;
      visibility: "friends" | "public";
      close_friends_only: number;
      status: string;
    }>();
    if (!station || station.status !== "live") {
      throw new ApiError(404, "This live station is no longer on air.");
    }
    if (!(await canViewStation(env.DB, userId, station))) {
      throw new ApiError(403, "You do not have access to this live broadcast.");
    }
    const usage = await getUserDailyAirTime(env.DB, userId);
    if (!usage.isVerified && (usage.remainingSeconds ?? 0) <= 0) {
      return json({
        code: "DAILY_AIRTIME_LIMIT",
        error: "You have used your 18 minutes of daily live air time. Verify your account for unlimited air time.",
        usage,
      }, 429);
    }

    const authToken = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
    const rawTicket = randomBytes(24).toString("base64url");
    const expiresAt = Date.now() + 60_000;
    await env.DB.prepare(`
      INSERT INTO radio_room_tickets (token_hash, station_id, user_id, session_hash, expires_at)
      VALUES (?, ?, ?, ?, ?)
    `).bind(sha256(rawTicket), stationId, userId, sha256(authToken), expiresAt).run();

    return json({
      ticket: rawTicket,
      wsPath: `/api/radio/stations/${stationId}/ws?ticket=${encodeURIComponent(rawTicket)}`,
      expiresAt,
      usage,
    });
  }

  // 5. Cloudflare Realtime SFU Session & Speaker/Listener Track Negotiation
  const sfuMatch = /^\/radio\/stations\/([a-f0-9-]{36})\/sfu-session$/i.exec(path);
  if (sfuMatch && request.method === "POST") {
    const stationId = sfuMatch[1];
    const station = await env.DB.prepare(`
      SELECT id, host_id, visibility, close_friends_only, status FROM stations WHERE id = ? LIMIT 1
    `).bind(stationId).first<{
      id: string;
      host_id: string;
      visibility: "friends" | "public";
      close_friends_only: number;
      status: string;
    }>();
    if (!station || station.status !== "live") {
      throw new ApiError(404, "This station is no longer live.");
    }
    if (!(await canViewStation(env.DB, userId, station))) {
      throw new ApiError(403, "You do not have access to this frequency.");
    }

    const participant = await env.DB.prepare(`
      SELECT role FROM station_participants WHERE station_id = ? AND user_id = ? LIMIT 1
    `).bind(stationId, userId).first<{ role: string }>();
    const role = station.host_id === userId ? "host" : (participant?.role || "listener");
    const payload = await readBody(request, 64_000) as Record<string, unknown>;
    const action = String(payload?.action || "create");
    const rawDescription = payload?.sessionDescription;
    let sessionDescription: { type: string; sdp: string } | undefined;
    if (rawDescription != null) {
      if (!isRecord(rawDescription) || !["offer", "answer"].includes(String(rawDescription.type)) ||
          typeof rawDescription.sdp !== "string" || !rawDescription.sdp.trim()) {
        throw new ApiError(400, "Invalid live audio session description.");
      }
      if (hasNonAudioMedia(rawDescription.sdp)) {
        throw new ApiError(400, "Live rooms are audio-only. Video tracks are not supported.");
      }
      sessionDescription = {
        type: String(rawDescription.type),
        sdp: constrainRadioAudioSdp(rawDescription.sdp),
      };
    }
    const tracks = Array.isArray(payload?.tracks) ? payload.tracks : [];
    if (tracks.some(track => !isRecord(track) || (track.kind != null && track.kind !== "audio"))) {
      throw new ApiError(400, "Live rooms are audio-only. Video tracks are not supported.");
    }

    const sfuConfigured = Boolean((env.SFU_APP_ID || "").trim() && (env.SFU_API_TOKEN || "").trim());
    if (!sfuConfigured) {
      throw new ApiError(503, "Live audio is not configured. Please try again later.");
    }

    if (action === "create") {
      if (!sessionDescription || sessionDescription.type !== "offer") {
        throw new ApiError(400, "An initial audio offer is required to connect live audio.");
      }
      const result = await callCloudflareSfu(
        env,
        "/sessions/new",
        sessionDescription ? { sessionDescription } : {},
      );
      return json({ mode: "cloudflare-sfu", role, opusDtx: true, bitrateBps: RADIO_AUDIO_BITRATE_BPS, ...result });
    }

    if (action === "tracks") {
      const sessionId = String(payload?.sessionId || "").trim();
      if (!/^[a-zA-Z0-9_-]{8,160}$/.test(sessionId)) {
        throw new ApiError(400, "Invalid SFU session ID.");
      }
      const wantsLocalPublish = tracks.some(t => isRecord(t) && t.location === "local");
      if (wantsLocalPublish && role === "listener") {
        throw new ApiError(403, "Only active stage speakers can publish audio tracks.");
      }
      if (wantsLocalPublish && !sessionDescription) {
        throw new ApiError(400, "An audio-only session description is required to publish.");
      }
      const result = await callCloudflareSfu(
        env,
        `/sessions/${encodeURIComponent(sessionId)}/tracks/new`,
        {
          ...(sessionDescription ? { sessionDescription } : {}),
          tracks: tracks.map(track => ({ ...(track as Record<string, unknown>), kind: "audio" })),
        },
      );
      return json({ mode: "cloudflare-sfu", role, ...result });
    }

    if (action === "renegotiate") {
      const sessionId = String(payload?.sessionId || "").trim();
      if (!/^[a-zA-Z0-9_-]{8,160}$/.test(sessionId)) {
        throw new ApiError(400, "Invalid SFU session ID.");
      }
      const result = await callCloudflareSfu(
        env,
        `/sessions/${encodeURIComponent(sessionId)}/renegotiate`,
        { sessionDescription },
        "PUT",
      );
      return json({ mode: "cloudflare-sfu", role, ...result });
    }

    throw new ApiError(400, "Unsupported SFU action.");
  }

  // 6. Generate Presigned R2 Recording Upload URL ($0 server transcoding)
  const recUrlMatch = /^\/radio\/stations\/([a-f0-9-]{36})\/recording-url$/i.exec(path);
  if (recUrlMatch && request.method === "POST") {
    const stationId = recUrlMatch[1];
    const station = await env.DB.prepare(`
      SELECT id, host_id, record_enabled, status FROM stations WHERE id = ? LIMIT 1
    `).bind(stationId).first<{ id: string; host_id: string; record_enabled: number; status: string }>();
    if (!station) throw new ApiError(404, "Station not found.");
    if (station.host_id !== userId) throw new ApiError(403, "Only the station host can upload the broadcast recording.");
    if (!station.record_enabled || station.status !== "live") {
      throw new ApiError(400, "Recording uploads are available only for live broadcasts with recording enabled.");
    }

    const payload = await readBody(request, 4096).catch(() => ({})) as Record<string, unknown>;
    const rawMime = String(payload?.contentType || "audio/webm").split(";")[0].trim().toLowerCase();
    const contentType = ALLOWED_AUDIO_MIMES.has(rawMime) ? rawMime : "audio/webm";
    const size = Number(payload?.size);
    if (!Number.isSafeInteger(size) || size <= 0 || size > MAX_RECORDING_BYTES) {
      throw new ApiError(400, "The recording must be between 1 byte and 30 MB.");
    }
    const objectKey = `radio-recordings/${stationId}.audio`;

    // Use native R2 S3 Presigned PUT URL when R2 S3 credentials are configured;
    // otherwise issue a short-lived HMAC-signed Worker R2 PUT URL.
    if (env.R2_ACCOUNT_ID && env.R2_ACCESS_KEY_ID && env.R2_SECRET_ACCESS_KEY && env.R2_BUCKET_NAME) {
      const s3 = new S3Client({
        region: "auto",
        requestChecksumCalculation: "WHEN_REQUIRED",
        endpoint: `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
        credentials: {
          accessKeyId: env.R2_ACCESS_KEY_ID,
          secretAccessKey: env.R2_SECRET_ACCESS_KEY,
        },
      });
      const presignedUrl = await getSignedUrl(
        s3,
        new PutObjectCommand({
          Bucket: env.R2_BUCKET_NAME,
          Key: objectKey,
          ContentType: contentType,
          ContentLength: size,
        }),
        { expiresIn: 600 },
      );
      return json({
        strategy: "r2-s3-presigned",
        uploadUrl: presignedUrl,
        recordingUrl: `/api/radio/recordings/${stationId}/audio`,
        contentType,
        expiresInSeconds: 600,
      });
    }

    const exp = Date.now() + 10 * 60 * 1000;
    const sig = signUploadToken(env, stationId, exp);
    return json({
      strategy: "worker-r2-signed",
      uploadUrl: `/api/radio/recordings/${stationId}/upload?exp=${exp}&sig=${encodeURIComponent(sig)}`,
      recordingUrl: `/api/radio/recordings/${stationId}/audio`,
      contentType,
      expiresInSeconds: 600,
    });
  }

  // 7. End Station & Finalize Episode Card
  const endMatch = /^\/radio\/stations\/([a-f0-9-]{36})\/end$/i.exec(path);
  if (endMatch && request.method === "POST") {
    const stationId = endMatch[1];
    const station = await env.DB.prepare(`
      SELECT id, host_id, title, cover_url, visibility, recording_url, started_at FROM stations WHERE id = ? LIMIT 1
    `).bind(stationId).first<{
      id: string;
      host_id: string;
      title: string;
      cover_url: string;
      visibility: "friends" | "public";
      recording_url: string | null;
      started_at: number;
    }>();
    if (!station) throw new ApiError(404, "Station not found.");
    if (station.host_id !== userId) throw new ApiError(403, "Only the host can end this broadcast.");

    const payload = await readBody(request, 16_384).catch(() => ({})) as Record<string, unknown>;
    const now = Date.now();
    const durationSec = Math.max(
      1,
      Math.min(14_400, Math.round(Number(payload?.durationSec) || (now - station.started_at) / 1000)),
    );
    const waveform = sanitizeWaveform(payload?.waveform);
    const expectedRecordingUrl = `/api/radio/recordings/${stationId}/audio`;
    if (payload?.recordingUrl && payload.recordingUrl !== expectedRecordingUrl) {
      throw new ApiError(400, "A replay must belong to this broadcast.");
    }
    const recordingUrl = payload.recordingUrl === expectedRecordingUrl ? expectedRecordingUrl : station.recording_url;
    let recordingMime: string | null = null;
    if (recordingUrl) {
      const uploaded = await r2Bucket(env).head(`radio-recordings/${stationId}.audio`);
      if (!uploaded || uploaded.size <= 0 || uploaded.size > MAX_RECORDING_BYTES) {
        throw new ApiError(400, "The replay upload is missing, empty, or exceeds 30 MB.");
      }
      recordingMime = uploaded.httpMetadata?.contentType?.split(";")[0] || "audio/webm";
      if (!ALLOWED_AUDIO_MIMES.has(recordingMime)) {
        throw new ApiError(400, "Only audio replay uploads are supported.");
      }
    }

    await env.DB.prepare(`
      UPDATE stations
      SET status = 'ended',
          ended_at = ?,
          recording_url = COALESCE(?, recording_url),
          recording_mime = COALESCE(?, recording_mime),
          recording_duration_sec = ?,
          waveform_json = ?
      WHERE id = ?
    `).bind(
      now,
      recordingUrl,
      recordingMime,
      durationSec,
      waveform.length ? JSON.stringify(waveform) : null,
      stationId,
    ).run();

    await env.DB.prepare(`DELETE FROM station_participants WHERE station_id = ?`).bind(stationId).run();
    await env.RADIO_ROOM_DO
      .get(env.RADIO_ROOM_DO.idFromName(stationId))
      .fetch(new Request("https://radio-room.internal/close", { method: "POST" }))
      .catch(() => {});

    return json({
      ok: true,
      stationId,
      status: "ended",
      recordingUrl,
      recordingDurationSec: durationSec,
      waveform,
    });
  }

  throw new ApiError(404, "Radio endpoint not found.");
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return Boolean(v) && typeof v === "object" && !Array.isArray(v);
}
