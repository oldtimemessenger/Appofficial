import { icons as ic, renderIcon } from "./icons.js";
import { openEmojiPicker } from "./emoji.js";
import {
  openFacepopCapture,
  compressImageFileToDataUrl,
} from "./facepop.js";
import {
  parseSingleStickerToken,
  renderStickerMarkup,
  formatStickerToken,
  PEEL_STICKER_ICON_SVG,
  renderRichTextWithStickers,
  stripStickerTokensForPreview,
} from "./oldtime-stickers.js";
import {
  saveStashedNote,
  clearUserStashedNotes,
  getLatestUserNote,
} from "./stories-notes.js";
import { putLocalMedia, mediaUrl, isLocalMedia } from "./local-media.js";
import { renderModernEmojiHtml } from "./modern-emoji-art.js";

const DEFAULT_AVATAR_URL = new URL("./avatar.svg", import.meta.url).href;
const NOTE_CLEARED_KEY = "oldtime_avatar_note_cleared_v1";
const MAX_NOTE_LENGTH = 140;
const MAX_VIDEO_NOTE_SECONDS = 20;
const QUICK_REACTIONS = ["❤️", "😂", "🔥", "🙌", "😮"];
const QUICK_EMOJIS = ["😂", "😭", "😍", "💯", "😔", "🔥", "🙏", "💔"];

const AUDIENCE_OPTIONS = [
  { id: "friends", label: "Share with friends" },
  { id: "close-friends", label: "Close Friends" },
  { id: "everyone", label: "Followers & friends" },
];

const BUBBLE_THEMES = [
  { id: "classic", name: "Classic", bg: "#24262f", fg: "#ffffff", border: "rgba(255,255,255,0.14)", dot: "#a855f7" },
  { id: "lavender", name: "Lavender", bg: "#3b1f6e", fg: "#f5f3ff", border: "rgba(196,181,253,0.42)", dot: "#c084fc" },
  { id: "blush", name: "Blush", bg: "#5c172c", fg: "#fff1f2", border: "rgba(253,164,175,0.4)", dot: "#fb7185" },
  { id: "mint", name: "Mint", bg: "#0f4232", fg: "#ecfdf5", border: "rgba(110,231,183,0.38)", dot: "#34d399" },
  { id: "sky", name: "Sky", bg: "#173264", fg: "#eff6ff", border: "rgba(147,197,253,0.4)", dot: "#60a5fa" },
  { id: "sand", name: "Sand", bg: "#59350d", fg: "#fffbeb", border: "rgba(252,211,77,0.4)", dot: "#fbbf24" },
];

const QUICK_JAMS = [
  "Espresso — Sabrina Carpenter",
  "Snooze — SZA",
  "Redbone — Childish Gambino",
  "Pink + White — Frank Ocean",
];

const PHOTO_ICON_SVG = `<svg viewBox="0 0 24 24" class="navic" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m21 15-4.5-4.5L7 20"/></svg>`;
const VIDEO_UPLOAD_SVG = `<svg viewBox="0 0 24 24" class="navic" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="5" width="14" height="14" rx="3"/><path d="M16.5 10l5-3v10l-5-3z"/><path d="M9.5 14V9.5M7.5 11.5l2-2 2 2"/></svg>`;
const FACEPOP_ICON_SVG = `<svg viewBox="0 0 24 24" class="navic" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M8.5 14.5c1 1.4 2.2 2.1 3.5 2.1s2.5-.7 3.5-2.1"/><circle cx="9" cy="10" r="1" fill="currentColor" stroke="none"/><circle cx="15" cy="10" r="1" fill="currentColor" stroke="none"/></svg>`;
const PLAY_BADGE_SVG = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M8 5.5v13l11-6.5-11-6.5z"/></svg>`;

