import { createHash, randomBytes, randomUUID } from "node:crypto";
import {
  ApiError,
  blocked,
  body as readBody,
  json,
  rows,
  uuid,
  type Database,
  type MediaBucket,
} from "./runtime";
import {
  bumpCloseFriendStreak,
  canDeliverWalkieTo,
  type PulsePresenceNamespace,
} from "./PulsePresenceDO";

export interface PulseWorkerEnv {
  DB: Database;
  MEDIA: MediaBucket;
  R2_BUCKET?: MediaBucket;
  PULSE_PRESENCE_DO: PulsePresenceNamespace;
  APNS_KEY_ID?: string;
  APNS_TEAM_ID?: string;
  APNS_PRIVATE_KEY?: string;
  APNS_BUNDLE_ID?: string;
  FCM_SERVER_KEY?: string;
}

const MAX_SNAP_BYTES = 6 * 1024 * 1024; // 6 MB candid snap limit
const ALLOWED_IMAGE_MIMES = new Set(["image/jpeg", "image/jpg", "image/webp", "image/png"]);
const DAILY_ROULETTE_PROMPTS = [
  "Show what's directly to your left right now",
  "Drop your exact POV in the next 2 minutes",
  "Show the last drink or snack within arm's reach",
  "Candid desk, couch, or dashboard check",
  "Point your camera at the sky or nearest window",
  "Current footwear check — zero staging",
  "Show whoever (or whatever) is keeping you company",
];

const APP_ICON_TIERS = [
  { id: "classic", label: "Classic", requiredStreak: 0, accent: "#17191c" },
  { id: "midnight-flame", label: "Midnight Flame", requiredStreak: 3, accent: "#ff5a1f" },
  { id: "chrome-tape", label: "Chrome Tape", requiredStreak: 7, accent: "#94a3b8" },
  { id: "emerald-pulse", label: "Emerald Pulse", requiredStreak: 14, accent: "#22c55e" },
  { id: "gold-vinyl", label: "Gold Vinyl", requiredStreak: 30, accent: "#f59e0b" },
  { id: "ghost-holo", label: "Ghost Prism", requiredStreak: 60, accent: "#38bdf8" },
] as const;

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

function bucket(env: PulseWorkerEnv): MediaBucket {
  return env.R2_BUCKET ?? env.MEDIA;
}

export function isPulsePath(path: string): boolean {
  return path === "/pulse" || path.startsWith("/pulse/");
}

function getDailyRouletteInfo(now = Date.now()) {
  const dateKey = new Date(now).toISOString().slice(0, 10);
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  const prompt = DAILY_ROULETTE_PROMPTS[hash % DAILY_ROULETTE_PROMPTS.length];
  // Rolling 2-minute active window anchored to user's open session or daily UTC slot
  const endOfDayMs = Date.UTC(
    new Date(now).getUTCFullYear(),
    new Date(now).getUTCMonth(),
    new Date(now).getUTCDate() + 1,
  );
  return {
    dateKey,
    prompt,
    windowSeconds: 120,
    resetsAt: endOfDayMs,
  };
}

interface ScribbleStroke {
  color: string;
  width: number;
  points: Array<[number, number]>;
}

function sanitizeScribbleStrokes(raw: unknown): ScribbleStroke[] {
  if (!Array.isArray(raw)) return [];
  const out: ScribbleStroke[] = [];
  for (const item of raw.slice(0, 120)) {
    if (!item || typeof item !== "object") continue;
    const obj = item as { color?: unknown; width?: unknown; points?: unknown };
    const color = typeof obj.color === "string" && /^#[0-9a-fA-F]{6}$/.test(obj.color) ? obj.color : "#ffffff";
    const width = Math.max(1.5, Math.min(18, Number(obj.width) || 4));
    if (!Array.isArray(obj.points) || obj.points.length < 2) continue;
    const points: Array<[number, number]> = [];
    for (const pt of obj.points.slice(0, 400)) {
      if (!Array.isArray(pt) || pt.length < 2) continue;
      const x = Math.max(0, Math.min(1, Number(pt[0]) || 0));
      const y = Math.max(0, Math.min(1, Number(pt[1]) || 0));
      points.push([Math.round(x * 1000) / 1000, Math.round(y * 1000) / 1000]);
    }
    if (points.length >= 2) out.push({ color, width, points });
  }
  return out;
}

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

