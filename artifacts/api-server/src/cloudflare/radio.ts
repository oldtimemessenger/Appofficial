import { createHash, createHmac, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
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
  station: { host_id: string; visibility: "friends" | "public" },
): Promise<boolean> {
  if (station.host_id === viewerId) return true;
  if (await blocked(db, viewerId, station.host_id)) return false;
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

export async function radioRecordingPlayback(request: Request, env: RadioWorkerEnv, path: string): Promise<Response> {
  const match = /^\/radio\/recordings\/([a-f0-9-]{36})\/audio$/i.exec(path);
  if (!match || !["GET", "HEAD"].includes(request.method)) throw new ApiError(404, "Recording not found.");
  const stationId = match[1];
  const station = await env.DB.prepare(`
    SELECT id, host_id, visibility, recording_mime FROM stations WHERE id = ? LIMIT 1
  `).bind(stationId).first<{ id: string; host_id: string; visibility: "friends" | "public"; recording_mime?: string }>();
  if (!station) throw new ApiError(404, "Recording not found.");

  const objectKey = `radio-recordings/${stationId}.audio`;
  const head = await r2Bucket(env).head(objectKey);
  if (!head) throw new ApiError(404, "Audio file not found.");

  const contentType = head.httpMetadata?.contentType || station.recording_mime || "audio/webm";
  const rangeHeader = request.headers.get("range");
  if (request.method === "HEAD") {
    return new Response(null, {
      status: 200,
      headers: {
        "content-type": contentType,
        "content-length": String(head.size),
        "accept-ranges": "bytes",
        "cache-control": "private, max-age=3600",
      },
    });
  }

  if (rangeHeader) {
    const m = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader.trim());
    if (m) {
      const start = m[1] ? Number(m[1]) : 0;
      const end = m[2] ? Math.min(head.size - 1, Number(m[2])) : head.size - 1;
      if (start >= 0 && start <= end && end < head.size) {
        const length = end - start + 1;
        const partial = await r2Bucket(env).get(objectKey, { range: { offset: start, length } });
        if (!partial) throw new ApiError(404, "Audio file not found.");
        return new Response(partial.body, {
          status: 206,
          headers: {
            "content-type": contentType,
            "content-length": String(length),
            "content-range": `bytes ${start}-${end}/${head.size}`,
            "accept-ranges": "bytes",
            "cache-control": "private, max-age=3600",
          },
        });
      }
    }
  }

  const obj = await r2Bucket(env).get(objectKey);
  if (!obj) throw new ApiError(404, "Audio file not found.");
  return new Response(obj.body, {
    status: 200,
    headers: {
      "content-type": contentType,
      "content-length": String(obj.size),
      "accept-ranges": "bytes",
      "cache-control": "private, max-age=3600",
    },
  });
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
  if (!res.ok) {
    throw new ApiError(502, typeof parsed.errorDescription === "string"
      ? parsed.errorDescription
      : "Live audio edge server could not negotiate tracks.");
  }
  return parsed;
}