function defaultEsc(value) {
  return String(value ?? "").replace(/[&<>"']/g, ch => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[ch]));
}

function themeById(id) {
  return BUBBLE_THEMES.find(t => t.id === id) || BUBBLE_THEMES[0];
}

function readClearedMap() {
  try {
    const raw = localStorage.getItem(NOTE_CLEARED_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function markUserNoteCleared(userId, cleared) {
  const key = String(userId || "").trim();
  if (!key) return;
  const map = readClearedMap();
  if (cleared) map[key] = Date.now();
  else delete map[key];
  try { localStorage.setItem(NOTE_CLEARED_KEY, JSON.stringify(map)); } catch {}
}

function isUserNoteCleared(userId) {
  const key = String(userId || "").trim();
  if (!key) return false;
  const map = readClearedMap();
  return Boolean(map[key]);
}

function noteSummaryForProfile(note) {
  if (!note) return "";
  const cleanText = String(note.text || "").trim();
  if (cleanText) return cleanText.slice(0, MAX_NOTE_LENGTH);
  if (note.facepop?.photoUrl) return `${note.facepop.emoji || "😂"} Facepop`;
  if (note.videoUrl || note.videoMediaRef) return "🎥 Video note";
  if (note.photoUrl) return "📷 Photo";
  if (note.track) return `🎵 ${String(note.track).trim()}`.slice(0, 60);
  if (note.location) return `📍 ${String(note.location).trim()}`.slice(0, 60);
  return "";
}

function formatSec(sec) {
  const s = Math.max(0, Math.min(MAX_VIDEO_NOTE_SECONDS, Math.round(Number(sec) || 0)));
  return `0:${String(s).padStart(2, "0")}`;
}

function renderAvatarTag(person, { mediaSource, esc }) {
  const raw = String(person?.avatar || person?.avatarUrl || person?.avatarReference || "").trim();
  const srcAttr = typeof mediaSource === "function"
    ? mediaSource(raw || DEFAULT_AVATAR_URL)
    : `src="${esc(raw || DEFAULT_AVATAR_URL)}"`;
  return `<img ${srcAttr} alt="" loading="lazy" decoding="async" />`;
}

/**
 * Single source of truth for a person's active Avatar Note (merges rich local
 * stashed notes—video, photo, facepop, stickers, music, location—with profileNote).
 */
export function getActiveAvatarNote(person) {
  if (!person) return null;
  const id = String(person.id || "").trim();
  const rich = id ? getLatestUserNote(id) : null;
  if (rich) return rich;
  if (id && isUserNoteCleared(id)) return null;
  const rawText = String(person.profileNote || "").trim();
  if (!rawText) return null;
  return {
    id: `profile-note-${id || "user"}`,
    kind: "text",
    authorId: id,
    name: String(person.name || person.username || "Friend"),
    username: String(person.username || ""),
    avatar: String(person.avatar || ""),
    text: rawText,
    mood: "",
    track: "",
    location: "",
    photoUrl: "",
    facepop: null,
    theme: "classic",
    audience: "friends",
    videoUrl: "",
    videoMediaRef: "",
    durationSec: 8,
    createdAt: Date.now(),
  };
}

export function hasActiveAvatarNote(person) {
  return Boolean(getActiveAvatarNote(person));
}

/**
 * Instagram-style floating thought bubble perched above a circular avatar.
 * Renders rich content (text, stickers, facepops, video badge, photo thumb, music, location)
 * with classic cascading circular thought dots.
 */
export function renderAvatarNoteBubble({
  note = null,
  text = "",
  isMine = false,
  userId = "",
  theme = "dark",
  esc = defaultEsc,
} = {}) {
  const cleanText = String(note?.text ?? text ?? "").trim();
  const hasVideo = Boolean(note?.videoUrl || note?.videoMediaRef || note?.kind === "video");
  const hasPhoto = Boolean(note?.photoUrl);
  const hasFacepop = Boolean(note?.facepop?.photoUrl);
  const hasTrack = Boolean(note?.track);
  const hasLocation = Boolean(note?.location);
  const hasAny = Boolean(cleanText || hasVideo || hasPhoto || hasFacepop || hasTrack || hasLocation);

  if (!hasAny && !isMine) return "";
  const isPlaceholder = !hasAny && isMine;
  const singleSticker = parseSingleStickerToken(cleanText);
  const isCloseFriends = note?.audience === "close-friends";
  const bubbleTheme = note?.theme && note.theme !== "classic" ? themeById(note.theme) : null;

  let innerHtml = "";
  let ariaDesc = "";

  if (isPlaceholder) {
    innerHtml = `<span class="ot-avnote-text">Note…</span>`;
    ariaDesc = "Add a note";
  } else if (hasFacepop) {
    const snippet = cleanText ? stripStickerTokensForPreview(cleanText).slice(0, 22) : "";
    innerHtml = `<span class="ot-avnote-facepop-mini">
      <span class="ot-avnote-fp-pic">
        <img src="${esc(note.facepop.photoUrl)}" alt="" loading="lazy" />
        <span class="ot-avnote-fp-em">${esc(note.facepop.emoji || "😂")}</span>
      </span>
      ${snippet ? `<span class="ot-avnote-text">${esc(snippet)}</span>` : ""}
    </span>`;
    ariaDesc = snippet ? `Facepop note: ${snippet}` : "Facepop note";
  } else if (singleSticker) {
    innerHtml = `<span class="ot-avnote-sticker-mini">${renderStickerMarkup(singleSticker, { size: "cloud", decorative: true })}</span>`;
    ariaDesc = "Sticker note";
  } else if (hasVideo) {
    const snippet = cleanText ? stripStickerTokensForPreview(cleanText).slice(0, 24) : "Video";
    innerHtml = `<span class="ot-avnote-media-row">
      <span class="ot-avnote-vid-pill" aria-hidden="true">${PLAY_BADGE_SVG}</span>
      <span class="ot-avnote-text">${esc(snippet)}</span>
    </span>`;
    ariaDesc = `Video note: ${snippet}`;
  } else if (hasPhoto) {
    const snippet = cleanText ? stripStickerTokensForPreview(cleanText).slice(0, 22) : "Photo";
    innerHtml = `<span class="ot-avnote-media-row">
      <img class="ot-avnote-thumb-mini" src="${esc(note.photoUrl)}" alt="" loading="lazy" />
      <span class="ot-avnote-text">${esc(snippet)}</span>
    </span>`;
    ariaDesc = `Photo note: ${snippet}`;
  } else if (cleanText) {
    const preview = stripStickerTokensForPreview(cleanText);
    innerHtml = `<span class="ot-avnote-text">${esc(preview)}</span>`;
    ariaDesc = preview;
  } else if (hasTrack) {
    innerHtml = `<span class="ot-avnote-text">🎵 ${esc(String(note.track).slice(0, 26))}</span>`;
    ariaDesc = `Listening to ${note.track}`;
  } else if (hasLocation) {
    innerHtml = `<span class="ot-avnote-text">📍 ${esc(String(note.location).slice(0, 26))}</span>`;
    ariaDesc = `At ${note.location}`;
  }

  const inlineStyle = !isPlaceholder && bubbleTheme
    ? ` style="background:${esc(bubbleTheme.bg)};color:${esc(bubbleTheme.fg)};border-color:${esc(bubbleTheme.border)}"`
    : "";

  const attrs = isMine
    ? `data-avatar-note-edit="me" aria-label="${hasAny ? `Edit your note: ${esc(ariaDesc)}` : "Add a note"}" title="${hasAny ? "Edit your note" : "Add a note"}"`
    : `data-avatar-note-view="${esc(userId)}" aria-label="View note: ${esc(ariaDesc)}" title="Reply to note"`;

  return `<button type="button" class="ot-avnote-bubble is-${esc(theme)}${isPlaceholder ? " is-placeholder" : ""}${singleSticker ? " is-sticker" : ""}${isCloseFriends ? " is-close-friends" : ""}"${inlineStyle} ${attrs}>
    ${innerHtml}
    <span class="ot-avnote-dot-lg" aria-hidden="true"></span>
    <span class="ot-avnote-dot-sm" aria-hidden="true"></span>
  </button>`;
}

/**
 * Built-in 20-second circular Video Note recorder popup (works from Messages,
 * Story page, and Profile whenever the user taps the camera button in Notes).
 */
function openInlineVideoNoteRecorder({
  app = document.getElementById("app") || document.body,
  toast = () => {},
  onCaptured = () => {},
  onClose = () => {},
} = {}) {
  document.querySelector(".ot-avnote-vrec-backdrop")?.remove();
  const backdrop = document.createElement("div");
  backdrop.className = "ot-avnote-vrec-backdrop";
  backdrop.setAttribute("role", "dialog");
  backdrop.setAttribute("aria-modal", "true");
  backdrop.setAttribute("aria-label", "Record 20s video note");

  backdrop.innerHTML = `
    <div class="ot-avnote-vrec-card">
      <header class="ot-avnote-vrec-head">
        <button type="button" class="ot-avnote-modal-close" data-vrec-close aria-label="Close">${ic.close}</button>
        <h3>20s Video Note</h3>
        <button type="button" class="ot-avnote-modal-close" data-vrec-flip aria-label="Switch camera" title="Flip camera">${ic.camera}</button>
      </header>
      <div class="ot-avnote-vrec-stage">
        <div class="ot-avnote-vrec-circle">
          <svg class="ot-avnote-vrec-ring" viewBox="0 0 100 100" aria-hidden="true">
            <circle class="ot-avnote-vrec-track" cx="50" cy="50" r="47" />
            <circle class="ot-avnote-vrec-prog" data-vrec-prog cx="50" cy="50" r="47" />
          </svg>
          <video class="ot-avnote-vrec-video" data-vrec-video autoplay playsinline muted></video>
          <div class="ot-avnote-vrec-fallback" data-vrec-fallback hidden>
            <span>Camera unavailable — upload a video clip instead.</span>
          </div>
        </div>
        <span class="ot-avnote-vrec-timer" data-vrec-timer>0:00 / 0:20</span>
      </div>
      <div class="ot-avnote-vrec-actions">
        <button type="button" class="ot-avnote-vrec-upload" data-vrec-upload>Upload video</button>
        <button type="button" class="ot-avnote-vrec-shutter" data-vrec-record aria-label="Start recording">
          <span></span>
        </button>
        <button type="button" class="ot-avnote-vrec-use" data-vrec-use hidden>Use video</button>
      </div>
      <input type="file" accept="video/*" data-vrec-file hidden />
    </div>
  `;

  app.appendChild(backdrop);

  const videoEl = backdrop.querySelector("[data-vrec-video]");
  const fallbackEl = backdrop.querySelector("[data-vrec-fallback]");
  const timerEl = backdrop.querySelector("[data-vrec-timer]");
  const progEl = backdrop.querySelector("[data-vrec-prog]");
  const recordBtn = backdrop.querySelector("[data-vrec-record]");
  const useBtn = backdrop.querySelector("[data-vrec-use]");
  const uploadBtn = backdrop.querySelector("[data-vrec-upload]");
  const fileInput = backdrop.querySelector("[data-vrec-file]");

  const circumference = 2 * Math.PI * 47;
  progEl.style.strokeDasharray = String(circumference.toFixed(2));
  progEl.style.strokeDashoffset = String(circumference.toFixed(2));

  let closed = false;
  let facingMode = "user";
  let stream = null;
  let recorder = null;
  let chunks = [];
  let recording = false;
  let startedAt = 0;
  let tickTimer = 0;
  let capturedBlob = null;
  let capturedUrl = "";
  let capturedSec = 8;

  const stopStream = () => {
    if (tickTimer) {
      clearInterval(tickTimer);
      tickTimer = 0;
    }
    if (stream) {
      stream.getTracks().forEach(t => { try { t.stop(); } catch {} });
      stream = null;
    }
  };

  const cleanup = (didCapture = false) => {
    if (closed) return;
    closed = true;
    if (recorder && recorder.state === "recording") {
      try { recorder.stop(); } catch {}
    }
    stopStream();
    if (!didCapture && capturedUrl) {
      try { URL.revokeObjectURL(capturedUrl); } catch {}
    }
    backdrop.remove();
    if (!didCapture) onClose();
  };

  const startCamera = async () => {
    stopStream();
    if (!navigator.mediaDevices?.getUserMedia) {
      fallbackEl.hidden = false;
      return;
    }
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode, width: { ideal: 480 }, height: { ideal: 480 } },
        audio: true,
      });
    } catch {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode }, audio: false });
      } catch {
        fallbackEl.hidden = false;
        return;
      }
    }
    if (closed) {
      stopStream();
      return;
    }
    fallbackEl.hidden = true;
    videoEl.srcObject = stream;
    videoEl.muted = true;
    videoEl.classList.toggle("is-mirrored", facingMode === "user");
    try { await videoEl.play(); } catch {}
  };

  const finishRecording = () => {
    if (!recording) return;
    recording = false;
    recordBtn.classList.remove("is-recording");
    if (tickTimer) {
      clearInterval(tickTimer);
      tickTimer = 0;
    }
    if (recorder && recorder.state === "recording") {
      try { recorder.stop(); } catch {}
    }
  };

  const startRecording = () => {
    if (!stream || typeof MediaRecorder === "undefined") {
      fileInput.click();
      return;
    }
    capturedBlob = null;
    if (capturedUrl) {
      try { URL.revokeObjectURL(capturedUrl); } catch {}
      capturedUrl = "";
    }
    useBtn.hidden = true;
    chunks = [];
    const mimeCandidates = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm", "video/mp4"];
    const mimeType = mimeCandidates.find(m => MediaRecorder.isTypeSupported?.(m)) || "";
    try {
      recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
    } catch {
      toast("Video recording isn't supported here — upload a clip instead.");
      fileInput.click();
      return;
    }
    recorder.ondataavailable = ev => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };
    recorder.onstop = () => {
      if (closed || !chunks.length) return;
      const blob = new Blob(chunks, { type: recorder.mimeType || "video/webm" });
      capturedBlob = blob;
      capturedUrl = URL.createObjectURL(blob);
      capturedSec = Math.max(1, Math.min(MAX_VIDEO_NOTE_SECONDS, Math.round((Date.now() - startedAt) / 1000)));
      stopStream();
      videoEl.srcObject = null;
      videoEl.src = capturedUrl;
      videoEl.loop = true;
      videoEl.muted = false;
      void videoEl.play().catch(() => {});
      useBtn.hidden = false;
    };
    recording = true;
    startedAt = Date.now();
    recordBtn.classList.add("is-recording");
    recorder.start(250);
    tickTimer = setInterval(() => {
      const elapsed = (Date.now() - startedAt) / 1000;
      const pct = Math.min(1, elapsed / MAX_VIDEO_NOTE_SECONDS);
      progEl.style.strokeDashoffset = String((circumference * (1 - pct)).toFixed(2));
      timerEl.textContent = `${formatSec(elapsed)} / 0:20`;
      if (elapsed >= MAX_VIDEO_NOTE_SECONDS) finishRecording();
    }, 100);
  };

  backdrop.querySelector("[data-vrec-close]").onclick = () => cleanup(false);
  backdrop.onclick = e => { if (e.target === backdrop) cleanup(false); };
  backdrop.querySelector("[data-vrec-flip]").onclick = () => {
    if (recording) return;
    facingMode = facingMode === "user" ? "environment" : "user";
    void startCamera();
  };
  recordBtn.onclick = () => {
    if (recording) finishRecording();
    else startRecording();
  };
  uploadBtn.onclick = () => fileInput.click();
  fileInput.onchange = async () => {
    const file = fileInput.files?.[0];
    fileInput.value = "";
    if (!file) return;
    const blobUrl = URL.createObjectURL(file);
    let durationSec = 10;
    try {
      durationSec = await new Promise(resolve => {
        const probe = document.createElement("video");
        probe.preload = "metadata";
        probe.onloadedmetadata = () => resolve(Math.min(MAX_VIDEO_NOTE_SECONDS, Math.max(1, Math.round(probe.duration || 10))));
        probe.onerror = () => resolve(10);
        probe.src = blobUrl;
      });
    } catch {}
    let mediaRef = "";
    try { mediaRef = await putLocalMedia(file); } catch {}
    cleanup(true);
    onCaptured({ videoUrl: blobUrl, videoMediaRef: mediaRef, durationSec });
  };
  useBtn.onclick = async () => {
    if (!capturedBlob || !capturedUrl) return;
    useBtn.disabled = true;
    let mediaRef = "";
    try {
      const ext = capturedBlob.type.includes("mp4") ? "mp4" : "webm";
      const file = new File([capturedBlob], `video-note-${Date.now()}.${ext}`, { type: capturedBlob.type || "video/webm" });
      mediaRef = await putLocalMedia(file);
    } catch {}
    const outUrl = capturedUrl;
    const outSec = capturedSec;
    cleanup(true);
    onCaptured({ videoUrl: outUrl, videoMediaRef: mediaRef, durationSec: outSec });
  };

  void startCamera();
}

