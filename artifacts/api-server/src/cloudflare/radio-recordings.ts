import { randomUUID } from "node:crypto";
import {
  ApiError,
  blocked,
  body,
  json,
  publicDetails,
  rows,
  type Database,
  type MediaBucket,
} from "./runtime";

export type RecordingAudience = "private" | "public";

export interface RadioRecordingsEnv {
  DB: Database;
  MEDIA: MediaBucket;
  R2_BUCKET?: MediaBucket;
}

interface RecordingRow {
  id: string;
  host_id: string;
  status: "live" | "ended";
  recording_url: string | null;
  recording_visibility: RecordingAudience;
  recording_mime?: string | null;
}

const REACTIONS = ["heart", "fire", "laugh", "wow", "clap"] as const;
const MAX_FACEPOP_BYTES = 180_000;
const MAX_FACEPOPS_PER_RECORDING = 20;
const MAX_FACEPOPS_PER_USER = 5;

function bucket(env: RadioRecordingsEnv): MediaBucket {
  return env.R2_BUCKET ?? env.MEDIA;
}

async function getRecording(db: Database, stationId: string): Promise<RecordingRow | null> {
  return db.prepare(`
    SELECT id, host_id, status, recording_url,
      COALESCE(recording_visibility, 'private') AS recording_visibility,
      recording_mime
    FROM stations WHERE id = ? LIMIT 1
  `).bind(stationId).first<RecordingRow>();
}

export async function canViewRecording(
  db: Database,
  viewerId: string,
  recording: Pick<RecordingRow, "host_id" | "recording_visibility">,
): Promise<boolean> {
  if (recording.host_id === viewerId) return true;
  if (await blocked(db, viewerId, recording.host_id)) return false;
  return recording.recording_visibility === "public";
}

async function requireVisibleRecording(db: Database, stationId: string, userId: string): Promise<RecordingRow> {
  const recording = await getRecording(db, stationId);
  if (
    !recording ||
    recording.status !== "ended" ||
    !recording.recording_url ||
    !(await canViewRecording(db, userId, recording))
  ) {
    throw new ApiError(404, "Recording not found.");
  }
  return recording;
}

export async function radioRecordingPlayback(
  request: Request,
  env: RadioRecordingsEnv,
  path: string,
  userId: string,
): Promise<Response> {
  const match = /^\/radio\/recordings\/([a-f0-9-]{36})\/audio$/i.exec(path);
  if (!match || !["GET", "HEAD"].includes(request.method)) {
    throw new ApiError(404, "Recording not found.");
  }
  const stationId = match[1];
  const recording = await requireVisibleRecording(env.DB, stationId, userId);
  const objectKey = `radio-recordings/${stationId}.audio`;
  const store = bucket(env);
  const head = await store.head(objectKey);
  if (!head) throw new ApiError(404, "Audio file not found.");

  const contentType = head.httpMetadata?.contentType || recording.recording_mime || "audio/webm";
  const privateHeaders = {
    "content-type": contentType,
    "accept-ranges": "bytes",
    "cache-control": "private, no-store",
    "x-content-type-options": "nosniff",
  };
  if (request.method === "HEAD") {
    return new Response(null, {
      status: 200,
      headers: { ...privateHeaders, "content-length": String(head.size) },
    });
  }

  const rangeHeader = request.headers.get("range");
  if (rangeHeader) {
    const range = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader.trim());
    if (range) {
      const start = range[1] ? Number(range[1]) : 0;
      const end = range[2] ? Math.min(head.size - 1, Number(range[2])) : head.size - 1;
      if (start >= 0 && start <= end && end < head.size) {
        const length = end - start + 1;
        const partial = await store.get(objectKey, { range: { offset: start, length } });
        if (!partial) throw new ApiError(404, "Audio file not found.");
        return new Response(partial.body, {
          status: 206,
          headers: {
            ...privateHeaders,
            "content-length": String(length),
            "content-range": `bytes ${start}-${end}/${head.size}`,
          },
        });
      }
    }
  }

  const audio = await store.get(objectKey);
  if (!audio) throw new ApiError(404, "Audio file not found.");
  return new Response(audio.body, {
    status: 200,
    headers: { ...privateHeaders, "content-length": String(audio.size) },
  });
}

