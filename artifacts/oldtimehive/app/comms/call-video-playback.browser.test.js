import test from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { createServer } from "vite";

test("receiver renders caller video after delayed tracks, rerenders, and camera replacement", { timeout: 60_000 }, async t => {
  const html = `<!doctype html><video id="remote" muted autoplay playsinline></video><script type="module">
import {bindCallVideoPlayback} from "/app/comms/call-video-playback.js";
window.remoteStream = new MediaStream();
window.bind = () => bindCallVideoPlayback(document.querySelector("video"),window.remoteStream,
 (visible,hasTrack)=>{document.querySelector("video").hidden=!hasTrack;window.showingVideo=visible;});
window.bind();
window.connect = async () => {
 window.sender=new RTCPeerConnection();window.receiver=new RTCPeerConnection();
 sender.onicecandidate=e=>e.candidate&&receiver.addIceCandidate(e.candidate);
 receiver.onicecandidate=e=>e.candidate&&sender.addIceCandidate(e.candidate);
 receiver.ontrack=e=>{remoteStream.addTrack(e.track);window.bind();};
 window.makeCamera = color => {
   const canvas=document.createElement("canvas");canvas.width=320;canvas.height=240;
   const ctx=canvas.getContext("2d");let frame=0;
   setInterval(()=>{ctx.fillStyle=color;ctx.fillRect(0,0,320,240);ctx.fillStyle="white";ctx.fillText(String(frame++),20,20);},40);
   return canvas.captureStream(20).getVideoTracks()[0];
 };
 window.videoSender=sender.addTrack(makeCamera("red"));
 await sender.setLocalDescription(await sender.createOffer());
 await receiver.setRemoteDescription(sender.localDescription);
 await receiver.setLocalDescription(await receiver.createAnswer());
 await sender.setRemoteDescription(receiver.localDescription);
};
window.ready=true;
</script>`;
  const server = await createServer({
    configFile: "vite.config.ts", server: { host: "127.0.0.1", port: 0, strictPort: false },
    plugins: [{ name: "call-video-test", configureServer(server) {
      server.middlewares.use(async (request, response, next) => {
        if (request.url !== "/__video_test") return next();
        response.setHeader("content-type", "text/html");
        response.end(await server.transformIndexHtml("/__video_test", html));
      });
    } }],
  });
  await server.listen();
  t.after(() => server.close());
  const browser = await chromium.launch({ executablePath: "/repl/tools/bin/chromium", args: ["--no-sandbox"] });
  t.after(() => browser.close());
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/__video_test`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => window.ready);
  assert.equal(await page.evaluate(() => window.showingVideo), false);
  await page.evaluate(() => window.connect());
  await page.waitForFunction(() => window.showingVideo && document.querySelector("video").videoWidth === 320);
  const initialFrames = await page.evaluate(() => document.querySelector("video").getVideoPlaybackQuality().totalVideoFrames);
  await page.evaluate(() => {
    const old = document.querySelector("video");
    const replacement = document.createElement("video");
    old.replaceWith(replacement);
    window.bind();
  });
  await page.waitForFunction(() => window.showingVideo && !document.querySelector("video").paused &&
    document.querySelector("video").videoWidth === 320);
  await page.evaluate(async () => {
    const old = window.videoSender.track;
    await window.videoSender.replaceTrack(window.makeCamera("blue"));
    old.stop();
  });
  await page.waitForFunction(() => {
    const video=document.querySelector("video");
    const canvas=document.createElement("canvas");canvas.width=1;canvas.height=1;
    const ctx=canvas.getContext("2d");ctx.drawImage(video,0,0,1,1);
    const pixel=ctx.getImageData(0,0,1,1).data;return pixel[2]>150&&pixel[0]<80;
  });
  assert.ok(initialFrames > 0);
  assert.deepEqual(errors, []);
  await page.evaluate(() => { window.sender.close(); window.receiver.close(); });
});
