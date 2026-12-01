import crypto from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import express from "express";
import { WebSocketServer, type WebSocket as NodeWebSocket } from "ws";
import type { Database, MediaBucket, R2Object, R2ObjectBody, Statement } from "./artifacts/api-server/src/cloudflare/runtime.ts";
import { HEARTBEAT_INTERVAL_MS, RadioRoomCore, type RadioRoomNamespace } from "./artifacts/api-server/src/cloudflare/RadioRoomDO.ts";
import { PulsePresenceCore, type PulsePresenceNamespace } from "./artifacts/api-server/src/cloudflare/PulsePresenceDO.ts";
import { createLocalPreviewRealtimeGateway } from "./artifacts/api-server/src/local-preview-realtime.ts";
import worker from "./artifacts/api-server/src/cloudflare/worker.ts";
import { handlePreviewSession, seedPreviewEnvironment } from "./server-preview-seed.ts";

function createLocalDatabase(dbPath: string): Database {
  let sqlite: DatabaseSync;
  try {
    sqlite = new DatabaseSync(dbPath);
  } catch {
    sqlite = new DatabaseSync(":memory:");
  }
  sqlite.exec("PRAGMA foreign_keys = ON;");
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS _local_migrations (
      name TEXT PRIMARY KEY,
      applied_at INTEGER NOT NULL
    );
  `);

  const migrationsDir = path.resolve("artifacts/api-server/migrations");
  const applied = new Set(
    (sqlite.prepare("SELECT name FROM _local_migrations").all() as Array<{ name: string }>).map(r => r.name),
  );
  const files = readdirSync(migrationsDir).filter(f => f.endsWith(".sql")).sort();
  for (const file of files) {
    if (applied.has(file)) continue;
    const sql = readFileSync(path.join(migrationsDir, file), "utf8");
    sqlite.exec(sql);
    sqlite.prepare("INSERT INTO _local_migrations (name, applied_at) VALUES (?, ?)").run(file, Date.now());
  }

  function prepare(sql: string): Statement {
    let values: unknown[] = [];
    return {
      bind(...input: unknown[]) {
        values = input;
        return this;
      },
      async all<T>() {
        const stmt = sqlite.prepare(sql);
        const results = stmt.all(...(values as never[])) as T[];
        return { success: true, results };
      },
      async first<T>() {
        const stmt = sqlite.prepare(sql);
        const row = stmt.get(...(values as never[])) as T | undefined;
        return row ?? null;
      },
      async run() {
        const stmt = sqlite.prepare(sql);
        const result = stmt.run(...(values as never[]));
        return { success: true, meta: { changes: Number(result.changes) } };
      },
    };
  }

  return {
    prepare,
    async batch(statements: Statement[]) {
      sqlite.exec("BEGIN");
      try {
        const results = await Promise.all(statements.map(s => s.run()));
        sqlite.exec("COMMIT");
        return results;
      } catch (error) {
        sqlite.exec("ROLLBACK");
        throw error;
      }
    },
  };
}

interface StoredObjectMeta {
  key: string;
  contentType?: string;
  etag: string;
  size: number;
  uploaded: string;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SAFE_SEGMENT_RE = /^[a-z0-9._-]+$/i;

function resolveConfinedPath(baseDir: string, ...segments: string[]): string {
  const root = path.resolve(baseDir);
  for (const seg of segments) {
    if (!seg || seg === "." || seg === ".." || !SAFE_SEGMENT_RE.test(seg)) {
      throw new Error("Invalid media storage path segment.");
    }
  }
  const target = path.resolve(root, ...segments);
  if (!target.startsWith(root + path.sep)) {
    throw new Error("Media storage path escapes root directory.");
  }
  return target;
}

function writeFileAtomic(baseDir: string, fileName: string, content: Uint8Array | string): void {
  const target = resolveConfinedPath(baseDir, fileName);
  const tmpName = `tmp-${crypto.randomBytes(12).toString("hex")}.part`;
  const tmpPath = resolveConfinedPath(baseDir, tmpName);
  writeFileSync(tmpPath, content);
  renameSync(tmpPath, target);
}

function createLocalMediaBucket(storageDir: string): MediaBucket {
  const rootDir = path.resolve(storageDir);
  const multipartDir = path.resolve(rootDir, "multipart");
  mkdirSync(rootDir, { recursive: true });
  mkdirSync(multipartDir, { recursive: true });

  const keyHash = (key: string) => crypto.createHash("sha256").update(key).digest("hex");

  const toArray = async (value: Uint8Array | ReadableStream): Promise<Uint8Array> => {
    if (value instanceof Uint8Array) return value;
    const reader = value.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    for (;;) {
      const { done, value: chunk } = await reader.read();
      if (done) break;
      chunks.push(chunk);
      total += chunk.byteLength;
    }
    const merged = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      merged.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return merged;
  };

  const toObject = (meta: StoredObjectMeta): R2Object => ({
    key: meta.key,
    size: meta.size,
    etag: meta.etag,
    httpEtag: `"${meta.etag}"`,
    uploaded: new Date(meta.uploaded),
    httpMetadata: meta.contentType ? { contentType: meta.contentType } : undefined,
  });

  const readMeta = (hash: string): StoredObjectMeta | null => {
    const metaPath = resolveConfinedPath(rootDir, `${hash}.meta.json`);
    const dataPath = resolveConfinedPath(rootDir, `${hash}.bin`);
    if (!existsSync(metaPath) || !existsSync(dataPath)) return null;
    try {
      return JSON.parse(readFileSync(metaPath, "utf8")) as StoredObjectMeta;
    } catch {
      return null;
    }
  };

  const writeObject = (key: string, data: Uint8Array, contentType?: string): R2Object => {
    const hash = keyHash(key);
    const etag = crypto.createHash("md5").update(data).digest("hex");
    const meta: StoredObjectMeta = {
      key,
      contentType,
      etag,
      size: data.byteLength,
      uploaded: new Date().toISOString(),
    };
    writeFileAtomic(rootDir, `${hash}.bin`, data);
    writeFileAtomic(rootDir, `${hash}.meta.json`, JSON.stringify(meta));
    return toObject(meta);
  };

  const multipartSessionDir = (uploadId: string): string => {
    if (!UUID_RE.test(uploadId)) throw new Error("Invalid upload session identifier.");
    return resolveConfinedPath(multipartDir, uploadId);
  };

  return {
    async head(key) {
      const meta = readMeta(keyHash(key));
      return meta && meta.key === key ? toObject(meta) : null;
    },
    async get(key, options) {
      const hash = keyHash(key);
      const meta = readMeta(hash);
      if (!meta || meta.key !== key) return null;
      const dataPath = resolveConfinedPath(rootDir, `${hash}.bin`);
      const data = new Uint8Array(readFileSync(dataPath));
      const slice = options?.range
        ? data.subarray(options.range.offset, options.range.offset + options.range.length)
        : data;
      const body = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(slice);
          controller.close();
        },
      });
      return {
        ...toObject(meta),
        body,
      } satisfies R2ObjectBody;
    },
    async list(options) {
      const prefix = options?.prefix ?? "";
      const limit = options?.limit ?? 1000;
      const matched: R2Object[] = [];
      for (const file of readdirSync(rootDir)) {
        if (!file.endsWith(".meta.json")) continue;
        const hash = file.slice(0, -".meta.json".length);
        if (!/^[a-f0-9]{64}$/.test(hash)) continue;
        const meta = readMeta(hash);
        if (!meta) continue;
        if (prefix && !meta.key.startsWith(prefix)) continue;
        matched.push(toObject(meta));
      }
      matched.sort((a, b) => a.key.localeCompare(b.key));
      return { objects: matched.slice(0, limit), truncated: matched.length > limit };
    },
    async put(key, value, options) {
      const data = await toArray(value);
      return writeObject(key, data, options?.httpMetadata?.contentType);
    },
    async delete(key) {
      const keys = Array.isArray(key) ? key : [key];
      for (const k of keys) {
        const hash = keyHash(k);
        rmSync(resolveConfinedPath(rootDir, `${hash}.bin`), { force: true });
        rmSync(resolveConfinedPath(rootDir, `${hash}.meta.json`), { force: true });
      }
    },
    async createMultipartUpload(key, options) {
      const uploadId = crypto.randomUUID();
      const sessionDir = multipartSessionDir(uploadId);
      mkdirSync(sessionDir, { recursive: true });
      writeFileAtomic(sessionDir, "meta.json", JSON.stringify({
        key,
        contentType: options?.httpMetadata?.contentType,
      }));
      return this.resumeMultipartUpload(key, uploadId);
    },
    resumeMultipartUpload(key, uploadId) {
      return {
        uploadId,
        async uploadPart(partNumber, value) {
          if (!Number.isSafeInteger(partNumber) || partNumber < 1 || partNumber > 10000) {
            throw new Error("Invalid multipart part number.");
          }
          const sessionDir = multipartSessionDir(uploadId);
          const metaPath = resolveConfinedPath(sessionDir, "meta.json");
          if (!existsSync(metaPath)) throw new Error("Upload session not found.");
          const upload = JSON.parse(readFileSync(metaPath, "utf8")) as { key: string; contentType?: string };
          if (upload.key !== key) throw new Error("Upload session key mismatch.");
          const bytes = value instanceof Uint8Array ? value : new Uint8Array(value);
          writeFileAtomic(sessionDir, `${partNumber}.part`, bytes);
          const etag = crypto.createHash("md5").update(bytes).digest("hex");
          return { partNumber, etag };
        },
        async complete(parts) {
          const sessionDir = multipartSessionDir(uploadId);
          const metaPath = resolveConfinedPath(sessionDir, "meta.json");
          if (!existsSync(metaPath)) throw new Error("Upload session not found.");
          const upload = JSON.parse(readFileSync(metaPath, "utf8")) as { key: string; contentType?: string };
          if (upload.key !== key) throw new Error("Upload session key mismatch.");
          const ordered = [...parts].sort((a, b) => a.partNumber - b.partNumber);
          const chunks = ordered.map(p => {
            if (!Number.isSafeInteger(p.partNumber) || p.partNumber < 1 || p.partNumber > 10000) {
              throw new Error("Invalid multipart part number.");
            }
            const partPath = resolveConfinedPath(sessionDir, `${p.partNumber}.part`);
            return existsSync(partPath) ? new Uint8Array(readFileSync(partPath)) : new Uint8Array(0);
          });
          const total = chunks.reduce((sum, c) => sum + c.byteLength, 0);
          const merged = new Uint8Array(total);
          let offset = 0;
          for (const c of chunks) {
            merged.set(c, offset);
            offset += c.byteLength;
          }
          const result = writeObject(key, merged, upload.contentType);
          rmSync(sessionDir, { recursive: true, force: true });
          return result;
        },
        async abort() {
          try {
            const sessionDir = multipartSessionDir(uploadId);
            rmSync(sessionDir, { recursive: true, force: true });
          } catch {
            // Ignore malformed or already-deleted session directories on abort.
          }
        },
      };
    },
  };
}

async function reconcileMissingLocalMedia(db: Database, media: MediaBucket): Promise<void> {
  const assets = await db.prepare("SELECT id, object_key FROM user_media_assets WHERE ready = 1")
    .all<{ id: string; object_key: string }>();
  for (const row of assets.results ?? []) {
    const stored = await media.head(row.object_key);
    if (stored) continue;

    // Clean up dangling references from pre-persistence local dev uploads whose in-memory blobs were lost on restart.
    await db.prepare("UPDATE user_media_assets SET thumbnail_id = NULL WHERE thumbnail_id = ?").bind(row.id).run();
    await db.prepare("UPDATE stories SET media_path = NULL, media_type = NULL, media_ready = 0 WHERE media_path = ? AND trim(text) <> ''")
      .bind(row.object_key).run();
    await db.prepare("DELETE FROM stories WHERE media_path = ? AND trim(text) = ''")
      .bind(row.object_key).run();
    await db.prepare("DELETE FROM media_references WHERE media_id = ?").bind(row.id).run();
    await db.prepare("DELETE FROM post_media_assets WHERE media_id = ?").bind(row.id).run();
    await db.prepare("DELETE FROM chat_message_media WHERE media_id = ?").bind(row.id).run();
    await db.prepare("DELETE FROM sound_library WHERE media_id = ?").bind(row.id).run();
    await db.prepare("DELETE FROM user_media_assets WHERE id = ?").bind(row.id).run();

    const refToken = `oldtime-media:${row.id}`;
    const accounts = await db.prepare("SELECT user_id, data FROM account_state WHERE data LIKE ?")
      .bind(`%${refToken}%`).all<{ user_id: string; data: string }>();
    for (const acc of accounts.results ?? []) {
      try {
        const parsed = JSON.parse(acc.data) as Record<string, unknown>;
        const profile = parsed.profile as Record<string, unknown> | undefined;
        let changed = false;
        if (profile && profile.avatar === refToken) {
          delete profile.avatar;
          changed = true;
        }
        if (profile && profile.cover === refToken) {
          delete profile.cover;
          changed = true;
        }
        if (changed) {
          await db.prepare("UPDATE account_state SET data = ?, updated_at = ? WHERE user_id = ?")
            .bind(JSON.stringify(parsed), Date.now(), acc.user_id).run();
        }
      } catch {
        // Ignore unparseable account_state payloads.
      }
    }
  }
}

function createRealtimeStub() {
  return {
    idFromName(name: string) {
      return name;
    },
    get(_id: unknown) {
      return {
        async fetch(_request: Request) {
          return new Response(JSON.stringify({ ok: true }), {
            status: 200,
            headers: { "content-type": "application/json" },
          });
        },
      };
    },
  };
}

const safeModerationAi = {
  async run() {
    return {
      answers: {
        clear_violation: { noul: 0.01 },
        needs_review: { noul: 0.02 },
      },
    };
  },
};

async function startServer() {
  const port = Number(process.env.PORT || 3000);
  const isProd = process.env.NODE_ENV === "production";
  const allowPreviewSession = !isProd || process.env.ALLOW_PREVIEW_SESSION === "true";
  const dbPath = process.env.OLDTIME_DB_PATH || "/tmp/oldtime-local.sqlite";
  const mediaDir = process.env.OLDTIME_MEDIA_DIR || "/tmp/oldtime-local-media";
  mkdirSync(path.dirname(path.resolve(dbPath)), { recursive: true });
  const db = createLocalDatabase(dbPath);
  const media = createLocalMediaBucket(mediaDir);
  if (allowPreviewSession) {
    await seedPreviewEnvironment(db, media);
  }
  await reconcileMissingLocalMedia(db, media);

  const localRadioRooms = new Map<string, { core: RadioRoomCore; timer: ReturnType<typeof setInterval> | null }>();
  const getOrCreateLocalRadioRoom = (stationId: string) => {
    let entry = localRadioRooms.get(stationId);
    if (!entry) {
      const core = new RadioRoomCore(db);
      entry = { core, timer: null };
      localRadioRooms.set(stationId, entry);
    }
    return entry;
  };
  const ensureRadioHeartbeat = (stationId: string) => {
    const entry = localRadioRooms.get(stationId);
    if (!entry || entry.timer) return;
    entry.timer = setInterval(async () => {
      try {
        const active = await entry.core.runHeartbeat();
        if (!active && entry.timer) {
          clearInterval(entry.timer);
          entry.timer = null;
          localRadioRooms.delete(stationId);
        }
      } catch (err) {
        console.error("Radio room heartbeat error:", err);
      }
    }, HEARTBEAT_INTERVAL_MS);
    entry.timer.unref?.();
  };

  const localRadioRoomDo: RadioRoomNamespace = {
    idFromName(name: string) {
      return name;
    },
    get(id: unknown) {
      const stationId = String(id);
      return {
        async fetch(request: Request) {
          const url = new URL(request.url);
          if (request.method === "POST" && url.pathname === "/close") {
            const entry = localRadioRooms.get(stationId);
            if (entry) {
              if (entry.timer) clearInterval(entry.timer);
              await entry.core.closeStation();
              localRadioRooms.delete(stationId);
            }
            return new Response(null, { status: 204 });
          }
          if (request.method === "POST" && url.pathname === "/cover") {
            const entry = localRadioRooms.get(stationId);
            const input = await request.json().catch(() => ({})) as { coverUrl?: unknown };
            if (entry && typeof input.coverUrl === "string") {
              entry.core.broadcastStationCover(input.coverUrl.trim().slice(0, 500));
            }
            return new Response(null, { status: 204 });
          }
          return new Response(JSON.stringify({ ok: true }), {
            status: 200,
            headers: { "content-type": "application/json" },
          });
        },
      };
    },
  };

  const localPulseCore = new PulsePresenceCore(db);
  const localPulsePresenceDo: PulsePresenceNamespace = {
    idFromName(name: string) {
      return name;
    },
    get() {
      return {
        async fetch(request: Request) {
          const url = new URL(request.url);
          if (request.method === "POST" && url.pathname === "/notify") {
            const payload = (await request.json()) as {
              userIds?: string[];
              event?: string;
              data?: Record<string, unknown>;
            };
            if (Array.isArray(payload.userIds) && payload.event && payload.data) {
              for (const uid of payload.userIds) {
                localPulseCore.sendToUser(uid, payload.event, payload.data);
              }
            }
            return new Response(null, { status: 204 });
          }
          return new Response(JSON.stringify({ ok: true }), {
            status: 200,
            headers: { "content-type": "application/json" },
          });
        },
      };
    },
  };

  const workerEnv = {
    DB: db,
    MEDIA: media,
    R2_BUCKET: media,
    REALTIME: createRealtimeStub(),
    RADIO_ROOM_DO: localRadioRoomDo,
    PULSE_PRESENCE_DO: localPulsePresenceDo,
    AI: safeModerationAi,
    SFU_APP_ID: process.env.SFU_APP_ID,
    SFU_API_TOKEN: process.env.SFU_API_TOKEN,
    RADIO_UPLOAD_SIGNING_SECRET: process.env.RADIO_UPLOAD_SIGNING_SECRET,
    R2_ACCOUNT_ID: process.env.R2_ACCOUNT_ID,
    R2_ACCESS_KEY_ID: process.env.R2_ACCESS_KEY_ID,
    R2_SECRET_ACCESS_KEY: process.env.R2_SECRET_ACCESS_KEY,
    R2_BUCKET_NAME: process.env.R2_BUCKET_NAME,
    R2_PUBLIC_BASE_URL: process.env.R2_PUBLIC_BASE_URL,
    APNS_KEY_ID: process.env.APNS_KEY_ID,
    APNS_TEAM_ID: process.env.APNS_TEAM_ID,
    APNS_PRIVATE_KEY: process.env.APNS_PRIVATE_KEY,
    APNS_BUNDLE_ID: process.env.APNS_BUNDLE_ID,
    FCM_SERVER_KEY: process.env.FCM_SERVER_KEY,
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    OFFICIAL_ACCOUNT_CLAIM_EMAIL: process.env.OFFICIAL_ACCOUNT_CLAIM_EMAIL,
    BLUE_BADGE_PURCHASES_ENABLED: process.env.BLUE_BADGE_PURCHASES_ENABLED ?? "false",
    APPLE_APP_ID: process.env.APPLE_APP_ID,
  };

  const app = express();
  app.disable("x-powered-by");
  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("Permissions-Policy", "camera=(self), microphone=(self), geolocation=(self)");
    next();
  });

  app.get("/healthz", (_req, res) => {
    res.status(200).json({ ok: true });
  });

  app.post("/api/auth/preview-session", async (_req, res) => {
    if (!allowPreviewSession) {
      res.status(404).json({ error: "Not found." });
      return;
    }
    try {
      await seedPreviewEnvironment(db, media);
      const webResponse = await handlePreviewSession(db);
      res.status(webResponse.status);
      webResponse.headers.forEach((value, key) => res.setHeader(key, value));
      res.send(Buffer.from(await webResponse.arrayBuffer()));
    } catch (error) {
      console.error("Preview session error:", error);
      res.status(500).json({ error: "Preview session could not be created." });
    }
  });

  app.use("/api", async (req, res) => {
    try {
      const protocol = req.protocol || "http";
      const host = req.get("host") || `127.0.0.1:${port}`;
      const fullUrl = new URL(req.originalUrl, `${protocol}://${host}`);
      const headers = new Headers();
      for (const [key, value] of Object.entries(req.headers)) {
        if (value === undefined) continue;
        if (Array.isArray(value)) {
          for (const item of value) headers.append(key, item);
        } else {
          headers.set(key, value);
        }
      }

      let bodyBytes: Uint8Array | undefined;
      if (!["GET", "HEAD"].includes(req.method)) {
        const chunks: Buffer[] = [];
        for await (const chunk of req) {
          chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        }
        bodyBytes = Buffer.concat(chunks);
      }

      const webRequest = new Request(fullUrl, {
        method: req.method,
        headers,
        ...(bodyBytes !== undefined ? { body: bodyBytes } : {}),
      });

      const webResponse = await worker.fetch(webRequest, workerEnv as Parameters<typeof worker.fetch>[1]);
      res.status(webResponse.status);
      webResponse.headers.forEach((value, key) => {
        if (key.toLowerCase() === "transfer-encoding") return;
        res.setHeader(key, value);
      });
      const responseBuffer = Buffer.from(await webResponse.arrayBuffer());
      res.send(responseBuffer);
    } catch (error) {
      console.error("Local API error:", error);
      res.status(500).json({ error: "The request could not be completed." });
    }
  });

  const isStaticAssetPath = (pathname: string) =>
    pathname.startsWith("/assets/") ||
    /\.(?:js|mjs|cjs|css|map|wasm|json|svg|png|jpe?g|webp|gif|ico|woff2?|ttf)$/i.test(pathname);

  if (isProd) {
    const distDir = path.resolve("artifacts/oldtimehive/dist/public");
    app.use(express.static(distDir, {
      setHeaders(res, filePath) {
        if (filePath.endsWith(`${path.sep}index.html`) || filePath.endsWith(`${path.sep}service-worker.js`)) {
          res.setHeader("Cache-Control", "no-store");
        } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
          res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
        }
      },
    }));
    app.use((req, res) => {
      if (isStaticAssetPath(req.path)) {
        res.status(404).type("text/plain").send("Asset not found.");
        return;
      }
      const indexFile = path.join(distDir, "index.html");
      if (existsSync(indexFile)) {
        res.setHeader("Cache-Control", "no-store");
        res.sendFile(indexFile);
      } else {
        res.status(404).send("Build artifacts not found. Run npm run build first.");
      }
    });
  } else {
    const { createRequire } = await import("node:module");
    const { pathToFileURL } = await import("node:url");
    const req = createRequire(path.resolve("artifacts/oldtimehive/package.json"));
    const viteEntry = pathToFileURL(req.resolve("vite")).href;
    const { createServer: createViteServer } = await import(viteEntry);
    const vite = await createViteServer({
      configFile: path.resolve("artifacts/oldtimehive/vite.config.ts"),
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: "spa",
    });
    const noWsViteClient = `const sheetsMap = new Map();
if ("document" in globalThis) {
  document.querySelectorAll("style[data-vite-dev-id]").forEach((el) => {
    sheetsMap.set(el.getAttribute("data-vite-dev-id"), el);
  });
}
const cspNonce = "document" in globalThis ? document.querySelector("meta[property=csp-nonce]")?.nonce : void 0;
let lastInsertedStyle;
export function updateStyle(id, content) {
  if (!("document" in globalThis)) return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement("style");
    style.setAttribute("type", "text/css");
    style.setAttribute("data-vite-dev-id", id);
    style.textContent = content;
    if (cspNonce) style.setAttribute("nonce", cspNonce);
    if (!lastInsertedStyle) {
      document.head.appendChild(style);
      setTimeout(() => { lastInsertedStyle = void 0; }, 0);
    } else {
      lastInsertedStyle.insertAdjacentElement("afterend", style);
    }
    lastInsertedStyle = style;
  } else {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
export function removeStyle(id) {
  if (!("document" in globalThis)) return;
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== "." && url[0] !== "/") return url;
  const pathname = url.replace(/[?#].*$/, "");
  const { search, hash } = new URL(url, "http://vite.dev");
  return pathname + "?" + queryToInject + (search ? "&" + search.slice(1) : "") + (hash || "");
}
const BaseElement = typeof HTMLElement !== "undefined" ? HTMLElement : class {};
export class ErrorOverlay extends BaseElement {}
`;
    app.get("/@vite/client", (_req, res) => {
      res.type("application/javascript; charset=utf-8");
      res.setHeader("Cache-Control", "no-store");
      res.send(noWsViteClient);
    });
    const distAssetsDir = path.resolve("artifacts/oldtimehive/dist/public/assets");
    app.use("/assets", express.static(distAssetsDir), (_req, res) => {
      res.status(404).type("text/plain").send("Asset not found.");
    });
    app.use(vite.middlewares);
  }

  const server = app.listen(port, "0.0.0.0", () => {
    console.log(`Oldtime server listening on http://0.0.0.0:${port}`);
  });

  // Real WebSocket server for Live Radio rooms (/api/radio/stations/:id/ws?ticket=...)
  const radioWss = new WebSocketServer({ noServer: true });
  const realtimeWss = new WebSocketServer({ noServer: true });
  const localRealtimeGateway = createLocalPreviewRealtimeGateway(db, realtimeWss);
  server.on("upgrade", async (req, socket, head) => {
    try {
      const host = req.headers.host || `127.0.0.1:${port}`;
      const parsedUrl = new URL(req.url || "/", `http://${host}`);

      if (await localRealtimeGateway.handleUpgrade(req, socket, head, parsedUrl)) return;

      if (parsedUrl.pathname === "/api/pulse/ws") {
        const ticket = parsedUrl.searchParams.get("ticket") || "";
        if (!/^[A-Za-z0-9_-]{32,128}$/.test(ticket)) {
          socket.write("HTTP/1.1 401 Unauthorized\r\n\r\n");
          socket.destroy();
          return;
        }
        const now = Date.now();
        const ticketHash = crypto.createHash("sha256").update(ticket).digest("hex");
        const pulseRow = await db.prepare(`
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
        if (!pulseRow) {
          socket.write("HTTP/1.1 401 Unauthorized\r\n\r\n");
          socket.destroy();
          return;
        }
        radioWss.handleUpgrade(req, socket, head, async (ws: NodeWebSocket) => {
          const attached = await localPulseCore.attachSocket(ws, {
            userId: pulseRow.user_id,
            sessionHash: pulseRow.session_hash,
          });
          if (!attached.ok) {
            try { ws.close(4003, attached.error); } catch {}
            return;
          }
          ws.on("message", (raw) => {
            const text = typeof raw === "string" ? raw : Buffer.isBuffer(raw) ? raw.toString("utf8") : String(raw);
            void localPulseCore.handleMessage(ws, text);
          });
          ws.on("close", () => localPulseCore.handleClose(ws));
          ws.on("error", () => localPulseCore.handleClose(ws));
        });
        return;
      }

      const match = /^\/api\/radio\/stations\/([a-f0-9-]{36})\/ws$/i.exec(parsedUrl.pathname);
      if (!match) {
        socket.destroy();
        return;
      }
      const stationId = match[1];
      const ticket = parsedUrl.searchParams.get("ticket") || "";
      if (!/^[A-Za-z0-9_-]{32,128}$/.test(ticket)) {
        socket.write("HTTP/1.1 401 Unauthorized\r\n\r\n");
        socket.destroy();
        return;
      }
      const now = Date.now();
      const ticketHash = crypto.createHash("sha256").update(ticket).digest("hex");
      const row = await db.prepare(`
        DELETE FROM radio_room_tickets
        WHERE token_hash = ? AND station_id = ? AND expires_at > ?
          AND EXISTS (
            SELECT 1 FROM sessions s
            WHERE s.token_hash = radio_room_tickets.session_hash
              AND s.user_id = radio_room_tickets.user_id
              AND s.expires_at > ?
          )
        RETURNING station_id, user_id, session_hash
      `).bind(ticketHash, stationId, now, now)
        .first<{ station_id: string; user_id: string; session_hash: string }>();

      if (!row) {
        socket.write("HTTP/1.1 401 Unauthorized\r\n\r\n");
        socket.destroy();
        return;
      }

      radioWss.handleUpgrade(req, socket, head, async (ws: NodeWebSocket) => {
        const entry = getOrCreateLocalRadioRoom(row.station_id);
        const attached = await entry.core.attachSocket(ws, {
          stationId: row.station_id,
          userId: row.user_id,
          sessionHash: row.session_hash,
        });
        if (!attached.ok) {
          try {
            ws.send(JSON.stringify({ event: "room:error", data: { error: attached.error, code: attached.code } }));
            ws.close(attached.status === 429 ? 4029 : 4003, attached.error);
          } catch {}
          return;
        }
        ensureRadioHeartbeat(row.station_id);
        ws.on("message", (raw) => {
          const text = typeof raw === "string" ? raw : Buffer.isBuffer(raw) ? raw.toString("utf8") : String(raw);
          void entry.core.handleMessage(ws, text);
        });
        ws.on("close", () => {
          void entry.core.handleClose(ws);
        });
        ws.on("error", () => {
          void entry.core.handleClose(ws);
        });
      });
    } catch (error) {
      console.error("Radio WebSocket upgrade error:", error);
      try { socket.destroy(); } catch {}
    }
  });

  const shutdown = () => {
    for (const entry of localRadioRooms.values()) {
      if (entry.timer) clearInterval(entry.timer);
    }
    radioWss.close();
    realtimeWss.close();
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 5000).unref();
  };
  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
}

startServer().catch(error => {
  console.error("Failed to start Oldtime server:", error);
  process.exit(1);
});
