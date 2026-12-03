import fs from "node:fs";
import http from "node:http";
import https from "node:https";
import path from "node:path";
import zlib from "node:zlib";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { Duplex } from "node:stream";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { attachLiveSportsRoutes } from "./src/sports/liveSportsServer";
import { attachCommunityHubRoutes } from "./src/community/communityServer";

const CLOUDFLARE_ORIGIN = process.env.OLDTIME_API_ORIGIN || "https://oldtimehive.pages.dev";

const UPSTREAM_HTTPS_AGENT = new https.Agent({
  keepAlive: true,
  keepAliveMsecs: 1500,
  maxSockets: 64,
  maxFreeSockets: 16,
});

const UPSTREAM_HTTP_AGENT = new http.Agent({
  keepAlive: true,
  keepAliveMsecs: 1500,
  maxSockets: 64,
  maxFreeSockets: 16,
});

const REQUEST_HOP_HEADERS = [
  "connection",
  "keep-alive",
  "proxy-connection",
  "transfer-encoding",
  "te",
  "trailers",
  "upgrade",
  "http2-settings",
  "cf-connecting-ip",
  "cf-ipcountry",
  "cf-ray",
  "cf-visitor",
  "x-forwarded-for",
  "x-forwarded-host",
  "x-forwarded-proto",
  "forwarded",
  "via",
  "x-cloud-trace-context",
  "traceparent",
  "tracestate",
];

const RESPONSE_STRIP_HEADERS = [
  "connection",
  "keep-alive",
  "proxy-connection",
  "transfer-encoding",
  "te",
  "trailers",
  "upgrade",
  "alt-svc",
  "nel",
  "report-to",
];

function isMediaLinkLookup(request: IncomingMessage): boolean {
  return (
    request.method === "GET" &&
    /^\/api\/(?:media\/[^/]+\/url|stories\/[^/]+\/media-url)(?:\?|$)/i.test(
      request.url || "",
    )
  );
}

function decodeBody(buffer: Buffer, contentEncoding?: string): string {
  const enc = String(contentEncoding || "").toLowerCase();
  try {
    if (enc.includes("br")) return zlib.brotliDecompressSync(buffer).toString("utf8");
    if (enc.includes("gzip")) return zlib.gunzipSync(buffer).toString("utf8");
    if (enc.includes("deflate")) return zlib.inflateSync(buffer).toString("utf8");
  } catch {
    // Fall back to raw UTF-8 if upstream was not actually compressed
  }
  return buffer.toString("utf8");
}

function rewriteMediaLinks(body: string, targetOrigin: string): string {
  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(body);
  } catch {
    return body;
  }
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return body;
  let changed = false;
  for (const key of ["url", "thumbnailUrl"]) {
    const value = payload[key];
    if (typeof value !== "string") continue;
    try {
      const link = new URL(value);
      if (
        link.origin !== targetOrigin ||
        !/^\/api\/media\/[^/]+\/content$/i.test(link.pathname)
      ) {
        continue;
      }
      payload[key] = `${link.pathname}${link.search}`;
      changed = true;
    } catch {
      // Ignore invalid URLs
    }
  }
  return changed ? JSON.stringify(payload) : body;
}

function sanitizeResponseHeaders(
  incomingHeaders: http.IncomingHttpHeaders,
  extraStrip: string[] = [],
): Record<string, string | string[] | undefined> {
  const headers: Record<string, string | string[] | undefined> = { ...incomingHeaders };
  for (const name of [...RESPONSE_STRIP_HEADERS, ...extraStrip]) {
    delete headers[name];
  }
  return headers;
}

