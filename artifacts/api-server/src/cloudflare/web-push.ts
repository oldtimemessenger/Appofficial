import {
  createCipheriv,
  createECDH,
  createHmac,
  createPrivateKey,
  randomBytes,
  randomUUID,
  sign,
} from "node:crypto";
import { ApiError, body, json, type Database } from "./runtime";

export interface WebPushEnv {
  DB: Database;
  WEB_PUSH_PUBLIC_KEY?: string;
  WEB_PUSH_PRIVATE_JWK?: string;
  WEB_PUSH_SUBJECT?: string;
}

interface PushSubscriptionInput {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

interface StoredPushSubscription extends PushSubscriptionInput {
  id: string;
  user_id: string;
}

const ALLOWED_PUSH_HOSTS = new Set([
  "fcm.googleapis.com",
  "web.push.apple.com",
  "updates.push.services.mozilla.com",
  "push.services.mozilla.com",
]);
const MAX_SUBSCRIPTIONS_PER_USER = 8;
const MAX_CALL_PUSH_TTL_SECONDS = 45;

function base64UrlEncode(value: Uint8Array | Buffer): string {
  return Buffer.from(value).toString("base64url");
}

function base64UrlDecode(value: string): Buffer {
  return Buffer.from(value, "base64url");
}

function allowedEndpoint(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 2048) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password &&
      ALLOWED_PUSH_HOSTS.has(url.hostname);
  } catch {
    return false;
  }
}

function validKeyMaterial(value: unknown): value is PushSubscriptionInput {
  if (!value || typeof value !== "object") return false;
  const subscription = value as Partial<PushSubscriptionInput>;
  if (!allowedEndpoint(subscription.endpoint) || !subscription.keys ||
      typeof subscription.keys.p256dh !== "string" || typeof subscription.keys.auth !== "string") {
    return false;
  }
  try {
    return base64UrlDecode(subscription.keys.p256dh).length === 65 &&
      base64UrlDecode(subscription.keys.auth).length === 16;
  } catch {
    return false;
  }
}

function sameOriginRequest(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return request.headers.get("sec-fetch-site") !== "cross-site";
  try {
    return new URL(origin).origin === new URL(request.url).origin &&
      request.headers.get("sec-fetch-site") !== "cross-site";
  } catch {
    return false;
  }
}

export async function webPushRequest(
  request: Request,
  env: WebPushEnv,
  userId: string,
  path: string,
): Promise<Response> {
  if (path === "/push/public-key" && request.method === "GET") {
    const enabled = Boolean(env.WEB_PUSH_PUBLIC_KEY && env.WEB_PUSH_PRIVATE_JWK);
    return json({ enabled, publicKey: enabled ? env.WEB_PUSH_PUBLIC_KEY : null });
  }
  if (path !== "/push/subscription" || !["POST", "DELETE"].includes(request.method)) {
    return json({ error: "Push notification route not found." }, 404);
  }
  if (!sameOriginRequest(request)) return json({ error: "This request must come from Oldtime." }, 403);

  if (request.method === "POST") {
    if (!env.WEB_PUSH_PUBLIC_KEY || !env.WEB_PUSH_PRIVATE_JWK) {
      return json({ error: "Incoming call alerts are not configured yet." }, 503);
    }
    const value = await body(request, 8192);
    if (!validKeyMaterial(value)) return json({ error: "This device subscription is invalid." }, 400);
    const existing = await env.DB.prepare(
      "SELECT user_id FROM web_push_subscriptions WHERE endpoint=?",
    ).bind(value.endpoint).first<{ user_id: string }>();
    if (existing && existing.user_id !== userId) {
      return json({ error: "This browser subscription is already linked to another account." }, 409);
    }
    const now = Date.now();
    await env.DB.prepare(
      `INSERT INTO web_push_subscriptions(id,user_id,endpoint,p256dh,auth,created_at,updated_at)
       VALUES(?,?,?,?,?,?,?)
       ON CONFLICT(endpoint) DO UPDATE SET p256dh=excluded.p256dh,auth=excluded.auth,updated_at=excluded.updated_at
       WHERE web_push_subscriptions.user_id=excluded.user_id`,
    ).bind(randomUUID(), userId, value.endpoint, value.keys.p256dh, value.keys.auth, now, now).run();
    await env.DB.prepare(
      `DELETE FROM web_push_subscriptions
       WHERE user_id=? AND endpoint NOT IN (
         SELECT endpoint FROM web_push_subscriptions WHERE user_id=?
         ORDER BY updated_at DESC LIMIT ?
       )`,
    ).bind(userId, userId, MAX_SUBSCRIPTIONS_PER_USER).run();
    return json({ ok: true });
  }

  const value = await body(request, 4096);
  const endpoint = value && typeof value === "object"
    ? (value as { endpoint?: unknown }).endpoint
    : null;
  if (!allowedEndpoint(endpoint)) return json({ error: "This device subscription is invalid." }, 400);
  await env.DB.prepare(
    "DELETE FROM web_push_subscriptions WHERE user_id=? AND endpoint=?",
  ).bind(userId, endpoint).run();
  return json({ ok: true });
}

