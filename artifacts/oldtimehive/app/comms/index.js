import { api, mutate } from "../store.js";
import { icons as ic } from "../icons.js";
import "./call-redesign.css";
import {
  startCall, accept, decline, hangup, toggleMute, toggleCamera, flipCamera,
  toggleSpeaker, setMinimized, currentCall, onCallChange, onCallHistory,
  onCallEnded, installSignaling, duration, addVideo,
  toggleScreenShare, toggleScreenRecording, recordingDuration,
  setProcessedVideoStream,
} from "./calls.js";
import { BasicCallImageAdjustmentEngine, IMAGE_ADJUSTMENT_CONTROLS } from "../basic-image-adjustments.js";
import { openVoiceNote, closeVoiceNote, voiceBody, bindVoice } from "./voice-notes.js";
import { maintainSignalConnection } from "./signaling.js";

const CALL_EXTRA_SVGS = {
  screenShare: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="4" width="19" height="13" rx="2.5"/><path d="M8 21h8"/><path d="M12 17v4"/><path d="M12 13V8.5"/><path d="m9.5 11 2.5-2.5 2.5 2.5"/></svg>`,
  record: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4" fill="currentColor" stroke="none"/></svg>`,
  stopRec: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="12" r="8.5"/><rect x="9" y="9" width="6" height="6" rx="1.2" fill="currentColor" stroke="none"/></svg>`,
  smile: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M8.5 14.5s1.4 2 3.5 2 3.5-2 3.5-2"/><circle cx="9" cy="10" r="1" fill="currentColor" stroke="none"/><circle cx="15" cy="10" r="1" fill="currentColor" stroke="none"/></svg>`,
  more: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><circle cx="6" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="18" cy="12" r="1.8"/></svg>`,
  users: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
  captions: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M7 11h4M7 15h6M14 11h3"/></svg>`,
  adjust: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="2" fill="currentColor"/><circle cx="15" cy="12" r="2" fill="currentColor"/><circle cx="10" cy="18" r="2" fill="currentColor"/></svg>`,
};

const CALL_REACTIONS = ["👏", "😂", "😍", "❤️", "🔥"];

let ctxRef = { toast() {}, esc: value => String(value ?? "") };
let tick = null;
let postCallSummary = null;
let adjustmentEngine = null;

const callUiState = {
  reactionsOpen: false,
  moreSheetOpen: false,
  captionsOn: false,
  adjustmentsOpen: false,
  adjustmentKey: "brightness",
  pipExpanded: false,
};

function getAdjustmentEngine() {
  if (!adjustmentEngine) adjustmentEngine = new BasicCallImageAdjustmentEngine();
  return adjustmentEngine;
}

function syncAdjustmentsWithCall(call) {
  if (!call) {
    adjustmentEngine?.stop();
    adjustmentEngine = null;
    return;
  }
  const engine = getAdjustmentEngine();
  const hasRawVideo = call.localStream?.getVideoTracks()?.some(t => t.readyState === "live");
  if (!hasRawVideo) {
    if (call.processedStream) void setProcessedVideoStream(null);
    return;
  }
  const processed = engine.attachSource(call.localStream, { mirror: call.facing !== "environment" });
  const activeOut = engine.isActive() ? processed : null;
  if (call.processedStream !== activeOut) {
    void setProcessedVideoStream(activeOut);
  }
}

export function mountComms(ctx) {
  ctxRef = ctx || ctxRef;
  installSignaling();
  onCallHistory((convoId, label) => {
    import("../chat.js").then(module => module.logCall(convoId, label));
  });
  onCallEnded(call => {
    callUiState.reactionsOpen = false;
    callUiState.moreSheetOpen = false;
    callUiState.captionsOn = false;
    callUiState.adjustmentsOpen = false;
    callUiState.pipExpanded = false;
    adjustmentEngine?.stop();
    adjustmentEngine = null;
    postCallSummary = { ...call, phase: "rating", rating: 0, message: "" };
    draw();
  });
  onCallChange(() => {
    const active = currentCall();
    syncAdjustmentsWithCall(active);
    draw();
  });
  if (!tick) tick = setInterval(() => {
    maintainSignalConnection();
    if (currentCall()) draw();
  }, 1000);
  draw();
}

export function placeCall(ctx, convoId, video) {
  ctxRef = ctx || ctxRef;
  postCallSummary = null;
  callUiState.reactionsOpen = false;
  callUiState.moreSheetOpen = false;
  callUiState.adjustmentsOpen = false;
  callUiState.pipExpanded = false;
  startCall(convoId, video).catch(error => ctxRef.toast(error.message || "Call failed"));
}

export function joinActiveCall(convoId) {
  const call = currentCall();
  if (!call || (convoId && call.convoId !== convoId)) return false;
  if (call.phase === "incoming") {
    accept();
    setMinimized(false);
    return true;
  }
  setMinimized(false);
  return true;
}

export { openVoiceNote, closeVoiceNote, voiceBody, bindVoice, currentCall, onCallChange };

function spawnFloatingReaction(root, emoji) {
  const host = root.querySelector("#ot-cm-react-float-host");
  if (!host) return;
  const el = document.createElement("span");
  el.className = "ot-cm-float-emoji";
  el.textContent = emoji;
  el.style.left = `${18 + Math.round(Math.random() * 64)}%`;
  host.appendChild(el);
  setTimeout(() => el.remove(), 1850);
}

function draw() {
  let root = document.getElementById("ot-call");
  const call = currentCall();
  if (!call && !postCallSummary) { root?.remove(); return; }
  if (!root) {
    root = document.createElement("div");
    root.id = "ot-call";
    document.body.appendChild(root);
  }
  if (!call) {
    root.className = "ot-call ot-call-post";
    drawPostCall(root, postCallSummary);
    return;
  }
  postCallSummary = null;
  const me = api.me();
  const peer = api.user(call.peerLocalId || call.peer) || api.user(call.peer);
  const name = ctxRef.esc(peer?.name || "Contact");
  const avatar = ctxRef.esc(peer?.avatar || "");
  const myAvatar = ctxRef.esc(me?.avatar || "");
  const myInitial = ctxRef.esc((me?.name || me?.username || "M").slice(0, 1).toUpperCase());
  const adjustmentsActive = Boolean(adjustmentEngine?.isActive());

  if (call.minimized) {
    root.className = "ot-call min";
    root.dataset.signature = `min:${call.id}:${call.phase}:${call.recording}`;
    root.innerHTML = `<button id="ot-restore" type="button" aria-label="Return to call"><span class="ot-min-dot${call.recording ? " is-rec" : ""}"></span><span>${name}</span><small>${call.phase === "connected" ? duration() : ctxRef.esc(callStatus(call.phase))}</small></button>`;
    root.querySelector("#ot-restore").onclick = () => setMinimized(false);
    attachStreams(root, call);
    return;
  }

  root.className = "ot-call";
  const signature = JSON.stringify([
    call.id, call.phase, call.video, call.muted, call.speaker,
    call.cameraOn, call.facing, call.screenSharing, call.recording, name, call.detail,
    callUiState.reactionsOpen, callUiState.moreSheetOpen, callUiState.captionsOn,
    callUiState.adjustmentsOpen, callUiState.adjustmentKey, callUiState.pipExpanded, adjustmentsActive,
  ]);

  if (root.dataset.signature === signature && root.querySelector(".ot-call-active")) {
    const timer = root.querySelector("[data-call-duration]");
    if (timer) timer.textContent = call.phase === "connected" ? duration() : callStatus(call.phase);
    const topTimer = root.querySelector("[data-call-top-timer]");
    if (topTimer) topTimer.textContent = call.phase === "connected" ? duration() : callStatus(call.phase);
    const recTimer = root.querySelector("[data-call-rec-timer]");
    if (recTimer) recTimer.textContent = recordingDuration();
    const detail = root.querySelector("[data-call-detail]");
    if (detail) detail.textContent = call.detail || "";
    attachStreams(root, call);
    return;
  }
  root.dataset.signature = signature;

  const status = callStatus(call.phase);
  const timerText = call.phase === "connected" ? duration() : ctxRef.esc(status);
  const showSelfPip = Boolean(call.video || call.screenSharing || callUiState.adjustmentsOpen);
  const isIncoming = call.phase === "incoming";

  root.innerHTML = `<section class="ot-call-active ot-call-ios ${call.video ? "is-video" : "is-voice"}${call.screenSharing ? " is-sharing-screen" : ""}${call.recording ? " is-recording" : ""}${callUiState.adjustmentsOpen ? " is-adjustments-open" : ""}${callUiState.pipExpanded ? " is-pip-expanded" : ""}">
    <div class="ot-ios-backdrop" aria-hidden="true">${avatar ? `<img src="${avatar}" alt="" />` : ""}</div>
    <video id="ot-remote" class="ot-ios-remote-video" autoplay playsinline></video>
    <div class="ot-ios-scrim-top" aria-hidden="true"></div>
    <div class="ot-ios-scrim-bottom" aria-hidden="true"></div>

    <header class="ot-ios-top">
      <button id="ot-min" class="ot-ios-top-orb" type="button" aria-label="Minimize call" title="Minimize">${ic.back}</button>
      <div class="ot-ios-header-copy">
        <span class="ot-ios-caller-name">${name}</span>
        <span class="ot-ios-caller-sub" data-call-top-timer>${timerText}</span>
      </div>
      <div class="ot-ios-top-right">
        ${call.recording
          ? `<button type="button" id="ot-rec-pill" class="ot-ios-rec-pill" aria-label="Stop recording"><i aria-hidden="true"></i><span>REC</span><b data-call-rec-timer>${recordingDuration()}</b></button>`
          : (call.video && call.cameraOn && !call.screenSharing
            ? `<button type="button" id="ot-top-flip" class="ot-ios-top-orb" aria-label="Switch camera" title="Switch camera">${ic.flip}</button>`
            : `<button type="button" id="ot-cm-top-more" class="ot-ios-top-orb" aria-label="Call options">${CALL_EXTRA_SVGS.more}</button>`)}
      </div>
    </header>

    ${call.screenSharing ? `<div class="ot-ios-share-pill" role="status">
      <span>Sharing Screen</span>
      <button type="button" id="ot-stop-share-banner">Stop</button>
    </div>` : ""}

    <div class="ot-ios-center-stage">
      ${avatar
        ? `<img class="ot-call-avatar ot-ios-avatar" src="${avatar}" alt="" />`
        : `<div class="ot-call-avatar ot-ios-avatar ot-ios-avatar-fallback">${name.slice(0, 1).toUpperCase()}</div>`}
      <h2 class="ot-ios-center-name">${name}</h2>
      <p class="ot-ios-center-status" data-call-duration>${timerText}</p>
      <small class="ot-ios-center-detail" data-call-detail>${ctxRef.esc(call.detail || "")}</small>
      <button id="ot-audio-enable" class="ot-call-audio-enable" type="button" hidden>Tap to enable call audio</button>
    </div>
    <audio id="ot-remote-audio" autoplay playsinline aria-hidden="true"></audio>

    <div class="ot-ios-pip ot-self-view${call.screenSharing ? " is-screen-preview" : ""}${callUiState.pipExpanded ? " is-expanded" : ""}${callUiState.adjustmentsOpen ? " is-adjustments-stage" : ""}" id="ot-self-view" ${showSelfPip ? "" : "hidden"}>
      <video id="ot-local" autoplay playsinline muted ${(call.cameraOn || call.screenSharing) ? "" : "hidden"}></video>
      <div class="ot-ios-pip-off ot-self-off" ${(call.cameraOn || call.screenSharing) ? "hidden" : ""}>
        ${myAvatar
          ? `<img class="ot-ios-pip-avatar" src="${myAvatar}" alt="" />`
          : `<span class="ot-ios-pip-avatar ot-ios-pip-initial">${myInitial}</span>`}
        <span>Camera Off</span>
        ${callUiState.adjustmentsOpen ? `<button type="button" id="ot-stage-cam-on" class="ot-stage-cam-btn">Turn Camera On</button>` : ""}
      </div>
      ${call.muted && !callUiState.adjustmentsOpen ? `<span class="ot-ios-pip-muted" aria-hidden="true">${ic.mute}</span>` : ""}
      ${!callUiState.adjustmentsOpen && call.video && call.cameraOn && !call.screenSharing
        ? `<button type="button" id="ot-pip-flip" class="ot-ios-pip-flip" aria-label="Switch camera" title="Switch camera">${ic.flip}</button>`
        : ""}
    </div>

    <div class="ot-ios-react-host" id="ot-cm-react-float-host" aria-hidden="true"></div>

    <div class="ot-ios-bottom"${callUiState.adjustmentsOpen ? " hidden" : ""}>
      ${callUiState.captionsOn ? `<div class="ot-ios-captions" role="status">Live Captions On · Listening…</div>` : ""}

      <div class="ot-ios-reaction-tray" id="ot-cm-reaction-tray" ${callUiState.reactionsOpen ? "" : "hidden"}>
        ${CALL_REACTIONS.map(em => `<button type="button" data-call-react="${em}" aria-label="Send ${em} reaction">${em}</button>`).join("")}
      </div>

      ${!isIncoming ? `<div class="ot-ios-quickbar" role="toolbar" aria-label="Quick call extras">
        <button id="ot-adjust-toggle" class="ot-ios-qbtn${adjustmentsActive ? " is-active" : ""}" type="button" aria-label="Open basic image adjustments">
          ${CALL_EXTRA_SVGS.adjust}
          <span>Adjust</span>
        </button>
        <button id="ot-cm-react-toggle" class="ot-ios-qbtn${callUiState.reactionsOpen ? " is-active" : ""}" type="button" aria-label="Reactions" aria-pressed="${callUiState.reactionsOpen}">
          ${CALL_EXTRA_SVGS.smile}
          <span>React</span>
        </button>
        <button id="ot-quick-captions" class="ot-ios-qbtn${callUiState.captionsOn ? " is-active" : ""}" type="button" aria-label="Live Captions" aria-pressed="${callUiState.captionsOn}">
          ${CALL_EXTRA_SVGS.captions}
          <span>Captions</span>
        </button>
      </div>` : ""}

      <div class="ot-ios-dock${isIncoming ? " is-incoming" : ""}">
        ${isIncoming
          ? `<button id="ot-no" class="ot-ios-ctl is-decline" type="button" aria-label="Decline call"><span class="ot-ios-ctl-orb">${ic.close}</span><small>Decline</small></button>
             <button id="ot-yes" class="ot-ios-ctl is-accept" type="button" aria-label="Answer call"><span class="ot-ios-ctl-orb">${ic.phone}</span><small>Answer</small></button>`
          : `<button id="ot-spk" class="ot-ios-ctl${call.speaker ? " is-selected" : ""}" type="button" aria-label="${call.speaker ? "Switch to earpiece" : "Switch to speaker"}" aria-pressed="${call.speaker}">
               <span class="ot-ios-ctl-orb">${call.speaker ? ic.volume : ic.mute}</span>
               <small>${call.speaker ? "Speaker" : "Audio"}</small>
             </button>
             ${call.video
               ? `<button id="ot-cam" class="ot-ios-ctl${call.cameraOn ? "" : " is-selected"}" type="button" aria-label="${call.cameraOn ? "Turn camera off" : "Turn camera on"}" aria-pressed="${call.cameraOn}">
                    <span class="ot-ios-ctl-orb">${ic.videoCall}</span>
                    <small>${call.cameraOn ? "Camera" : "Cam Off"}</small>
                  </button>`
               : `<button id="ot-addcam" class="ot-ios-ctl" type="button" aria-label="Turn video on">
                    <span class="ot-ios-ctl-orb">${ic.videoCall}</span>
                    <small>Video</small>
                  </button>`}
             <button id="ot-mute" class="ot-ios-ctl${call.muted ? " is-selected" : ""}" type="button" aria-label="${call.muted ? "Unmute microphone" : "Mute microphone"}" aria-pressed="${call.muted}">
               <span class="ot-ios-ctl-orb">${call.muted ? ic.mute : ic.mic}</span>
               <small>${call.muted ? "Unmute" : "Mute"}</small>
             </button>
             <button id="ot-cm-more-toggle" class="ot-ios-ctl${callUiState.moreSheetOpen ? " is-selected" : ""}" type="button" aria-label="More call options" aria-pressed="${callUiState.moreSheetOpen}">
               <span class="ot-ios-ctl-orb">${CALL_EXTRA_SVGS.more}</span>
               <small>More</small>
             </button>
             <button id="ot-end" class="ot-ios-ctl is-end" type="button" aria-label="End call">
               <span class="ot-ios-ctl-orb">${ic.phone}</span>
               <small>${call.phase === "failed" ? "Close" : "End"}</small>
             </button>`}
      </div>
      <div class="ot-ios-home-bar" aria-hidden="true"></div>
    </div>

    <div id="ot-adjustments-host" class="ot-adjustments-host"${callUiState.adjustmentsOpen ? "" : " hidden"}></div>

    <div class="ot-ios-sheet-backdrop" id="ot-cm-sheet-backdrop" ${callUiState.moreSheetOpen ? "" : "hidden"}>
      <div class="ot-ios-sheet" role="menu" aria-label="Call options">
        <div class="ot-ios-sheet-grab" aria-hidden="true"></div>
        <div class="ot-ios-sheet-group">
          <button type="button" class="ot-ios-sheet-row" id="ot-sheet-adjust">
            <span class="ot-ios-sheet-left">${CALL_EXTRA_SVGS.adjust}<span>Image Adjustments</span></span>
            <span class="ot-ios-sheet-val">${adjustmentsActive ? "On" : "Brightness &amp; contrast"}</span>
          </button>
          <button type="button" class="ot-ios-sheet-row" id="ot-share-screen">
            <span class="ot-ios-sheet-left">${CALL_EXTRA_SVGS.screenShare}<span>${call.screenSharing ? "Stop Sharing" : "Share Screen"}</span></span>
            <span class="ot-ios-sheet-val">${call.screenSharing ? "Live" : ""}</span>
          </button>
          <button type="button" class="ot-ios-sheet-row" id="ot-record-call">
            <span class="ot-ios-sheet-left">${call.recording ? CALL_EXTRA_SVGS.stopRec : CALL_EXTRA_SVGS.record}<span>${call.recording ? "Stop Recording" : "Record Call"}</span></span>
            <span class="ot-ios-sheet-val${call.recording ? " is-rec" : ""}">${call.recording ? recordingDuration() : ""}</span>
          </button>
        </div>
        <div class="ot-ios-sheet-group">
          ${call.video && call.cameraOn && !call.screenSharing ? `<button type="button" class="ot-ios-sheet-row" id="ot-sheet-flip">
            <span class="ot-ios-sheet-left">${ic.flip}<span>Switch Camera</span></span>
            <span class="ot-ios-sheet-val">${call.facing === "environment" ? "Back" : "Front"}</span>
          </button>` : ""}
          <button type="button" class="ot-ios-sheet-row" id="ot-cm-sheet-captions">
            <span class="ot-ios-sheet-left">${CALL_EXTRA_SVGS.captions}<span>Live Captions</span></span>
            <span class="ot-ios-sheet-val">${callUiState.captionsOn ? "On" : "Off"}</span>
          </button>
          <button type="button" class="ot-ios-sheet-row" id="ot-cm-sheet-people">
            <span class="ot-ios-sheet-left">${CALL_EXTRA_SVGS.users}<span>On This Call</span></span>
            <span class="ot-ios-sheet-val">You &amp; ${name}</span>
          </button>
        </div>
      </div>
    </div>
  </section>`;

  // Wire primary call buttons
  root.querySelector("#ot-yes")?.addEventListener("click", accept);
  root.querySelector("#ot-no")?.addEventListener("click", decline);
  root.querySelector("#ot-mute")?.addEventListener("click", toggleMute);
  root.querySelector("#ot-spk")?.addEventListener("click", toggleSpeaker);
  root.querySelector("#ot-cam")?.addEventListener("click", toggleCamera);

  const handleFlip = () => flipCamera().catch(() => {});
  root.querySelector("#ot-pip-flip")?.addEventListener("click", e => {
    e.stopPropagation();
    handleFlip();
  });
  root.querySelector("#ot-top-flip")?.addEventListener("click", handleFlip);
  root.querySelector("#ot-sheet-flip")?.addEventListener("click", () => {
    callUiState.moreSheetOpen = false;
    handleFlip();
  });

  // Tapping self-view PiP expands/collapses it when adjustment controls are closed.
  root.querySelector("#ot-self-view")?.addEventListener("click", () => {
    if (callUiState.adjustmentsOpen) return;
    callUiState.pipExpanded = !callUiState.pipExpanded;
    draw();
  });

  root.querySelector("#ot-addcam")?.addEventListener("click", () =>
    addVideo().catch(err => ctxRef.toast(err?.message || "Camera unavailable"))
  );

  const openAdjustments = () => {
    callUiState.adjustmentsOpen = true;
    callUiState.moreSheetOpen = false;
    callUiState.reactionsOpen = false;
    callUiState.pipExpanded = false;
    draw();
  };
  root.querySelector("#ot-adjust-toggle")?.addEventListener("click", openAdjustments);
  root.querySelector("#ot-sheet-adjust")?.addEventListener("click", openAdjustments);

  root.querySelector("#ot-cm-react-toggle")?.addEventListener("click", () => {
    callUiState.reactionsOpen = !callUiState.reactionsOpen;
    callUiState.moreSheetOpen = false;
    draw();
  });
  root.querySelectorAll("[data-call-react]").forEach(btn => {
    btn.addEventListener("click", () => {
      spawnFloatingReaction(root, btn.dataset.callReact);
    });
  });

  const toggleCaptions = () => {
    callUiState.captionsOn = !callUiState.captionsOn;
    callUiState.moreSheetOpen = false;
    draw();
  };
  root.querySelector("#ot-quick-captions")?.addEventListener("click", toggleCaptions);
  root.querySelector("#ot-cm-sheet-captions")?.addEventListener("click", toggleCaptions);

  const toggleMoreSheet = () => {
    callUiState.moreSheetOpen = !callUiState.moreSheetOpen;
    callUiState.reactionsOpen = false;
    draw();
  };
  root.querySelector("#ot-cm-more-toggle")?.addEventListener("click", toggleMoreSheet);
  root.querySelector("#ot-cm-top-more")?.addEventListener("click", toggleMoreSheet);
  root.querySelector("#ot-cm-sheet-backdrop")?.addEventListener("click", e => {
    if (e.target.id === "ot-cm-sheet-backdrop") {
      callUiState.moreSheetOpen = false;
      draw();
    }
  });
  root.querySelector("#ot-cm-sheet-people")?.addEventListener("click", () => {
    callUiState.moreSheetOpen = false;
    draw();
    ctxRef.toast(`On a call with ${peer?.name || "Contact"}`);
  });

  root.querySelector("#ot-share-screen")?.addEventListener("click", () => {
    callUiState.moreSheetOpen = false;
    toggleScreenShare()
      .then(active => ctxRef.toast(active ? "Sharing your screen" : "Stopped sharing screen"))
      .catch(err => ctxRef.toast(err?.message || "Screen sharing was cancelled."));
  });
  root.querySelector("#ot-stop-share-banner")?.addEventListener("click", () => {
    toggleScreenShare().then(() => ctxRef.toast("Stopped sharing screen")).catch(() => {});
  });
  const handleRecordToggle = () => {
    callUiState.moreSheetOpen = false;
    toggleScreenRecording()
      .then(active => ctxRef.toast(active ? "Recording started" : "Recording saved to your device"))
      .catch(err => ctxRef.toast(err?.message || "Could not start recording."));
  };
  root.querySelector("#ot-record-call")?.addEventListener("click", handleRecordToggle);
  root.querySelector("#ot-rec-pill")?.addEventListener("click", handleRecordToggle);
  root.querySelector("#ot-min")?.addEventListener("click", () => setMinimized(true));
  root.querySelector("#ot-end")?.addEventListener("click", hangup);

  root.querySelector("#ot-stage-cam-on")?.addEventListener("click", e => {
    e.stopPropagation();
    const active = currentCall();
    if (!active) return;
    if (!active.video) {
      addVideo().catch(err => ctxRef.toast(err?.message || "Camera unavailable"));
    } else if (!active.cameraOn) {
      toggleCamera();
    }
  });

  if (callUiState.adjustmentsOpen) {
    renderAdjustmentDrawer(root, call);
  }
  attachStreams(root, call);
}

function renderAdjustmentDrawer(root, call) {
  const host = root.querySelector("#ot-adjustments-host");
  if (!host) return;
  const engine = getAdjustmentEngine();
  const state = engine.getState();
  const control = IMAGE_ADJUSTMENT_CONTROLS.find(item => item.key === callUiState.adjustmentKey)
    || IMAGE_ADJUSTMENT_CONTROLS[0];
  host.innerHTML = `<div class="ot-call-adjust-dock" role="dialog" aria-label="Basic image adjustments">
    <div class="ot-call-adjust-header">
      <strong>Image Adjustments</strong>
      <div>
        <button type="button" data-call-adjust-reset>Reset</button>
        <button type="button" data-call-adjust-done>Done</button>
      </div>
    </div>
    <div class="ot-call-adjust-tabs" role="tablist" aria-label="Choose an adjustment">
      ${IMAGE_ADJUSTMENT_CONTROLS.map(item => `<button type="button"
        class="${item.key === control.key ? "is-active" : ""}"
        role="tab"
        aria-selected="${item.key === control.key}"
        data-call-adjust-key="${item.key}">${item.label}</button>`).join("")}
    </div>
    <label class="ot-call-adjust-slider">
      <span>${control.label}</span>
      <input type="range" min="${control.min}" max="${control.max}" step="1"
        value="${state[control.key] ?? 0}" data-call-adjust-value="${control.key}"
        aria-label="${control.label}" />
      <output data-call-adjust-output>${state[control.key] ?? 0}</output>
    </label>
    ${call?.cameraOn ? "" : `<p class="ot-call-adjust-note">Turn on your camera to preview these adjustments.</p>`}
  </div>`;

  host.querySelector("[data-call-adjust-done]")?.addEventListener("click", () => {
    callUiState.adjustmentsOpen = false;
    draw();
  });
  host.querySelector("[data-call-adjust-reset]")?.addEventListener("click", () => {
    engine.reset();
    syncAdjustmentsWithCall(currentCall());
    renderAdjustmentDrawer(root, currentCall() || call);
    updateAdjustmentButton(root);
  });
  host.querySelectorAll("[data-call-adjust-key]").forEach(button => {
    button.addEventListener("click", () => {
      callUiState.adjustmentKey = button.dataset.callAdjustKey;
      renderAdjustmentDrawer(root, currentCall() || call);
    });
  });
  host.querySelector("[data-call-adjust-value]")?.addEventListener("input", event => {
    const key = event.target.dataset.callAdjustValue;
    const value = Number(event.target.value);
    engine.updateState({ [key]: value });
    syncAdjustmentsWithCall(currentCall());
    const output = host.querySelector("[data-call-adjust-output]");
    if (output) output.value = String(value);
    updateAdjustmentButton(root);
  });
}

function updateAdjustmentButton(root) {
  const button = root.querySelector("#ot-adjust-toggle");
  button?.classList.toggle("is-active", Boolean(adjustmentEngine?.isActive()));
}

function callStatus(phase) {
  return ({
    incoming: "Incoming call",
    outgoing: "Calling…",
    ringing: "Ringing…",
    connecting: "Connecting…",
    connected: "Connected",
    failed: "Call failed",
  })[phase] || phase;
}

function attachStreams(root, call) {
  const remote = root.querySelector("#ot-remote");
  const remoteAudio = root.querySelector("#ot-remote-audio");
  const enableAudio = root.querySelector("#ot-audio-enable");
  const local = root.querySelector("#ot-local");
  if (remote && remote.srcObject !== call.remoteStream) remote.srcObject = call.remoteStream;
  if (remote) remote.muted = true;
  if (remoteAudio && remoteAudio.srcObject !== call.remoteStream) remoteAudio.srcObject = call.remoteStream;
  if (remoteAudio && call.phase !== "incoming" && call.remoteStream?.getAudioTracks().length) {
    remoteAudio.play().then(() => {
      if (enableAudio) enableAudio.hidden = true;
    }).catch(() => {
      if (enableAudio) enableAudio.hidden = false;
    });
  }
  if (enableAudio) enableAudio.onclick = () => {
    remoteAudio?.play().then(() => { enableAudio.hidden = true; }).catch(() => {});
  };
  const activeLocalPreview =
    (call.screenSharing && call.screenStream) ||
    (call.processedStream && call.processedStream.getVideoTracks().some(t => t.readyState === "live") ? call.processedStream : null) ||
    call.localStream;
  if (local && activeLocalPreview && local.srcObject !== activeLocalPreview) {
    local.srcObject = activeLocalPreview;
  }
  if (local) {
    // Only CSS-mirror raw front camera; processed canvas already handles mirror cleanly
    const shouldMirror = !call.screenSharing && !call.processedStream && call.facing !== "environment";
    local.classList.toggle("is-mirrored", shouldMirror);
  }
  if (remote) {
    const hasVideo = call.remoteStream?.getVideoTracks().some(track => track.readyState === "live");
    remote.hidden = !hasVideo;
    const avatar = root.querySelector(".ot-call-avatar");
    if (avatar) avatar.hidden = !!hasVideo;
    root.querySelector(".ot-call-active")?.classList.toggle("has-remote-video", !!hasVideo);
  }
  if (local) {
    const hasLiveLocal = activeLocalPreview?.getVideoTracks().some(track => track.readyState === "live");
    local.hidden = (!call.cameraOn && !call.screenSharing) || !hasLiveLocal;
    const off = root.querySelector(".ot-self-off");
    if (off) off.hidden = !local.hidden;
  }
  const selfView = root.querySelector(".ot-self-view");
  if (selfView) selfView.hidden = !(call.video || call.screenSharing || callUiState.adjustmentsOpen);
}

const POST_CALL_SVGS = {
  close: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>`,
  thumbUp: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h4m0 11V10l3.2-6.4A1.8 1.8 0 0 1 15 4.4V9h4.3a2 2 0 0 1 2 2.3l-1.1 7.2A2.5 2.5 0 0 1 17.7 21H9z"/></svg>`,
  thumbDown: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 3h4a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-4m0-11v11l-3.2 6.4A1.8 1.8 0 0 1 9 19.6V15H4.7a2 2 0 0 1-2-2.3l1.1-7.2A2.5 2.5 0 0 1 6.3 3H15z"/></svg>`,
  videoCam: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="6" width="13.5" height="12" rx="2.8" fill="currentColor"/><path d="M17 10.2l4.5-2.7v9L17 13.8z" fill="currentColor"/></svg>`,
  phone: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 10.8a15.2 15.2 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.24c1.12.37 2.33.57 3.6.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1C10.6 21 3 13.4 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.27.2 2.48.57 3.6a1 1 0 0 1-.25 1l-2.22 2.2z" fill="currentColor"/></svg>`,
};

