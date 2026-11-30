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
import {
  CallFaceStudioEngine,
  PORTRAIT_FILTERS,
  PORTRAIT_FILTER_CATEGORIES,
  CALL_BEAUTY_SLIDERS,
  BEAUTY_TOOL_ICONS,
  BACKDROP_PRESETS,
  ANIMATED_GLASSES,
  HAIRSTYLE_CATALOG,
  HAIR_COLORS,
  FUNNY_ACCESSORIES,
  CARTOON_MASCOTS,
  AVATAR_OPTIONS,
} from "./call-face-studio.js";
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
  sparkles: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/><path d="M19 3v3M20.5 4.5h-3M5 17v3M6.5 18.5h-3"/></svg>`,
  shuffle: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>`,
  check: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`,
  reset: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>`,
};

const CALL_REACTIONS = ["👏", "😂", "😍", "❤️", "🔥"];

const STUDIO_TABS = [
  { id: "faces", label: "Faces" },
  { id: "glasses", label: "Glasses" },
  { id: "hair", label: "Hair" },
  { id: "fun", label: "Fun" },
  { id: "looks", label: "Looks" },
  { id: "glow", label: "Glow" },
  { id: "blur", label: "Blur" },
  { id: "avatar", label: "Avatar" },
];

const AVATAR_PART_TABS = [
  { id: "skinTone", label: "Skin" },
  { id: "hairStyle", label: "Hair" },
  { id: "hairColor", label: "Color" },
  { id: "eyeStyle", label: "Eyes" },
  { id: "eyeColor", label: "Iris" },
  { id: "faceShape", label: "Shape" },
  { id: "mood", label: "Mood" },
  { id: "blush", label: "Cheeks" },
  { id: "outfitColor", label: "Top" },
];

let ctxRef = { toast() {}, esc: value => String(value ?? "") };
let tick = null;
let postCallSummary = null;
let studioEngine = null;

const callUiState = {
  reactionsOpen: false,
  moreSheetOpen: false,
  captionsOn: false,
  studioOpen: false,
  studioTab: "faces",
  filterCategory: "all",
  beautyKey: "smooth",
  avatarPart: "skinTone",
  pipExpanded: false,
};

function getStudioEngine() {
  if (!studioEngine) studioEngine = new CallFaceStudioEngine();
  return studioEngine;
}

