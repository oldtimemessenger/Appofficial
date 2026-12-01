import { randomUUID } from "node:crypto";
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

async function isVapidConfigured(env: WebPushEnv): Promise<boolean> {
  if (!env.WEB_PUSH_PUBLIC_KEY || !env.WEB_PUSH_PRIVATE_JWK) return false;
  try {
    await createVapidAuthorization("https://fcm.googleapis.com", env);
    return true;
  } catch {
    return false;
  }
}

function base64UrlEncode(value: Uint8Array): string {
  let binary = "";
  for (const byte of value) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlDecode(value: string): Uint8Array {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "="));
  return Uint8Array.from(binary, character => character.charCodeAt(0));
}

function concatBytes(...parts: Uint8Array[]): Uint8Array {
  const result = new Uint8Array(parts.reduce((size, part) => size + part.byteLength, 0));
  let offset = 0;
  for (const part of parts) {
    result.set(part, offset);
    offset += part.byteLength;
  }
  return result;
}

function asArrayBuffer(value: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(value.byteLength);
  copy.set(value);
  return copy.buffer;
}

async function hmacSha256(keyBytes: Uint8Array, data: Uint8Array): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    "raw", asArrayBuffer(keyBytes), { name: "HMAC", hash: "SHA-256" }, false, ["sign"],
  );
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, asArrayBuffer(data)));
}

async function hkdfExpand(prk: Uint8Array, info: Uint8Array, length: number): Promise<Uint8Array> {
  let previous: Uint8Array = new Uint8Array(0);
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (let counter = 1; total < length; counter++) {
    previous = await hmacSha256(prk, concatBytes(previous, info, new Uint8Array([counter])));
    chunks.push(previous);
    total += previous.byteLength;
  }
  return concatBytes(...chunks).slice(0, length);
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
    const enabled = await isVapidConfigured(env);
    return json({ enabled, publicKey: enabled ? env.WEB_PUSH_PUBLIC_KEY : null });
  }
  if (path !== "/push/subscription" || !["POST", "DELETE"].includes(request.method)) {
    return json({ error: "Push notification route not found." }, 404);
  }
  if (!sameOriginRequest(request)) return json({ error: "This request must come from Oldtime." }, 403);

  if (request.method === "POST") {
    if (!await isVapidConfigured(env)) {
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

export async function encryptPushPayload(
  subscription: PushSubscriptionInput,
  payload: Uint8Array,
): Promise<Uint8Array> {
  const clientPublicKey = base64UrlDecode(subscription.keys.p256dh);
  const authSecret = base64UrlDecode(subscription.keys.auth);
  const clientKey = await crypto.subtle.importKey(
    "raw", asArrayBuffer(clientPublicKey), { name: "ECDH", namedCurve: "P-256" }, false, [],
  );
  const serverKeys = await crypto.subtle.generateKey(
    { name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"],
  );
  const serverPublicKey = new Uint8Array(await crypto.subtle.exportKey("raw", serverKeys.publicKey));
  const sharedSecret = new Uint8Array(await crypto.subtle.deriveBits(
    { name: "ECDH", public: clientKey }, serverKeys.privateKey, 256,
  ));

  const authPrk = await hmacSha256(authSecret, sharedSecret);
  const keyInfo = concatBytes(
    new TextEncoder().encode("WebPush: info\0"),
    clientPublicKey,
    serverPublicKey,
  );
  const inputKeyMaterial = await hkdfExpand(authPrk, keyInfo, 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const contentPrk = await hmacSha256(salt, inputKeyMaterial);
  const contentKey = await hkdfExpand(contentPrk, new TextEncoder().encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdfExpand(contentPrk, new TextEncoder().encode("Content-Encoding: nonce\0"), 12);
  const key = await crypto.subtle.importKey("raw", asArrayBuffer(contentKey), { name: "AES-GCM" }, false, ["encrypt"]);
  const plaintext = concatBytes(payload, new Uint8Array([2]));
  const encrypted = new Uint8Array(await crypto.subtle.encrypt(
    { name: "AES-GCM", iv: asArrayBuffer(nonce), tagLength: 128 }, key, asArrayBuffer(plaintext),
  ));

  const recordSize = new Uint8Array(4);
  new DataView(recordSize.buffer).setUint32(0, 4096, false);
  return concatBytes(salt, recordSize, new Uint8Array([serverPublicKey.length]), serverPublicKey, encrypted);
}

export async function createVapidAuthorization(endpoint: string, env: WebPushEnv): Promise<string> {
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
  const publicKeyFromJwk = base64UrlEncode(concatBytes(
    new Uint8Array([4]),
    base64UrlDecode(jwk.x),
    base64UrlDecode(jwk.y),
  ));
  if (publicKeyFromJwk !== env.WEB_PUSH_PUBLIC_KEY) {
    throw new ApiError(503, "Incoming call alerts are not configured yet.");
  }
  const audience = new URL(endpoint).origin;
  const encoder = new TextEncoder();
  const header = base64UrlEncode(encoder.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const payload = base64UrlEncode(encoder.encode(JSON.stringify({
    aud: audience,
    exp: Math.floor(Date.now() / 1000) + 12 * 60 * 60,
    sub: env.WEB_PUSH_SUBJECT || "https://heyoldtime.com",
  })));
  const unsigned = `${header}.${payload}`;
  const key = await crypto.subtle.importKey(
    "jwk", jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"],
  );
  const signature = new Uint8Array(await crypto.subtle.sign(
    { name: "ECDSA", hash: "SHA-256" }, key, encoder.encode(unsigned),
  ));
  return `vapid t=${unsigned}.${base64UrlEncode(signature)}, k=${env.WEB_PUSH_PUBLIC_KEY}`;
}

export async function sendIncomingCallPush(
  env: WebPushEnv,
  recipientId: string,
  callId: string,
): Promise<void> {
  if (!env.WEB_PUSH_PUBLIC_KEY || !env.WEB_PUSH_PRIVATE_JWK) return;
  const pending = await env.DB.prepare(
    "SELECT 1 FROM pending_call_invites WHERE call_id=? AND recipient_id=? AND expires_at>?",
  ).bind(callId, recipientId, Date.now()).first();
  if (!pending) return;
  const subscriptions = await env.DB.prepare(
    "SELECT id,user_id,endpoint,p256dh,auth FROM web_push_subscriptions WHERE user_id=?",
  ).bind(recipientId).all<StoredPushSubscription>();
  const payload = new TextEncoder().encode(JSON.stringify({
    type: "oldtime-incoming-call",
    callId,
    title: "Incoming Oldtime call",
    body: "Tap to open Oldtime and answer.",
  }));

  await Promise.allSettled((subscriptions.results || []).map(async subscription => {
    if (!allowedEndpoint(subscription.endpoint)) return;
    let response: Response;
    try {
      const encryptedBody = await encryptPushPayload(subscription, payload);
      const authorization = await createVapidAuthorization(subscription.endpoint, env);
      const bodyBuffer = new Uint8Array(encryptedBody).buffer;
      response = await fetch(subscription.endpoint, {
        method: "POST",
        redirect: "manual",
        headers: {
          Authorization: authorization,
          "Content-Encoding": "aes128gcm",
          "Content-Type": "application/octet-stream",
          "TTL": String(MAX_CALL_PUSH_TTL_SECONDS),
          "Urgency": "high",
        },
        body: bodyBuffer,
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