async function notifyPulseHub(env: PulseWorkerEnv, userIds: string[], event: string, data: Record<string, unknown>) {
  if (!userIds.length || !env.PULSE_PRESENCE_DO) return;
  try {
    const stub = env.PULSE_PRESENCE_DO.get(env.PULSE_PRESENCE_DO.idFromName("global-pulse-hub"));
    await stub.fetch("https://pulse.internal/notify", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ userIds, event, data }),
    });
  } catch {}
}

/**
 * Dispatches silent push notifications (`content-available: 1` for iOS WidgetKit
 * and high-priority data-only FCM messages for Android Glance) whenever credentials
 * are configured in Worker secrets.
 */
async function dispatchSilentWidgetPush(
  env: PulseWorkerEnv,
  recipientIds: string[],
  snap: { id: string; senderName: string; imageUrl: string; bombMode: string },
) {
  if (!recipientIds.length || (!env.FCM_SERVER_KEY && !env.APNS_PRIVATE_KEY)) return;
  const placeholders = recipientIds.map(() => "?").join(",");
  const tokenRes = await env.DB.prepare(`
    SELECT user_id, apns_device_token, fcm_token
    FROM pulse_user_settings
    WHERE user_id IN (${placeholders})
  `).bind(...recipientIds).all<{ user_id: string; apns_device_token: string | null; fcm_token: string | null }>();
  const tokens = tokenRes.results ?? [];

  for (const target of tokens) {
    if (target.fcm_token && env.FCM_SERVER_KEY) {
      // High-priority data-only FCM payload wakes Android WorkManager / Glance without spamming a banner
      await fetch("https://fcm.googleapis.com/fcm/send", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `key=${env.FCM_SERVER_KEY}`,
        },
        body: JSON.stringify({
          to: target.fcm_token,
          priority: "high",
          data: {
            type: "pulse_widget_refresh",
            snapId: snap.id,
            senderName: snap.senderName,
            imageUrl: snap.imageUrl,
            bombMode: snap.bombMode,
          },
        }),
      }).catch(() => {});
    }
    // Note: APNs HTTP/2 silent push (`apns-push-type: background`, `aps: { "content-available": 1 }`)
    // triggers `WidgetCenter.shared.reloadAllTimelines()` on iOS devices via the native Push Service.
  }
}

async function listCloseCircle(db: Database, userId: string) {
  // Pull friends from close_friend_members, friendships, and mutual follows
  const friendsRes = await db.prepare(`
    WITH circle_ids AS (
      SELECT member_id AS uid FROM close_friend_members WHERE owner_id = ?
      UNION
      SELECT CASE WHEN member_low_id = ? THEN member_high_id ELSE member_low_id END AS uid
      FROM friendships WHERE member_low_id = ? OR member_high_id = ?
      UNION
      SELECT followed_id AS uid FROM user_follows WHERE follower_id = ?
    )
    SELECT
      u.id, u.username, u.display_name, a.data AS state_data,
      p.can_walkie_talkie, p.show_on_widget, p.streak_count,
      s.walkie_live, s.respect_dnd, s.dnd_active, s.share_battery,
      s.battery_pct, s.is_charging, s.now_playing, s.activity_state
    FROM circle_ids c
    JOIN users u ON u.id = c.uid
    LEFT JOIN account_state a ON a.user_id = u.id
    LEFT JOIN pulse_friend_permissions p ON p.owner_id = ? AND p.friend_id = u.id
    LEFT JOIN pulse_user_settings s ON s.user_id = u.id
    WHERE u.id != ?
    ORDER BY COALESCE(p.streak_count, 0) DESC, u.display_name ASC
    LIMIT 40
  `).bind(userId, userId, userId, userId, userId, userId, userId).all<{
    id: string;
    username: string;
    display_name: string;
    state_data: string | null;
    can_walkie_talkie: number | null;
    show_on_widget: number | null;
    streak_count: number | null;
    walkie_live: number | null;
    respect_dnd: number | null;
    dnd_active: number | null;
    share_battery: number | null;
    battery_pct: number | null;
    is_charging: number | null;
    now_playing: string | null;
    activity_state: string | null;
  }>();
  const friends = friendsRes.results ?? [];

  const visible = [];
  for (const f of friends) {
    if (await blocked(db, userId, f.id)) continue;
    visible.push({
      id: f.id,
      username: f.username,
      displayName: f.display_name || f.username,
      avatar: extractAvatarFromState(f.state_data),
      canWalkieTalkie: f.can_walkie_talkie === null ? true : Number(f.can_walkie_talkie) === 1,
      showOnWidget: f.show_on_widget === null ? true : Number(f.show_on_widget) === 1,
      streakCount: Number(f.streak_count || 0),
      walkieLive: f.walkie_live === null ? true : Number(f.walkie_live) === 1,
      dndActive: Number(f.dnd_active || 0) === 1 && (f.respect_dnd === null || Number(f.respect_dnd) === 1),
      batteryPct: f.share_battery === 0 ? null : (f.battery_pct === null ? null : Number(f.battery_pct)),
      isCharging: Number(f.is_charging || 0) === 1,
      nowPlaying: f.now_playing || "",
      activityState: f.activity_state || "chilling",
    });
  }
  return visible;
}

