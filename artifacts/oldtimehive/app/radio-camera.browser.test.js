import test from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { createServer } from "vite";
import { fileURLToPath } from "node:url";

// Isolated test-only page: never part of the application build or its auth routes.
const harness = `<!doctype html><div id="root"></div><script type="module">
import React from "react";
import {createRoot} from "react-dom/client";
import {useLiveRadio} from "/src/radio/useLiveRadio.ts";
function Harness() {
  window.radio = useLiveRadio({
    getAuthToken: () => "test",
    getCurrentUser: () => ({id:"host",username:"host",displayName:"Host",avatar:""}),
    onToast: () => {},
  });
  return React.createElement("div", null, window.radio.connectionState);
}
createRoot(document.getElementById("root")).render(React.createElement(Harness));
</script>`;

test("speaker camera keeps audio alive, maps remote video, and stops on demotion or leave", { timeout: 60_000 }, async t => {
  const server = await createServer({
    configFile: fileURLToPath(new URL("../vite.config.ts", import.meta.url)),
    server: { port: 0, strictPort: false, host: "127.0.0.1" },
    plugins: [{
      name: "isolated-radio-camera-test",
      configureServer(server) {
        server.middlewares.use(async (req, res, next) => {
          if (req.url !== "/__radio_camera_test") return next();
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
  const page = await browser.newPage();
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
      if (path.endsWith("/ticket")) return Response.json({ wsPath: "/__test_ws", usage });
      if (path.endsWith("/sfu-session")) {
        if (body.action === "create") {
          await new Promise(resolve => setTimeout(resolve, 80));
          window.sfuReady = true;
          return Response.json({ mode: "cloudflare-sfu", sessionId: "test-session" });
        }
        if (body.action === "renegotiate") return Response.json({});
        if (!window.sfuReady) throw new Error("Published before media session was ready");
        if (body.tracks[0].location === "remote") {
          return Response.json({
            tracks: [{ ...body.tracks[0], mid: "remote-video-mid" }],
            sessionDescription: { type: "offer", sdp: "v=0", testVideo: true },
          });
        }
        await new Promise(resolve => setTimeout(resolve, 15));
        return Response.json({ tracks: body.tracks, sessionDescription: { type: "answer", sdp: "v=0" } });
      }
      return Response.json({ liveStations: [], episodes: [], usage });
    };
    class Socket {
      static OPEN = 1;
      readyState = 1;
      constructor() {
        window.socket = this;
        setTimeout(() => {
          this.onopen?.();
          this.emit("room:welcome", { self: { role: "host", isMuted: false }, usage });
          this.emit("room:state", { speakers: [], listeners: [], handRaiseQueue: [] });
        }, 0);
      }
      emit(event, data) { this.onmessage?.({ data: JSON.stringify({ event, data }) }); }
      send(raw) { window.sent.push(JSON.parse(raw)); }
      close() { this.readyState = 3; }
    }
    window.WebSocket = Socket;
    class Peer {
      signalingState = "stable";
      transceivers = [];
      constructor() { window.peer = this; }
      addTransceiver(track) {
        const sender = { track, async replaceTrack(next) { this.track = next; } };
        const item = { mid: null, sender };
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
        if (description.testVideo) {
          const track = window.lastCaptured?.getVideoTracks()[0];
          if (track) this.ontrack?.({ track, streams: [], transceiver: { mid: "remote-video-mid" } });
        }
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
  assert.equal(await page.evaluate(() => window.radio.isCameraOn), false);
  await page.evaluate(() => window.radio.toggleCamera());
  await page.waitForFunction(() => window.radio.isCameraOn);
  assert.equal(await page.evaluate(() => window.sent.filter(message =>
    message.event === "sfu:track_published" && message.data.kind === "video").length), 1);
  await page.evaluate(() => {
    window.cameraTrack = window.radio.localCameraStream.getVideoTracks()[0];
    window.audioTrack = window.peer.getSenders().find(sender => sender.track?.kind === "audio").track;
    window.radio.toggleCamera();
  });
  await page.waitForFunction(() => !window.radio.isCameraOn);
  assert.deepEqual(await page.evaluate(() => ({
    camera: window.cameraTrack.readyState,
    microphone: window.audioTrack.readyState,
  })), { camera: "ended", microphone: "live" });
  await page.evaluate(() => window.radio.toggleCamera());
  await page.waitForFunction(() => window.radio.isCameraOn);
  assert.equal(await page.evaluate(() => window.requests.filter(request =>
    request.body.tracks?.[0]?.trackName?.startsWith("camera-") &&
    request.body.tracks[0].location === "local").length), 1);

  await page.evaluate(() => window.socket.emit("sfu:track_published", {
    userId: "guest", sessionId: "guest-session", trackName: "guest-camera", kind: "video",
  }));
  await page.waitForFunction(() => window.radio.remoteVideoStreams.guest?.getVideoTracks().length === 1);
  await page.evaluate(() => {
    window.cameraTrack = window.radio.localCameraStream.getVideoTracks()[0];
    window.socket.emit("role:changed", { role: "listener", isMuted: true });
  });
  await page.waitForFunction(() => !window.radio.isCameraOn && window.radio.selfRole === "listener");
  assert.equal(await page.evaluate(() => window.cameraTrack.readyState), "ended");
  const captures = await page.evaluate(() => window.mediaCalls.length);
  await page.evaluate(() => window.radio.toggleCamera());
  assert.equal(await page.evaluate(() => window.mediaCalls.length), captures);

  await page.evaluate(() => window.socket.emit("role:changed", { role: "speaker", isMuted: false }));
  await page.waitForFunction(() => window.radio.selfRole === "speaker");
  await page.evaluate(() => {
    window.captureDelay = 150;
    window.radio.toggleCamera();
    window.socket.emit("role:changed", { role: "listener", isMuted: true });
  });
  await page.waitForFunction(() => !window.radio.isCameraLoading);
  assert.equal(await page.evaluate(() => window.lastCaptured.getVideoTracks()[0].readyState), "ended");
  assert.equal(await page.evaluate(() => window.radio.localCameraStream), null);
  await page.evaluate(() => window.radio.leaveStation());
  await page.waitForFunction(() => window.radio.connectionState === "idle");
  assert.equal(await page.evaluate(() => Object.keys(window.radio.remoteVideoStreams).length), 0);
  assert.deepEqual(errors, []);
});