/**
 * Full-Featured Instagram-style Avatar Note Composer:
 * Type directly inside the live thought bubble above your avatar + attach
 * Stickers & Emojis, Facepops, Photos, Uploaded Videos, 20s Recorded Video Notes,
 * Music, Location, Bubble Color Themes, and Close Friends audience.
 */
export function openAvatarNoteComposer({
  api,
  mutate,
  app = document.getElementById("app") || document.body,
  esc = defaultEsc,
  mediaSource = null,
  openPlacePicker = null,
  onSyncCloudNote = null,
  toast = () => {},
  onSaved = () => {},
} = {}) {
  const me = api?.me?.();
  if (!me) return;

  const existingRich = getActiveAvatarNote(me);
  const existingNoteId = existingRich && String(existingRich.id || "").startsWith("sn-") ? existingRich.id : null;
  const hadExisting = Boolean(existingRich);

  let textDraft = String(existingRich?.text || "").trim();
  let trackDraft = String(existingRich?.track || "").trim();
  let locationDraft = String(existingRich?.location || "").trim();
  let photoDraft = String(existingRich?.photoUrl || "");
  let facepopDraft = existingRich?.facepop?.photoUrl ? { ...existingRich.facepop } : null;
  let videoDraft = existingRich?.videoUrl || existingRich?.videoMediaRef
    ? {
        videoUrl: String(existingRich.videoUrl || ""),
        videoMediaRef: String(existingRich.videoMediaRef || ""),
        durationSec: Math.min(MAX_VIDEO_NOTE_SECONDS, Math.max(1, Number(existingRich.durationSec) || 8)),
      }
    : null;
  let themeIdx = Math.max(0, BUBBLE_THEMES.findIndex(t => t.id === existingRich?.theme));
  let audienceIdx = Math.max(0, AUDIENCE_OPTIONS.findIndex(a => a.id === existingRich?.audience));
  let activeTray = "";
  let saving = false;

  document.querySelector(".ot-avnote-modal-backdrop")?.remove();
  const backdrop = document.createElement("div");
  backdrop.className = "ot-avnote-modal-backdrop";
  backdrop.setAttribute("role", "dialog");
  backdrop.setAttribute("aria-modal", "true");
  backdrop.setAttribute("aria-label", hadExisting ? "Edit your note" : "New note");

  const close = () => {
    if (saving) return;
    backdrop.remove();
  };

  // Resolve persisted local video ref if editing an existing video note
  if (videoDraft?.videoMediaRef && !videoDraft.videoUrl && isLocalMedia(videoDraft.videoMediaRef)) {
    void mediaUrl(videoDraft.videoMediaRef).then(resolved => {
      if (resolved && videoDraft) {
        videoDraft.videoUrl = resolved;
        if (backdrop.isConnected) renderModal();
      }
    }).catch(() => {});
  }

  const persistNote = async ({ clear = false } = {}) => {
    if (saving) return;
    saving = true;
    const shareBtn = backdrop.querySelector("[data-avnote-share]");
    const deleteBtn = backdrop.querySelector("[data-avnote-delete]");
    if (shareBtn) {
      shareBtn.disabled = true;
      shareBtn.textContent = clear ? "Removing…" : "Saving…";
    }
    if (deleteBtn) deleteBtn.disabled = true;

    try {
      let profileNoteText = "";
      if (clear) {
        clearUserStashedNotes(me.id);
        markUserNoteCleared(me.id, true);
      } else {
        const cleanText = textDraft.trim().slice(0, MAX_NOTE_LENGTH);
        const theme = BUBBLE_THEMES[themeIdx] || BUBBLE_THEMES[0];
        const audience = AUDIENCE_OPTIONS[audienceIdx] || AUDIENCE_OPTIONS[0];
        const saved = saveStashedNote({
          id: existingNoteId || undefined,
          kind: videoDraft ? "video" : facepopDraft ? "facepop" : photoDraft ? "photo" : "text",
          authorId: me.id,
          name: me.name || me.username || "You",
          username: me.username || "",
          avatar: me.avatar || "",
          text: cleanText,
          track: trackDraft.trim(),
          location: locationDraft.trim(),
          photoUrl: photoDraft,
          facepop: facepopDraft,
          theme: theme.id,
          audience: audience.id,
          videoUrl: videoDraft?.videoUrl || "",
          videoMediaRef: videoDraft?.videoMediaRef || "",
          durationSec: videoDraft?.durationSec || 8,
          createdAt: Date.now(),
        });
        markUserNoteCleared(me.id, false);
        profileNoteText = noteSummaryForProfile(saved);
      }

      // Always update local state immediately so UI reflects the update reliably
      if (typeof mutate === "function" && api.authMode?.() !== "cloud") {
        try {
          mutate(db => {
            const user = (db.users || []).find(u => u.id === me.id);
            if (user) user.profileNote = profileNoteText;
          });
        } catch {}
      } else {
        const currentMe = api.me?.();
        if (currentMe) currentMe.profileNote = profileNoteText;
      }

      // Sync to cloud profile when online; never block or discard local rich note on cloud mismatch
      if (typeof onSyncCloudNote === "function") {
        try {
          await onSyncCloudNote(profileNoteText.slice(0, 60));
        } catch {}
      } else if (api.authMode?.() === "cloud") {
        try {
          const current = await api.loadCloudAccountState();
          const account = api.me?.();
          const displayName = account?.displayName || account?.name;
          if (current?.profile && account?.username && displayName && account?.email) {
            await api.updateCloudAccountProfile({
              username: account.username,
              displayName,
              email: account.email,
              profile: { ...current.profile, profileNote: profileNoteText.slice(0, 60) },
            });
          }
        } catch {}
      }

      if (backdrop.isConnected) {
        backdrop.remove();
        onSaved(profileNoteText);
        toast(clear ? "Note removed" : hadExisting ? "Note updated" : "Note shared on your avatar");
      }
    } catch (error) {
      saving = false;
      if (backdrop.isConnected) {
        renderModal();
        toast(error?.message || "Couldn't save your note. Try again.");
      }
    }
  };

  const renderModal = () => {
    const theme = BUBBLE_THEMES[themeIdx] || BUBBLE_THEMES[0];
    const audience = AUDIENCE_OPTIONS[audienceIdx] || AUDIENCE_OPTIONS[0];
    const singleSticker = parseSingleStickerToken(textDraft);
    const hasMedia = Boolean(photoDraft || facepopDraft || videoDraft);
    const canSave = Boolean(
      textDraft.trim() || trackDraft.trim() || locationDraft.trim() || hasMedia,
    );

    backdrop.innerHTML = `
      <div class="ot-avnote-modal is-rich">
        <header class="ot-avnote-modal-head">
          <button type="button" class="ot-avnote-modal-close" data-avnote-close aria-label="Close">${ic.close}</button>
          <h2 class="ot-avnote-modal-title">${hadExisting ? "Your note" : "New note"}</h2>
          <button type="button" class="ot-avnote-modal-share" data-avnote-share ${canSave && !saving ? "" : "disabled"}>${hadExisting ? "Save" : "Share"}</button>
        </header>

        <div class="ot-avnote-composer-stage">
          <div class="ot-avnote-composer-anchor">
            <div class="ot-avnote-live-bubble" style="background:${esc(theme.bg)};color:${esc(theme.fg)};border-color:${esc(theme.border)}">
              ${singleSticker ? `
                <div class="ot-avnote-sticker-preview">
                  ${renderStickerMarkup(singleSticker, { size: "note", decorative: true })}
                  <button type="button" class="ot-avnote-chip-rm" data-avnote-clear-sticker aria-label="Remove sticker">×</button>
                </div>
              ` : `
                <textarea
                  class="ot-avnote-live-input"
                  data-avnote-input
                  rows="2"
                  maxlength="${MAX_NOTE_LENGTH}"
                  placeholder="${videoDraft ? "Add a caption…" : "Share a thought…"}"
                  aria-label="Note text"
                  style="color:${esc(theme.fg)}"
                >${esc(textDraft)}</textarea>
              `}

              ${photoDraft ? `
                <div class="ot-avnote-attach-box">
                  <img class="ot-avnote-photo-preview" src="${esc(photoDraft)}" alt="" />
                  <button type="button" class="ot-avnote-attach-rm" data-avnote-clear-photo aria-label="Remove photo">×</button>
                </div>
              ` : ""}

              ${facepopDraft ? `
                <div class="ot-avnote-facepop-preview">
                  <div class="ot-avnote-fp-circle">
                    <img src="${esc(facepopDraft.photoUrl)}" alt="" />
                    <span class="ot-avnote-fp-badge">${esc(facepopDraft.emoji || "😂")}</span>
                  </div>
                  <span class="ot-avnote-fp-label">Facepop attached</span>
                  <button type="button" class="ot-avnote-attach-rm is-inline" data-avnote-clear-facepop aria-label="Remove Facepop">×</button>
                </div>
              ` : ""}

              ${trackDraft ? `
                <span class="ot-avnote-meta-chip is-music">
                  ${renderIcon("music")}
                  <span>${esc(trackDraft)}</span>
                  <button type="button" data-avnote-clear-track aria-label="Remove song">×</button>
                </span>
              ` : ""}

              ${locationDraft ? `
                <span class="ot-avnote-meta-chip is-loc">
                  ${renderIcon("location")}
                  <span>${esc(locationDraft)}</span>
                  <button type="button" data-avnote-clear-loc aria-label="Remove location">×</button>
                </span>
              ` : ""}

              <span class="ot-avnote-dot-lg" aria-hidden="true"></span>
              <span class="ot-avnote-dot-sm" aria-hidden="true"></span>
            </div>

            <div class="ot-avnote-avatar-stage">
              <div class="ot-avnote-composer-avatar${videoDraft ? " has-video" : ""}">
                ${videoDraft?.videoUrl
                  ? `<video class="ot-avnote-avatar-video" src="${esc(videoDraft.videoUrl)}" playsinline autoplay loop muted></video>`
                  : renderAvatarTag(me, { mediaSource, esc })}
              </div>
              <button type="button" class="ot-avnote-corner-btn is-cam" data-avnote-record-video aria-label="Record 20s video note" title="Record 20s video note">
                ${renderIcon("camera")}
              </button>
              <button type="button" class="ot-avnote-corner-btn is-palette" data-avnote-cycle-theme aria-label="Change bubble color" title="Bubble style">
                <span class="ot-avnote-palette-dot" style="background:${esc(theme.dot)}"></span>
              </button>
            </div>

            ${videoDraft ? `
              <div class="ot-avnote-video-pill">
                <span>🎥 Video note · ${formatSec(videoDraft.durationSec)}</span>
                <button type="button" data-avnote-clear-video aria-label="Remove video">Remove</button>
              </div>
            ` : ""}
          </div>

          <div class="ot-avnote-tool-row" role="group" aria-label="Note options">
            <button type="button" class="ot-avnote-tool-btn is-sticker${singleSticker ? " is-active" : ""}" data-avnote-sticker aria-label="Stickers and emojis" title="Stickers &amp; Emojis">
              ${PEEL_STICKER_ICON_SVG}
              <span>Stickers</span>
            </button>
            <button type="button" class="ot-avnote-tool-btn is-facepop${facepopDraft ? " is-active" : ""}" data-avnote-facepop aria-label="Add Facepop" title="Facepop">
              ${FACEPOP_ICON_SVG}
              <span>Facepop</span>
            </button>
            <button type="button" class="ot-avnote-tool-btn${photoDraft ? " is-active" : ""}" data-avnote-photo aria-label="Upload photo" title="Upload photo">
              ${PHOTO_ICON_SVG}
              <span>Photo</span>
            </button>
            <button type="button" class="ot-avnote-tool-btn is-video${videoDraft ? " is-active" : ""}" data-avnote-upload-video aria-label="Upload video" title="Upload video">
              ${VIDEO_UPLOAD_SVG}
              <span>Video</span>
            </button>
            <button type="button" class="ot-avnote-tool-btn${activeTray === "music" || trackDraft ? " is-active" : ""}" data-avnote-music aria-label="Add music" title="Music">
              ${renderIcon("music")}
              <span>Music</span>
            </button>
            <button type="button" class="ot-avnote-tool-btn${activeTray === "location" || locationDraft ? " is-active" : ""}" data-avnote-loc aria-label="Add location" title="Location">
              ${renderIcon("location")}
              <span>Place</span>
            </button>
          </div>

          <input type="file" accept="image/*" data-avnote-photo-input hidden />
          <input type="file" accept="video/*" data-avnote-video-input hidden />

          ${activeTray === "music" ? `
            <div class="ot-avnote-tray">
              <input type="text" class="ot-avnote-tray-input" data-avnote-track-input maxlength="60" placeholder="Song title — Artist" value="${esc(trackDraft)}" />
              <div class="ot-avnote-tray-picks">
                ${QUICK_JAMS.map(jam => `<button type="button" class="ot-avnote-tray-pick" data-avnote-pick-jam="${esc(jam)}">${esc(jam)}</button>`).join("")}
              </div>
            </div>
          ` : ""}

          ${activeTray === "location" ? `
            <div class="ot-avnote-tray">
              <div class="ot-avnote-tray-row">
                <input type="text" class="ot-avnote-tray-input" data-avnote-loc-input maxlength="60" placeholder="Add a place or neighborhood…" value="${esc(locationDraft)}" />
                ${typeof openPlacePicker === "function"
                  ? `<button type="button" class="ot-avnote-tray-map" data-avnote-open-map>Map</button>`
                  : ""}
              </div>
            </div>
          ` : ""}

          <div class="ot-avnote-emoji-row" role="group" aria-label="Quick emojis">
            ${QUICK_EMOJIS.map(em => `<button type="button" class="ot-avnote-emoji-chip" data-avnote-quick-emoji="${esc(em)}">${renderModernEmojiHtml(em)}</button>`).join("")}
          </div>
        </div>

        <footer class="ot-avnote-modal-foot">
          <button type="button" class="ot-avnote-audience-btn${audience.id === "close-friends" ? " is-cf" : ""}" data-avnote-audience>
            ${renderIcon(audience.id === "close-friends" ? "closeFriends" : "officialFriendsGroup")}
            <span>${esc(audience.label)}</span>
          </button>
          <div class="ot-avnote-foot-right">
            <span class="ot-avnote-counter" data-avnote-count>${textDraft.length}/${MAX_NOTE_LENGTH}</span>
            ${hadExisting
              ? `<button type="button" class="ot-avnote-delete-btn" data-avnote-delete>Delete</button>`
              : ""}
          </div>
        </footer>
      </div>
    `;

    const input = backdrop.querySelector("[data-avnote-input]");
    const countEl = backdrop.querySelector("[data-avnote-count]");
    const shareBtn = backdrop.querySelector("[data-avnote-share]");
    const deleteBtn = backdrop.querySelector("[data-avnote-delete]");
    const photoInput = backdrop.querySelector("[data-avnote-photo-input]");
    const videoInput = backdrop.querySelector("[data-avnote-video-input]");

    const syncState = () => {
      if (countEl) countEl.textContent = `${textDraft.length}/${MAX_NOTE_LENGTH}`;
      const ready = Boolean(textDraft.trim() || trackDraft.trim() || locationDraft.trim() || photoDraft || facepopDraft || videoDraft);
      if (shareBtn) shareBtn.disabled = saving || !ready;
      if (input) {
        input.style.height = "auto";
        input.style.height = `${Math.min(76, Math.max(36, input.scrollHeight))}px`;
      }
    };

    backdrop.onclick = e => { if (e.target === backdrop) close(); };
    backdrop.querySelector("[data-avnote-close]").onclick = close;

    if (input) {
      input.oninput = () => {
        textDraft = input.value;
        syncState();
      };
      input.onkeydown = e => {
        if (e.key === "Enter" && !e.shiftKey) {
          e.preventDefault();
          if (shareBtn && !shareBtn.disabled) void persistNote({ clear: false });
        } else if (e.key === "Escape") {
          close();
        }
      };
    }

    backdrop.querySelector("[data-avnote-clear-sticker]")?.addEventListener("click", () => {
      textDraft = "";
      renderModal();
    });
    backdrop.querySelector("[data-avnote-clear-photo]")?.addEventListener("click", () => {
      photoDraft = "";
      renderModal();
    });
    backdrop.querySelector("[data-avnote-clear-facepop]")?.addEventListener("click", () => {
      facepopDraft = null;
      renderModal();
    });
    backdrop.querySelector("[data-avnote-clear-video]")?.addEventListener("click", () => {
      videoDraft = null;
      renderModal();
    });
    backdrop.querySelector("[data-avnote-clear-track]")?.addEventListener("click", () => {
      trackDraft = "";
      renderModal();
    });
    backdrop.querySelector("[data-avnote-clear-loc]")?.addEventListener("click", () => {
      locationDraft = "";
      renderModal();
    });

    backdrop.querySelector("[data-avnote-cycle-theme]").onclick = () => {
      themeIdx = (themeIdx + 1) % BUBBLE_THEMES.length;
      renderModal();
    };

    backdrop.querySelector("[data-avnote-audience]").onclick = () => {
      audienceIdx = (audienceIdx + 1) % AUDIENCE_OPTIONS.length;
      renderModal();
    };

    // Stickers & Emojis picker
    backdrop.querySelector("[data-avnote-sticker]").onclick = () => {
      openEmojiPicker(input || null, value => {
        if (typeof value === "string") {
          textDraft = value;
          if (input) input.value = value;
          syncState();
        }
      }, {
        chat: true,
        defaultTab: "stickers",
        onSticker: sticker => {
          textDraft = formatStickerToken(sticker);
          renderModal();
        },
      });
    };

    // Facepop capture!
    backdrop.querySelector("[data-avnote-facepop]").onclick = () => {
      backdrop.style.visibility = "hidden";
      openFacepopCapture({
        postId: `note-${me.id}`,
        author: { id: me.id, username: me.username, name: me.name },
        initialEmoji: facepopDraft?.emoji || "😂",
        esc,
        openEmojiPicker,
        toast,
        saveRemotely: async entry => entry,
        onSaved: entry => {
          backdrop.style.visibility = "";
          if (entry?.photoUrl) {
            facepopDraft = {
              photoUrl: entry.photoUrl,
              emoji: entry.emoji || "😂",
            };
            photoDraft = "";
            renderModal();
          }
        },
      });
      // Restore visibility if user closes Facepop without saving
      const observer = new MutationObserver(() => {
        if (!document.querySelector(".facepop-overlay")) {
          backdrop.style.visibility = "";
          observer.disconnect();
        }
      });
      observer.observe(document.body, { childList: true });
    };

    // Upload Photo
    backdrop.querySelector("[data-avnote-photo]").onclick = () => photoInput.click();
    photoInput.onchange = async () => {
      const file = photoInput.files?.[0];
      photoInput.value = "";
      if (!file) return;
      try {
        photoDraft = await compressImageFileToDataUrl(file, { maxSize: 840, quality: 0.82 });
        facepopDraft = null;
        videoDraft = null;
        renderModal();
      } catch {
        toast("Couldn't load that image.");
      }
    };

    // Upload Video from device
    backdrop.querySelector("[data-avnote-upload-video]").onclick = () => videoInput.click();
    videoInput.onchange = async () => {
      const file = videoInput.files?.[0];
      videoInput.value = "";
      if (!file) return;
      if (!String(file.type || "").startsWith("video/")) {
        toast("Choose a video file.");
        return;
      }
      const blobUrl = URL.createObjectURL(file);
      let durationSec = 10;
      try {
        durationSec = await new Promise(resolve => {
          const probe = document.createElement("video");
          probe.preload = "metadata";
          probe.onloadedmetadata = () => resolve(Math.min(MAX_VIDEO_NOTE_SECONDS, Math.max(1, Math.round(probe.duration || 10))));
          probe.onerror = () => resolve(10);
          probe.src = blobUrl;
        });
      } catch {}
      let mediaRef = "";
      try { mediaRef = await putLocalMedia(file); } catch {}
      videoDraft = { videoUrl: blobUrl, videoMediaRef: mediaRef, durationSec };
      photoDraft = "";
      renderModal();
    };

    // Record 20s Circular Video Note
    backdrop.querySelector("[data-avnote-record-video]").onclick = () => {
      backdrop.style.visibility = "hidden";
      openInlineVideoNoteRecorder({
        app,
        toast,
        onCaptured: payload => {
          backdrop.style.visibility = "";
          if (payload?.videoUrl || payload?.videoMediaRef) {
            videoDraft = {
              videoUrl: payload.videoUrl || "",
              videoMediaRef: payload.videoMediaRef || "",
              durationSec: Math.min(MAX_VIDEO_NOTE_SECONDS, Math.max(1, Number(payload.durationSec) || 8)),
            };
            photoDraft = "";
            renderModal();
          }
        },
        onClose: () => {
          backdrop.style.visibility = "";
        },
      });
    };

    // Music tray
    backdrop.querySelector("[data-avnote-music]").onclick = () => {
      activeTray = activeTray === "music" ? "" : "music";
      renderModal();
      if (activeTray === "music") requestAnimationFrame(() => backdrop.querySelector("[data-avnote-track-input]")?.focus());
    };
    const trackIn = backdrop.querySelector("[data-avnote-track-input]");
    if (trackIn) {
      trackIn.oninput = () => {
        trackDraft = trackIn.value;
        syncState();
      };
    }
    backdrop.querySelectorAll("[data-avnote-pick-jam]").forEach(btn => {
      btn.onclick = () => {
        trackDraft = btn.dataset.avnotePickJam;
        activeTray = "";
        renderModal();
      };
    });

    // Location tray / Place picker
    backdrop.querySelector("[data-avnote-loc]").onclick = () => {
      activeTray = activeTray === "location" ? "" : "location";
      renderModal();
      if (activeTray === "location") requestAnimationFrame(() => backdrop.querySelector("[data-avnote-loc-input]")?.focus());
    };
    const locIn = backdrop.querySelector("[data-avnote-loc-input]");
    if (locIn) {
      locIn.oninput = () => {
        locationDraft = locIn.value;
        syncState();
      };
    }
    backdrop.querySelector("[data-avnote-open-map]")?.addEventListener("click", () => {
      if (typeof openPlacePicker !== "function") return;
      backdrop.style.visibility = "hidden";
      openPlacePicker({
        eyebrow: "TAG NOTE LOCATION",
        heading: "Add a place to your note",
        confirmLabel: "Use place",
        onSelect: place => {
          backdrop.style.visibility = "";
          if (place?.label) {
            locationDraft = place.label;
            activeTray = "";
            renderModal();
          }
        },
        onClose: () => { backdrop.style.visibility = ""; },
        toast,
      });
    });

    // Quick emojis
    backdrop.querySelectorAll("[data-avnote-quick-emoji]").forEach(btn => {
      btn.onclick = () => {
        const em = btn.dataset.avnoteQuickEmoji;
        if (parseSingleStickerToken(textDraft)) textDraft = em;
        else textDraft = textDraft ? `${textDraft.trimEnd()} ${em}` : em;
        if (input) {
          input.value = textDraft;
          syncState();
          input.focus();
        } else {
          renderModal();
        }
      };
    });

    if (shareBtn) shareBtn.onclick = () => void persistNote({ clear: false });
    if (deleteBtn) deleteBtn.onclick = () => void persistNote({ clear: true });

    syncState();
    void import("./local-media.js").then(({ hydrateLocalMedia }) => hydrateLocalMedia(backdrop)).catch(() => {});
  };

  app.appendChild(backdrop);
  renderModal();
  requestAnimationFrame(() => {
    const input = backdrop.querySelector("[data-avnote-input]");
    if (input) {
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
    }
  });
}

