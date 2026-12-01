import test from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { createServer } from "vite";
import { fileURLToPath } from "node:url";

// Isolated test-only page: never part of the application build or its auth routes.
const harness = `<!doctype html><style>*{box-sizing:border-box}body{margin:0}</style><div id="root"></div><script type="module">
import React from "react";
import {createRoot} from "react-dom/client";
import {useLiveRadio} from "/src/radio/useLiveRadio.ts";
import {RadioApp} from "/src/radio/RadioApp.tsx";
import {installLiveAvatarPresence} from "/app/live-avatar-presence.js";
const callbacks = {
  getAuthToken: () => "test",
  getCurrentUser: () => ({id:"host",username:"host",displayName:"Host",avatar:""}),
  onToast: () => {},
};
const liveAvatar = document.createElement("button");
liveAvatar.id = "live-avatar-test";
liveAvatar.dataset.avatarProfile = "host";
liveAvatar.setAttribute("aria-label", "Open host profile");
liveAvatar.style.cssText = "display:block;width:72px;height:72px";
liveAvatar.innerHTML = '<span class="home-story-avatar" style="display:block;width:64px;height:64px">Host</span>';
document.body.append(liveAvatar);
installLiveAvatarPresence({root: document.body});
function Harness() {
  window.radio = useLiveRadio(callbacks);
  return React.createElement("div", null, window.radio.connectionState);
}
createRoot(document.getElementById("root")).render(React.createElement(
  location.search.includes("ui") ? RadioApp : Harness, {callbacks}
));
</script>`;