function hkdfExpand(prk: Buffer, info: Buffer, length: number): Buffer {
  let previous = Buffer.alloc(0);
  const chunks: Buffer[] = [];
  for (let counter = 1; Buffer.concat(chunks).length < length; counter++) {
    previous = createHmac("sha256", prk)
      .update(previous)
      .update(info)
      .update(Buffer.from([counter]))
      .digest();
    chunks.push(previous);
  }
  return Buffer.concat(chunks).subarray(0, length);
}

function encryptPushPayload(subscription: PushSubscriptionInput, payload: Uint8Array): Buffer {
  const clientPublicKey = base64UrlDecode(subscription.keys.p256dh);
  const authSecret = base64UrlDecode(subscription.keys.auth);
  const serverEcdh = createECDH("prime256v1");
  serverEcdh.generateKeys();
  const serverPublicKey = serverEcdh.getPublicKey();
  const sharedSecret = serverEcdh.computeSecret(clientPublicKey);

  const authPrk = createHmac("sha256", authSecret).update(sharedSecret).digest();
  const keyInfo = Buffer.concat([
    Buffer.from("WebPush: info\0"),
    clientPublicKey,
    serverPublicKey,
  ]);
  const inputKeyMaterial = hkdfExpand(authPrk, keyInfo, 32);
  const salt = randomBytes(16);
  const contentPrk = createHmac("sha256", salt).update(inputKeyMaterial).digest();
  const contentKey = hkdfExpand(contentPrk, Buffer.from("Content-Encoding: aes128gcm\0"), 16);
  const nonce = hkdfExpand(contentPrk, Buffer.from("Content-Encoding: nonce\0"), 12);
  const plaintext = Buffer.concat([Buffer.from(payload), Buffer.from([2])]);
  const cipher = createCipheriv("aes-128-gcm", contentKey, nonce);
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final(), cipher.getAuthTag()]);

  const recordSize = Buffer.alloc(4);
  recordSize.writeUInt32BE(4096);
  return Buffer.concat([salt, recordSize, Buffer.from([serverPublicKey.length]), serverPublicKey, encrypted]);
}

function createVapidAuthorization(endpoint: string, env: WebPushEnv): string {
  let jwk: JsonWebKey;
  try {
    jwk = JSON.parse(env.WEB_PUSH_PRIVATE_JWK || "") as JsonWebKey;
  } catch {
    throw new ApiError(503, "Incoming call alerts are not configured yet.");
  }
  if (jwk.kty !== "EC" || jwk.crv !== "P-256" || !jwk.d || !jwk.x || !jwk.y ||
      !env.WEB_PUSH_PUBLIC_KEY) {
    throw new ApiError(503, "Incoming call alerts are not configured yet.");
  }
  const publicKeyFromJwk = base64UrlEncode(Buffer.concat([
    Buffer.from([4]),
    base64UrlDecode(jwk.x),
    base64UrlDecode(jwk.y),
  ]));
  if (publicKeyFromJwk !== env.WEB_PUSH_PUBLIC_KEY) {
    throw new ApiError(503, "Incoming call alerts are not configured yet.");
  }
  const audience = new URL(endpoint).origin;
  const header = base64UrlEncode(Buffer.from(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const payload = base64UrlEncode(Buffer.from(JSON.stringify({
    aud: audience,
    exp: Math.floor(Date.now() / 1000) + 12 * 60 * 60,
    sub: env.WEB_PUSH_SUBJECT || "https://heyoldtime.com",
  })));
  const unsigned = `${header}.${payload}`;
  const key = createPrivateKey({ key: jwk, format: "jwk" });
  const signature = sign("sha256", Buffer.from(unsigned), {
    key,
    dsaEncoding: "ieee-p1363",
  });
  return `vapid t=${unsigned}.${base64UrlEncode(signature)}, k=${env.WEB_PUSH_PUBLIC_KEY}`;
}

export async function sendIncomingCallPush(
  env: WebPushEnv,
  recipientId: string,
  callId: string,
): Promise<void> {
  if (!env.WEB_PUSH_PUBLIC_KEY || !env.WEB_PUSH_PRIVATE_JWK) return;
  const subscriptions = await env.DB.prepare(
    "SELECT id,user_id,endpoint,p256dh,auth FROM web_push_subscriptions WHERE user_id=?",
  ).bind(recipientId).all<StoredPushSubscription>();
  const payload = Buffer.from(JSON.stringify({
    type: "oldtime-incoming-call",
    callId,
    title: "Incoming Oldtime call",
    body: "Tap to open Oldtime and answer.",
  }));

  await Promise.allSettled((subscriptions.results || []).map(async subscription => {
    if (!allowedEndpoint(subscription.endpoint)) return;
    let response: Response;
    try {
      response = await fetch(subscription.endpoint, {
        method: "POST",
        headers: {
          Authorization: createVapidAuthorization(subscription.endpoint, env),
          "Content-Encoding": "aes128gcm",
          "Content-Type": "application/octet-stream",
          "TTL": String(MAX_CALL_PUSH_TTL_SECONDS),
          "Urgency": "high",
        },
        body: encryptPushPayload(subscription, payload),
        signal: AbortSignal.timeout(3000),
      });
    } catch {
      return;
    }
    if (response.status === 404 || response.status === 410) {
      await env.DB.prepare(
        "DELETE FROM web_push_subscriptions WHERE id=? AND user_id=?",
      ).bind(subscription.id, recipientId).run();
    }
  }));
}