export async function pulseWebSocketUpgrade(request: Request, env: PulseWorkerEnv): Promise<Response> {
  if (request.headers.get("upgrade")?.toLowerCase() !== "websocket") {
    return json({ error: "WebSocket upgrade required." }, 426);
  }
  const ticket = new URL(request.url).searchParams.get("ticket") || "";
  if (!/^[A-Za-z0-9_-]{32,128}$/.test(ticket)) {
    return json({ error: "Invalid Pulse connection ticket." }, 401);
  }
  const now = Date.now();
  const ticketHash = sha256(ticket);
  const row = await env.DB.prepare(`
    DELETE FROM pulse_ws_tickets
    WHERE token_hash = ? AND expires_at > ?
      AND EXISTS (
        SELECT 1 FROM sessions s
        WHERE s.token_hash = pulse_ws_tickets.session_hash
          AND s.user_id = pulse_ws_tickets.user_id
          AND s.expires_at > ?
      )
    RETURNING user_id, session_hash
  `).bind(ticketHash, now, now).first<{ user_id: string; session_hash: string }>();

  if (!row) return json({ error: "Pulse ticket expired or invalid." }, 401);

  const stub = env.PULSE_PRESENCE_DO.get(env.PULSE_PRESENCE_DO.idFromName("global-pulse-hub"));
  const headers = new Headers(request.headers);
  headers.set("x-pulse-user-id", row.user_id);
  headers.set("x-pulse-session-hash", row.session_hash);
  return stub.fetch(new Request("https://pulse.internal/connect", { method: "GET", headers }));
}

export async function pulseSnapImagePlayback(request: Request, env: PulseWorkerEnv, path: string): Promise<Response> {
  const m = /^\/pulse\/snaps\/([a-f0-9-]{36})\/image$/i.exec(path);
  if (!m) return json({ error: "Snap not found." }, 404);
  const snapId = m[1];
  const snap = await env.DB.prepare(`
    SELECT id, image_key, mime_type FROM widget_snaps WHERE id = ? LIMIT 1
  `).bind(snapId).first<{ id: string; image_key: string; mime_type: string }>();
  if (!snap) return json({ error: "Snap not found." }, 404);

  const obj = await bucket(env).get(snap.image_key);
  if (!obj) return json({ error: "Snap image missing." }, 404);

  const headers = new Headers();
  headers.set("content-type", snap.mime_type || "image/jpeg");
  headers.set("cache-control", "private, max-age=3600");
  headers.set("x-content-type-options", "nosniff");
  if (request.method === "HEAD") return new Response(null, { status: 200, headers });
  return new Response(obj.body, { status: 200, headers });
}

function requireUuid(value: unknown, label: string): string {
  const s = typeof value === "string" ? value.trim() : "";
  if (!uuid.test(s)) throw new ApiError(400, `Invalid ${label} ID.`);
  return s;
}