function syncStudioWithCall(call) {
  if (!call) {
    studioEngine?.stop();
    return;
  }
  const engine = getStudioEngine();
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
    callUiState.studioOpen = false;
    callUiState.pipExpanded = false;
    studioEngine?.stop();
    postCallSummary = { ...call, phase: "rating", rating: 0, message: "" };
    draw();
  });
  onCallChange(() => {
    const active = currentCall();
    syncStudioWithCall(active);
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
  callUiState.studioOpen = false;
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
  const peer = api.user(call.peer);
  const name = ctxRef.esc(peer?.name || "Contact");
  const avatar = ctxRef.esc(peer?.avatar || "");
  const myAvatar = ctxRef.esc(me?.avatar || "");
  const myInitial = ctxRef.esc((me?.name || me?.username || "M").slice(0, 1).toUpperCase());
  const studioCount = studioEngine ? studioEngine.activeCount() : 0;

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
    callUiState.studioOpen, callUiState.pipExpanded, callUiState.studioOpen ? -1 : studioCount,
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
  const showSelfPip = Boolean(call.video || call.screenSharing || callUiState.studioOpen);
  const isIncoming = call.phase === "incoming";

  root.innerHTML = `<section class="ot-call-active ot-call-ios ${call.video ? "is-video" : "is-voice"}${call.screenSharing ? " is-sharing-screen" : ""}${call.recording ? " is-recording" : ""}${callUiState.studioOpen ? " is-studio-open" : ""}${callUiState.pipExpanded ? " is-pip-expanded" : ""}">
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

    <div class="ot-ios-pip ot-self-view${call.screenSharing ? " is-screen-preview" : ""}${callUiState.pipExpanded ? " is-expanded" : ""}${callUiState.studioOpen ? " is-studio-stage" : ""}" id="ot-self-view" ${showSelfPip ? "" : "hidden"}>
      <video id="ot-local" autoplay playsinline muted ${(call.cameraOn || call.screenSharing) ? "" : "hidden"}></video>
      <div class="ot-ios-pip-off ot-self-off" ${(call.cameraOn || call.screenSharing) ? "hidden" : ""}>
        ${myAvatar
          ? `<img class="ot-ios-pip-avatar" src="${myAvatar}" alt="" />`
          : `<span class="ot-ios-pip-avatar ot-ios-pip-initial">${myInitial}</span>`}
        <span>Camera Off</span>
        ${callUiState.studioOpen ? `<button type="button" id="ot-stage-cam-on" class="ot-stage-cam-btn">Turn Camera On</button>` : ""}
      </div>
      ${call.muted && !callUiState.studioOpen ? `<span class="ot-ios-pip-muted" aria-hidden="true">${ic.mute}</span>` : ""}
      ${!callUiState.studioOpen && call.video && call.cameraOn && !call.screenSharing
        ? `<button type="button" id="ot-pip-flip" class="ot-ios-pip-flip" aria-label="Switch camera" title="Switch camera">${ic.flip}</button>`
        : ""}
      ${studioCount > 0 && !callUiState.studioOpen
        ? `<span class="ot-ios-pip-fx-dot" aria-label="${studioCount} filters active">${CALL_EXTRA_SVGS.sparkles}</span>`
        : ""}
    </div>

    <div class="ot-ios-react-host" id="ot-cm-react-float-host" aria-hidden="true"></div>

    <div class="ot-ios-bottom"${callUiState.studioOpen ? " hidden" : ""}>
      ${callUiState.captionsOn ? `<div class="ot-ios-captions" role="status">Live Captions On · Listening…</div>` : ""}

      <div class="ot-ios-reaction-tray" id="ot-cm-reaction-tray" ${callUiState.reactionsOpen ? "" : "hidden"}>
        ${CALL_REACTIONS.map(em => `<button type="button" data-call-react="${em}" aria-label="Send ${em} reaction">${em}</button>`).join("")}
      </div>

      ${!isIncoming ? `<div class="ot-ios-quickbar" role="toolbar" aria-label="Quick call extras">
        <button id="ot-studio-toggle" class="ot-ios-qbtn${studioCount > 0 ? " is-active" : ""}" type="button" aria-label="Open Face Filters">
          ${CALL_EXTRA_SVGS.sparkles}
          <span>${studioCount > 0 ? `Filters · ${studioCount}` : "Filters"}</span>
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

    <div id="ot-studio-host" class="ot-studio-host"${callUiState.studioOpen ? "" : " hidden"}></div>

    <div class="ot-ios-sheet-backdrop" id="ot-cm-sheet-backdrop" ${callUiState.moreSheetOpen ? "" : "hidden"}>
      <div class="ot-ios-sheet" role="menu" aria-label="Call options">
        <div class="ot-ios-sheet-grab" aria-hidden="true"></div>
        <div class="ot-ios-sheet-group">
          <button type="button" class="ot-ios-sheet-row" id="ot-sheet-studio">
            <span class="ot-ios-sheet-left">${CALL_EXTRA_SVGS.sparkles}<span>Filters &amp; Faces</span></span>
            <span class="ot-ios-sheet-val">${studioCount > 0 ? `${studioCount} active` : "Faces, Hair & Blur"}</span>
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

  // Tapping self-view PiP expands/collapses it when Studio drawer isn't open
  root.querySelector("#ot-self-view")?.addEventListener("click", () => {
    if (callUiState.studioOpen) return;
    callUiState.pipExpanded = !callUiState.pipExpanded;
    draw();
  });

  root.querySelector("#ot-addcam")?.addEventListener("click", () =>
    addVideo().catch(err => ctxRef.toast(err?.message || "Camera unavailable"))
  );

  const openStudio = () => {
    callUiState.studioOpen = true;
    callUiState.moreSheetOpen = false;
    callUiState.reactionsOpen = false;
    callUiState.pipExpanded = false;
    draw();
  };
  root.querySelector("#ot-studio-toggle")?.addEventListener("click", openStudio);
  root.querySelector("#ot-sheet-studio")?.addEventListener("click", openStudio);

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

  if (callUiState.studioOpen) {
    renderStudioDrawer(root, call);
  }
  attachStreams(root, call);
}

// ======================= SNAPCHAT-STYLE FLOATING LENS CAROUSEL =======================
function renderStudioDrawer(root, call) {
  const host = root.querySelector("#ot-studio-host");
  if (!host) return;
  const engine = getStudioEngine();
  const st = engine.getState();
  const activeCount = engine.activeCount();
  const tab = callUiState.studioTab;

  const updateStudio = (patch) => {
    engine.updateState(patch);
    syncStudioWithCall(currentCall());
    renderStudioDrawer(root, currentCall() || call);
    updateStudioBadgeOnly(root);
  };

  let miniBarHtml = "";
  let carouselHtml = "";

  if (tab === "faces") {
    carouselHtml = CARTOON_MASCOTS.map(c => {
      const on = !st.useCustomAvatar && st.cartoonId === c.id;
      return `<button type="button" class="ot-lens-item${on ? " is-on" : ""}" data-st-cartoon="${c.id}">
        <span class="ot-lens-orb" style="background:linear-gradient(145deg,${c.bg[0]},${c.bg[1]})">${c.svg}</span>
        <span class="ot-lens-name">${c.name}</span>
      </button>`;
    }).join("");
  } else if (tab === "glasses") {
    carouselHtml = ANIMATED_GLASSES.map(g => {
      const on = st.glassesId === g.id;
      return `<button type="button" class="ot-lens-item${on ? " is-on" : ""}" data-st-glasses="${g.id}">
        <span class="ot-lens-orb" style="background:linear-gradient(145deg,${g.bg[0]},${g.bg[1]})">${g.svg}</span>
        <span class="ot-lens-name">${g.name}</span>
      </button>`;
    }).join("");
  } else if (tab === "hair") {
    const activeColor = HAIR_COLORS.find(c => c.id === st.hairColor) || HAIR_COLORS[0];
    const tint = activeColor.id === "jet" ? "#e5e7eb" : activeColor.hex;
    miniBarHtml = `<div class="ot-lens-color-strip" role="radiogroup" aria-label="Hair color">
      ${HAIR_COLORS.map(c => `<button type="button" class="ot-lens-dot${st.hairColor === c.id ? " is-on" : ""}" data-st-hcolor="${c.id}" aria-label="${c.name}" title="${c.name}" style="background:${c.hex}"></button>`).join("")}
    </div>`;
    carouselHtml = HAIRSTYLE_CATALOG.map(h => {
      const on = st.hairId === h.id;
      return `<button type="button" class="ot-lens-item${on ? " is-on" : ""}" data-st-hair="${h.id}">
        <span class="ot-lens-orb is-hair" style="color:${h.id === "none" ? "#ffffff" : tint}">${h.svg}</span>
        <span class="ot-lens-name">${h.name}</span>
      </button>`;
    }).join("");
  } else if (tab === "fun") {
    const activeProps = new Set(st.accessories || []);
    carouselHtml = FUNNY_ACCESSORIES.map(a => {
      const on = activeProps.has(a.id);
      return `<button type="button" class="ot-lens-item${on ? " is-on" : ""}" data-st-acc="${a.id}" aria-pressed="${on}">
        <span class="ot-lens-orb" style="background:linear-gradient(145deg,${a.bg[0]},${a.bg[1]})">${a.svg}</span>
        <span class="ot-lens-name">${a.name}</span>
      </button>`;
    }).join("");
  } else if (tab === "looks") {
    const cat = callUiState.filterCategory;
    const filtered = PORTRAIT_FILTERS.filter(f => f.id === "none" || cat === "all" || f.category === cat);
    miniBarHtml = `<div class="ot-lens-mini-row">
      <div class="ot-lens-segs" role="tablist" aria-label="Filter collections">
        ${PORTRAIT_FILTER_CATEGORIES.map(c => `<button type="button" class="ot-lens-seg${cat === c.id ? " is-on" : ""}" data-st-fcat="${c.id}">${c.label}</button>`).join("")}
      </div>
      <button type="button" class="ot-lens-pill${st.retouch.autoFix ? " is-on" : ""}" id="ot-st-autofix">
        ${CALL_EXTRA_SVGS.sparkles}<span>Auto</span>
      </button>
    </div>
    ${st.retouch.filterId !== "none" ? `<div class="ot-lens-slider-wrap">
      <input type="range" min="0" max="100" value="${st.retouch.intensity}" data-st-retouch="intensity" aria-label="Filter strength" />
      <output data-st-val="intensity">${st.retouch.intensity}%</output>
    </div>` : ""}`;
    carouselHtml = filtered.map(f => {
      const on = st.retouch.filterId === f.id;
      const sw = f.swatch || ["#333", "#111"];
      return `<button type="button" class="ot-lens-item${on ? " is-on" : ""}" data-st-filter="${f.id}">
        <span class="ot-lens-orb" style="background:linear-gradient(145deg,${sw[0]},${sw[1] || sw[0]})">
          ${f.id === "none" ? `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="16" cy="16" r="10.5" opacity="0.45"/><path d="M9.5 22.5L22.5 9.5"/></svg>` : ""}
        </span>
        <span class="ot-lens-name">${ctxRef.esc(f.name)}</span>
      </button>`;
    }).join("");
  } else if (tab === "glow") {
    const tools = CALL_BEAUTY_SLIDERS.slice(1);
    const activeTool = tools.find(t => t.key === callUiState.beautyKey) || tools[0];
    const currentVal = st.retouch[activeTool.key] ?? activeTool.def;
    miniBarHtml = `<div class="ot-lens-slider-wrap">
      <span class="ot-lens-slider-lbl">${activeTool.label}</span>
      <input type="range" min="${activeTool.min}" max="${activeTool.max}" value="${currentVal}" data-st-retouch="${activeTool.key}" aria-label="${activeTool.label}" />
      <output data-st-val="${activeTool.key}">${currentVal}</output>
    </div>`;
    carouselHtml = `<button type="button" class="ot-lens-item${st.retouch.autoFix ? " is-on" : ""}" id="ot-st-autofix">
      <span class="ot-lens-orb is-glow">${CALL_EXTRA_SVGS.sparkles}</span>
      <span class="ot-lens-name">Auto Fix</span>
    </button>` + tools.map(t => {
      const val = st.retouch[t.key] ?? t.def;
      const picked = callUiState.beautyKey === t.key;
      const changed = val !== 0;
      return `<button type="button" class="ot-lens-item${picked ? " is-on" : ""}${changed ? " has-val" : ""}" data-st-btool="${t.key}">
        <span class="ot-lens-orb is-glow">${BEAUTY_TOOL_ICONS[t.key] || ""}</span>
        <span class="ot-lens-name">${t.label}</span>
      </button>`;
    }).join("");
  } else if (tab === "blur") {
    carouselHtml = BACKDROP_PRESETS.map(b => {
      const on = st.backdrop === b.id;
      return `<button type="button" class="ot-lens-item${on ? " is-on" : ""}" data-st-bg="${b.id}">
        <span class="ot-lens-orb" style="background:linear-gradient(145deg,${b.swatch[0]},${b.swatch[1]})">${b.svg}</span>
        <span class="ot-lens-name">${b.name}</span>
      </button>`;
    }).join("");
  } else if (tab === "avatar") {
    const av = st.customAvatar;
    const part = callUiState.avatarPart;
    miniBarHtml = `<div class="ot-lens-mini-row">
      <button type="button" class="ot-lens-pill${st.useCustomAvatar ? " is-on" : ""}" id="ot-av-toggle">
        ${st.useCustomAvatar ? `${CALL_EXTRA_SVGS.check}<span>Wearing</span>` : "Wear Avatar"}
      </button>
      <div class="ot-lens-part-strip">
        ${AVATAR_PART_TABS.map(p => `<button type="button" class="ot-lens-seg${part === p.id ? " is-on" : ""}" data-av-part="${p.id}">${p.label}</button>`).join("")}
      </div>
      <button type="button" class="ot-lens-pill" id="ot-av-random" aria-label="Randomize avatar">${CALL_EXTRA_SVGS.shuffle}</button>
    </div>`;

    if (part === "skinTone") {
      carouselHtml = AVATAR_OPTIONS.skinTones.map(s => `<button type="button" class="ot-lens-item${av.skinTone === s.id ? " is-on" : ""}" data-av-key="skinTone" data-av-val="${s.id}">
        <span class="ot-lens-orb" style="background:${s.hex}"></span>
        <span class="ot-lens-name">${s.id.split("-")[0]}</span>
      </button>`).join("");
    } else if (part === "hairStyle") {
      const avHairCol = (HAIR_COLORS.find(c => c.id === av.hairColor) || HAIR_COLORS[0]);
      const avTint = avHairCol.id === "jet" ? "#e5e7eb" : avHairCol.hex;
      carouselHtml = AVATAR_OPTIONS.hairStyles.map(h => {
        const cat = HAIRSTYLE_CATALOG.find(item => item.id === h.id);
        return `<button type="button" class="ot-lens-item${av.hairStyle === h.id ? " is-on" : ""}" data-av-key="hairStyle" data-av-val="${h.id}">
          <span class="ot-lens-orb is-hair" style="color:${h.id === "none" ? "#ffffff" : avTint}">${cat ? cat.svg : ""}</span>
          <span class="ot-lens-name">${h.label}</span>
        </button>`;
      }).join("");
    } else if (part === "hairColor") {
      carouselHtml = HAIR_COLORS.map(c => `<button type="button" class="ot-lens-item${av.hairColor === c.id ? " is-on" : ""}" data-av-key="hairColor" data-av-val="${c.id}">
        <span class="ot-lens-orb" style="background:${c.hex}"></span>
        <span class="ot-lens-name">${c.name}</span>
      </button>`).join("");
    } else if (part === "eyeColor") {
      carouselHtml = AVATAR_OPTIONS.eyeColors.map(c => `<button type="button" class="ot-lens-item${av.eyeColor === c.id ? " is-on" : ""}" data-av-key="eyeColor" data-av-val="${c.id}">
        <span class="ot-lens-orb" style="background:${c.hex}"></span>
        <span class="ot-lens-name">${c.id}</span>
      </button>`).join("");
    } else if (part === "outfitColor") {
      carouselHtml = AVATAR_OPTIONS.outfitColors.map((hex, idx) => `<button type="button" class="ot-lens-item${av.outfitColor === hex ? " is-on" : ""}" data-av-key="outfitColor" data-av-val="${hex}">
        <span class="ot-lens-orb" style="background:${hex}"></span>
        <span class="ot-lens-name">Style ${idx + 1}</span>
      </button>`).join("");
    } else {
      const list = part === "faceShape" ? AVATAR_OPTIONS.faceShapes
        : part === "eyeStyle" ? AVATAR_OPTIONS.eyeStyles
        : part === "mood" ? AVATAR_OPTIONS.moods
        : AVATAR_OPTIONS.blushes;
      carouselHtml = list.map(opt => `<button type="button" class="ot-lens-item${av[part] === opt.id ? " is-on" : ""}" data-av-key="${part}" data-av-val="${opt.id}">
        <span class="ot-lens-orb is-text-orb">${opt.label.slice(0, 2)}</span>
        <span class="ot-lens-name">${opt.label}</span>
      </button>`).join("");
    }
  }

  host.innerHTML = `<div class="ot-lens-dock" role="dialog" aria-label="Face Filters">
    <div class="ot-lens-top-actions">
      ${activeCount > 0 ? `<button type="button" class="ot-lens-action-btn" id="ot-st-reset">${CALL_EXTRA_SVGS.reset}<span>Clear (${activeCount})</span></button>` : `<span></span>`}
      <button type="button" class="ot-lens-done-btn" id="ot-st-done">${CALL_EXTRA_SVGS.check}<span>Done</span></button>
    </div>

    ${miniBarHtml ? `<div class="ot-lens-mini">${miniBarHtml}</div>` : ""}

    <div class="ot-lens-carousel" role="listbox" aria-label="Effects">${carouselHtml}</div>

    <nav class="ot-lens-tabs" role="tablist" aria-label="Filter categories">
      ${STUDIO_TABS.map(t => `<button type="button" role="tab" aria-selected="${tab === t.id}" class="ot-lens-tab${tab === t.id ? " is-on" : ""}" data-st-tab="${t.id}">${t.label}</button>`).join("")}
    </nav>
  </div>`;

  // Done & Clear
  host.querySelector("#ot-st-done")?.addEventListener("click", () => {
    callUiState.studioOpen = false;
    draw();
  });
  host.querySelector("#ot-st-reset")?.addEventListener("click", () => {
    engine.resetAll();
    syncStudioWithCall(currentCall());
    renderStudioDrawer(root, currentCall() || call);
    updateStudioBadgeOnly(root);
  });

  // Category Tabs
  host.querySelectorAll("[data-st-tab]").forEach(btn => {
    btn.addEventListener("click", () => {
      callUiState.studioTab = btn.dataset.stTab;
      renderStudioDrawer(root, currentCall() || call);
    });
  });

  // Filters & Auto Fix
  host.querySelectorAll("[data-st-fcat]").forEach(btn => {
    btn.addEventListener("click", () => {
      callUiState.filterCategory = btn.dataset.stFcat;
      renderStudioDrawer(root, currentCall() || call);
    });
  });
  host.querySelectorAll("[data-st-filter]").forEach(btn => {
    btn.addEventListener("click", () => updateStudio({ retouch: { filterId: btn.dataset.stFilter } }));
  });
  host.querySelector("#ot-st-autofix")?.addEventListener("click", () => {
    updateStudio({ retouch: { autoFix: !st.retouch.autoFix } });
  });
  host.querySelectorAll("[data-st-btool]").forEach(btn => {
    btn.addEventListener("click", () => {
      callUiState.beautyKey = btn.dataset.stBtool;
      renderStudioDrawer(root, currentCall() || call);
    });
  });

  // Non-clobbering live slider
  host.querySelectorAll("[data-st-retouch]").forEach(input => {
    input.addEventListener("input", () => {
      const key = input.dataset.stRetouch;
      const val = Number(input.value);
      engine.updateState({ retouch: { [key]: val } });
      syncStudioWithCall(currentCall());
      const out = host.querySelector(`[data-st-val="${key}"]`);
      if (out) out.textContent = key === "intensity" ? `${val}%` : String(val);
      updateStudioBadgeOnly(root);
    });
  });

  // Lenses: Faces, Glasses, Hair, Hair Color, Fun Props, Blur
  host.querySelectorAll("[data-st-cartoon]").forEach(btn => {
    btn.addEventListener("click", () => updateStudio({ cartoonId: btn.dataset.stCartoon, useCustomAvatar: false }));
  });
  host.querySelectorAll("[data-st-glasses]").forEach(btn => {
    btn.addEventListener("click", () => updateStudio({ glassesId: btn.dataset.stGlasses }));
  });
  host.querySelectorAll("[data-st-hair]").forEach(btn => {
    btn.addEventListener("click", () => updateStudio({ hairId: btn.dataset.stHair }));
  });
  host.querySelectorAll("[data-st-hcolor]").forEach(btn => {
    btn.addEventListener("click", () => updateStudio({ hairColor: btn.dataset.stHcolor }));
  });
  host.querySelectorAll("[data-st-acc]").forEach(btn => {
    btn.addEventListener("click", () => {
      engine.toggleAccessory(btn.dataset.stAcc);
      syncStudioWithCall(currentCall());
      renderStudioDrawer(root, currentCall() || call);
      updateStudioBadgeOnly(root);
    });
  });
  host.querySelectorAll("[data-st-bg]").forEach(btn => {
    btn.addEventListener("click", () => updateStudio({ backdrop: btn.dataset.stBg }));
  });

  // Avatar Creator
  host.querySelector("#ot-av-toggle")?.addEventListener("click", () => {
    updateStudio({ useCustomAvatar: !st.useCustomAvatar });
  });
  host.querySelector("#ot-av-random")?.addEventListener("click", () => {
    engine.randomizeAvatar();
    syncStudioWithCall(currentCall());
    renderStudioDrawer(root, currentCall() || call);
    updateStudioBadgeOnly(root);
  });
  host.querySelectorAll("[data-av-part]").forEach(btn => {
    btn.addEventListener("click", () => {
      callUiState.avatarPart = btn.dataset.avPart;
      renderStudioDrawer(root, currentCall() || call);
    });
  });
  host.querySelectorAll("[data-av-key]").forEach(btn => {
    btn.addEventListener("click", () => {
      updateStudio({ customAvatar: { [btn.dataset.avKey]: btn.dataset.avVal }, useCustomAvatar: true });
    });
  });
}

function updateStudioBadgeOnly(root) {
  const count = studioEngine ? studioEngine.activeCount() : 0;
  const qBtn = root.querySelector("#ot-studio-toggle");
  if (qBtn) {
    qBtn.classList.toggle("is-active", count > 0);
    const span = qBtn.querySelector("span");
    if (span) span.textContent = count > 0 ? `Filters · ${count}` : "Filters";
  }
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
  if (selfView) selfView.hidden = !(call.video || call.screenSharing || callUiState.studioOpen);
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

  const peer = api.user(call.peer);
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