function buildUpstreamOptions(
  request: IncomingMessage,
  target: URL,
  { freshSocket = false, keepUpgrade = false }: { freshSocket?: boolean; keepUpgrade?: boolean } = {},
) {
  const headers: Record<string, string | string[] | undefined> = {};
  for (const [key, value] of Object.entries(request.headers)) {
    const lower = key.toLowerCase();
    if (lower.startsWith(":")) continue;
    if (!keepUpgrade && REQUEST_HOP_HEADERS.includes(lower)) continue;
    if (keepUpgrade && ["cf-connecting-ip", "x-forwarded-for", "x-forwarded-host", "x-forwarded-proto"].includes(lower)) {
      continue;
    }
    headers[key] = value;
  }
  headers.host = target.host;
  if (isMediaLinkLookup(request)) headers["accept-encoding"] = "identity";
  if (headers.origin) headers.origin = target.origin;
  if (headers.referer) headers.referer = `${target.origin}/`;

  const agent = freshSocket
    ? false
    : target.protocol === "https:"
      ? UPSTREAM_HTTPS_AGENT
      : UPSTREAM_HTTP_AGENT;

  return {
    protocol: target.protocol,
    hostname: target.hostname,
    port: target.port || undefined,
    path: request.url,
    method: request.method,
    headers,
    agent,
    timeout: 25_000,
  };
}

async function handleTranslate(request: IncomingMessage, response: ServerResponse) {
  if (request.method === "OPTIONS") {
    response.writeHead(204, {
      "access-control-allow-origin": "*",
      "access-control-allow-methods": "POST, OPTIONS",
      "access-control-allow-headers": "content-type",
    });
    response.end();
    return;
  }
  if (request.method !== "POST") {
    response.writeHead(405, { "content-type": "application/json", "cache-control": "no-store" });
    response.end(JSON.stringify({ error: "Method not allowed" }));
    return;
  }
  try {
    const chunks: Buffer[] = [];
    for await (const chunk of request) chunks.push(Buffer.from(chunk));
    const body = JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
    const rawText = String(body.text || "").trim().slice(0, 2000);
    const targetLang =
      String(body.targetLang || "en").trim().toLowerCase().replace(/[^a-z-]/g, "").slice(0, 10) || "en";
    const sourceLang =
      String(body.sourceLang || "auto").trim().toLowerCase().replace(/[^a-z-]/g, "").slice(0, 10) || "auto";
    if (!rawText) {
      response.writeHead(400, { "content-type": "application/json", "cache-control": "no-store" });
      response.end(JSON.stringify({ error: "Text is required" }));
      return;
    }
    let translatedText = "";
    let detectedLang = sourceLang === "auto" ? "en" : sourceLang;
    try {
      const gtxUrl = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(sourceLang)}&tl=${encodeURIComponent(targetLang)}&dt=t&q=${encodeURIComponent(rawText)}`;
      const gtxRes = await fetch(gtxUrl, { headers: { "user-agent": "Mozilla/5.0" } });
      if (gtxRes.ok) {
        const data = (await gtxRes.json()) as unknown[];
        if (Array.isArray(data?.[0])) {
          translatedText = (data[0] as unknown[])
            .map((seg) => (Array.isArray(seg) ? String(seg[0] || "") : ""))
            .join("")
            .trim();
        }
        if (typeof data?.[2] === "string" && data[2]) detectedLang = data[2].toLowerCase();
      }
    } catch {
      // Fallback below
    }
    if (!translatedText) {
      const mmSource = sourceLang === "auto" ? "autodetect" : sourceLang;
      const mmUrl = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(rawText.slice(0, 500))}&langpair=${encodeURIComponent(mmSource)}|${encodeURIComponent(targetLang)}`;
      const mmRes = await fetch(mmUrl);
      if (mmRes.ok) {
        const mmData = (await mmRes.json()) as {
          responseData?: { translatedText?: string; detectedLanguage?: string };
        };
        if (mmData?.responseData?.translatedText) {
          translatedText = String(mmData.responseData.translatedText).trim();
        }
        if (typeof mmData?.responseData?.detectedLanguage === "string") {
          detectedLang = mmData.responseData.detectedLanguage.toLowerCase();
        }
      }
    }
    if (!translatedText) {
      response.writeHead(502, { "content-type": "application/json", "cache-control": "no-store" });
      response.end(JSON.stringify({ error: "Translation service is temporarily unavailable." }));
      return;
    }
    response.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" });
    response.end(JSON.stringify({ translatedText, detectedLang, targetLang }));
  } catch {
    response.writeHead(500, { "content-type": "application/json", "cache-control": "no-store" });
    response.end(JSON.stringify({ error: "Translation failed. Please try again." }));
  }
}

