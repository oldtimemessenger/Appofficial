import { api, mutate } from "../store.js";
import { icons as ic } from "../icons.js";
import "./call-redesign.css";
import {
  startCall, accept, decline, hangup, toggleMute, toggleCamera, flipCamera,
  toggleSpeaker, setMinimized, currentCall, onCallChange, onCallHistory,
  onCallEnded, installSignaling, duration,
  toggleScreenShare, toggleScreenRecording, recordingDuration,
} from "./calls.js";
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
};

const CALL_REACTIONS = ["👏", "😂", "😍", "❤️", "🔥"];

let ctxRef = { toast() {}, esc: value => String(value ?? "") };
let tick = null;
let postCallSummary = null;
const callUiState = {
  reactionsOpen: false,
  moreSheetOpen: false,
  captionsOn: false,
};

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
    postCallSummary = { ...call, phase: "rating", rating: 0, message: "" };
    draw();
  });
  onCallChange(draw);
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
    call.cameraOn, call.screenSharing, call.recording, name, call.detail,
    callUiState.reactionsOpen, callUiState.moreSheetOpen, callUiState.captionsOn,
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

  root.innerHTML = `<section class="ot-call-active ot-call-modern ${call.video ? "is-video" : "is-voice"}${call.screenSharing ? " is-sharing-screen" : ""}${call.recording ? " is-recording" : ""}">
    <header class="ot-cm-top">
      <button id="ot-min" class="ot-cm-icon-btn" type="button" aria-label="Minimize call" title="Minimize">${ic.back}</button>
      <div class="ot-cm-title-wrap">
        <span class="ot-cm-title">${name}</span>
        <span class="ot-cm-timer" data-call-top-timer>${timerText}</span>
      </div>
      <div>
        ${call.recording
          ? `<button type="button" id="ot-rec-pill" class="ot-cm-rec-pill" aria-label="Stop recording"><i aria-hidden="true"></i><span>REC</span><b data-call-rec-timer>${recordingDuration()}</b></button>`
          : `<button type="button" id="ot-cm-top-more" class="ot-cm-icon-btn" aria-label="Call options">${CALL_EXTRA_SVGS.more}</button>`}
      </div>
    </header>

    ${call.screenSharing ? `<div class="ot-cm-share-bar" role="status">
      <span>Sharing your screen live</span>
      <button type="button" id="ot-stop-share-banner">Stop</button>
    </div>` : ""}

    <div class="ot-cm-grid">
      <div class="ot-cm-hero-tile${call.phase !== "connected" ? " is-ringing" : ""}">
        <video id="ot-remote" autoplay playsinline></video>
        <div class="ot-cm-hero-avatar-stage">
          <img class="ot-call-avatar ot-cm-hero-avatar" src="${avatar}" alt="" />
          <p class="ot-cm-hero-status" data-call-duration>${timerText}</p>
          <small data-call-detail style="color:#475569;font-size:12px">${ctxRef.esc(call.detail || "")}</small>
          <button id="ot-audio-enable" class="ot-call-audio-enable" type="button" hidden>Tap to enable call audio</button>
        </div>
        <audio id="ot-remote-audio" autoplay playsinline aria-hidden="true"></audio>
        ${callUiState.captionsOn ? `<div class="ot-cm-captions" role="status">Live Subtitles Active · Listening…</div>` : ""}
        <div class="ot-cm-react-float-host" id="ot-cm-react-float-host" aria-hidden="true"></div>
        <span class="ot-cm-name-pill">${name}</span>
        <div class="ot-cm-tile-badges">
          ${call.video && call.cameraOn && !call.screenSharing
            ? `<button type="button" id="ot-pip-flip" class="ot-cm-tile-orb" aria-label="Flip camera" title="Flip camera">${ic.flip}</button>`
            : ""}
          <span class="ot-cm-tile-orb" aria-hidden="true">${call.speaker ? ic.volume : ic.mic}</span>
        </div>
      </div>

      <div class="ot-cm-sub-row">
        <div class="ot-cm-sub-tile ot-self-view" id="ot-self-view">
          <video id="ot-local" autoplay playsinline muted ${(call.cameraOn || call.screenSharing) ? "" : "hidden"}></video>
          <div class="ot-self-off" ${(call.cameraOn || call.screenSharing) ? "hidden" : ""}>
            ${myAvatar ? `<img class="ot-cm-self-avatar" src="${myAvatar}" alt="" />` : `<span class="ot-cm-self-avatar" style="display:inline-flex;align-items:center;justify-content:center;background:#2563eb;color:#fff;font-weight:800;font-size:20px">${myInitial}</span>`}
          </div>
          <span class="ot-cm-sub-label">${call.screenSharing ? "Screen" : "Me"}</span>
          <span class="ot-cm-sub-mic${call.muted ? " is-muted" : ""}" aria-hidden="true">${call.muted ? ic.mute : ic.mic}</span>
        </div>

        <div class="ot-cm-sub-tile is-dark">
          <div class="ot-cm-party-stack">
            <div class="ot-cm-avatars-row">
              ${avatar ? `<img src="${avatar}" alt="" />` : `<span>${name.slice(0, 1).toUpperCase()}</span>`}
              ${myAvatar ? `<img src="${myAvatar}" alt="" />` : `<span>${myInitial}</span>`}
            </div>
            <span class="ot-cm-party-caption">${call.phase === "connected" ? "2 in call · HD" : status}</span>
          </div>
        </div>
      </div>
    </div>

    <div class="ot-cm-reaction-tray" id="ot-cm-reaction-tray" ${callUiState.reactionsOpen ? "" : "hidden"}>
      ${CALL_REACTIONS.map(em => `<button type="button" data-call-react="${em}" aria-label="Send ${em} reaction">${em}</button>`).join("")}
    </div>

    <div class="ot-cm-dock">
      ${call.phase === "incoming"
        ? `<button id="ot-no" class="ot-cm-ctl is-decline" type="button" aria-label="Decline call">${ic.close}<span>Decline</span></button>
           <button id="ot-yes" class="ot-cm-ctl is-accept" type="button" aria-label="Answer call">${ic.phone}<span>Answer</span></button>`
        : `<button id="ot-mute" class="ot-cm-ctl${call.muted ? " is-selected" : ""}" type="button" aria-label="${call.muted ? "Unmute microphone" : "Mute microphone"}" aria-pressed="${call.muted}">${call.muted ? ic.mute : ic.mic}</button>
           ${call.video
             ? `<button id="ot-cam" class="ot-cm-ctl${call.cameraOn ? "" : " is-selected"}" type="button" aria-label="${call.cameraOn ? "Turn camera off" : "Turn camera on"}" aria-pressed="${call.cameraOn}">${ic.videoCall}</button>`
             : `<button id="ot-addcam" class="ot-cm-ctl" type="button" aria-label="Turn video on">${ic.videoCall}</button>`}
           <button id="ot-cm-react-toggle" class="ot-cm-ctl${callUiState.reactionsOpen ? " is-selected" : ""}" type="button" aria-label="Reactions" aria-pressed="${callUiState.reactionsOpen}">${CALL_EXTRA_SVGS.smile}</button>
           <button id="ot-cm-more-toggle" class="ot-cm-ctl${callUiState.moreSheetOpen ? " is-selected" : ""}" type="button" aria-label="More call actions" aria-pressed="${callUiState.moreSheetOpen}">${CALL_EXTRA_SVGS.more}</button>
           <button id="ot-end" class="ot-cm-ctl is-end" type="button" aria-label="End call">${ic.phone}</button>`}
    </div>

    <div class="ot-cm-sheet-backdrop" id="ot-cm-sheet-backdrop" ${callUiState.moreSheetOpen ? "" : "hidden"}>
      <div class="ot-cm-sheet" role="menu" aria-label="Call options">
        <div class="ot-cm-sheet-grab" aria-hidden="true"></div>
        <div class="ot-cm-sheet-group">
          <button type="button" class="ot-cm-sheet-row" id="ot-cm-sheet-participants">
            <span class="ot-cm-sheet-row-left">${CALL_EXTRA_SVGS.users}<span>Participants</span></span>
            <span class="ot-cm-sheet-pill">2 Active</span>
          </button>
          <button type="button" class="ot-cm-sheet-row" id="ot-share-screen">
            <span class="ot-cm-sheet-row-left">${CALL_EXTRA_SVGS.screenShare}<span>${call.screenSharing ? "Stop Share Screen" : "Share Screen"}</span></span>
            <span class="ot-cm-sheet-pill">${call.screenSharing ? "Live" : ""}</span>
          </button>
          <button type="button" class="ot-cm-sheet-row" id="ot-record-call">
            <span class="ot-cm-sheet-row-left">${call.recording ? CALL_EXTRA_SVGS.stopRec : CALL_EXTRA_SVGS.record}<span>${call.recording ? "Stop Recording" : "Record"}</span></span>
            <span class="ot-cm-sheet-pill">${call.recording ? recordingDuration() : ""}</span>
          </button>
        </div>
        <div class="ot-cm-sheet-group">
          <button type="button" class="ot-cm-sheet-row" id="ot-spk">
            <span class="ot-cm-sheet-row-left">${call.speaker ? ic.volume : ic.mute}<span>${call.speaker ? "Speaker Output" : "Earpiece Audio"}</span></span>
            <span class="ot-cm-sheet-pill">${call.speaker ? "On" : "Off"}</span>
          </button>
          <button type="button" class="ot-cm-sheet-row" id="ot-cm-sheet-captions">
            <span class="ot-cm-sheet-row-left">${CALL_EXTRA_SVGS.captions}<span>Subtitles</span></span>
            <span class="ot-cm-sheet-pill">${callUiState.captionsOn ? "On" : "Off"}</span>
          </button>
        </div>
      </div>
    </div>
  </section>`;

  root.querySelector("#ot-yes")?.addEventListener("click", accept);
  root.querySelector("#ot-no")?.addEventListener("click", decline);
  root.querySelector("#ot-mute")?.addEventListener("click", toggleMute);
  root.querySelector("#ot-spk")?.addEventListener("click", () => {
    toggleSpeaker();
    callUiState.moreSheetOpen = false;
    draw();
  });
  root.querySelector("#ot-cam")?.addEventListener("click", toggleCamera);
  root.querySelector("#ot-pip-flip")?.addEventListener("click", () => flipCamera().catch(() => {}));
  root.querySelector("#ot-addcam")?.addEventListener("click", () =>
    import("./calls.js").then(module => module.addVideo()).catch(err => ctxRef.toast(err?.message || "Camera unavailable"))
  );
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
  root.querySelector("#ot-cm-sheet-participants")?.addEventListener("click", () => {
    callUiState.moreSheetOpen = false;
    draw();
    ctxRef.toast(`In call with ${peer?.name || "Contact"}`);
  });
  root.querySelector("#ot-cm-sheet-captions")?.addEventListener("click", () => {
    callUiState.captionsOn = !callUiState.captionsOn;
    callUiState.moreSheetOpen = false;
    draw();
  });
  root.querySelector("#ot-share-screen")?.addEventListener("click", () => {
    callUiState.moreSheetOpen = false;
    toggleScreenShare()
      .then(active => ctxRef.toast(active ? "Screen sharing started" : "Screen sharing stopped"))
      .catch(err => ctxRef.toast(err?.message || "Screen sharing was cancelled."));
  });
  root.querySelector("#ot-stop-share-banner")?.addEventListener("click", () => {
    toggleScreenShare().then(() => ctxRef.toast("Screen sharing stopped")).catch(() => {});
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
  attachStreams(root, call);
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
  const activeLocalPreview = call.screenSharing && call.screenStream ? call.screenStream : call.localStream;
  if (local && activeLocalPreview && local.srcObject !== activeLocalPreview) local.srcObject = activeLocalPreview;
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
  if (selfView) selfView.hidden = !(call.video || call.screenSharing);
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
      <p class="ot-call-quality-prompt">How was the quality of your call?</p>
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
      We may use your data for personalization, innovation, research and other purposes described in our
      <button type="button" id="ot-call-privacy-link">Privacy Policy</button>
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
