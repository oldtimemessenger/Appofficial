import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";
import { chromium } from "playwright-core";

// Real SFU transport test. The temporary provider app is deleted afterward;
// its credential never enters the browser, source tree, or test output.
test("real SFU delivers host and guest audio to receive-only listeners", {
  skip: !process.env.CLOUDFLARE_API_TOKEN, timeout: 180_000,
}, async t => {
  const account = "a996a99de07190e688aa6c935e5918b6";
  const appsUrl = `https://api.cloudflare.com/client/v4/accounts/${account}/calls/apps`;
  const headers = { authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}`, "content-type": "application/json" };
  const created = await fetch(appsUrl, { method: "POST", headers, body: JSON.stringify({ name: "temporary-audio-verification" }) });
  const creation = await created.json();
  assert.ok(created.ok && creation.success, `Temporary SFU app creation failed: ${created.status}`);
  const app = creation.result;
  t.after(async () => {
    const deleted = await fetch(`${appsUrl}/${app.uid}`, { method: "DELETE", headers });
    assert.ok(deleted.ok, "Temporary SFU app was cleaned up");
  });
  const published = new Map();
  const edgeErrors = [];
  const station = {
    id: "11111111-1111-4111-8111-111111111111", hostId: "host", title: "Audio verification",
    status: "live", visibility: "public", recordingVisibility: "private", recordEnabled: false,
    host: { id: "host", username: "host", displayName: "Host", avatar: "" },
    startedAt: Date.now(), speakerCount: 1, listenerCount: 0, tunedInCount: 1,
  };
  const usage = { isVerified: true, secondsUsed: 0, remainingSeconds: null };
  const html = `<!doctype html><button id="join">Join audio</button><script type="module">
import React from "react";
import {createRoot} from "react-dom/client";
import {useLiveRadio} from "/src/radio/useLiveRadio.ts";
window.station=${JSON.stringify(station)};
function Harness(){window.radio=useLiveRadio({
getAuthToken:()=>"integration-test",getCurrentUser:()=>({id:new URLSearchParams(location.search).get("user"),username:"test",displayName:"Test",avatar:""}),onToast:()=>{}
});return null;}
document.body.appendChild(document.createElement("div")).id="root";
createRoot(document.getElementById("root")).render(React.createElement(Harness));
document.getElementById("join").onclick=()=>window.testUser==="host"
  ? window.startPromise=window.radio.startStation({title:window.station.title,visibility:"public",recordingVisibility:"private",coverUrl:"",recordEnabled:false})
  : window.radio.joinStation(window.station);
</script>`;
  const server = await createServer({
    configFile: "vite.config.ts", server: { host: "127.0.0.1", port: 0, strictPort: false },
    plugins: [{ name: "real-sfu-verification", configureServer(server) {
      server.middlewares.use(async (request, response, next) => {
        if (request.url.startsWith("/__audio_sfu")) {
          response.setHeader("content-type", "text/html");
          response.end(await server.transformIndexHtml("/__audio_sfu", html));
          return;
        }
        if (!request.url.startsWith("/api/radio/") && request.url !== "/__signal") return next();
        let body = "";
        for await (const chunk of request) body += chunk;
        const data = body ? JSON.parse(body) : {};
        response.setHeader("content-type", "application/json");
        if (request.url === "/__signal") {
          published.set(data.userId, data);
          response.end("{}"); return;
        }
        if (request.url === "/api/radio/stations" && request.method === "POST") {
          response.end(JSON.stringify({ station, usage })); return;
        }
        if (request.url.endsWith("/ticket")) {
          response.end(JSON.stringify({ ticket: "test", wsPath: "/mock-room", usage })); return;
        }
        if (!request.url.endsWith("/sfu-session")) {
          response.end(JSON.stringify({ liveStations: [], episodes: [], usage })); return;
        }
        const path = data.action === "create" ? "/sessions/new" :
          `/sessions/${data.sessionId}/${data.action === "renegotiate" ? "renegotiate" : "tracks/new"}`;
        const payload = {
          ...(data.sessionDescription ? { sessionDescription: data.sessionDescription } : {}),
          ...(data.tracks ? { tracks: data.tracks.map(track => ({ ...track, kind: "audio" })) } : {}),
        };
        const edge = await fetch(`https://rtc.live.cloudflare.com/v1/apps/${app.uid}${path}`, {
          method: data.action === "renegotiate" ? "PUT" : "POST",
          headers: { authorization: `Bearer ${app.secret}`, "content-type": "application/json" },
          body: JSON.stringify(payload),
        });
        const result = await edge.json();
        const failure = result.errorCode || result.tracks?.find(track => track.errorCode)?.errorCode;
        if (!edge.ok || failure) {
          edgeErrors.push({ action: data.action, status: edge.status, error: failure, description: result.errorDescription || result.tracks?.find(track => track.errorCode)?.errorDescription });
          response.statusCode = 502;
        }
         response.end(JSON.stringify({
           mode: "cloudflare-sfu", ...result,
           ...(failure ? { error: result.errorDescription || result.tracks?.find(track => track.errorCode)?.errorDescription || failure } : {}),
         }));
      });
    } }],
  });
  await server.listen();
  t.after(() => server.close());
  const port = server.httpServer.address().port;
  const browser = await chromium.launch({
    executablePath: "/repl/tools/bin/chromium",
    args: ["--no-sandbox"],
  });
  t.after(() => browser.close());
  const pages = [];
  for (const user of ["host", "guest", "listener"]) {
    const page = await browser.newPage();
    pages.push(page);
    await page.addInitScript(({ user, usage }) => {
      window.captures = 0;
      window.testUser = user;
      window.testOrder = [];
      const nativeFetch = window.fetch.bind(window);
      window.fetch = (input, init) => {
        if (String(input).includes("/api/radio/stations") && init?.method === "POST") {
          window.testOrder.push("station-create");
        }
        return nativeFetch(input, init);
      };
      const NativeAudioContext = window.AudioContext;
      window.audioContexts = [];
      window.AudioContext = class extends NativeAudioContext {
        constructor(...args) { super(...args); window.audioContexts.push(this); }
      };
      const Peer = window.RTCPeerConnection;
      window.RTCPeerConnection = class extends Peer { constructor(...args) { super(...args); window.peer = this; } };
      navigator.mediaDevices.getUserMedia = async () => {
        window.captures++;
        window.testOrder.push("microphone-capture");
        const ctx = new AudioContext();
        const tone = ctx.createOscillator();
        tone.frequency.value = user === "host" ? 440 : 660;
        const gain = ctx.createGain(); gain.gain.value = 0.08;
        const dest = ctx.createMediaStreamDestination();
        tone.connect(gain); gain.connect(dest); tone.start();
        await ctx.resume();
        return dest.stream;
      };
      class Socket {
        static OPEN = 1;
        readyState = 1;
        constructor() {
          window.socket = this;
          setTimeout(() => {
            this.onopen?.();
            this.emit("room:welcome", { self: { role: user === "host" ? "host" : user === "guest" ? "speaker" : "listener", isMuted: user === "listener" }, usage });
            this.emit("room:state", { speakers: [], listeners: [], handRaiseQueue: [] });
          }, 5);
        }
        emit(event, data) { this.onmessage?.({ data: JSON.stringify({ event, data }) }); }
        send(raw) {
          const message = JSON.parse(raw);
          if (message.event === "sfu:track_published") {
            void fetch("/__signal", { method: "POST", body: JSON.stringify({ userId: user, ...message.data }) });
          }
        }
        close() { this.readyState = 3; }
      }
      window.WebSocket = Socket;
    }, { user, usage });
    await page.goto(`http://127.0.0.1:${port}/__audio_sfu?user=${user}`);
    await page.waitForFunction(() => window.radio);
    await page.click("#join");
  }
  const started = Date.now();
  while (published.size < 2 && Date.now() - started < 20_000) await new Promise(resolve => setTimeout(resolve, 100));
  assert.equal(published.size, 2, `Host/guest publication failed: ${JSON.stringify(edgeErrors)} ${JSON.stringify(await Promise.all(pages.map(page => page.evaluate(() => window.radio.errorMessage))))}`);
  assert.deepEqual(await pages[0].evaluate(() => window.testOrder.slice(0, 2)),
    ["microphone-capture", "station-create"], "Host microphone capture begins directly from the Go On Air action, before network setup");
  for (const page of pages) {
    for (const track of published.values()) {
      await page.evaluate(track => window.socket.emit("sfu:track_published", track), track);
    }
  }
  for (const [index, page] of pages.entries()) {
    await page.waitForFunction(async () => {
      const stats = await window.peer.getStats();
      const required = window.testUser === "listener" ? 2 : 1;
      return [...stats.values()].filter(stat =>
        stat.type === "inbound-rtp" && stat.kind === "audio" && stat.bytesReceived > 500 && stat.totalAudioEnergy > 0
      ).length >= required;
    }, null, { timeout: 25_000 }).catch(async error => {
      console.log("SFU diagnostic", JSON.stringify({ edgeErrors, peer: await page.evaluate(() => ({ connection: window.peer.connectionState, ice: window.peer.iceConnectionState, signaling: window.peer.signalingState, error: window.radio.errorMessage })) }));
      throw error;
    });
    await page.waitForFunction(() => [...document.querySelectorAll("audio")]
      .some(element => element.srcObject && !element.muted && !element.paused && element.readyState >= 2));
  }
  assert.equal(await pages[2].evaluate(() => window.captures), 0);
  assert.equal(await pages[2].evaluate(() => window.peer.getSenders().filter(sender => sender.track).length), 0);
  // A suspended Web Audio graph must not silence native listener playback.
  await pages[2].evaluate(async () => {
    window.blockLivePlayback = true;
    const originalPlay = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function() {
      if (window.blockLivePlayback && this.srcObject) {
        this.autoplay = false;
        this.pause();
        return Promise.reject(new DOMException("User activation required", "NotAllowedError"));
      }
      return originalPlay.call(this);
    };
    window.radio.leaveStation();
  });
  await pages[2].click("#join");
  await pages[2].waitForFunction(() => window.peer.connectionState === "connected");
  for (const track of published.values()) {
    await pages[2].evaluate(track => window.socket.emit("sfu:track_published", track), track);
  }
  await pages[2].waitForFunction(() => window.radio.playbackBlocked);
  await pages[2].evaluate(() => {
    const retry = document.createElement("button");
    retry.id = "resume-playback";
    retry.textContent = "Enable live audio";
    retry.onclick = () => {
      window.blockLivePlayback = false;
      void window.radio.resumePlayback();
    };
    document.body.appendChild(retry);
  });
  await pages[2].click("#resume-playback");
  await pages[2].waitForFunction(() => !window.radio.playbackBlocked &&
    [...document.querySelectorAll("audio")].some(element => element.srcObject && !element.muted && !element.paused && element.readyState >= 2));
  await pages[2].evaluate(async () => {
    await Promise.all(window.audioContexts.map(context => context.suspend()));
  });
  assert.equal(await pages[2].evaluate(() => [...document.querySelectorAll("audio")]
    .filter(element => element.srcObject).every(element => !element.muted && !element.paused)), true);
  const previousHost = published.get("host");
  const previousMids = await Promise.all(pages.slice(1).map(page => page.evaluate(() =>
    window.peer.getTransceivers().map(transceiver => transceiver.mid))));
  await pages[0].evaluate(() => {
    window.socket.readyState = 3;
    window.socket.onclose?.({ code: 1006 });
  });
  const reconnectedAt = Date.now();
  while (published.get("host").sessionId === previousHost.sessionId && Date.now() - reconnectedAt < 25_000) {
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  assert.notEqual(published.get("host").sessionId, previousHost.sessionId, "Host reconnect created a fresh SFU session");
  for (const page of pages) {
    for (const track of published.values()) {
      await page.evaluate(track => window.socket.emit("sfu:track_published", track), track);
    }
  }
  for (let index = 1; index < pages.length; index++) {
    await pages[index].waitForFunction(async oldMids => {
      const stats = await window.peer.getStats();
      return [...stats.values()].some(stat => stat.type === "inbound-rtp" && stat.kind === "audio" &&
        !oldMids.includes(stat.mid) && stat.bytesReceived > 500 && stat.totalAudioEnergy > 0);
    }, previousMids[index - 1], { timeout: 25_000 });
  }
  const unrecoverableEdgeErrors = edgeErrors.filter(error =>
    !["not_found_track_error", "session_error"].includes(error.error)
  );
  assert.deepEqual(unrecoverableEdgeErrors, [], "Only transient Cloudflare track-readiness errors may occur during reconnect");
});