async function recordingInteractions(
  env: RadioRecordingsEnv,
  stationId: string,
  userId: string,
) {
  await requireVisibleRecording(env.DB, stationId, userId);
  const comments = await rows<{
    id: string;
    body: string;
    created_at: number;
    user_id: string;
    username: string;
    display_name: string;
    data: string | null;
  }>(env.DB, `
    SELECT c.id, c.body, c.created_at, c.user_id,
      u.username, u.display_name, a.data
    FROM radio_recording_comments c
    JOIN users u ON u.id = c.user_id
    LEFT JOIN account_state a ON a.user_id = c.user_id
    WHERE c.station_id = ?
      AND NOT EXISTS (
        SELECT 1 FROM account_blocks b
        WHERE (b.owner_id = ? AND b.blocked_id = c.user_id)
          OR (b.owner_id = c.user_id AND b.blocked_id = ?)
      )
      AND u.is_virtual = 0
    ORDER BY c.created_at DESC, c.id DESC
    LIMIT 100
  `, stationId, userId, userId);
  const reactionRows = await rows<{ reaction: string; count: number; mine: number }>(env.DB, `
    SELECT reaction, COUNT(*) AS count,
      SUM(CASE WHEN user_id = ? THEN 1 ELSE 0 END) AS mine
    FROM radio_recording_reactions
    WHERE station_id = ?
    GROUP BY reaction
  `, userId, stationId);
  const facepops = await rows<{
    id: string;
    user_id: string;
    emoji: string;
    created_at: number;
    username: string;
    display_name: string;
    data: string | null;
  }>(env.DB, `
    SELECT f.id, f.user_id, f.emoji, f.created_at,
      u.username, u.display_name, a.data
    FROM radio_recording_facepops f
    JOIN users u ON u.id = f.user_id
    LEFT JOIN account_state a ON a.user_id = f.user_id
    WHERE f.station_id = ?
      AND NOT EXISTS (
        SELECT 1 FROM account_blocks b
        WHERE (b.owner_id = ? AND b.blocked_id = f.user_id)
          OR (b.owner_id = f.user_id AND b.blocked_id = ?)
      )
      AND u.is_virtual = 0
    ORDER BY f.created_at DESC, f.id DESC
    LIMIT 20
  `, stationId, userId, userId);

  return {
    comments: comments.map(comment => ({
      id: comment.id,
      body: comment.body,
      createdAt: comment.created_at,
      author: {
        id: comment.user_id,
        username: comment.username,
        displayName: comment.display_name || comment.username,
        ...publicDetails(comment.data),
      },
    })),
    reactions: reactionRows.map(item => ({
      reaction: item.reaction,
      count: Number(item.count) || 0,
      mine: Number(item.mine) > 0,
    })),
    facepops: facepops.map(facepop => ({
      id: facepop.id,
      emoji: facepop.emoji,
      createdAt: facepop.created_at,
      author: {
        id: facepop.user_id,
        username: facepop.username,
        displayName: facepop.display_name || facepop.username,
        ...publicDetails(facepop.data),
      },
      imageUrl: `/api/radio/stations/${stationId}/facepops/${facepop.id}/image`,
    })),
  };
}