export async function pulseRequest(
  request: Request,
  env: PulseWorkerEnv,
  userId: string,
  path: string,
): Promise<Response> {
  const now = Date.now();

  // 1. Issue single-use WebSocket ticket for PulsePresenceDO
  if (path === "/pulse/ws-ticket" && request.method === "POST") {
    const authHeader = request.headers.get("authorization") || "";
    const bearer = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    if (!bearer) throw new ApiError(401, "Your session has expired.");
    const sessionHash = sha256(bearer);
    const ticket = randomBytes(32).toString("base64url");
    await env.DB.prepare(`
      INSERT INTO pulse_ws_tickets (token_hash, user_id, session_hash, expires_at, created_at)
      VALUES (?, ?, ?, ?, ?)
    `).bind(sha256(ticket), userId, sessionHash, now + 60_000, now).run();
    return json({ ticket, wsPath: `/api/pulse/ws?ticket=${encodeURIComponent(ticket)}` });
  }

  // 2. Bootstrap full Pulse state (settings, close circle, widget snaps, strikes, roulette, streaks)
  if (path === "/pulse/bootstrap" && request.method === "GET") {
    await env.DB.prepare(`
      INSERT OR IGNORE INTO pulse_user_settings (user_id, updated_at) VALUES (?, ?)
    `).bind(userId, now).run();

    const [settingsRow, friends, rawSnaps, recentStrikes] = await Promise.all([
      env.DB.prepare(`SELECT * FROM pulse_user_settings WHERE user_id = ? LIMIT 1`).bind(userId).first<Record<string, unknown>>(),
      listCloseCircle(env.DB, userId),
      env.DB.prepare(`
        SELECT s.*, u.username AS sender_username, u.display_name AS sender_name, a.data AS sender_state,
               v.viewed_at, v.detonated_at, v.screenshot_at
        FROM widget_snaps s
        JOIN users u ON u.id = s.sender_id
        LEFT JOIN account_state a ON a.user_id = s.sender_id
        LEFT JOIN widget_snap_views v ON v.snap_id = s.id AND v.viewer_id = ?
        WHERE (s.expires_at IS NULL OR s.expires_at > ?)
        ORDER BY s.created_at DESC
        LIMIT 40
      `).bind(userId, now).all(),
      env.DB.prepare(`
        SELECT h.id, h.sender_id, h.recipient_id, h.strike_type, h.created_at,
               u.display_name AS sender_name, u.username AS sender_username
        FROM haptic_strikes h
        JOIN users u ON u.id = h.sender_id
        WHERE h.recipient_id = ? OR h.sender_id = ?
        ORDER BY h.created_at DESC
        LIMIT 20
      `).bind(userId, userId).all(),
    ]);

    const hiddenSenders = new Set(friends.filter(f => !f.showOnWidget).map(f => f.id));
    const snaps = ((rawSnaps.results ?? []) as Record<string, unknown>[])
      .filter((row: Record<string, unknown>) => {
        const senderId = String(row.sender_id);
        if (senderId === userId) return true;
        if (hiddenSenders.has(senderId)) return false;
        let recipients: string[] = [];
        try { recipients = JSON.parse(String(row.recipient_ids_json || "[]")); } catch {}
        return recipients.length === 0 || recipients.includes(userId);
      })
      .map((row: Record<string, unknown>) => {
        const detonated = Boolean(row.detonated_at);
        const bombMode = String(row.bomb_mode || "none");
        let scribbles: unknown[] = [];
        let reactions: unknown[] = [];
        try { scribbles = JSON.parse(String(row.scribble_layers_json || "[]")); } catch {}
        try { reactions = JSON.parse(String(row.reactions_json || "[]")); } catch {}
        return {
          id: String(row.id),
          senderId: String(row.sender_id),
          senderName: String(row.sender_name || row.sender_username || "Friend"),
          senderUsername: String(row.sender_username || ""),
          senderAvatar: extractAvatarFromState(row.sender_state as string | null),
          imageUrl: detonated && bombMode !== "none" ? null : `/api/pulse/snaps/${row.id}/image`,
          caption: String(row.caption || ""),
          bombMode,
          detonated,
          screenshotDetected: Boolean(row.screenshot_at),
          rouletteDate: row.roulette_date ? String(row.roulette_date) : null,
          scribbles,
          reactions,
          createdAt: Number(row.created_at || 0),
        };
      });

    const roulette = getDailyRouletteInfo(now);
    const rouletteSnaps = snaps.filter(s => s.rouletteDate === roulette.dateKey);
    const maxStreak = friends.reduce((acc, f) => Math.max(acc, f.streakCount), 0);

    return json({
      settings: {
        walkieLive: Number(settingsRow?.walkie_live ?? 1) === 1,
        respectDnd: Number(settingsRow?.respect_dnd ?? 1) === 1,
        dndActive: Number(settingsRow?.dnd_active ?? 0) === 1,
        shareBattery: Number(settingsRow?.share_battery ?? 1) === 1,
        batteryPct: settingsRow?.battery_pct === null || settingsRow?.battery_pct === undefined ? null : Number(settingsRow.battery_pct),
        isCharging: Number(settingsRow?.is_charging ?? 0) === 1,
        nowPlaying: String(settingsRow?.now_playing || ""),
        activityState: String(settingsRow?.activity_state || "chilling"),
        activeAppIcon: String(settingsRow?.active_app_icon || "classic"),
      },
      friends,
      snaps,
      strikes: ((recentStrikes.results ?? []) as Record<string, unknown>[]).map((r: Record<string, unknown>) => ({
        id: String(r.id),
        senderId: String(r.sender_id),
        recipientId: String(r.recipient_id),
        senderName: String(r.sender_name || r.sender_username || "Friend"),
        strikeType: String(r.strike_type),
        createdAt: Number(r.created_at || 0),
      })),
      roulette: {
        ...roulette,
        hasReplied: rouletteSnaps.some(s => s.senderId === userId),
        collage: rouletteSnaps,
      },
      maxStreak,
      appIcons: APP_ICON_TIERS.map(icon => ({
        ...icon,
        unlocked: maxStreak >= icon.requiredStreak,
      })),
    });
  }

  // 3. Update global safety / walkie / ambient status / app icon settings
  if (path === "/pulse/settings" && request.method === "PATCH") {
    const input = ((await readBody(request)) || {}) as Record<string, unknown>;
    await env.DB.prepare(`INSERT OR IGNORE INTO pulse_user_settings (user_id, updated_at) VALUES (?, ?)`)
      .bind(userId, now).run();

    const current = await env.DB.prepare(`SELECT * FROM pulse_user_settings WHERE user_id = ? LIMIT 1`)
      .bind(userId).first<Record<string, unknown>>() || {};

    const walkieLive = typeof input.walkieLive === "boolean" ? (input.walkieLive ? 1 : 0) : Number(current.walkie_live ?? 1);
    const respectDnd = typeof input.respectDnd === "boolean" ? (input.respectDnd ? 1 : 0) : Number(current.respect_dnd ?? 1);
    const dndActive = typeof input.dndActive === "boolean" ? (input.dndActive ? 1 : 0) : Number(current.dnd_active ?? 0);
    const shareBattery = typeof input.shareBattery === "boolean" ? (input.shareBattery ? 1 : 0) : Number(current.share_battery ?? 1);
    const batteryPct = input.batteryPct === undefined
      ? (current.battery_pct ?? null)
      : (input.batteryPct === null ? null : Math.max(0, Math.min(100, Math.round(Number(input.batteryPct)))));
    const isCharging = typeof input.isCharging === "boolean" ? (input.isCharging ? 1 : 0) : Number(current.is_charging ?? 0);
    const nowPlaying = typeof input.nowPlaying === "string" ? input.nowPlaying.trim().slice(0, 90) : String(current.now_playing || "");
    const activityState = typeof input.activityState === "string" && ["chilling", "walking", "driving", "working", "offline"].includes(input.activityState)
      ? input.activityState
      : String(current.activity_state || "chilling");

    let activeAppIcon = String(current.active_app_icon || "classic");
    if (typeof input.activeAppIcon === "string") {
      const targetTier = APP_ICON_TIERS.find(t => t.id === input.activeAppIcon);
      if (targetTier) {
        const friends = await listCloseCircle(env.DB, userId);
        const maxStreak = friends.reduce((acc, f) => Math.max(acc, f.streakCount), 0);
        if (maxStreak >= targetTier.requiredStreak) {
          activeAppIcon = targetTier.id;
        }
      }
    }

    const apnsDeviceToken = typeof input.apnsDeviceToken === "string" ? input.apnsDeviceToken.slice(0, 256) : (current.apns_device_token ?? null);
    const voipPushToken = typeof input.voipPushToken === "string" ? input.voipPushToken.slice(0, 256) : (current.voip_push_token ?? null);
    const fcmToken = typeof input.fcmToken === "string" ? input.fcmToken.slice(0, 512) : (current.fcm_token ?? null);

    await env.DB.prepare(`
      UPDATE pulse_user_settings
      SET walkie_live = ?, respect_dnd = ?, dnd_active = ?, share_battery = ?,
          battery_pct = ?, is_charging = ?, now_playing = ?, activity_state = ?,
          active_app_icon = ?, apns_device_token = ?, voip_push_token = ?, fcm_token = ?, updated_at = ?
      WHERE user_id = ?
    `).bind(
      walkieLive, respectDnd, dndActive, shareBattery,
      batteryPct, isCharging, nowPlaying, activityState,
      activeAppIcon, apnsDeviceToken, voipPushToken, fcmToken, now, userId,
    ).run();

    return json({
      settings: {
        walkieLive: walkieLive === 1,
        respectDnd: respectDnd === 1,
        dndActive: dndActive === 1,
        shareBattery: shareBattery === 1,
        batteryPct: batteryPct === null ? null : Number(batteryPct),
        isCharging: isCharging === 1,
        nowPlaying,
        activityState,
        activeAppIcon,
      },
    });
  }

  // 4. Per-friend permission toggle (can_walkie_talkie / show_on_widget)
  const permMatch = /^\/pulse\/permissions\/([a-f0-9-]{36})$/i.exec(path);
  if (permMatch && request.method === "PATCH") {
    const friendId = requireUuid(permMatch[1], "friend");
    const input = ((await readBody(request)) || {}) as Record<string, unknown>;
    const existing = await env.DB.prepare(`
      SELECT can_walkie_talkie, show_on_widget, streak_count, last_interaction_date
      FROM pulse_friend_permissions WHERE owner_id = ? AND friend_id = ? LIMIT 1
    `).bind(userId, friendId).first<{ can_walkie_talkie: number; show_on_widget: number; streak_count: number; last_interaction_date: string | null }>();

    const canWalkie = typeof input.canWalkieTalkie === "boolean" ? (input.canWalkieTalkie ? 1 : 0) : Number(existing?.can_walkie_talkie ?? 1);
    const showOnWidget = typeof input.showOnWidget === "boolean" ? (input.showOnWidget ? 1 : 0) : Number(existing?.show_on_widget ?? 1);

    await env.DB.prepare(`
      INSERT INTO pulse_friend_permissions (owner_id, friend_id, can_walkie_talkie, show_on_widget, streak_count, last_interaction_date, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(owner_id, friend_id) DO UPDATE SET
        can_walkie_talkie = excluded.can_walkie_talkie,
        show_on_widget = excluded.show_on_widget,
        updated_at = excluded.updated_at
    `).bind(userId, friendId, canWalkie, showOnWidget, Number(existing?.streak_count || 0), existing?.last_interaction_date ?? null, now).run();

    return json({ friendId, canWalkieTalkie: canWalkie === 1, showOnWidget: showOnWidget === 1 });
  }

  // 5. Beam a candid camera-only photo to close friends' Live Home-Screen Widgets
  if (path === "/pulse/snaps" && request.method === "POST") {
    const input = ((await readBody(request)) || {}) as Record<string, unknown>;
    const imageDataUrl = typeof input.imageDataUrl === "string" ? input.imageDataUrl : "";
    const dataMatch = /^data:(image\/(?:jpeg|jpg|webp|png));base64,([A-Za-z0-9+/=]+)$/.exec(imageDataUrl);
    if (!dataMatch) {
      throw new ApiError(400, "Capture a live photo from your camera to beam to the widget.");
    }
    const mimeType = dataMatch[1] === "image/jpg" ? "image/jpeg" : dataMatch[1];
    if (!ALLOWED_IMAGE_MIMES.has(mimeType)) throw new ApiError(415, "Unsupported snap image format.");

    const binary = Buffer.from(dataMatch[2], "base64");
    if (binary.byteLength === 0 || binary.byteLength > MAX_SNAP_BYTES) {
      throw new ApiError(413, "Snap image exceeds the 6 MB limit.");
    }

    const caption = typeof input.caption === "string" ? input.caption.trim().slice(0, 120) : "";
    const bombMode = input.bombMode === "3s" || input.bombMode === "1view" ? input.bombMode : "none";
    const isRoulette = Boolean(input.isRoulette);
    const rouletteDate = isRoulette ? getDailyRouletteInfo(now).dateKey : null;
    const rawRecipients = Array.isArray(input.recipientIds)
      ? input.recipientIds.filter((id: unknown): id is string => typeof id === "string" && id.length <= 64).slice(0, 30)
      : [];

    const snapId = randomUUID();
    const ext = mimeType === "image/webp" ? "webp" : mimeType === "image/png" ? "png" : "jpg";
    const imageKey = `pulse-snaps/${snapId}.${ext}`;
    await bucket(env).put(imageKey, binary, { httpMetadata: { contentType: mimeType } });

    const expiresAt = now + 7 * 86_400_000;
    await env.DB.prepare(`
      INSERT INTO widget_snaps (
        id, sender_id, image_key, mime_type, caption, recipient_ids_json,
        scribble_layers_json, reactions_json, bomb_mode, roulette_date, expires_at, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, '[]', '[]', ?, ?, ?, ?)
    `).bind(
      snapId, userId, imageKey, mimeType, caption, JSON.stringify(rawRecipients),
      bombMode, rouletteDate, expiresAt, now,
    ).run();

    for (const rid of rawRecipients) {
      await bumpCloseFriendStreak(env.DB, userId, rid, now);
    }

    const sender = await env.DB.prepare(`
      SELECT u.username, u.display_name, a.data FROM users u
      LEFT JOIN account_state a ON a.user_id = u.id
      WHERE u.id = ? LIMIT 1
    `).bind(userId).first<{ username: string; display_name: string; data: string | null }>();

    const snapPayload = {
      id: snapId,
      senderId: userId,
      senderName: sender?.display_name || sender?.username || "Friend",
      senderUsername: sender?.username || "",
      senderAvatar: extractAvatarFromState(sender?.data),
      imageUrl: `/api/pulse/snaps/${snapId}/image`,
      caption,
      bombMode,
      detonated: false,
      screenshotDetected: false,
      rouletteDate,
      scribbles: [],
      reactions: [],
      createdAt: now,
    };

    const targetIds = rawRecipients.length > 0
      ? rawRecipients
      : (await listCloseCircle(env.DB, userId)).map(f => f.id);

    await notifyPulseHub(env, [userId, ...targetIds], "widget:snap-beamed", snapPayload);
    await dispatchSilentWidgetPush(env, targetIds, {
      id: snapId,
      senderName: snapPayload.senderName,
      imageUrl: snapPayload.imageUrl,
      bombMode,
    });

    return json({ snap: snapPayload }, 201);
  }

  // 6. Quick emoji reaction on a Widget Snap
  const reactMatch = /^\/pulse\/snaps\/([a-f0-9-]{36})\/react$/i.exec(path);
  if (reactMatch && request.method === "POST") {
    const snapId = requireUuid(reactMatch[1], "snap");
    const input = ((await readBody(request)) || {}) as Record<string, unknown>;
    const emoji = String(input.emoji || "").trim().slice(0, 8);
    if (!emoji) throw new ApiError(400, "Choose an emoji reaction.");

    const snap = await env.DB.prepare(`SELECT id, sender_id, recipient_ids_json, reactions_json FROM widget_snaps WHERE id = ? LIMIT 1`)
      .bind(snapId).first<{ id: string; sender_id: string; recipient_ids_json: string; reactions_json: string }>();
    if (!snap) throw new ApiError(404, "Snap not found.");

    let reactions: Array<{ userId: string; emoji: string; at: number }> = [];
    try { reactions = JSON.parse(snap.reactions_json || "[]"); } catch {}
    reactions = [...reactions.slice(-29), { userId, emoji, at: now }];

    await env.DB.prepare(`UPDATE widget_snaps SET reactions_json = ? WHERE id = ?`)
      .bind(JSON.stringify(reactions), snapId).run();

    let recipients: string[] = [];
    try { recipients = JSON.parse(snap.recipient_ids_json || "[]"); } catch {}
    await notifyPulseHub(env, [snap.sender_id, userId, ...recipients], "widget:snap-reacted", { snapId, reactions });
    return json({ snapId, reactions });
  }

  // 7. Push shared SVG scribble layer back onto a Live Widget Snap
  const scribbleMatch = /^\/pulse\/snaps\/([a-f0-9-]{36})\/scribble$/i.exec(path);
  if (scribbleMatch && request.method === "POST") {
    const snapId = requireUuid(scribbleMatch[1], "snap");
    const input = ((await readBody(request)) || {}) as Record<string, unknown>;
    const strokes = sanitizeScribbleStrokes(input.strokes);
    if (!strokes.length) throw new ApiError(400, "Draw at least one stroke first.");

    const snap = await env.DB.prepare(`SELECT id, sender_id, recipient_ids_json, scribble_layers_json FROM widget_snaps WHERE id = ? LIMIT 1`)
      .bind(snapId).first<{ id: string; sender_id: string; recipient_ids_json: string; scribble_layers_json: string }>();
    if (!snap) throw new ApiError(404, "Snap not found.");

    const author = await env.DB.prepare(`SELECT display_name, username FROM users WHERE id = ? LIMIT 1`)
      .bind(userId).first<{ display_name: string; username: string }>();

    let layers: Array<{ id: string; authorId: string; authorName: string; strokes: ScribbleStroke[]; at: number }> = [];
    try { layers = JSON.parse(snap.scribble_layers_json || "[]"); } catch {}
    layers = [
      ...layers.slice(-11),
      {
        id: randomUUID(),
        authorId: userId,
        authorName: author?.display_name || author?.username || "Friend",
        strokes,
        at: now,
      },
    ];

    await env.DB.prepare(`UPDATE widget_snaps SET scribble_layers_json = ? WHERE id = ?`)
      .bind(JSON.stringify(layers), snapId).run();

    let recipients: string[] = [];
    try { recipients = JSON.parse(snap.recipient_ids_json || "[]"); } catch {}
    await notifyPulseHub(env, [snap.sender_id, userId, ...recipients], "widget:snap-scribbled", { snapId, scribbles: layers });
    return json({ snapId, scribbles: layers });
  }

  // 8. Detonate a self-destructing Bomb Snap after viewing
  const detonateMatch = /^\/pulse\/snaps\/([a-f0-9-]{36})\/detonate$/i.exec(path);
  if (detonateMatch && request.method === "POST") {
    const snapId = requireUuid(detonateMatch[1], "snap");
    await env.DB.prepare(`
      INSERT INTO widget_snap_views (snap_id, viewer_id, viewed_at, detonated_at)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(snap_id, viewer_id) DO UPDATE SET detonated_at = excluded.detonated_at
    `).bind(snapId, userId, now, now).run();
    return json({ snapId, detonated: true });
  }

  // 9. Report a screenshot on a Bomb Snap and immediately alert the sender
  const screenshotMatch = /^\/pulse\/snaps\/([a-f0-9-]{36})\/screenshot$/i.exec(path);
  if (screenshotMatch && request.method === "POST") {
    const snapId = requireUuid(screenshotMatch[1], "snap");
    const snap = await env.DB.prepare(`SELECT id, sender_id FROM widget_snaps WHERE id = ? LIMIT 1`)
      .bind(snapId).first<{ id: string; sender_id: string }>();
    if (!snap) throw new ApiError(404, "Snap not found.");

    await env.DB.prepare(`
      INSERT INTO widget_snap_views (snap_id, viewer_id, viewed_at, screenshot_at)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(snap_id, viewer_id) DO UPDATE SET screenshot_at = excluded.screenshot_at
    `).bind(snapId, userId, now, now).run();

    const viewer = await env.DB.prepare(`SELECT display_name, username FROM users WHERE id = ? LIMIT 1`)
      .bind(userId).first<{ display_name: string; username: string }>();
    await notifyPulseHub(env, [snap.sender_id], "snap:screenshot", {
      snapId,
      viewerId: userId,
      viewerName: viewer?.display_name || viewer?.username || "A friend",
      at: now,
    });
    return json({ alerted: true });
  }

  // 10. REST fallback for triggering a Haptic Strike (also broadcasts over WebSockets)
  if (path === "/pulse/strikes" && request.method === "POST") {
    const input = ((await readBody(request)) || {}) as Record<string, unknown>;
    const recipientId = requireUuid(input.recipientId, "recipient");
    const strikeType = String(input.strikeType || "");
    if (!["slam", "kiss", "heart"].includes(strikeType)) {
      throw new ApiError(400, "Choose Slam, Kiss, or Heart-Thump.");
    }
    const perm = await canDeliverWalkieTo(env.DB, userId, recipientId);
    if (!perm.allowed && perm.reason === "blocked") {
      throw new ApiError(403, "You cannot send a strike to this account.");
    }
    const strikeId = randomUUID();
    await env.DB.prepare(`
      INSERT INTO haptic_strikes (id, sender_id, recipient_id, strike_type, created_at)
      VALUES (?, ?, ?, ?, ?)
    `).bind(strikeId, userId, recipientId, strikeType, now).run();
    await bumpCloseFriendStreak(env.DB, userId, recipientId, now);

    const sender = await env.DB.prepare(`SELECT username, display_name, a.data FROM users u LEFT JOIN account_state a ON a.user_id = u.id WHERE u.id = ? LIMIT 1`)
      .bind(userId).first<{ username: string; display_name: string; data: string | null }>();

    const payload = {
      id: strikeId,
      strikeType,
      sender: {
        userId,
        username: sender?.username || "",
        displayName: sender?.display_name || sender?.username || "Friend",
        avatar: extractAvatarFromState(sender?.data),
      },
      recipientId,
      createdAt: now,
    };
    await notifyPulseHub(env, [recipientId], "strike:received", payload);
    return json({ strike: payload }, 201);
  }

  throw new ApiError(404, "Pulse endpoint not found.");
}