function attachApiGateway(
  middlewares: { use: (fn: (req: IncomingMessage, res: ServerResponse, next: () => void) => void) => void },
  httpServer: http.Server | null,
) {
  const target = new URL(CLOUDFLARE_ORIGIN);
  const transport = target.protocol === "https:" ? https : http;

  middlewares.use((request, response, next) => {
    if (!request.url?.startsWith("/api/")) {
      next();
      return;
    }
    if (request.url.startsWith("/api/translate")) {
      void handleTranslate(request, response);
      return;
    }

    const method = (request.method || "GET").toUpperCase();
    const canRetry = method === "GET" || method === "HEAD";
    let settled = false;
    let activeUpstream: http.ClientRequest | null = null;

    const sendUnavailable = () => {
      if (settled || response.writableEnded || response.destroyed) return;
      settled = true;
      const body = JSON.stringify({
        error: "Cloudflare is temporarily unreachable. Your content has not been saved elsewhere.",
      });
      if (!response.headersSent) {
        response.writeHead(502, {
          "content-type": "application/json",
          "cache-control": "no-store",
          "content-length": String(Buffer.byteLength(body)),
        });
      }
      response.end(body);
    };

    const forward = (attempt: number) => {
      if (settled || response.destroyed || request.destroyed) return;
      const upstream = transport.request(
        buildUpstreamOptions(request, target, { freshSocket: attempt > 0 }),
        (incoming) => {
          if (settled || response.destroyed) {
            incoming.resume();
            return;
          }
          if (
            isMediaLinkLookup(request) &&
            /application\/json/i.test(String(incoming.headers["content-type"] || ""))
          ) {
            const chunks: Buffer[] = [];
            incoming.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
            incoming.on("error", () => {
              if (canRetry && attempt < 1 && !response.headersSent && !response.destroyed) {
                forward(attempt + 1);
                return;
              }
              sendUnavailable();
            });
            incoming.on("end", () => {
              if (settled || response.destroyed) return;
              settled = true;
              const decoded = decodeBody(
                Buffer.concat(chunks),
                String(incoming.headers["content-encoding"] || ""),
              );
              const body = rewriteMediaLinks(decoded, target.origin);
              const bodyBuf = Buffer.from(body, "utf8");
              const headers = sanitizeResponseHeaders(incoming.headers, [
                "content-length",
                "content-encoding",
              ]);
              headers["content-length"] = String(bodyBuf.byteLength);
              response.writeHead(incoming.statusCode || 502, headers);
              response.end(bodyBuf);
            });
            return;
          }

          settled = true;
          const headers = sanitizeResponseHeaders(incoming.headers);
          response.writeHead(incoming.statusCode || 502, headers);
          incoming.on("error", () => {
            if (!response.writableEnded) response.end();
          });
          incoming.pipe(response);
        },
      );

      activeUpstream = upstream;

      upstream.on("timeout", () => {
        upstream.destroy(new Error("Upstream request timed out"));
      });

      upstream.on("error", () => {
        if (settled || response.destroyed) return;
        if (canRetry && attempt < 1 && !response.headersSent) {
          forward(attempt + 1);
          return;
        }
        sendUnavailable();
      });

      if (canRetry) {
        upstream.end();
      } else {
        request.pipe(upstream);
      }
    };

    request.on("aborted", () => {
      settled = true;
      activeUpstream?.destroy();
    });
    response.on("close", () => {
      if (!response.writableEnded) {
        settled = true;
        activeUpstream?.destroy();
      }
    });

    forward(0);
  });

  if (httpServer) {
    httpServer.on("upgrade", (request: IncomingMessage, socket: Duplex, head: Buffer) => {
      if (!request.url?.startsWith("/api/")) return;
      const upstream = transport.request(
        buildUpstreamOptions(request, target, { freshSocket: true, keepUpgrade: true }),
      );
      upstream.on("upgrade", (incoming, remote, remoteHead) => {
        const headers = incoming.rawHeaders.reduce(
          (lines, value, index, all) =>
            index % 2 === 0 ? `${lines}${value}: ${all[index + 1]}\r\n` : lines,
          "",
        );
        socket.write(`HTTP/1.1 101 Switching Protocols\r\n${headers}\r\n`);
        if (head.length) remote.write(head);
        if (remoteHead.length) socket.write(remoteHead);
        remote.on("error", () => socket.destroy());
        socket.on("error", () => remote.destroy());
        socket.on("close", () => remote.destroy());
        remote.on("close", () => socket.destroy());
        remote.pipe(socket);
        socket.pipe(remote);
      });
      upstream.on("response", (incoming) => {
        socket.end(
          `HTTP/1.1 ${incoming.statusCode || 502} ${incoming.statusMessage || "Rejected"}\r\nConnection: close\r\n\r\n`,
        );
        incoming.resume();
      });
      upstream.on("error", () => socket.destroy());
      socket.on("error", () => upstream.destroy());
      socket.on("close", () => upstream.destroy());
      upstream.end();
    });
  }
}