/**
 * Rich Note Viewer & Reply Popup (supports Video Notes, Photos, Facepops,
 * Stickers, Music, Location, Quick Reactions, Facepop Reply, and DM Reply).
 */
export function openAvatarNoteViewer({
  person,
  note = null,
  app = document.getElementById("app") || document.body,
  esc = defaultEsc,
  mediaSource = null,
  onReply = null,
  onOpenProfile = null,
  toast = () => {},
} = {}) {
  if (!person) return;
  const activeNote = note || getActiveAvatarNote(person);
  if (!activeNote) return;

  const noteText = String(activeNote.text || "").trim();
  const displayName = String(person.name || person.username || "Friend").trim();
  const firstName = displayName.split(/\s+/)[0] || displayName;
  const handle = String(person.username || "").trim().replace(/^@+/, "");
  const theme = themeById(activeNote.theme);
  const singleSticker = parseSingleStickerToken(noteText);
  const hasVideo = Boolean(activeNote.videoUrl || activeNote.videoMediaRef || activeNote.kind === "video");
  const summaryLabel = noteSummaryForProfile(activeNote) || "note";

  document.querySelector(".ot-avnote-modal-backdrop")?.remove();
  const backdrop = document.createElement("div");
  backdrop.className = "ot-avnote-modal-backdrop";
  backdrop.setAttribute("role", "dialog");
  backdrop.setAttribute("aria-modal", "true");
  backdrop.setAttribute("aria-label", `${displayName}'s note`);

  backdrop.innerHTML = `
    <div class="ot-avnote-modal is-viewer">
      <header class="ot-avnote-modal-head">
        <button type="button" class="ot-avnote-modal-close" data-avnote-close aria-label="Close">${ic.close}</button>
        <div class="ot-avnote-viewer-who">
          <b>${esc(displayName)}</b>
          ${handle ? `<small>@${esc(handle)}</small>` : ""}
        </div>
        ${typeof onOpenProfile === "function"
          ? `<button type="button" class="ot-avnote-profile-link" data-avnote-profile>Profile</button>`
          : `<span style="width:40px"></span>`}
      </header>

      <div class="ot-avnote-composer-stage">
        <div class="ot-avnote-composer-anchor">
          <div class="ot-avnote-live-bubble is-readonly" style="background:${esc(theme.bg)};color:${esc(theme.fg)};border-color:${esc(theme.border)}">
            ${activeNote.photoUrl ? `<img class="ot-avnote-photo-preview is-viewer" src="${esc(activeNote.photoUrl)}" alt="" />` : ""}
            ${activeNote.facepop?.photoUrl ? `
              <div class="ot-avnote-facepop-preview is-viewer">
                <div class="ot-avnote-fp-circle is-lg">
                  <img src="${esc(activeNote.facepop.photoUrl)}" alt="" />
                  <span class="ot-avnote-fp-badge">${esc(activeNote.facepop.emoji || "😂")}</span>
                </div>
              </div>
            ` : ""}
            ${activeNote.track ? `<span class="ot-avnote-meta-chip is-music">${renderIcon("music")}<span>${esc(activeNote.track)}</span></span>` : ""}
            ${noteText ? `<div class="ot-avnote-readonly-text${singleSticker ? " is-sticker" : ""}" style="color:${esc(theme.fg)}">${renderRichTextWithStickers(noteText, esc, { singleSize: "viewer", inlineSize: "inline", blockClass: "ot-note-sticker-block" })}</div>` : ""}
            ${activeNote.location ? `<span class="ot-avnote-meta-chip is-loc">${renderIcon("location")}<span>${esc(activeNote.location)}</span></span>` : ""}
            <span class="ot-avnote-dot-lg" aria-hidden="true"></span>
            <span class="ot-avnote-dot-sm" aria-hidden="true"></span>
          </div>

          <div class="ot-avnote-composer-avatar${hasVideo ? " has-video is-playable" : ""}" data-avnote-vid-toggle>
            ${hasVideo
              ? `<video class="ot-avnote-avatar-video" data-avnote-viewer-video ${activeNote.videoUrl ? `src="${esc(activeNote.videoUrl)}"` : ""} playsinline autoplay loop></video>`
              : renderAvatarTag(person, { mediaSource, esc })}
          </div>
          ${hasVideo ? `<span class="ot-avnote-video-pill">Tap video to pause · ${formatSec(activeNote.durationSec)}</span>` : ""}
        </div>
      </div>

      ${typeof onReply === "function" ? `
        <div class="ot-avnote-reactions" role="group" aria-label="Quick reactions">
          ${QUICK_REACTIONS.map(emoji => `<button type="button" class="ot-avnote-react-btn" data-avnote-react="${esc(emoji)}" aria-label="React ${esc(emoji)}">${emoji}</button>`).join("")}
        </div>
        <form class="ot-avnote-reply-form" data-avnote-reply-form>
          <input type="text" class="ot-avnote-reply-input" data-avnote-reply-input placeholder="Reply to ${esc(firstName)}…" maxlength="240" autocomplete="off" />
          <button type="submit" class="ot-avnote-reply-send">Send</button>
        </form>
      ` : ""}
    </div>
  `;

  const close = () => backdrop.remove();
  backdrop.onclick = e => { if (e.target === backdrop) close(); };
  backdrop.querySelector("[data-avnote-close]").onclick = close;
  backdrop.querySelector("[data-avnote-profile]")?.addEventListener("click", () => {
    close();
    onOpenProfile?.(person.id);
  });

  // Hydrate persisted video ref if needed
  const viewerVideo = backdrop.querySelector("[data-avnote-viewer-video]");
  if (viewerVideo) {
    if (activeNote.videoMediaRef && isLocalMedia(activeNote.videoMediaRef)) {
      void mediaUrl(activeNote.videoMediaRef).then(resolved => {
        if (resolved && viewerVideo.isConnected) {
          viewerVideo.src = resolved;
          void viewerVideo.play().catch(() => {});
        }
      }).catch(() => {});
    }
    backdrop.querySelector("[data-avnote-vid-toggle]")?.addEventListener("click", () => {
      if (viewerVideo.paused) void viewerVideo.play().catch(() => {});
      else viewerVideo.pause();
    });
  }

  const sendReply = async messageText => {
    const clean = String(messageText || "").trim();
    if (!clean || typeof onReply !== "function") return;
    try {
      await onReply(person, clean, summaryLabel);
      close();
      toast(`Sent reply to ${firstName}`);
    } catch (error) {
      toast(error?.message || "Could not send reply.");
    }
  };

  backdrop.querySelectorAll("[data-avnote-react]").forEach(btn => {
    btn.onclick = () => void sendReply(btn.dataset.avnoteReact);
  });

  backdrop.querySelector("[data-avnote-reply-form]")?.addEventListener("submit", e => {
    e.preventDefault();
    const input = backdrop.querySelector("[data-avnote-reply-input]");
    void sendReply(input?.value || "");
  });

  app.appendChild(backdrop);
  void import("./local-media.js").then(({ hydrateLocalMedia }) => hydrateLocalMedia(backdrop)).catch(() => {});
}