function drawPostCall(root, call) {
  if (!call) return;
  const outcome = call.outcome === "no-answer" ? "no-answer" : "ended";
  const signature = `post:${call.id}:${outcome}:${call.rating || 0}`;
  if (root.dataset.signature === signature && root.querySelector(".ot-call-ended-screen, .ot-call-noanswer-screen")) return;
  root.dataset.signature = signature;

  const peer = api.user(call.peerLocalId || call.peer) || api.user(call.peer);
  const displayName = ctxRef.esc(peer?.name || peer?.username || "Contact");
  const initial = ctxRef.esc((peer?.name || peer?.username || "O").trim().slice(0, 1).toUpperCase() || "O");
  const avatar = ctxRef.esc(peer?.avatar || "");
  const avatarMarkup = avatar ? `<img src="${avatar}" alt="" />` : `<span>${initial}</span>`;

  if (outcome === "no-answer") {
    root.innerHTML = `<section class="ot-call-noanswer-screen" role="dialog" aria-modal="true" aria-label="No Answer">
      <div class="ot-call-noanswer-hero">
        <div class="ot-call-noanswer-avatar">${avatarMarkup}</div>
        <h2>${displayName}</h2>
        <p class="ot-call-noanswer-status">No Answer</p>
        <button type="button" id="ot-call-report" class="ot-call-report-btn">Report problem</button>
      </div>
      <div class="ot-call-noanswer-actions">
        <button type="button" id="ot-noanswer-close" class="ot-call-noanswer-btn is-close" aria-label="Close">
          <span class="ot-call-noanswer-orb">${POST_CALL_SVGS.close}</span>
          <span>Close</span>
        </button>
        <button type="button" id="ot-noanswer-retry" class="ot-call-noanswer-btn is-retry" aria-label="Call again">
          <span class="ot-call-noanswer-orb">${call.video ? POST_CALL_SVGS.videoCam : POST_CALL_SVGS.phone}</span>
          <span>Call again</span>
        </button>
      </div>
    </section>`;

    root.querySelector("#ot-noanswer-close").onclick = dismissPostCall;
    root.querySelector("#ot-noanswer-retry").onclick = () => {
      const targetConvo = call.convoId;
      const isVideo = !!call.video;
      dismissPostCall();
      placeCall(ctxRef, targetConvo, isVideo);
    };
    root.querySelector("#ot-call-report").onclick = () => {
      try {
        mutate(db => {
          db.callFeedback = Array.isArray(db.callFeedback) ? db.callFeedback : [];
          db.callFeedback.unshift({
            id: call.id,
            user: api.me()?.id || "",
            peer: call.peer,
            convoId: call.convoId,
            video: !!call.video,
            durationSeconds: 0,
            rating: 1,
            message: "Reported no-answer call problem",
            created: Date.now(),
          });
        });
      } catch {}
      ctxRef.toast("Thanks for reporting. We'll review this call issue.");
    };
    return;
  }

  root.innerHTML = `<section class="ot-call-ended-screen" role="dialog" aria-modal="true" aria-label="Call ended">
    <button type="button" id="ot-post-close" class="ot-call-screen-close" aria-label="Close">${POST_CALL_SVGS.close}</button>
    <div class="ot-call-ended-hero">
      <div class="ot-call-ended-avatar">${avatarMarkup}</div>
      <h2>${displayName}</h2>
      <p class="ot-call-ended-status">Call ended</p>
      <p class="ot-call-ended-duration">${ctxRef.esc(call.duration || "0:00")}</p>
    </div>
    <div class="ot-call-quality-block">
      <p class="ot-call-quality-prompt">How was your call?</p>
      <div class="ot-call-quality-actions" role="group" aria-label="Call quality feedback">
        <button type="button" class="ot-call-quality-btn${call.rating === 5 ? " is-picked" : ""}" data-call-quality="good" aria-label="Good call quality">
          <span class="ot-call-quality-circle">${POST_CALL_SVGS.thumbUp}</span>
          <span>Good</span>
        </button>
        <button type="button" class="ot-call-quality-btn${call.rating === 1 ? " is-picked" : ""}" data-call-quality="bad" aria-label="Not good call quality">
          <span class="ot-call-quality-circle">${POST_CALL_SVGS.thumbDown}</span>
          <span>Not good</span>
        </button>
      </div>
    </div>
    <p class="ot-call-ended-footer">
      Call ratings help us keep audio and video smooth and reliable.
      <button type="button" id="ot-call-privacy-link">Learn more</button>
    </p>
  </section>`;

  root.querySelector("#ot-post-close").onclick = dismissPostCall;
  root.querySelector("#ot-call-privacy-link").onclick = () => {
    ctxRef.toast("Call quality ratings only help improve audio and video reliability.");
  };
  root.querySelectorAll("[data-call-quality]").forEach(btn => {
    btn.onclick = () => {
      const good = btn.dataset.callQuality === "good";
      call.rating = good ? 5 : 1;
      btn.classList.add("is-picked");
      try {
        mutate(db => {
          db.callFeedback = Array.isArray(db.callFeedback) ? db.callFeedback : [];
          db.callFeedback.unshift({
            id: call.id,
            user: api.me()?.id || "",
            peer: call.peer,
            convoId: call.convoId,
            video: !!call.video,
            durationSeconds: call.seconds || 0,
            rating: call.rating,
            message: good ? "Good" : "Not good",
            created: Date.now(),
          });
        });
      } catch {}
      ctxRef.toast("Thanks for your feedback");
      window.setTimeout(dismissPostCall, 240);
    };
  });
}

function dismissPostCall() {
  postCallSummary = null;
  draw();
}