function oldtimeGatewayPlugin(): Plugin {
  const rootDir = import.meta.dirname;
  return {
    name: "oldtime-cloudflare-gateway",
    configureServer(server) {
      attachLiveSportsRoutes(server.middlewares, server.httpServer as http.Server | null);
      attachCommunityHubRoutes(server.middlewares);
      attachApiGateway(server.middlewares, server.httpServer as http.Server | null);
    },
    configurePreviewServer(server) {
      attachLiveSportsRoutes(server.middlewares, server.httpServer as http.Server | null);
      attachCommunityHubRoutes(server.middlewares);
      attachApiGateway(server.middlewares, server.httpServer as http.Server | null);
    },
    closeBundle() {
      const outDir = path.resolve(rootDir, "dist/public");
      if (!fs.existsSync(outDir)) return;
      for (const file of [
        "manifest.json",
        "app-icon.svg",
        "app-icon-180.png",
        "app-icon-192.png",
        "app-icon-512.png",
      ]) {
        const src = path.resolve(rootDir, file);
        const dest = path.resolve(outDir, file);
        if (fs.existsSync(src) && !fs.existsSync(dest)) {
          fs.copyFileSync(src, dest);
        }
      }
    },
  };
}

const port = Number(process.env.PORT || 3000);

export default defineConfig({
  base: process.env.BASE_PATH || "/",
  plugins: [react(), oldtimeGatewayPlugin()],
  optimizeDeps: {
    include: [
      "react",
      "react-dom",
      "react-dom/client",
      "react/jsx-runtime",
      "react/jsx-dev-runtime",
      "lucide-react",
    ],
  },
  build: {
    outDir: "dist/public",
    emptyOutDir: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return;
          if (id.includes("lucide-react")) return "vendor-icons";
          if (id.includes("three")) return "vendor-three";
          if (id.includes("maplibre-gl") || id.includes("@mapbox/vector-tile") || id.includes("pbf")) return "vendor-maps";
          if (id.includes("@tensorflow") || id.includes("@mediapipe")) return "vendor-ml";
          if (id.includes("recharts")) return "vendor-charts";
          if (id.includes("framer-motion")) return "vendor-motion";
          if (id.includes("mediabunny")) return "vendor-media";
          if (id.includes("react-dom") || id.includes("/react/")) return "vendor-react";
        },
      },
    },
  },
  server: {
    host: "0.0.0.0",
    port,
    allowedHosts: true,
    hmr: process.env.DISABLE_HMR !== "true",
    fs: {
      allow: [path.resolve(import.meta.dirname, "../..")],
    },
  },
  preview: {
    host: "0.0.0.0",
    port,
    allowedHosts: true,
  },
});