test("audio broadcasts never request cameras, keep listeners receive-only, and share comments and reactions", { timeout: 90_000 }, async t => {
  const server = await createServer({
    configFile: fileURLToPath(new URL("../vite.config.ts", import.meta.url)),
    server: { port: 0, strictPort: false, host: "127.0.0.1" },
    plugins: [{
      name: "isolated-radio-camera-test",
      configureServer(server) {
        server.middlewares.use(async (req, res, next) => {
          if (!req.url.startsWith("/__radio_camera_test")) return next();
          res.setHeader("Content-Type", "text/html");
          res.end(await server.transformIndexHtml("/__radio_camera_test", harness));
        });
      },
    }],
  });
  await server.listen();
  t.after(() => server.close());
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || "/repl/tools/bin/chromium",
    headless: true,
    args: ["--no-sandbox", "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--autoplay-policy=no-user-gesture-required"],
  });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 320, height: 740 } });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => {
    if (message.type() === "error") console.error(message.text());
  });
  t.after(() => { if (errors.length) console.error(errors); });
  await page.addInitScript(() => {
    window.sent = [];
    window.requests = [];
    window.mediaCalls = [];
    window.captureDelay = 0;
    const originalCapture = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = async constraints => {
      window.mediaCalls.push(constraints);
      if (constraints.video && window.captureDelay) {
        await new Promise(resolve => setTimeout(resolve, window.captureDelay));
      }
      const stream = await originalCapture(constraints);
      window.lastCaptured = stream;
      return stream;
    };
    window.station = {
      id: "test-station", hostId: "host", title: "Camera test", coverUrl: "",
      host: {id:"host",username:"host",displayName:"Host",avatar:""},
      visibility: "public", recordingVisibility: "private", status: "live",
      recordEnabled: false, recordingUrl: null, recordingDurationSec: 0,
      waveform: [], speakerCount: 1, listenerCount: 0, startedAt: Date.now(), endedAt: null,
    };
    const usage = { isVerified: true, secondsUsed: 0, remainingSeconds: null, limitSeconds: 1080 };
    window.fetch = async (url, options = {}) => {
      const path = String(url);
      const body = options.body ? JSON.parse(options.body) : {};
      window.requests.push({ path, body });
      if (path === "/api/radio/stations" && options.method === "POST") return Response.json({ station: window.station, usage });
      if (path.endsWith("/cover") && options.method === "PATCH") {
        window.station.coverUrl = body.coverUrl;
        return Response.json({ coverUrl: body.coverUrl });
      }
      if (path.endsWith("/ticket")) return Response.json({ wsPath: "/__test_ws", usage });
      if (path.endsWith("/sfu-session")) {
        if (body.action === "create") {
          await new Promise(resolve => setTimeout(resolve, 80));
          window.sfuReady = true;
          return Response.json({ mode: "cloudflare-sfu", sessionId: "test-session", sessionDescription: { type: "answer", sdp: "v=0" } });
        }
        if (body.action === "renegotiate") return Response.json({});
        if (!window.sfuReady) throw new Error("Published before media session was ready");
        if (body.tracks[0].location === "remote") {
          return Response.json({
            tracks: [{ ...body.tracks[0], mid: "remote-video-mid" }],
            sessionDescription: { type: "offer", sdp: "v=0" },
          });
        }
        await new Promise(resolve => setTimeout(resolve, 15));
        return Response.json({ tracks: body.tracks, sessionDescription: { type: "answer", sdp: "v=0" } });
      }
      return Response.json({ liveStations: location.search.includes("listener") ? [window.station] : [], episodes: [], usage });
    };
    class Socket {
      static OPEN = 1;
      readyState = 1;
      constructor() {
        window.socket = this;
        setTimeout(() => {
          this.onopen?.();
          this.emit("room:welcome", { self: { role: location.search.includes("listener") ? "listener" : "host", isMuted: false }, usage });
          this.emit("room:state", {
            speakers: [{userId:"host",username:"host",displayName:"Host",role:"host",isMuted:false,avatar:"",isVerified:true}],
            listeners: [], handRaiseQueue: [],
          });
        }, 0);
      }
      emit(event, data) { this.onmessage?.({ data: JSON.stringify({ event, data }) }); }
      send(raw) {
        const message = JSON.parse(raw);
        window.sent.push(message);
        if (message.event === "chat:send") this.emit("chat:message", {
          id: message.data.clientId, userId:"host", displayName:"Host", username:"host", role:"host",
          text:message.data.text, sentAt:Date.now(), avatar:"", isVerified:false,
        });
        if (message.event === "reaction:send") this.emit("reaction:burst", {
          ...message.data, id:crypto.randomUUID(), userId:"host", displayName:"Host", sentAt:Date.now(),
        });
      }
      close() { this.readyState = 3; }
    }
    window.WebSocket = Socket;
    class Peer {
      signalingState = "stable";
      transceivers = [];
      constructor() { window.peer = this; }
      addTransceiver(track, options) {
        const sender = { track: typeof track === "string" ? null : track, async replaceTrack(next) { this.track = next; } };
        const item = { mid: null, sender, options };
        this.transceivers.push(item);
        return item;
      }
      getSenders() { return this.transceivers.map(item => item.sender); }
      getTransceivers() { return this.transceivers; }
      async createOffer() {
        if (this.signalingState !== "stable") throw new Error("Concurrent SFU negotiation");
        return { type: "offer", sdp: "v=0" };
      }
      async setLocalDescription(description) {
        this.signalingState = description.type === "offer" ? "have-local-offer" : "stable";
        this.transceivers.forEach((item, index) => { item.mid ??= String(index); });
      }
      async setRemoteDescription(description) {
        this.signalingState = description.type === "offer" ? "have-remote-offer" : "stable";
      }
      async createAnswer() { return { type: "answer", sdp: "v=0" }; }
      close() { this.signalingState = "closed"; }
    }
    window.RTCPeerConnection = Peer;
  });
  const { port } = server.httpServer.address();
  await page.goto(`http://127.0.0.1:${port}/__radio_camera_test`);
  await page.waitForFunction(() => window.radio?.joinStation);
  await page.evaluate(() => window.radio.joinStation(window.station));
  await page.waitForFunction(() => window.sent.some(message =>
    message.event === "sfu:track_published" && message.data.kind === "audio"));
  assert.equal(await page.evaluate(() => typeof window.radio.toggleCamera), "undefined");
  assert.equal(await page.evaluate(() => window.mediaCalls.every(call => call.video === false)), true);
  assert.equal(await page.evaluate(() => window.peer.transceivers.find(item => item.sender.track?.kind === "audio").options.sendEncodings[0].maxBitrate), 24000);
  await page.evaluate(() => {
    window.audioTrack = window.peer.getSenders().find(sender => sender.track?.kind === "audio").track;
    window.radio.toggleMute();
  });
  await page.waitForFunction(() => window.audioTrack.enabled === false);
  await page.evaluate(() => window.radio.toggleMute());
  await page.waitForFunction(() => window.audioTrack.enabled === true);

  const subscriptions = await page.evaluate(() => window.requests.filter(request => request.body.tracks?.[0]?.location === "remote").length);
  await page.evaluate(() => window.socket.emit("sfu:track_published", {
    userId: "guest", sessionId: "guest-session", trackName: "guest-camera", kind: "video",
  }));
  assert.equal(await page.evaluate(() => window.requests.filter(request => request.body.tracks?.[0]?.location === "remote").length), subscriptions);
  await page.evaluate(() => window.socket.emit("role:changed", { role: "listener", isMuted: true }));
  await page.waitForFunction(() => window.radio.selfRole === "listener");
  assert.equal(await page.evaluate(() => window.audioTrack.readyState), "ended");
  const captures = await page.evaluate(() => window.mediaCalls.length);
  await page.evaluate(() => window.radio.toggleMute());
  assert.equal(await page.evaluate(() => window.mediaCalls.length), captures);

  await page.evaluate(() => window.socket.emit("role:changed", { role: "speaker", isMuted: false }));
  await page.waitForFunction(() => window.sent.filter(message => message.event === "sfu:track_published").length === 2);
  assert.equal(await page.evaluate(() => window.peer.transceivers.length), 2);
  await page.evaluate(() => window.radio.leaveStation());
  await page.waitForFunction(() => window.radio.connectionState === "idle");

  await page.goto(`http://127.0.0.1:${port}/__radio_camera_test?ui`);
  await page.getByRole("button", { name: "Go live with an audio broadcast" }).click();
  assert.equal(await page.getByLabel("Broadcast title").count(), 0);
  assert.equal(await page.getByText("Record Broadcast").count(), 0);
  await page.getByRole("button", { name: "Friends", exact: true }).click();
  await page.getByRole("button", { name: "Go Live", exact: true }).click();
  await page.locator(".ot-radio-cover-hero").waitFor();
  const createRequest = await page.evaluate(() => window.requests.find(request =>
    request.path === "/api/radio/stations" && request.body.visibility === "friends"));
  assert.ok(createRequest);
  assert.equal(createRequest.body.recordEnabled, undefined);
  assert.equal(await page.locator(".ot-radio-episodes-strip").count(), 0);
  await page.getByRole("button", { name: "Change live cover" }).click();
  await page.getByRole("button", { name: "Use Vinyl Session cover" }).click();
  await page.waitForFunction(() => document.querySelector(".ot-radio-cover-hero-image")?.getAttribute("src") === "/radio-covers/vinyl-session.jpg");
  assert.ok(await page.evaluate(() => window.requests.some(request => request.path.endsWith("/cover") && request.body.coverUrl === "/radio-covers/vinyl-session.jpg")));
  await page.getByLabel("Write a live broadcast comment").fill("Welcome everyone");
  await page.getByRole("button", { name: "Send comment", exact: true }).click();
  await page.locator(".ot-radio-live-chat").getByText("Welcome everyone", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Send Heat reaction", exact: true }).click();
  assert.ok(await page.evaluate(() => window.sent.some(message => message.event === "reaction:send")));
  assert.equal(await page.locator("video").count(), 0);
  await page.locator(".ot-radio-deck-inner").evaluate(element => { element.scrollTop = 0; });
  await page.screenshot({ path: "../../generated-artifacts/audio-live-mobile.png", fullPage: true });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);

  await page.goto(`http://127.0.0.1:${port}/__radio_camera_test?ui&listener`);
  await page.waitForFunction(() => document.querySelector("#live-avatar-test .home-story-avatar")?.classList.contains("is-radio-live"));
  assert.match(await page.locator("#live-avatar-test").getAttribute("aria-label"), /Open host profile\. Live now/);
  await page.locator("#live-avatar-test").click();
  await page.locator(".ot-radio-deck").waitFor();
  await page.getByLabel("Write a live broadcast comment").fill("Listening now");
  await page.getByRole("button", { name: "Send comment", exact: true }).click();
  await page.locator(".ot-radio-live-chat").getByText("Listening now", { exact: true }).waitFor();
  assert.equal(await page.evaluate(() => window.mediaCalls.length), 0);
  assert.equal(await page.evaluate(() => window.peer.getSenders().filter(sender => sender.track).length), 0);
  await page.evaluate(() => window.dispatchEvent(new CustomEvent("oldtime-radio-live-stations", {detail:[]})));
  await page.waitForFunction(() => !document.querySelector("#live-avatar-test .home-story-avatar")?.classList.contains("is-radio-live"));
  assert.equal(await page.locator("#live-avatar-test").getAttribute("aria-label"), "Open host profile");
  assert.deepEqual(errors, []);
});