export async function radioRecordingSocialRequest(
  request: Request,
  env: RadioRecordingsEnv,
  userId: string,
  path: string,
): Promise<Response | null> {
  const imageMatch = /^\/radio\/stations\/([a-f0-9-]{36})\/facepops\/([a-f0-9-]{36})\/image$/i.exec(path);
  if (imageMatch && ["GET", "HEAD"].includes(request.method)) {
    const [, stationId, facepopId] = imageMatch;
    await requireVisibleRecording(env.DB, stationId, userId);
    const item = await env.DB.prepare(`
      SELECT object_key FROM radio_recording_facepops
      WHERE id = ? AND station_id = ? LIMIT 1
    `).bind(facepopId, stationId).first<{ object_key: string }>();
    if (!item) throw new ApiError(404, "Facepop image not found.");
    const store = bucket(env);
    const image = await store.get(item.object_key);
    if (!image) throw new ApiError(404, "Facepop image not found.");
    const headers = {
      "content-type": image.httpMetadata?.contentType || "image/jpeg",
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
    };
    if (request.method === "HEAD") return new Response(null, { status: 200, headers });
    return new Response(image.body, { status: 200, headers });
  }

  const visibilityMatch = /^\/radio\/stations\/([a-f0-9-]{36})\/recording-visibility$/i.exec(path);
  if (visibilityMatch && request.method === "PUT") {
    const stationId = visibilityMatch[1];
    const station = await getRecording(env.DB, stationId);
    if (!station || station.host_id !== userId) throw new ApiError(404, "Recording not found.");
    if (station.status !== "ended" || !station.recording_url) {
      throw new ApiError(409, "This station does not have a recording to share.");
    }
    const input = await body(request) as Record<string, unknown>;
    if (input?.visibility !== "private" && input?.visibility !== "public") {
      throw new ApiError(400, "Choose private or public recording visibility.");
    }
    await env.DB.prepare(`
      UPDATE stations SET recording_visibility = ? WHERE id = ? AND host_id = ?
    `).bind(input.visibility, stationId, userId).run();
    return json({ stationId, recordingVisibility: input.visibility });
  }

  const deleteRecordingMatch = /^\/radio\/stations\/([a-f0-9-]{36})\/recording$/i.exec(path);
  if (deleteRecordingMatch && request.method === "DELETE") {
    const stationId = deleteRecordingMatch[1];
    const station = await getRecording(env.DB, stationId);
    if (!station || station.host_id !== userId) throw new ApiError(404, "Recording not found.");
    if (!station.recording_url) throw new ApiError(404, "Recording not found.");

    const facepops = await rows<{ object_key: string }>(
      env.DB,
      "SELECT object_key FROM radio_recording_facepops WHERE station_id = ?",
      stationId,
    );
    const keys = [`radio-recordings/${stationId}.audio`, ...facepops.map(item => item.object_key)];
    await bucket(env).delete(keys);
    await env.DB.batch([
      env.DB.prepare("DELETE FROM radio_recording_comments WHERE station_id = ?").bind(stationId),
      env.DB.prepare("DELETE FROM radio_recording_reactions WHERE station_id = ?").bind(stationId),
      env.DB.prepare("DELETE FROM radio_recording_facepops WHERE station_id = ?").bind(stationId),
      env.DB.prepare(`
        UPDATE stations SET recording_url = NULL, recording_mime = NULL,
          recording_duration_sec = 0, waveform_json = NULL, recording_visibility = 'private'
        WHERE id = ? AND host_id = ?
      `).bind(stationId, userId),
    ]);
    return json({ deleted: true, stationId });
  }

  const interactionsMatch = /^\/radio\/stations\/([a-f0-9-]{36})\/interactions$/i.exec(path);
  if (interactionsMatch && request.method === "GET") {
    return json(await recordingInteractions(env, interactionsMatch[1], userId));
  }

  const commentMatch = /^\/radio\/stations\/([a-f0-9-]{36})\/comments(?:\/([a-f0-9-]{36}))?$/i.exec(path);
  if (commentMatch) {
    const [, stationId, commentId] = commentMatch;
    await requireVisibleRecording(env.DB, stationId, userId);
    if (!commentId && request.method === "POST") {
      const input = await body(request) as Record<string, unknown>;
      const text = typeof input?.body === "string" ? input.body.trim() : "";
      if (!text || text.length > 1000) throw new ApiError(400, "Write a comment of 1–1,000 characters.");
      const id = randomUUID();
      const createdAt = Date.now();
      await env.DB.prepare(`
        INSERT INTO radio_recording_comments (id, station_id, user_id, body, created_at)
        VALUES (?, ?, ?, ?, ?)
      `).bind(id, stationId, userId, text, createdAt).run();
      const author = await env.DB.prepare(`
        SELECT id, username, display_name AS displayName FROM users WHERE id = ? LIMIT 1
      `).bind(userId).first<Record<string, unknown>>();
      return json({ id, body: text, createdAt, author }, 201);
    }
    if (commentId && request.method === "DELETE") {
      const deleted = await env.DB.prepare(`
        DELETE FROM radio_recording_comments
        WHERE id = ? AND station_id = ? AND user_id = ?
      `).bind(commentId, stationId, userId).run();
      if (!(deleted.meta?.changes ?? 0)) throw new ApiError(404, "Comment not found.");
      return json({ deleted: true });
    }
  }

  const reactionMatch = /^\/radio\/stations\/([a-f0-9-]{36})\/reactions$/i.exec(path);
  if (reactionMatch && request.method === "PUT") {
    const stationId = reactionMatch[1];
    await requireVisibleRecording(env.DB, stationId, userId);
    const input = await body(request) as Record<string, unknown>;
    if (typeof input?.reaction !== "string" || !REACTIONS.includes(input.reaction as typeof REACTIONS[number])) {
      throw new ApiError(400, "Choose a supported reaction.");
    }
    const reaction = input.reaction;
    const exists = await env.DB.prepare(`
      SELECT 1 FROM radio_recording_reactions
      WHERE station_id = ? AND user_id = ? AND reaction = ? LIMIT 1
    `).bind(stationId, userId, reaction).first();
    if (exists) {
      await env.DB.prepare(`
        DELETE FROM radio_recording_reactions
        WHERE station_id = ? AND user_id = ? AND reaction = ?
      `).bind(stationId, userId, reaction).run();
    } else {
      await env.DB.prepare(`
        INSERT INTO radio_recording_reactions (station_id, user_id, reaction, created_at)
        VALUES (?, ?, ?, ?)
      `).bind(stationId, userId, reaction, Date.now()).run();
    }
    return json(await recordingInteractions(env, stationId, userId));
  }

  const facepopCollectionMatch = /^\/radio\/stations\/([a-f0-9-]{36})\/facepops$/i.exec(path);
  if (facepopCollectionMatch && request.method === "POST") {
    const stationId = facepopCollectionMatch[1];
    await requireVisibleRecording(env.DB, stationId, userId);
    const input = await body(request, 300_000) as Record<string, unknown>;
    const emoji = typeof input?.emoji === "string" ? input.emoji.trim() : "";
    const photoDataUrl = typeof input?.photoDataUrl === "string" ? input.photoDataUrl : "";
    if (!emoji || [...emoji].length > 8 || /[\u0000-\u001f<>]/.test(emoji)) {
      throw new ApiError(400, "Choose a valid Facepop emoji.");
    }
    const match = /^data:image\/(?:jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/i.exec(photoDataUrl);
    if (!match) throw new ApiError(400, "Choose a JPEG or WebP Facepop image.");
    const imageBytes = Buffer.from(match[1], "base64");
    if (!imageBytes.byteLength || imageBytes.byteLength > MAX_FACEPOP_BYTES) {
      throw new ApiError(413, "Facepop images must be under 180 KB.");
    }
    const counts = await env.DB.prepare(`
      SELECT COUNT(*) AS total,
        SUM(CASE WHEN user_id = ? THEN 1 ELSE 0 END) AS mine
      FROM radio_recording_facepops WHERE station_id = ?
    `).bind(userId, stationId).first<{ total: number; mine: number }>();
    if (Number(counts?.total || 0) >= MAX_FACEPOPS_PER_RECORDING) {
      throw new ApiError(409, "This recording has reached its Facepop limit.");
    }
    if (Number(counts?.mine || 0) >= MAX_FACEPOPS_PER_USER) {
      throw new ApiError(409, "You have added the maximum number of Facepops to this recording.");
    }

    const id = randomUUID();
    const objectKey = `radio-facepops/${id}.img`;
    const contentType = /webp/i.test(photoDataUrl.slice(0, 32)) ? "image/webp" : "image/jpeg";
    await bucket(env).put(objectKey, imageBytes, {
      httpMetadata: { contentType, cacheControl: "private, no-store" },
    });
    try {
      await env.DB.prepare(`
        INSERT INTO radio_recording_facepops (id, station_id, user_id, emoji, object_key, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `).bind(id, stationId, userId, emoji, objectKey, Date.now()).run();
    } catch (error) {
      await bucket(env).delete(objectKey).catch(() => {});
      throw error;
    }
    return json({
      id,
      emoji,
      imageUrl: `/api/radio/stations/${stationId}/facepops/${id}/image`,
    }, 201);
  }

  const facepopDeleteMatch = /^\/radio\/stations\/([a-f0-9-]{36})\/facepops\/([a-f0-9-]{36})$/i.exec(path);
  if (facepopDeleteMatch && request.method === "DELETE") {
    const [, stationId, facepopId] = facepopDeleteMatch;
    await requireVisibleRecording(env.DB, stationId, userId);
    const item = await env.DB.prepare(`
      SELECT object_key FROM radio_recording_facepops
      WHERE id = ? AND station_id = ? AND user_id = ? LIMIT 1
    `).bind(facepopId, stationId, userId).first<{ object_key: string }>();
    if (!item) throw new ApiError(404, "Facepop not found.");
    await bucket(env).delete(item.object_key);
    await env.DB.prepare(`
      DELETE FROM radio_recording_facepops WHERE id = ? AND station_id = ? AND user_id = ?
    `).bind(facepopId, stationId, userId).run();
    return json({ deleted: true });
  }

  return null;
}