export async function radioRequest(
  request: Request,
  env: RadioWorkerEnv,
  userId: string,
  path: string,
): Promise<Response> {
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
    const filter = url.searchParams.get("visibility") || "all"; // all | friends | public

    const allStations = await rows<{
      id: string;
      host_id: string;
      title: string;
      cover_url: string;
      visibility: "friends" | "public";
      status: "live" | "ended";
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
        s.id, s.host_id, s.title, s.cover_url, s.visibility, s.status,
        s.record_enabled, s.recording_url, s.recording_duration_sec, s.waveform_json,
        s.peak_listeners, s.started_at, s.ended_at,
        u.username AS host_username, u.display_name AS host_display_name, a.data AS host_state
       FROM stations s
       JOIN users u ON u.id = s.host_id
       LEFT JOIN account_state a ON a.user_id = s.host_id
       WHERE s.status = 'live' OR (s.status = 'ended' AND s.recording_url IS NOT NULL)
       ORDER BY CASE WHEN s.status = 'live' THEN 0 ELSE 1 END, s.started_at DESC
       LIMIT 40`,
    );

    const visible: typeof allStations = [];
    for (const st of allStations) {
      if (filter === "friends" && st.visibility !== "friends") continue;
      if (filter === "public" && st.visibility !== "public") continue;
      if (await canViewStation(env.DB, userId, st)) {
        visible.push(st);
      }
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
        visibility: st.visibility,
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

    const liveStations = visible.filter(s => s.status === "live").map(serialize);
    const episodes = visible.filter(s => s.status === "ended" && s.recording_url).map(serialize);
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
    const title = String(input?.title || "").trim().slice(0, 80);
    if (title.length < 2) {
      throw new ApiError(400, "Enter a station title (at least 2 characters).");
    }
    const visibility: "friends" | "public" = input?.visibility === "friends" ? "friends" : "public";
    const coverUrl = sanitizeCoverUrl(input?.coverUrl);
    const recordEnabled = Boolean(input?.recordEnabled);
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
      INSERT INTO stations (id, host_id, title, cover_url, visibility, status, record_enabled, peak_listeners, started_at)
      VALUES (?, ?, ?, ?, ?, 'live', ?, 1, ?)
    `).bind(id, userId, title, coverUrl, visibility, recordEnabled ? 1 : 0, now).run();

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
        status: "live",
        recordEnabled,
        startedAt: now,
        tunedInCount: 1,
      },
      usage,
    }, 201);
  }

  // 4. Issue Single-Use WebSocket Room Ticket
  const ticketMatch = /^\/radio\/stations\/([a-f0-9-]{36})\/ticket$/i.exec(path);
  if (ticketMatch && request.method === "POST") {
    const stationId = ticketMatch[1];
    const station = await env.DB.prepare(`
      SELECT id, host_id, visibility, status FROM stations WHERE id = ? LIMIT 1
    `).bind(stationId).first<{ id: string; host_id: string; visibility: "friends" | "public"; status: string }>();
    if (!station || station.status !== "live") {
      throw new ApiError(404, "This live station is no longer on air.");
    }
    if (!(await canViewStation(env.DB, userId, station))) {
      throw new ApiError(403, "This frequency is for Friends Only.");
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
      SELECT id, host_id, visibility, status FROM stations WHERE id = ? LIMIT 1
    `).bind(stationId).first<{ id: string; host_id: string; visibility: "friends" | "public"; status: string }>();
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

    const sfuConfigured = Boolean((env.SFU_APP_ID || "").trim() && (env.SFU_API_TOKEN || "").trim());
    if (!sfuConfigured) {
      return json({
        mode: "p2p-fallback",
        role,
        opusDtx: true,
        bitrateBps: 64_000,
        iceServers: [{ urls: ["stun:stun.cloudflare.com:3478", "stun:stun.l.google.com:19302"] }],
      });
    }

    if (action === "create") {
      const sdp = payload?.sessionDescription;
      const result = await callCloudflareSfu(
        env,
        "/sessions/new",
        sdp ? { sessionDescription: sdp } : {},
      );
      return json({ mode: "cloudflare-sfu", role, opusDtx: true, ...result });
    }

    if (action === "tracks") {
      const sessionId = String(payload?.sessionId || "").trim();
      if (!/^[a-zA-Z0-9_-]{8,160}$/.test(sessionId)) {
        throw new ApiError(400, "Invalid SFU session ID.");
      }
      const tracks = Array.isArray(payload?.tracks) ? payload.tracks : [];
      const wantsLocalPublish = tracks.some(t => isRecord(t) && t.location === "local");
      if (wantsLocalPublish && role === "listener") {
        throw new ApiError(403, "Only active stage speakers can publish audio tracks.");
      }
      const result = await callCloudflareSfu(
        env,
        `/sessions/${encodeURIComponent(sessionId)}/tracks/new`,
        {
          ...(payload?.sessionDescription ? { sessionDescription: payload.sessionDescription } : {}),
          tracks,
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
        { sessionDescription: payload?.sessionDescription },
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
      SELECT id, host_id, record_enabled FROM stations WHERE id = ? LIMIT 1
    `).bind(stationId).first<{ id: string; host_id: string; record_enabled: number }>();
    if (!station) throw new ApiError(404, "Station not found.");
    if (station.host_id !== userId) throw new ApiError(403, "Only the station host can upload the broadcast recording.");

    const payload = await readBody(request, 4096).catch(() => ({})) as Record<string, unknown>;
    const rawMime = String(payload?.contentType || "audio/webm").split(";")[0].trim().toLowerCase();
    const contentType = ALLOWED_AUDIO_MIMES.has(rawMime) ? rawMime : "audio/webm";
    const objectKey = `radio-recordings/${stationId}.audio`;

    // Use native R2 S3 Presigned PUT URL when R2 S3 credentials are configured;
    // otherwise issue a short-lived HMAC-signed Worker R2 PUT URL.
    if (env.R2_ACCOUNT_ID && env.R2_ACCESS_KEY_ID && env.R2_SECRET_ACCESS_KEY && env.R2_BUCKET_NAME) {
      const s3 = new S3Client({
        region: "auto",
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
    const recordingUrl = typeof payload?.recordingUrl === "string" && payload.recordingUrl.startsWith("/api/radio/recordings/")
      ? payload.recordingUrl
      : station.recording_url;

    await env.DB.prepare(`
      UPDATE stations
      SET status = 'ended',
          ended_at = ?,
          recording_url = COALESCE(?, recording_url),
          recording_duration_sec = ?,
          waveform_json = ?
      WHERE id = ?
    `).bind(
      now,
      recordingUrl,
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
