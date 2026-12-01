import { createDecipheriv, createECDH, createHmac, createPublicKey, generateKeyPairSync, randomBytes, verify } from "node:crypto";
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createVapidAuthorization, encryptPushPayload, webPushRequest, type WebPushEnv } from "./web-push";

function b64url(value: Uint8Array | Buffer) {
  return Buffer.from(value).toString("base64url");
}

function makeVapidEnv(db: WebPushEnv["DB"]) {
  const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
  const privateJwk = privateKey.export({ format: "jwk" });
  const publicJwk = publicKey.export({ format: "jwk" });
  return {
    publicJwk,
    env: {
      DB: db,
      WEB_PUSH_PUBLIC_KEY: b64url(Buffer.concat([
        Buffer.from([4]),
        Buffer.from(publicJwk.x!, "base64url"),
        Buffer.from(publicJwk.y!, "base64url"),
      ])),
      WEB_PUSH_PRIVATE_JWK: JSON.stringify(privateJwk),
      WEB_PUSH_SUBJECT: "https://heyoldtime.com",
    } satisfies WebPushEnv,
  };
}

function expand(prk: Buffer, info: Buffer, size: number) {
  let previous = Buffer.alloc(0);
  const parts: Buffer[] = [];
  while (Buffer.concat(parts).length < size) {
    previous = createHmac("sha256", prk).update(previous).update(info).update(Buffer.from([parts.length + 1])).digest();
    parts.push(previous);
  }
  return Buffer.concat(parts).subarray(0, size);
}

const receiver = createECDH("prime256v1");
receiver.generateKeys();
const receiverPrivateKey = receiver.getPrivateKey();
const receiverPublicKey = receiver.getPublicKey();
const authSecret = randomBytes(16);
const subscription = {
  endpoint: "https://fcm.googleapis.com/fcm/send/test-endpoint",
  keys: { p256dh: b64url(receiverPublicKey), auth: b64url(authSecret) },
};

// Keep the inverse helper synchronous and use the same Web Crypto record format
// that the browser Push API receives.
function decryptRecord(contentKey: Buffer, nonce: Buffer, encrypted: Buffer) {
  const decipher = createDecipheriv("aes-128-gcm", contentKey, nonce);
  decipher.setAuthTag(encrypted.subarray(-16));
  return Buffer.concat([decipher.update(encrypted.subarray(0, -16)), decipher.final()]);
}

function decryptBody(body: Buffer) {
  const salt = body.subarray(0, 16);
  const keyLength = body[20];
  const serverPublicKey = body.subarray(21, 21 + keyLength);
  const encrypted = body.subarray(21 + keyLength);
  const clientPublicKey = receiverPublicKey;
  const peer = createECDH("prime256v1");
  peer.setPrivateKey(receiverPrivateKey);
  const sharedSecret = peer.computeSecret(serverPublicKey);
  const authPrk = createHmac("sha256", authSecret).update(sharedSecret).digest();
  const info = Buffer.concat([Buffer.from("WebPush: info\0"), clientPublicKey, serverPublicKey]);
  const ikm = expand(authPrk, info, 32);
  const contentPrk = createHmac("sha256", salt).update(ikm).digest();
  const contentKey = expand(contentPrk, Buffer.from("Content-Encoding: aes128gcm\0"), 16);
  const nonce = expand(contentPrk, Buffer.from("Content-Encoding: nonce\0"), 12);
  return decryptRecord(contentKey, nonce, encrypted);
}

describe("web push crypto", () => {
  it("encrypts a payload in the browser Push API aes128gcm record format", () => {
    const plain = Buffer.from(JSON.stringify({ type: "oldtime-incoming-call", callId: "test" }));
    const encryptedPromise = encryptPushPayload(subscription, plain);
    return encryptedPromise.then(value => {
      const encrypted = Buffer.from(value);
      assert.ok(encrypted.length > 16 + 4 + 1 + 65 + plain.length + 16);
      assert.deepEqual(decryptBody(encrypted), Buffer.concat([plain, Buffer.from([2])]));
    });
  });

  it("creates a VAPID authorization token for the push service origin", async () => {
    const { env, publicJwk } = makeVapidEnv({} as WebPushEnv["DB"]);
    const authorization = await createVapidAuthorization(subscription.endpoint, env);
    const token = authorization.match(/^vapid t=([^,]+), k=/)?.[1];
    assert.ok(token);
    const [header, payload, encodedSignature] = token.split(".");
    const signature = Buffer.from(encodedSignature, "base64url");
    assert.equal(verify(
      "sha256",
      Buffer.from(`${header}.${payload}`),
      { key: createPublicKey({ key: publicJwk, format: "jwk" }), dsaEncoding: "ieee-p1363" },
      signature,
    ), true);
    assert.equal(JSON.parse(Buffer.from(payload, "base64url").toString()).aud, "https://fcm.googleapis.com");
  });
});

describe("web push API", () => {
  it("reports whether push keys are configured without exposing the private key", async () => {
    const env = { DB: {} as WebPushEnv["DB"] } as WebPushEnv;
    const response = await webPushRequest(
      new Request("https://heyoldtime.com/api/push/public-key"),
      env,
      "user",
      "/push/public-key",
    );
    assert.deepEqual(await response.json(), { enabled: false, publicKey: null });
  });

  it("stores a valid provider subscription only for a same-origin request", async () => {
    const statements: string[] = [];
    const db = {
      prepare(sql: string) {
        return {
          bind() { return this; },
          async first() {
            statements.push(sql);
            return null;
          },
          async all() {
            statements.push(sql);
            return { success: true, results: [] };
          },
          async run() {
            statements.push(sql);
            return { success: true, meta: { changes: 1 } };
          },
        };
      },
    } as unknown as WebPushEnv["DB"];
    const { env } = makeVapidEnv(db);
    const body = JSON.stringify(subscription);
    const response = await webPushRequest(
      new Request("https://heyoldtime.com/api/push/subscription", {
        method: "POST",
        headers: {
          origin: "https://heyoldtime.com",
          "sec-fetch-site": "same-origin",
          "content-type": "application/json",
        },
        body,
      }),
      env,
      "user-1",
      "/push/subscription",
    );
    assert.equal(response.status, 200);
    assert.ok(statements.some(statement => statement.includes("INSERT INTO web_push_subscriptions")));
    assert.ok(statements.some(statement => statement.includes("DELETE FROM web_push_subscriptions")));

    const crossOrigin = await webPushRequest(
      new Request("https://heyoldtime.com/api/push/subscription", {
        method: "POST",
        headers: {
          origin: "https://attacker.example",
          "sec-fetch-site": "cross-site",
          "content-type": "application/json",
        },
        body,
      }),
      env,
      "user-1",
      "/push/subscription",
    );
    assert.equal(crossOrigin.status, 403);
  });

  it("rejects push subscriptions outside the provider allowlist", async () => {
    const db = { prepare() { throw new Error("Invalid data must not reach storage."); } } as unknown as WebPushEnv["DB"];
    const { env } = makeVapidEnv(db);
    const response = await webPushRequest(
      new Request("https://heyoldtime.com/api/push/subscription", {
        method: "POST",
        headers: { origin: "https://heyoldtime.com", "content-type": "application/json" },
        body: JSON.stringify({ ...subscription, endpoint: "https://attacker.example/collect" }),
      }),
      env,
      "user-1",
      "/push/subscription",
    );
    assert.equal(response.status, 400);
  });
});
