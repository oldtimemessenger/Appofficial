// Simple Snapchat-style Status capture: camera / gallery / text -> light
// decorations (text, emoji, draw) -> one explicit "Send to Status".
// Heavy modules are imported lazily so this file stays cheap to load and testable.
import { tipIllustration } from "./tip-illustrations.js";
import { icons as lucideIcons } from "./icons.js";
import { bindMentionAutocomplete } from "./mention-autocomplete.js";
import { PICKER_KINDS, STICKER_LABELS, STICKER_THEMES, STICKER_STARTERS, PROMPT_MAX, ANSWER_MAX, ANSWER_PROMPT_MAX, DEFAULT_PROMPTS, normalizeStickers, canAddSticker, addSticker, removeSticker,
  updateStickerText, resizeSticker, moveSticker, hitSticker, pinchDelta, clampMediaTransform, publishStickers, clampSticker, isUuid } from "./status-sticker-editor.js";
import { MAX_TEXT_LABELS, canAddLabel, emptyDraft, placementPoint, hitTextLabel, joinLabelText } from "./status-text-labels.js";
import { OVERLAY_ACCEPT, isOverlayFile, overlaySlots, overlaySize, overlayPosition, hitOverlay, scaleOverlay, moveOverlay, overlayInsertIndex, MAX_OVERLAYS } from "./status-overlay.js";
import { drawStatusStickers, loadStickerArt } from "./status-sticker-art.js";
const galleryGlyph = new URL("./assets/gallery-glyph.png", import.meta.url).href;

export const STATUS_COLOR_NAMES = {
  "#ffffff": "White",
  "#111318": "Obsidian",
  "#ff3b30": "Crimson",
  "#ffd60a": "Gold",
  "#2563eb": "Cobalt",
  "#22c55e": "Emerald",
};
export const STATUS_COLORS = Object.keys(STATUS_COLOR_NAMES);
export const STATUS_QUICK_COLORS = STATUS_COLORS;
export const STATUS_BACKDROPS = [
  { id: "midnight", name: "Midnight", value: "linear-gradient(155deg, #111420 0%, #1e253d 55%, #131622 100%)", hex: "#1e253d" },
  { id: "orange", name: "Glossy Orange", value: "linear-gradient(150deg, #ff9b3d 0%, #ff5e00 54%, #d93800 100%)", hex: "#ff5e00" },
  { id: "sunset", name: "Sunset", value: "linear-gradient(145deg, #ff5f6d 0%, #d946ef 52%, #6366f1 100%)", hex: "#d946ef" },
  { id: "cobalt", name: "Cobalt", value: "linear-gradient(150deg, #0ea5e9 0%, #2563eb 52%, #1e1b4b 100%)", hex: "#2563eb" },
  { id: "obsidian", name: "Obsidian", value: "#111318", hex: "#111318" },
  { id: "paper", name: "White", value: "#ffffff", hex: "#ffffff" },
];
export const DEFAULT_TEXT_BACKDROP = STATUS_BACKDROPS[0].value;
function hexFallback(value, fallback = "#1e253d") {
  const s = String(value || "").trim();
  if (/^#[0-9a-f]{6}$/i.test(s)) return s;
  const match = STATUS_BACKDROPS.find(b => b.value === s);
  if (match) return match.hex;
  const m = s.match(/#[0-9a-f]{6}/i);
  return m ? m[0] : fallback;
}
function statusColorSwatch(group, color) {
  const colorName = STATUS_COLOR_NAMES[color] || "Custom";
  const target = group === "text-color" ? "Text" : group === "bg-color" ? "Canvas" : "Drawing";
  return `<button type="button" class="sc-sw" style="--c:${color}" data-${group}="${color}" aria-label="${target} color ${colorName}" title="${colorName}" aria-pressed="false" data-testid="button-${group}-${color.slice(1)}"></button>`;
}
function statusBackdropSwatch(backdrop) {
  return `<button type="button" class="sc-sw sc-sw-grad" style="--c:${backdrop.value}" data-bg-color="${backdrop.value}" aria-label="Canvas ${backdrop.name}" title="${backdrop.name}" aria-pressed="false" data-testid="button-backdrop-${backdrop.id}"></button>`;
}
function statusScopeSwatchesMarkup(scope, isText) {
  if (scope === "text") return STATUS_COLORS.map(c => statusColorSwatch("text-color", c)).join("");
  if (isText) return STATUS_BACKDROPS.map(statusBackdropSwatch).join("");
  return STATUS_COLORS.map(c => statusColorSwatch("bg-color", c)).join("");
}
export const STATUS_FONTS = ["Manrope", "Georgia", "system-ui", "monospace"];
export const FONT_LABELS = { Manrope: "Classic", Georgia: "Serif", "system-ui": "Simple", monospace: "Type" };
export const HOLD_MS = 280;
export const MAX_RECORD_MS = 30_000;

export function statusAudiences(isPrivate) {
  return [
    { value: "public", label: "Everyone", allowed: !isPrivate },
    { value: "close-friends", label: "Close friends", allowed: true },
  ];
}
export function defaultAudience(isPrivate, requested) {
  if (requested === "close-friends") return "close-friends";
  if (requested === "public" && !isPrivate) return "public";
  return isPrivate ? "close-friends" : "public";
}
export function recorderMime(isSupported = t => globalThis.MediaRecorder?.isTypeSupported?.(t)) {
  for (const type of ["video/mp4;codecs=avc1,mp4a", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"]) {
    try { if (isSupported(type)) return type; } catch {}
  }
  return "";
}
export function friendlyError(error, fallback = "Something went wrong. Please try again.") {
  const name = error?.name || "";
  const expectedCameraError = name === "NotAllowedError" || name === "SecurityError" || name === "NotFoundError" || name === "OverconstrainedError" || name === "NotReadableError" || name === "AbortError";
  if (!expectedCameraError) console.warn("[status-capture]", error);
  if (name === "NotAllowedError" || name === "SecurityError") return "Camera access is off. Choose from your library or enable camera access.";
  if (name === "NotFoundError" || name === "OverconstrainedError") return "No camera detected. Choose from your library instead.";
  if (name === "NotReadableError") return "Camera is currently in use. Close other apps and try again, or choose from your library.";
  if (/add people to close friends before sharing privately/i.test(String(error?.message || ""))) {
    return "Add people to Close Friends in Story settings before sharing privately.";
  }
  if (/not a valid JavaScript MIME type|Failed to fetch dynamically imported module|Importing a module script failed/i.test(String(error?.message || ""))) {
    return "Please refresh the page and try again.";
  }
  return fallback;
}
export function mediaKind(file) {
  const type = String(file?.type || "");
  return type.startsWith("video/") ? "video" : type.startsWith("image/") ? "image" : "";
}

const esc = value => String(value).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const ICON = {
  overlay: lucideIcons.layers,
  sticker: lucideIcons.sticker,
  edit: lucideIcons.pencil,
  bigger: lucideIcons.plus,
  smaller: lucideIcons.minus,
  trash: lucideIcons.trash,
  close: lucideIcons.close,
  back: lucideIcons.back,
  flip: lucideIcons.flip,
  media: lucideIcons.image,
  draw: lucideIcons.draw,
  undo: lucideIcons.undo,
  sound: lucideIcons.volume,
  muted: lucideIcons.mute,
  audience: lucideIcons.users,
  studio: lucideIcons.sparkles,
  galleryPicker: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="15" height="14" rx="3"/><circle cx="8" cy="9" r="1.4" fill="currentColor" stroke="none"/><path d="M4.5 15.5l4-4 3 3 2.2-2.2 3.8 3.7"/><path d="M21 8.5v9A3.5 3.5 0 0 1 17.5 21H8.5"/></svg>`,
};

export const STATUS_TEXT_STYLES = ["classic", "plain", "box"];
export const STYLE_LABELS = { classic: "Classic", plain: "Plain", box: "Box" };
export function statusTextStyle(style, color = "#ffffff", boxColor = "#17191c") {
  const s = STATUS_TEXT_STYLES.includes(style) ? style : "classic";
  const base = { statusStyle: s, x: .5, y: .5, scale: 1, rotation: 0, align: "center", startTime: 0, endTime: 3600,
    textEffect: { name: "plain", amount: .6 }, caseStyle: undefined, letterSpacing: 0, italic: false, outline: false, color };
  if (s === "plain") return { ...base, font: "system-ui", bold: false, shadow: false, backgroundOn: false };
  if (s === "box") return { ...base, font: "Manrope", bold: true, shadow: false, backgroundOn: true, bubble: "rounded", backgroundOpacity: 1,
    background: boxColor || "#17191c", ...(color === boxColor ? { color: boxColor === "#ffffff" ? "#17191c" : "#ffffff" } : {}) };
  return { ...base, font: "Manrope", bold: true, shadow: true, backgroundOn: false };
}
// Largest font size whose wrapped text fits the frame; always centered.
export function fitTextLayout(ctx, { textStyle, wrapLines }, layer, textOnly) {
  const maxWidth = 920, padding = 30, maxHeight = textOnly ? 1500 : 1000;
  let size = textOnly ? 132 : 96, lines = [];
  for (; size >= 26; size -= 4) {
    const probe = { ...layer, fontSize: size }, st = textStyle(probe);
    ctx.font = st.font; try { ctx.letterSpacing = "0px"; } catch {}
    lines = wrapLines(ctx, st.text || " ", maxWidth - padding * 2);
    if (lines.length * st.lineHeight + padding * 2 <= maxHeight) break;
  }
  size = Math.max(26, size);
  const st = textStyle({ ...layer, fontSize: size }); ctx.font = st.font;
  const widest = Math.max(0, ...lines.map(line => ctx.measureText(line).width));
  const width = layer.backgroundOn ? Math.min(maxWidth, Math.max(160, Math.ceil(widest + padding * 2 + 8))) : maxWidth;
  return { fontSize: size, width, x: .5, y: .5, scale: 1, rotation: 0, align: "center" };
}
export function normalizeSeedKind(kind, media = "") {
  const k = String(kind || "").toLowerCase();
  if (k === "video") return "video";
  if (k === "photo" || k === "image") return "image";
  return /\.(mp4|webm|mov)(\?|$)/i.test(String(media)) ? "video" : "image";
}
// One project, single background: pages/timeline-only data is dropped.
export function seedProject(base, { background = null, initialProject = null } = {}) {
  const project = base;
  if (initialProject) {
    const copy = structuredClone(initialProject);
    delete copy.pages; delete copy.activePage;
    Object.assign(project, copy);
    project.layers = (project.layers || []).map(l => ({ ...l, startTime: 0, endTime: Math.max(3600, Number(l.endTime) || 0) }));
    project.audioTracks ||= [];
  }
  if (background?.media) {
    const kind = normalizeSeedKind(background.kind, background.media);
    project.background = { ...(initialProject ? project.background : {}), kind, media: String(background.media), color: project.background?.color || "#17191c" };
  } else if (project.background?.media) {
    project.background.kind = normalizeSeedKind(project.background.kind, project.background.media);
  }
  return project;
}

const NATIVE_STORY_FONTS = new Set(["Manrope","Georgia","system-ui","monospace"]);
export function nativeVideoStoryPayload(project, { sourcePostId = "", nativeVideoSource = "", nativeVideoOverlayDataUrl = "" } = {}) {
  if (!isUuid(sourcePostId) || !project || project.version !== 1 || project.width !== 1080 || project.height !== 1920
    || !Number.isFinite(project.duration) || project.duration < .5 || project.duration > 60
    || project.background?.kind !== "video" || project.background.media !== nativeVideoSource
    || (project.audioTracks || []).length
    || project.background.videoEdit || project.background.look || project.background.filter
    || project.background.adjustments || project.background.effects) return null;
  const transform = project.background.statusTransform;
  if (transform && (Math.abs(Number(transform.x) || 0) > .001 || Math.abs(Number(transform.y) || 0) > .001
    || Math.abs((Number(transform.scale) || 1) - 1) > .001)) return null;
  const layers = Array.isArray(project.layers) ? project.layers : [];
  if (layers.length > 16 || layers.some(layer => !["text","emoji","image"].includes(layer?.kind))) return null;
  const imageLayers = layers.filter(layer => layer.kind === "image");
  if (imageLayers.length > 1 || (imageLayers.length === 1 && imageLayers[0].media !== nativeVideoOverlayDataUrl)) return null;
  const duration = Math.min(60, Math.max(.5, Number(project.duration) || 5));
  const safeLayers = [];
  for (const layer of layers) {
    const startTime = Math.min(duration, Math.max(0, Number(layer.startTime) || 0));
    const endTime = Math.min(duration, Math.max(.1, Number(layer.endTime) || duration));
    const width = Number(layer.width);
    const x = Number(layer.x), y = Number(layer.y), scale = Number(layer.scale), opacity = Number(layer.opacity);
    const rotation = Number(layer.rotation) || 0;
    if (!Number.isFinite(width) || width < 16 || width > 1080 || endTime <= startTime
      || !Number.isFinite(x) || x < 0 || x > 1 || !Number.isFinite(y) || y < 0 || y > 1
      || !Number.isFinite(scale) || scale < .08 || scale > 3 || !Number.isFinite(opacity) || opacity < 0 || opacity > 1
      || Math.abs(rotation) > 360 || String(layer.id || "").length > 80) return null;
    const common = {
      id: String(layer.id || ""),kind: layer.kind,x,y,scale,rotation,opacity,startTime,endTime,width,
      ...(layer.hidden === true ? { hidden:true } : {}),
    };
    if (!common.id) return null;
    if (layer.kind === "image") {
      const height = Number(layer.height);
      safeLayers.push({ ...common, ...(Number.isFinite(height) && height >= 16 && height <= 1920 ? { height } : {}) });
      continue;
    }
    if (!NATIVE_STORY_FONTS.has(layer.font) || !["left","center","right","start","end"].includes(layer.align)
      || !Number.isFinite(Number(layer.fontSize)) || Number(layer.fontSize) < 12 || Number(layer.fontSize) > 240
      || String(layer.text || "").length > 2000) return null;
    safeLayers.push({
      ...common,text:String(layer.text || ""),font:layer.font,fontSize:Number(layer.fontSize),
      color:String(layer.color || "#ffffff").slice(0, 32),background:String(layer.background || "transparent").slice(0, 32),
      backgroundOn:layer.backgroundOn === true,align:layer.align,
      ...(layer.bold === true ? { bold:true } : {}),...(layer.italic === true ? { italic:true } : {}),
      ...(layer.shadow === true ? { shadow:true } : {}),
    });
  }
  const fit = project.background.fit;
  if (fit && fit !== "cover" && fit !== "contain") return null;
  return {
    sourcePostId,
    overlayDataUrl:imageLayers.length ? imageLayers[0].media : "",
    creativeProject:{
      version:1,width:1080,height:1920,duration,
      background:{ color:String(project.background.color || "#17191c").slice(0, 32),...(fit ? { fit } : {}) },
      layers:safeLayers,
    },
  };
}

export function openStatusCapture({ source = "landing", mode = "story", maxRecordMs = MAX_RECORD_MS, onVideoNoteCaptured = null, toast = () => {}, onPosted = () => {}, onClose = () => {}, visibility, background = null, initialProject = null, shareText = "", validateSource, sourcePostId = "", nativeVideoSource = "", nativeVideoOverlayDataUrl = "", initialStickers = [], answerQuestionId = null } = {}) {
  const isVideoNote = mode === "video-note";
  const recordLimitMs = isVideoNote ? Math.min(20_000, Math.max(3_000, Number(maxRecordMs) || 20_000)) : MAX_RECORD_MS;
  const maxRecordSec = Math.round(recordLimitMs / 1000);
  // Sticker seeds survive camera / gallery / text choices: they live outside the per-media project.
  const seedQuestionId = isUuid(answerQuestionId) ? answerQuestionId : null;
  const stickers = normalizeStickers(initialStickers, { answerQuestionId: seedQuestionId });
  // Separate multi-select input for collage pictures (never the background gallery input).
  const overlayInput = document.createElement("input");
  overlayInput.type = "file"; overlayInput.accept = OVERLAY_ACCEPT; overlayInput.multiple = true; overlayInput.hidden = true;
  overlayInput.dataset.testid = "input-status-overlay";
  let selectedOverlayId = null;
  let mentionCleanup = () => {};
  let selectedStickerId = null, stickerFormId = null, stickerFormSnapshot = null, stickerPickerOpen = false;
  let preferredTextColor = "#ffffff";
  const seeded = !isVideoNote && !!(background?.media || initialProject);
  if (seeded) source = "seed";
  if (isVideoNote) source = "camera";
  // Gallery must be opened synchronously to keep the user activation.
  const fileInput = document.createElement("input");
  fileInput.type = "file";
  fileInput.accept = isVideoNote
    ? "image/jpeg,image/png,image/webp,image/*,video/mp4,video/webm,video/quicktime,video/*"
    : "image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime";
  fileInput.hidden = true;
  if (source === "gallery") { document.body.append(fileInput); try { fileInput.click(); } catch {} }

  const root = document.createElement("div");
  root.className = `sc-root${isVideoNote ? " is-video-note-root" : ""}`; root.setAttribute("role", "dialog"); root.setAttribute("aria-modal", "true"); root.setAttribute("aria-label", isVideoNote ? "Record Video Note" : "New Status");
  root.append(fileInput, overlayInput);
  document.body.append(root);
  const prevOverflow = document.body.style.overflow; document.body.style.overflow = "hidden";

  const owned = new Set(); // blob URLs we created
  const cleanups = [];
  let closed = false, stream = null, livePortrait = null, facing = "user", recorder = null, recordTimer = null, holdTimer = null, recordStart = 0;
  let recordToken = 0, recordPending = false, cameraFrameRate = null, cameraRequest = 0;
  let busy = false, sent = false, isPrivate = false, audience = defaultAudience(false, visibility), privacyKnown = false;
  let mods = null; // lazily loaded renderer modules
  let project = null, assets = null, video = null, sourceBlob = null, dirty = false, raf = 0;
  let drawMode = false, drawColor = "#ffffff", editingId = null, statusTextId = null, editorKind = "", measureCtx = null, openSeq = 0;
  let api = null, mutateStore = null, M = null;
  let audienceSettingsOpen = false, closeFriendsLoading = false, closeFriendsSearching = false, closeFriendsSaving = false;
  let closeFriendsError = "", closeFriendsSearchError = "", closeFriendsSearchQuery = "";
  let closeFriendsSearchResults = [], closeFriendsDraft = new Set(), closeFriendsOriginal = new Set();
  let closeFriendsSearchVersion = 0, closeFriendsSearchTimer = 0;

  const listen = (target, type, fn, opts) => { target.addEventListener(type, fn, opts); cleanups.push(() => target.removeEventListener(type, fn, opts)); };
  const own = blob => { const url = URL.createObjectURL(blob); owned.add(url); return url; };
  const loadMods = () => mods ||= Promise.all([import("./creative-project.js"), import("./creative-renderer.js"), import("./creative-export.js")])
    .then(([p, r, e]) => ({ ...p, ...r, ...e }));
  const loadApi = () => api ? Promise.resolve(api) : import("./store.js").then(m => {
    api = m.api; mutateStore = m.mutate; return api;
  });
  listen(root, "input", event => {
    if (!event.target.matches?.("[data-cf-search]")) return;
    closeFriendsSearchQuery = event.target.value;
    closeFriendsSearchError = "";
    clearTimeout(closeFriendsSearchTimer);
    closeFriendsSearchTimer = setTimeout(() => void searchCloseFriends(closeFriendsSearchQuery), 180);
  });
  listen(root, "keydown", audienceSettingsKeydown, true);

  loadApi().then(a => a.syncCloudPrivacy()).then(priv => {
    isPrivate = !!priv; privacyKnown = true; audience = defaultAudience(isPrivate, visibility); renderAudience();
  }).catch(error => { console.error("[status-capture] privacy", error); privacyKnown = true; renderAudience(); });

  function stopStream() {
    livePortrait?.dispose(); livePortrait = null;
    for (const track of stream?.getTracks() || []) track.stop();
    stream = null;
  }
  function cleanupAll() {
    closed = true; cancelAnimationFrame(raf); clearTimeout(holdTimer); clearTimeout(recordTimer); clearTimeout(closeFriendsSearchTimer);
    closeFriendsSearchVersion++;
    try { if (recorder?.state !== "inactive") recorder?.stop(); } catch {}
    stopStream(); for (const fn of cleanups.splice(0)) fn();
    try { assets?.dispose(); } catch {}
    for (const url of owned) URL.revokeObjectURL(url); owned.clear();
    mentionCleanup();
    document.body.style.overflow = prevOverflow; root.remove(); fileInput.remove(); overlayInput.remove();
  }
  function close(force = false) {
    if (closed) return;
    if (busy && !force) return;
    if (!force && !sent && project && dirty && !window.confirm("Discard this Status? It hasn't been sent.")) return;
    cleanupAll(); onClose?.({ posted: sent });
  }
  listen(document, "keydown", event => {
    if (event.key !== "Escape") return;
    const palette = root.querySelector("#sc-mixer-palette");
    if (palette && !palette.hidden) { event.preventDefault(); closeColorMixer(); return; }
    if (editingId) { event.preventDefault(); finishText(); return; }
    event.preventDefault(); close();
  });

  // ---------------- Capture stage ----------------
  function showLanding() {
    openSeq++; recordToken++; recordPending = false;
    clearTimeout(holdTimer); clearTimeout(recordTimer);
    try { if (recorder?.state !== "inactive") recorder?.stop(); } catch {}
    stopStream(); cancelAnimationFrame(raf);
    root.classList.remove("sc-typing"); editingId = null; project = null; source = "landing";
    root.innerHTML = ""; root.append(fileInput, overlayInput);
    const cameraEmblem = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M14.5 4h-5L7.5 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3.5l-2-3Z"/>
      <circle cx="12" cy="13" r="3.6"/>
    </svg>`;
    const galleryEmblem = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <rect x="3" y="4" width="15" height="15" rx="3.2"/>
      <path d="M18 8h1.2A2.8 2.8 0 0 1 22 10.8v8.4A2.8 2.8 0 0 1 19.2 22h-8.4A2.8 2.8 0 0 1 8 19.2V19"/>
      <circle cx="8" cy="9" r="1.35" fill="currentColor" stroke="none"/>
      <path d="m4.2 16.2 3.8-3.6a1.3 1.3 0 0 1 1.85.04l2.15 2.2 1.8-1.6a1.2 1.2 0 0 1 1.65.06l2.45 2.5"/>
    </svg>`;
    root.insertAdjacentHTML("beforeend", `
      <section class="sc-stage sc-choice" data-testid="status-choice">
        <header class="sc-choice-header">
          <button type="button" class="sc-choice-close" data-act="close" aria-label="Close" data-testid="button-close-status">${ICON.close}</button>
          <h1>New Status</h1>
        </header>
        <div class="sc-choice-body">
          <div class="sc-choice-bento">
            <button type="button" class="sc-choice-tile sc-choice-tile--camera" data-act="camera" data-testid="status-choice-camera">
              <span class="sc-choice-tile-icon" aria-hidden="true">${cameraEmblem}</span>
              <span class="sc-choice-tile-copy">
                <b>Camera</b>
                <small>Photo or video</small>
              </span>
            </button>
            <div class="sc-choice-row">
              <button type="button" class="sc-choice-tile sc-choice-tile--gallery" data-act="gallery" data-testid="status-choice-gallery">
                <span class="sc-choice-tile-icon" aria-hidden="true">${galleryEmblem}</span>
                <span class="sc-choice-tile-copy">
                  <b>Gallery</b>
                  <small>Library</small>
                </span>
              </button>
              <button type="button" class="sc-choice-tile sc-choice-tile--text" data-act="text" data-testid="status-choice-text">
                <span class="sc-choice-tile-icon sc-choice-aa" aria-hidden="true">Aa</span>
                <span class="sc-choice-tile-copy">
                  <b>Text</b>
                  <small>Create</small>
                </span>
              </button>
            </div>
          </div>
        </div>
      </section>`);
  }
  function blobToNoteDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("Could not read video."));
      reader.readAsDataURL(blob);
    });
  }

  function showVideoNoteReview(blob, durationSec) {
    stopStream();
    cancelAnimationFrame(raf);
    openSeq++;
    const clampedSec = Math.min(maxRecordSec, Math.max(1, Math.round(Number(durationSec) || 6)));
    const previewUrl = own(blob);
    const r = 132;
    const circ = (2 * Math.PI * r).toFixed(2);
    root.innerHTML = "";
    root.append(fileInput, overlayInput);
    root.insertAdjacentHTML("beforeend", `
      <section class="sc-stage sc-capture is-video-note is-video-note-review" data-testid="video-note-review">
        <header class="sc-top">
          <button type="button" class="sc-icon" data-act="close" aria-label="Close">${ICON.close}</button>
          <span class="sc-vnote-badge">Video note · 0:${String(clampedSec).padStart(2, "0")} / 0:${String(maxRecordSec).padStart(2, "0")}</span>
          <span style="width:40px"></span>
        </header>
        <div class="sc-vnote-center">
          <div class="sc-vnote-circle-frame">
            <svg class="sc-vnote-ring-svg" viewBox="0 0 280 280" aria-hidden="true">
              <circle class="sc-vnote-ring-bg" cx="140" cy="140" r="${r}" />
              <circle class="sc-vnote-ring-fg" cx="140" cy="140" r="${r}" stroke-dasharray="${circ}" stroke-dashoffset="0" />
            </svg>
            <div class="sc-vnote-mask">
              <video class="sc-vnote-review-video" src="${esc(previewUrl)}" playsinline autoplay loop muted></video>
            </div>
          </div>
          <p class="sc-vnote-review-hint">Circular video note ready (max ${maxRecordSec}s)</p>
        </div>
        <footer class="sc-vnote-review-actions">
          <button type="button" class="sc-vnote-btn is-secondary" id="sc-vnote-retake">Retake</button>
          <button type="button" class="sc-vnote-btn is-primary" id="sc-vnote-use">Use video note</button>
        </footer>
      </section>`);
    const v = root.querySelector(".sc-vnote-review-video");
    if (v) {
      v.ontimeupdate = () => { if (v.currentTime >= maxRecordSec) v.currentTime = 0; };
      v.onclick = () => { v.muted = !v.muted; };
    }
    root.querySelector("#sc-vnote-retake").onclick = () => { showCapture(); startCamera(); };
    root.querySelector("#sc-vnote-use").onclick = async () => {
      let videoUrl = "";
      try {
        videoUrl = blob.size <= 3.8 * 1024 * 1024 ? await blobToNoteDataUrl(blob) : URL.createObjectURL(blob);
      } catch {
        videoUrl = URL.createObjectURL(blob);
      }
      sent = true;
      const payload = { videoUrl, durationSec: clampedSec, blob };
      cleanupAll();
      try { onVideoNoteCaptured?.(payload); } catch (e) { console.error(e); }
    };
  }

  function showPhotoNoteReview(blob) {
    stopStream();
    cancelAnimationFrame(raf);
    openSeq++;
    const previewUrl = own(blob);
    const r = 132;
    const circ = (2 * Math.PI * r).toFixed(2);
    root.innerHTML = "";
    root.append(fileInput, overlayInput);
    root.insertAdjacentHTML("beforeend", `
      <section class="sc-stage sc-capture is-video-note is-video-note-review" data-testid="video-note-review">
        <header class="sc-top">
          <button type="button" class="sc-icon" data-act="close" aria-label="Close">${ICON.close}</button>
          <span class="sc-vnote-badge">Photo note</span>
          <span style="width:40px"></span>
        </header>
        <div class="sc-vnote-center">
          <div class="sc-vnote-circle-frame">
            <svg class="sc-vnote-ring-svg" viewBox="0 0 280 280" aria-hidden="true">
              <circle class="sc-vnote-ring-bg" cx="140" cy="140" r="${r}" />
              <circle class="sc-vnote-ring-fg" cx="140" cy="140" r="${r}" stroke-dasharray="${circ}" stroke-dashoffset="0" />
            </svg>
            <div class="sc-vnote-mask">
              <img class="sc-vnote-review-video" src="${esc(previewUrl)}" alt="Selected photo" />
            </div>
          </div>
          <p class="sc-vnote-review-hint">Photo ready for your note</p>
        </div>
        <footer class="sc-vnote-review-actions">
          <button type="button" class="sc-vnote-btn is-secondary" id="sc-vnote-retake">Choose another</button>
          <button type="button" class="sc-vnote-btn is-primary" id="sc-vnote-use">Use photo</button>
        </footer>
      </section>`);
    root.querySelector("#sc-vnote-retake").onclick = () => { showCapture(); startCamera(); };
    root.querySelector("#sc-vnote-use").onclick = async () => {
      let photoUrl = "";
      try {
        photoUrl = await blobToNoteDataUrl(blob);
      } catch {
        photoUrl = URL.createObjectURL(blob);
      }
      sent = true;
      const payload = { photoUrl, mediaKind: "image", blob };
      cleanupAll();
      try { onVideoNoteCaptured?.(payload); } catch (e) { console.error(e); }
    };
  }

  function showCapture(message = "") {
    openSeq++; root.classList.remove("sc-typing"); editingId = null;
    project = null; cancelAnimationFrame(raf);
    root.innerHTML = "";
    root.append(fileInput, overlayInput);
    if (isVideoNote) {
      const r = 132;
      const circ = (2 * Math.PI * r).toFixed(2);
      root.insertAdjacentHTML("beforeend", `
        <section class="sc-stage sc-capture is-video-note" data-testid="status-capture">
          <header class="sc-top">
            <button type="button" class="sc-icon" data-act="close" aria-label="Close video note camera">${ICON.close}</button>
            <span class="sc-vnote-badge" data-testid="status-recording"><i class="sc-vnote-dot"></i><b class="sc-rec-val">0:00 / 0:${String(maxRecordSec).padStart(2, "0")}</b></span>
            <button type="button" class="sc-icon" data-act="flip" aria-label="Switch camera" data-testid="button-flip-camera">${ICON.flip}</button>
          </header>
          <div class="sc-vnote-center">
            <div class="sc-vnote-circle-frame">
              <svg class="sc-vnote-ring-svg" viewBox="0 0 280 280" aria-hidden="true">
                <circle class="sc-vnote-ring-bg" cx="140" cy="140" r="${r}" />
                <circle class="sc-vnote-ring-fg" id="sc-vnote-ring-fg" cx="140" cy="140" r="${r}" stroke-dasharray="${circ}" stroke-dashoffset="${circ}" />
              </svg>
              <div class="sc-vnote-mask">
                <video class="sc-live" playsinline muted autoplay data-testid="video-camera"></video>
              </div>
            </div>
            <div class="sc-cam-note sc-vnote-cam-note" data-testid="text-camera-message" ${message ? "" : "hidden"}>
              <p>${esc(message || "Camera access is off. Choose a photo or video from your library.")}</p>
              <button type="button" class="sc-pill" data-act="gallery" data-testid="button-choose-media">Choose photo or video</button>
              <button type="button" class="sc-pill sc-pill-ghost" data-act="retry-camera" data-testid="button-retry-camera">Try camera again</button>
            </div>
          </div>
          <footer class="sc-shutter-row">
            <button type="button" class="sc-thumb" data-act="gallery" aria-label="Choose photo or video from library" title="Choose photo or video" data-testid="button-gallery">${ICON.galleryPicker}</button>
            <button type="button" class="sc-shutter is-vnote-shutter" aria-label="Tap to record video note" data-testid="button-shutter"><i></i></button>
            <span class="sc-vnote-cap-tag">20s max</span>
          </footer>
          <p class="sc-hint">Tap to record or stop · 20 seconds max</p>
        </section>`);
      const shutter = root.querySelector(".sc-shutter");
      shutter.addEventListener("click", () => {
        if (busy) return;
        if (recorder && recorder.state === "recording") {
          recorder.stop();
          return;
        }
        if (recordPending) {
          recordToken++;
          recordPending = false;
          return;
        }
        if (!stream) {
          toast("Allow camera access or pick a video from your library.");
          return;
        }
        void startRecording(++recordToken);
      });
      return;
    }
    root.insertAdjacentHTML("beforeend", `
      <section class="sc-stage sc-capture" data-testid="status-capture">
        <video class="sc-live" playsinline muted autoplay data-testid="video-camera"></video>
        <div class="sc-cam-note" data-testid="text-camera-message" ${message || source !== "camera" ? "" : "hidden"}>
          <p>${esc(message || (source === "gallery" ? "Choose a photo or video for your Status." : ""))}</p>
          <button type="button" class="sc-pill" data-act="gallery" data-testid="button-choose-media">Choose photo or video</button>
          <button type="button" class="sc-pill sc-pill-ghost" data-act="pro-studio" data-testid="button-open-pro-studio">Open Studio Pro</button>
          <button type="button" class="sc-pill sc-pill-ghost" data-act="text" data-testid="button-text-status">Write a text Status</button>
          ${source === "camera" || message ? `<button type="button" class="sc-pill sc-pill-ghost" data-act="retry-camera" data-testid="button-retry-camera">Try camera again</button>` : ""}
        </div>
        <header class="sc-top">
          <button type="button" class="sc-icon" data-act="landing" aria-label="Back to Status choices" data-testid="button-back-to-status-choices">${ICON.back}</button>
          <span class="sc-rec" hidden data-testid="status-recording">0:00</span>
          <button type="button" class="sc-icon" data-act="flip" aria-label="Switch camera" data-testid="button-flip-camera">${ICON.flip}</button>
        </header>
        <footer class="sc-shutter-row">
          <button type="button" class="sc-thumb" data-act="gallery" aria-label="Choose photo or video from library" title="Choose photo or video" data-testid="button-gallery">${ICON.galleryPicker}</button>
          <button type="button" class="sc-shutter" aria-label="Tap for photo, hold for video" data-testid="button-shutter"><i></i></button>
          <button type="button" class="sc-aa" data-act="text" aria-label="Text Status" data-testid="button-aa">Aa</button>
        </footer>
        <p class="sc-hint">Tap for photo, hold for video</p>
      </section>`);
    const shutter = root.querySelector(".sc-shutter");
    shutter.addEventListener("pointerdown", shutterDown);
    shutter.addEventListener("pointerup", shutterUp);
    shutter.addEventListener("pointercancel", shutterUp);
    shutter.addEventListener("pointerleave", e => { if (recorder || recordPending || holdTimer) shutterUp(e); });
    shutter.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); takePhoto(); } });
    shutter.addEventListener("contextmenu", e => e.preventDefault());
  }
  async function startCamera() {
    const request = ++cameraRequest, captureSequence = openSeq;
    const live = root.querySelector(".sc-live"), note = root.querySelector(".sc-cam-note");
    if (!navigator.mediaDevices?.getUserMedia) { showCapture("Camera unavailable. Choose from your library instead."); return; }
    try {
      stopStream();
      const videoConstraints = isVideoNote
        ? { facingMode: facing, width: { ideal: 640 }, height: { ideal: 640 } }
        : { facingMode: facing, width: { ideal: 1080 }, height: { ideal: 1920 } };
      let s = null;
      try {
        s = await navigator.mediaDevices.getUserMedia({ video: videoConstraints, audio: false });
      } catch (primaryError) {
        if (primaryError?.name === "OverconstrainedError" || primaryError?.name === "NotFoundError") {
          s = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        } else {
          throw primaryError;
        }
      }
      if (closed || project || request !== cameraRequest || captureSequence !== openSeq) { for (const t of s.getTracks()) t.stop(); return; }
      stream = s; live.srcObject = s;
      const fr = Number(s.getVideoTracks()[0]?.getSettings?.().frameRate);
      cameraFrameRate = Number.isFinite(fr) && fr > 0 ? Math.round(fr * 100) / 100 : null; live.classList.toggle("sc-mirror", facing === "user");
      await live.play().catch(() => {});
      if (note) note.hidden = true;
      if (!isVideoNote && !closed && !project && request === cameraRequest && captureSequence === openSeq) {
        void import("./portrait-camera-ui.js").then(({ mountLivePortraitCamera, openPhotoFixStudio }) => {
          if (closed || project || request !== cameraRequest || captureSequence !== openSeq || !stream) return;
          const stageEl = root.querySelector(".sc-capture");
          if (!stageEl || !live.isConnected) return;
          livePortrait?.dispose();
          livePortrait = mountLivePortraitCamera({
            stageEl,
            videoEl: live,
            isMirrored: () => facing === "user",
            compact: true,
            toast,
            onFixPhoto: () => {
              openPhotoFixStudio({
                confirmLabel: "Use for Story",
                toast,
                onApply: ({ blob }) => {
                  if (blob && !closed) {
                    source = "gallery";
                    void openEditor("image", blob);
                    toast("Photo enhanced for your Story");
                  }
                },
              });
            },
          });
        }).catch(() => {});
      }
    } catch (error) { if (!closed && captureSequence === openSeq && request === cameraRequest) showCapture(friendlyError(error)); }
  }
  async function ensureAudio() {
    if (!stream || stream.getAudioTracks().length) return;
    try {
      const mic = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!stream) { for (const t of mic.getTracks()) t.stop(); return; }
      for (const t of mic.getAudioTracks()) stream.addTrack(t);
    } catch { toast("Microphone is off. Recording without audio."); }
  }
  function shutterDown(event) {
    if (!stream || busy || recorder) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    const token = ++recordToken;
    holdTimer = setTimeout(() => { holdTimer = null; startRecording(token); }, HOLD_MS);
  }
  function shutterUp(event) {
    if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; recordToken++; if (event?.type === "pointerup") takePhoto(); return; }
    // Released while the mic prompt was still pending: cancel, never start late.
    if (recordPending) { recordToken++; recordPending = false; return; }
    if (recorder && recorder.state !== "inactive") recorder.stop();
  }
  function takePhoto() {
    const live = root.querySelector(".sc-live");
    if (!stream || !live?.videoWidth) return;
    let c;
    if (!isVideoNote && livePortrait?.isActive()) {
      c = livePortrait.capturePhotoCanvas(live.videoWidth, live.videoHeight);
    } else {
      c = document.createElement("canvas"); c.width = live.videoWidth; c.height = live.videoHeight;
      const ctx = c.getContext("2d");
      if (facing === "user") { ctx.translate(c.width, 0); ctx.scale(-1, 1); }
      ctx.drawImage(live, 0, 0);
    }
    c.toBlob(blob => { c.width = 0; if (blob) openEditor("image", blob); else toast("Couldn't take the photo. Try again."); }, "image/png");
  }
  async function startRecording(token) {
    if (!globalThis.MediaRecorder) { toast("Video recording isn't available on this device. Choose a video from your library instead."); return; }
    recordPending = true;
    try { await ensureAudio(); } finally { if (token === recordToken) recordPending = false; }
    if (token !== recordToken || !stream || closed || recorder || project) return;
    const shutter = root.querySelector(".sc-shutter"), rec = root.querySelector(".sc-rec");
    const recVal = root.querySelector(".sc-rec-val"), ringFg = root.querySelector("#sc-vnote-ring-fg");
    const ringCircumference = 2 * Math.PI * 132;
    const mimeType = recorderMime();
    const chunks = [];
    let recordStream = stream;
    if (!isVideoNote && livePortrait?.isActive()) {
      const processed = livePortrait.captureStream(30);
      if (processed && processed.getVideoTracks().length) {
        recordStream = new MediaStream([...processed.getVideoTracks(), ...stream.getAudioTracks()]);
      }
    }
    try { recorder = new MediaRecorder(recordStream, mimeType ? { mimeType } : undefined); }
    catch (error) { toast(friendlyError(error, "Video recording couldn't start. Try choosing a video instead.")); return; }
    recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    recorder.onstop = () => {
      const r = recorder; recorder = null; clearTimeout(recordTimer); clearInterval(tick);
      shutter?.classList.remove("sc-recording"); if (rec) rec.hidden = true;
      root.querySelector(".sc-vnote-badge")?.classList.remove("is-rec");
      if (closed) return;
      const elapsed = Math.min(maxRecordSec, (performance.now() - recordStart) / 1000);
      const blob = new Blob(chunks, { type: (r.mimeType || mimeType || "video/webm").split(";")[0] });
      if (!blob.size || elapsed < .4) { toast("Record a little longer for your video."); return; }
      if (isVideoNote) {
        showVideoNoteReview(blob, elapsed);
        return;
      }
      openEditor("video", blob, elapsed, null, cameraFrameRate);
    };
    recordStart = performance.now(); recorder.start(250);
    shutter?.classList.add("sc-recording");
    if (rec) rec.hidden = false;
    root.querySelector(".sc-vnote-badge")?.classList.add("is-rec");
    const tick = setInterval(() => {
      const secFloat = Math.min(maxRecordSec, (performance.now() - recordStart) / 1000);
      const s = Math.floor(secFloat);
      if (rec) rec.textContent = `0:${String(s).padStart(2, "0")}`;
      if (recVal) recVal.textContent = `0:${String(s).padStart(2, "0")} / 0:${String(maxRecordSec).padStart(2, "0")}`;
      if (ringFg) {
        const pct = Math.min(1, secFloat / maxRecordSec);
        ringFg.style.strokeDashoffset = String((ringCircumference * (1 - pct)).toFixed(2));
      }
    }, 100);
    recordTimer = setTimeout(() => { if (recorder?.state === "recording") recorder.stop(); }, recordLimitMs);
  }
  async function launchStoryProStudio() {
    if (busy) return;
    let imageSrc = "";
    const cv = root.querySelector(".sc-canvas");
    if (project && cv) {
      try { imageSrc = cv.toDataURL("image/png"); } catch {}
    }
    stopStream();
    try {
      const { openProStudioEditor } = await import("./pro-studio-editor.js");
      openProStudioEditor({
        imageUrl: imageSrc,
        confirmLabel: "Apply to Story",
        toast,
        onApply: ({ blob }) => {
          if (blob && !closed) {
            source = "gallery";
            void openEditor("image", blob);
            toast("Studio Pro edit applied to Story");
          }
        },
      });
    } catch (err) {
      toast(friendlyError(err, "Couldn't open Studio Pro right now."));
    }
  }
  root.addEventListener("click", event => {
    const act = event.target.closest("[data-act]")?.dataset.act;
    if (!act) return;
    if (act === "close") close();
    else if (act === "landing") showLanding();
    else if (act === "camera") { source = "camera"; showCapture(); startCamera(); }
    else if (act === "gallery") { source = "gallery"; fileInput.value = ""; fileInput.click(); }
    else if (act === "text") { source = "text"; stopStream(); openEditor("text"); }
    else if (act === "pro-studio") { void launchStoryProStudio(); }
    else if (act === "flip") { facing = facing === "user" ? "environment" : "user"; startCamera(); }
    else if (act === "retry-camera") { showCapture(); startCamera(); }
  });
  fileInput.addEventListener("change", () => {
    const file = fileInput.files?.[0]; if (!file) return;
    const kind = mediaKind(file);
    if (isVideoNote) {
      if (kind === "image") {
        showPhotoNoteReview(file);
        return;
      }
      if (kind !== "video") { toast("Choose a photo or video (up to 20 seconds)."); return; }
      const probeUrl = URL.createObjectURL(file);
      const probe = document.createElement("video");
      probe.preload = "metadata";
      probe.src = probeUrl;
      probe.onloadedmetadata = () => {
        const dur = Number(probe.duration) || 8;
        URL.revokeObjectURL(probeUrl);
        if (dur > maxRecordSec + 0.5) toast(`Video notes cap at ${maxRecordSec} seconds.`);
        showVideoNoteReview(file, Math.min(maxRecordSec, Math.max(1, Math.round(dur))));
      };
      probe.onerror = () => {
        URL.revokeObjectURL(probeUrl);
        showVideoNoteReview(file, 10);
      };
      return;
    }
    if (!kind) { toast("Choose a photo or video."); return; }
    if (project && dirty && !window.confirm("Replace your current Status?")) return;
    openEditor(kind, file);
  });

  // ---------------- Editor stage ----------------
  async function openEditor(kind, blob = null, recordedSeconds = 0, seed = null, knownFrameRate = null) {
    stopStream(); cancelAnimationFrame(raf);
    try { assets?.dispose(); } catch {}
    const seq = ++openSeq;
    video = null; sourceBlob = blob; drawMode = false; editingId = null; statusTextId = null; root.classList.remove("sc-typing");
    root.innerHTML = ""; root.append(fileInput, overlayInput);
    root.insertAdjacentHTML("beforeend", `<section class="sc-stage sc-edit"><div class="sc-skel" aria-label="Loading"></div></section>`);
    let m;
    try { m = M = await loadMods(); } catch (error) { showCapture(friendlyError(error, "Couldn't open the editor. Check your connection and try again.")); return; }
    if (closed || seq !== openSeq) return;
    assets = new m.CreativeAssets();
    project = m.createProject();
    dirty = kind !== "text";
    if (seed) {
      seedProject(project, seed); dirty = true;
      kind = project.background?.media ? project.background.kind : "text";
      try {
        const loads = project.layers.filter(l => l.kind === "image" && l.media).map(l => assets.load(l.media));
        let media = null;
        if (project.background?.media) media = await assets.load(project.background.media, kind === "video" ? "video" : "image");
        await Promise.all(loads);
        if (closed || seq !== openSeq) return;
        if (kind === "video" && media) {
          video = media; video.loop = true; video.muted = true;
          const d = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : video.creativeDuration;
          project.duration = Math.max(.5, Math.min(60, d || project.duration || 5));
          // Fetch source bytes only when the legacy editor renderer may need to
          // flatten the video. Native feed shares use the source asset directly.
          if (!sourcePostId) {
            try { const r = await fetch(video.currentSrc || video.src); if (r.ok) sourceBlob = await r.blob(); } catch (e) { console.error("[status-capture] source blob", e); }
          }
        }
      } catch (error) {
        cleanupAll(); toast(friendlyError(error, "This media can't be opened for Status. Try again."));
        try { onClose?.({ posted: false }); } catch {}
        return;
      }
    } else if (kind === "text") {
      project.background = { kind: "color", color: DEFAULT_TEXT_BACKDROP, media: "" };
    } else {
      const url = own(blob);
      try {
        const media = await assets.load(url, kind === "video" ? "video" : "image");
        if (closed || seq !== openSeq) return;
        project.background = { kind: kind === "video" ? "video" : "image", media: url, color: "#0b0d12", fit: "cover", statusTransform: { x: 0, y: 0, scale: 1 } };
        if (kind === "video") {
          video = media; video.loop = true; video.muted = true;
          if (knownFrameRate) video.dataset.sourceFrameRate = String(knownFrameRate);
          const d = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : video.creativeDuration || recordedSeconds;
          project.duration = Math.max(.5, Math.min(60, d || 5));
        }
      } catch (error) {
        showCapture(friendlyError(error, kind === "video" ? "This video can't be opened here. Try another one." : "This photo can't be opened here. Try another one."));
        return;
      }
    }
    project.duration ||= 5;
    if (project.background?.media) project.background.statusTransform = clampMediaTransform(project.background.statusTransform);
    project.statusStickers = stickers; // same array: edits persist across retakes
    selectedStickerId = null; stickerFormId = null; stickerFormSnapshot = null; stickerPickerOpen = false;
    void loadStickerArt(["questions"]);
    buildEditor(kind);
    if (kind === "text" && !seed) openTextEditor();
  }

  function buildEditor(kind) {
    const isText = kind === "text";
    root.querySelector(".sc-edit").innerHTML = `
      <div class="sc-canvas-wrap"><canvas class="sc-canvas" width="540" height="960" data-testid="canvas-status"></canvas></div>
      <header class="sc-top sc-edit-top">
        <button type="button" class="sc-icon" data-ed="back" aria-label="${isText || source === "seed" ? "Close" : "Retake"}" data-testid="button-back">${isText || source === "seed" ? ICON.close : ICON.back}</button>
        <div class="sc-tools">
          <button type="button" class="sc-icon" data-ed="audience-settings" aria-label="Story audience and Close Friends" aria-expanded="false" aria-controls="story-audience-settings" data-testid="button-story-audience-settings">${ICON.audience}</button>
          ${kind === "video" ? `<button type="button" class="sc-icon" data-ed="sound" aria-label="Play sound" data-testid="button-sound">${ICON.muted}</button>` : ""}
          <button type="button" class="sc-icon sc-tool-media" data-ed="media" aria-label="Upload photo or video" title="Upload photo or video" data-testid="button-upload-media">${ICON.media}</button>
          <button type="button" class="sc-icon sc-aa-sm" data-ed="text" aria-label="Add text" data-testid="button-add-text">Aa</button>
          ${isText ? "" : `<button type="button" class="sc-icon" data-ed="draw" aria-label="Draw" aria-pressed="false" data-testid="button-draw">${ICON.draw}</button>`}
          <button type="button" class="sc-icon" data-ed="pro-studio" aria-label="Open Studio Pro full editor" title="Studio Pro Editor" data-testid="button-story-pro-studio">${ICON.studio}</button>
          <button type="button" class="sc-icon" data-ed="stickers" aria-label="Story features" title="Ask me anything & Add your own" aria-expanded="false" data-testid="button-stickers">${ICON.sticker}</button>
          ${isText ? "" : `<button type="button" class="sc-icon sc-fit" data-ed="fit" aria-label="Show the full photo or video" data-testid="button-fit">Fit</button>`}
        </div>
      </header>
      <section class="sc-aud-sheet" id="story-audience-settings" hidden data-testid="story-audience-sheet">
        <button type="button" class="sc-aud-scrim" data-ed="audience-close" aria-label="Close audience settings"></button>
        <div class="sc-aud-panel" role="dialog" aria-modal="true" aria-labelledby="sc-aud-title">
          <div class="sc-aud-handle" aria-hidden="true"></div>
          <header class="sc-aud-header">
            <div><span>STORY SETTINGS</span><h2 id="sc-aud-title">Share with</h2></div>
            <button type="button" class="sc-aud-close" data-ed="audience-close" aria-label="Close audience settings">${ICON.close}</button>
          </header>
          <div class="sc-aud-body">
            <p class="sc-aud-copy">Choose who can see this Story. You can update your Close Friends list here.</p>
            <div class="sc-audience-settings" role="radiogroup" aria-label="Share this Story with"></div>
            <section class="sc-cf-manage" aria-labelledby="sc-cf-title">
              <div class="sc-cf-heading">
                <div><h3 id="sc-cf-title">Close Friends</h3><p>Only confirmed Friends can be added.</p></div>
                <span class="sc-cf-count" data-cf-count>0 added</span>
              </div>
              <label class="sc-cf-search-label" for="sc-cf-search">Find Friends</label>
              <input class="sc-cf-search" id="sc-cf-search" type="search" placeholder="Search by name or username" autocomplete="off" data-cf-search data-testid="input-close-friends-search" />
              <p class="sc-cf-error" role="alert" hidden data-cf-error></p>
              <div class="sc-cf-current" aria-label="People in Close Friends" data-cf-current></div>
              <div class="sc-cf-results" aria-live="polite" data-cf-results></div>
            </section>
          </div>
          <footer class="sc-aud-footer">
            <button type="button" class="sc-aud-save" data-ed="audience-save-list" data-testid="button-save-close-friends">Save list</button>
            <button type="button" class="sc-aud-done" data-ed="audience-done" data-testid="button-done-audience">Done</button>
          </footer>
        </div>
      </section>
      ${isText ? "" : `<div class="sc-drawbar" hidden>
        <button type="button" class="sc-icon" data-ed="undo" aria-label="Undo stroke" data-testid="button-undo-draw">${ICON.undo}</button>
        <div class="sc-swatches">${STATUS_COLORS.map(c => statusColorSwatch("draw-color", c)).join("")}</div>
        <button type="button" class="sc-pill sc-pill-sm" data-ed="draw" data-testid="button-done-draw">Done</button>
      </div>`}
      <div class="sc-texted" hidden>
        <div class="sc-texted-top"><button type="button" class="sc-pill sc-pill-sm" data-ed="text-done" data-testid="button-text-done">Done</button></div>
        <div class="sc-texted-mid"><textarea class="sc-textarea" rows="1" maxlength="400" aria-label="Status text" placeholder="Type something" data-testid="input-status-text"></textarea></div>
        <div class="sc-texted-dock">
          <div class="sc-optrow" role="toolbar" aria-label="Text style and color mixer" data-testid="row-text-options">
            <div class="sc-style-seg" role="group" aria-label="Text style">
              ${STATUS_TEXT_STYLES.map(s => `<button type="button" class="sc-chip" data-style="${s}" aria-pressed="false" data-testid="button-style-${s}">${STYLE_LABELS[s]}</button>`).join("")}
            </div>
            <button type="button" class="sc-mixer-pill sc-mixer-btn" data-mixer-open="text" aria-expanded="false" aria-controls="sc-mixer-palette" aria-label="Color palette" title="Color palette">
              <span class="sc-mixer-ring"><i data-color-preview="text" style="--c:#ffffff"></i></span><span>Color</span>
            </button>
          </div>
        </div>
      </div>
      <section class="sc-mixer-palette" id="sc-mixer-palette" data-color-bar data-active-scope="text" hidden role="dialog" aria-label="Color palette">
        <div class="sc-mixer-head">
          <div class="sc-mixer-tabs" role="tablist" aria-label="Color target">
            <button type="button" class="sc-mixer-tab" data-color-scope="text" aria-pressed="true">
              <i data-color-preview="text" style="--c:#ffffff"></i><span>Text</span>
            </button>
            <button type="button" class="sc-mixer-tab" data-color-scope="background" aria-pressed="false">
              <i data-color-preview="background" style="--c:${DEFAULT_TEXT_BACKDROP}"></i><span>${isText ? "Canvas" : "Box"}</span>
            </button>
          </div>
          <button type="button" class="sc-mixer-close" data-ed="mixer-close" aria-label="Close color palette">${ICON.close}</button>
        </div>
        <div class="sc-mixer-row">
          <label class="sc-color-custom sc-mixer-wheel" aria-label="Custom color picker" title="Custom color">
            <input type="color" data-custom-color value="#ffffff" aria-label="Custom color picker" />
            <span class="sc-color-wheel" aria-hidden="true"></span>
          </label>
          <span class="sc-mixer-hairline" aria-hidden="true"></span>
          <div class="sc-mixer-swatches" data-color-strip>
            ${statusScopeSwatchesMarkup("text", isText)}
          </div>
        </div>
      </section>
      <div class="sc-stk-ctl" hidden role="toolbar" aria-label="Story feature controls" data-testid="toolbar-sticker">
        <button type="button" class="sc-icon" data-ed="stk-edit" aria-label="Edit prompt and theme" title="Edit" data-testid="button-sticker-edit">${ICON.edit}</button>
        <button type="button" class="sc-icon" data-ed="stk-bigger" aria-label="Make larger" data-testid="button-sticker-bigger">${ICON.bigger}</button>
        <button type="button" class="sc-icon" data-ed="stk-smaller" aria-label="Make smaller" data-testid="button-sticker-smaller">${ICON.smaller}</button>
        <button type="button" class="sc-icon" data-ed="stk-remove" aria-label="Remove feature" data-testid="button-sticker-remove">${ICON.trash}</button>
        <button type="button" class="sc-pill sc-pill-sm" data-ed="stk-done" data-testid="button-sticker-done">Done</button>
      </div>
      <div class="sc-ov-ctl" hidden role="toolbar" aria-label="Picture controls" data-testid="toolbar-overlay">
        <button type="button" class="sc-icon" data-ed="ov-bigger" aria-label="Make picture larger" data-testid="button-overlay-bigger">${ICON.bigger}</button>
        <button type="button" class="sc-icon" data-ed="ov-smaller" aria-label="Make picture smaller" data-testid="button-overlay-smaller">${ICON.smaller}</button>
        <button type="button" class="sc-icon" data-ed="ov-remove" aria-label="Remove picture" data-testid="button-overlay-remove">${ICON.trash}</button>
        <button type="button" class="sc-pill sc-pill-sm" data-ed="ov-done" data-testid="button-overlay-done">Done</button>
      </div>
      <section class="sc-stk-picker" hidden aria-label="Story features" data-testid="sticker-picker">
        <div class="sc-stk-handle" aria-hidden="true"></div>
        <header>
          <div><span>INTERACTIVE FEATURES</span><b>Add to your Story</b></div>
          <button type="button" class="sc-icon" data-ed="stickers-close" aria-label="Close Story features" data-testid="button-close-stickers">${ICON.close}</button>
        </header>
        <div class="sc-stk-row" role="list"></div>
      </section>
      <form class="sc-stk-form" hidden aria-label="Customize Story feature" data-testid="form-sticker">
        <div class="sc-stk-handle" aria-hidden="true"></div>
        <div class="sc-stk-form-head">
          <div><span class="sc-stk-form-kicker">STORY FEATURE</span><h3 class="sc-stk-form-title">Ask me anything</h3></div>
          <button type="button" class="sc-icon sc-stk-form-x" data-ed="stk-form-cancel" aria-label="Close">${ICON.close}</button>
        </div>
        <div class="sc-stk-themes" role="radiogroup" aria-label="Card theme" data-stk-themes>
          ${STICKER_THEMES.map(theme => `<button type="button" class="sc-stk-theme-btn" data-stk-theme="${theme.id}" aria-pressed="false" aria-label="${theme.label} theme" title="${theme.label}"><span style="--sw:${theme.swatch}"></span></button>`).join("")}
        </div>
        <div class="sc-stk-starters" data-stk-starters aria-label="Prompt ideas"></div>
        <label class="sc-stk-field"><span class="sc-stk-prompt-label">Prompt</span><textarea name="prompt" rows="2" maxlength="${PROMPT_MAX}" data-testid="input-sticker-prompt"></textarea></label>
        <small class="sc-stk-original-note" hidden>This prompt belongs to the original Story chain. Pick a theme or place it anywhere on your canvas.</small>
        <label class="sc-stk-field sc-stk-answer"><span>Your answer</span><textarea name="answer" rows="3" maxlength="${ANSWER_MAX}" placeholder="Write an answer, or reply with your photo and canvas text" data-testid="input-sticker-answer"></textarea></label>
        <div class="sc-stk-form-row">
          <button type="button" class="sc-pill sc-pill-ghost sc-pill-sm" data-ed="stk-form-cancel">Cancel</button>
          <button type="submit" class="sc-pill sc-pill-sm" data-testid="button-sticker-save">Done</button>
        </div>
      </form>
      ${isText ? `<div class="sc-backdrop-bar" role="toolbar" aria-label="Text and canvas color mixer" data-testid="bar-text-backdrops">
        <div class="sc-mixer-capsule">
          <button type="button" class="sc-mixer-pill" data-mixer-open="text" aria-expanded="false" aria-controls="sc-mixer-palette">
            <span class="sc-mixer-ring"><i data-color-preview="text" style="--c:#ffffff"></i></span><span>Text</span>
          </button>
          <span class="sc-mixer-div" aria-hidden="true"></span>
          <button type="button" class="sc-mixer-pill" data-mixer-open="background" aria-expanded="false" aria-controls="sc-mixer-palette">
            <span class="sc-mixer-ring"><i data-color-preview="background" style="--c:${DEFAULT_TEXT_BACKDROP}"></i></span><span>Canvas</span>
          </button>
        </div>
      </div>` : ""}
      <footer class="sc-send">
        <div class="sc-audience" role="radiogroup" aria-label="Audience"></div>
        <p class="sc-disclosure" hidden data-testid="text-private-disclosure">Your account is private, so Status goes to Close friends.</p>
        <p class="sc-error" role="alert" hidden data-testid="text-send-error"></p>
        <button type="button" class="sc-sendbtn" data-ed="send" data-testid="button-send-status">Send to Status</button>
      </footer>`;
    editorKind = kind;
    renderAudience();
    syncColorPicker();
    const canvas = root.querySelector(".sc-canvas");
    const fit = () => {
      const dpr = Math.min(2, devicePixelRatio || 1), r = canvas.getBoundingClientRect();
      const w = Math.max(270, Math.round(r.width * dpr)), h = Math.round(w * 16 / 9);
      if (canvas.width !== w) { canvas.width = w; canvas.height = h; }
    };
    fit(); listen(window, "resize", () => {
      fit();
      if (root.classList.contains("sc-typing")) {
        const layer = statusText();
        if (layer) syncTextarea(layer);
      }
    });
    const vv = window.visualViewport;
    if (vv) {
      const kb = () => root.style.setProperty("--sc-kb", `${Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop))}px`);
      listen(vv, "resize", () => {
        kb();
        if (root.classList.contains("sc-typing")) {
          const layer = statusText();
          if (layer) syncTextarea(layer);
        }
      });
      listen(vv, "scroll", kb); kb();
    }
    wireCanvas(canvas);
    mentionCleanup();
    const mentionField = root.querySelector(".sc-textarea");
    void loadApi().then(api => {
      if (!closed && mentionField?.isConnected) mentionCleanup = bindMentionAutocomplete(mentionField, { api });
    }).catch(error => console.warn("Mention suggestions could not load.", error));
    const form = root.querySelector(".sc-stk-form");
    form.addEventListener("submit", event => { event.preventDefault(); saveStickerForm(); });
    form.addEventListener("input", () => {
      const sticker = stickers.find(item => item.id === stickerFormId);
      if (!sticker) return;
      updateStickerText(sticker, {
        prompt: sticker.kind === "answer" ? undefined : form.elements.prompt.value,
        answer: form.elements.answer.value,
      });
      dirty = true;
      paint();
    });
    listen(document, "keydown", stickerKeys);
    listen(document, "keydown", overlayKeys, true);
    syncFit(); syncOverlayControls(); renderStickerPicker(); syncStickerControls();
    if (video) video.play().catch(() => {});
    const loop = () => { if (closed || !project) return; paint(); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    root.querySelector(".sc-edit").addEventListener("click", editorClick);
    root.querySelector(".sc-edit").addEventListener("input", editorColorInput);
    root.querySelector(".sc-edit").addEventListener("change", editorColorChange);
    root.querySelector(".sc-textarea").addEventListener("input", e => {
      const layer = statusText(); if (!layer) return;
      layer.text = e.target.value; dirty = true; fitStatusText(layer); syncTextarea(layer);
    });
  }
  function paint() {
    const canvas = root.querySelector(".sc-canvas"); if (!canvas || !project || !M) return;
    // selectedId is always null: no selection box or handles in Status.
    M.drawProject(canvas, project, assets, () => null, video ? video.currentTime : 0, null, { preview: true });
    drawStatusStickers(canvas, stickers, canvas.width, canvas.height, { selectedId: selectedStickerId });
  }
  // ---------------- Story additions ----------------
  const selectedSticker = () => stickers.find(s => s.id === selectedStickerId) || null;
  function renderStickerPicker() {
    const row = root.querySelector(".sc-stk-row"), panel = root.querySelector(".sc-stk-picker"); if (!row || !panel) return;
    panel.hidden = !stickerPickerOpen;
    root.querySelector('[data-ed="stickers"]')?.setAttribute("aria-expanded", String(stickerPickerOpen));
    row.innerHTML = PICKER_KINDS.map(kind => {
      const used = stickers.some(s => s.kind === kind), full = !canAddSticker(stickers, kind);
      const preview = kind === "questions"
        ? `<span class="sc-stk-preview-art sc-preview-question" aria-hidden="true">
            <span class="sc-prev-medallion">?</span>
            <b>Ask me anything</b>
            <span class="sc-prev-input"><span>Type a question…</span><i>↗</i></span>
          </span>`
        : `<span class="sc-stk-preview-art sc-preview-prompt" aria-hidden="true">
            <span class="sc-prev-kicker">STORY CHAIN</span>
            <b>Drop a photo of your day</b>
            <span class="sc-prev-foot"><span class="sc-prev-dots"><i></i><i></i><i></i></span><span class="sc-prev-cta">Add your own</span></span>
          </span>`;
      return `<button type="button" role="listitem" class="sc-stk-card sc-stk-${kind}" data-add-sticker="${kind}" ${full ? "disabled" : ""} data-testid="button-add-sticker-${kind}">
        ${preview}
        <span class="sc-stk-card-label">${esc(STICKER_LABELS[kind])}</span><small>${used ? "Already on canvas" : full ? "Limit reached" : kind === "questions" ? "Private Q&A replies" : "Start a Story chain"}</small></button>`;
    }).join("");
    syncBackdropBar();
  }
  function syncBackdropBar() {
    const bar = root.querySelector(".sc-backdrop-bar");
    if (!bar) return;
    bar.hidden = drawMode || !!stickerFormId || stickerPickerOpen || !!selectedSticker() || !!selectedOverlay();
  }
  function syncStickerControls() {
    const bar = root.querySelector(".sc-stk-ctl"); if (!bar) return;
    const s = selectedSticker();
    bar.hidden = !s || !!stickerFormId || drawMode;
    if (s) {
      bar.querySelector('[data-ed="stk-bigger"]').disabled = s.width >= .95;
      bar.querySelector('[data-ed="stk-smaller"]').disabled = s.width <= .29;
    }
    root.querySelector(".sc-send").hidden = drawMode || !!stickerFormId;
    syncBackdropBar();
  }
  function selectSticker(id) { selectedStickerId = id; if (id && selectedOverlayId) { selectedOverlayId = null; syncOverlayControls(); } if (id) { stickerPickerOpen = false; renderStickerPicker(); } syncStickerControls(); }
  function openStickerForm(s) {
    if (!s) return;
    const form = root.querySelector(".sc-stk-form");
    stickerFormSnapshot = { prompt: s.prompt || "", answer: s.answer || "", theme: s.theme || "sunset", dirty };
    stickerFormId = s.id; form.hidden = false;
    form.elements.prompt.value = s.prompt || "";
    form.elements.prompt.placeholder = DEFAULT_PROMPTS[s.kind] || "";
    const answering = s.kind === "answer";
    const sharedPrompt = s.kind !== "answer" && !!s.sourceStickerId;
    const kindTitle = answering ? "Answer question" : STICKER_LABELS[s.kind] || "Story feature";
    form.querySelector(".sc-stk-form-kicker").textContent = answering ? "Q&A REPLY" : s.kind === "questions" ? "PRIVATE Q&A" : "STORY CHAIN";
    form.querySelector(".sc-stk-form-title").textContent = kindTitle;
    form.elements.prompt.readOnly = answering || sharedPrompt;
    form.elements.prompt.maxLength = answering ? ANSWER_PROMPT_MAX : PROMPT_MAX;
    form.querySelector(".sc-stk-prompt-label").textContent = answering ? "Question" : sharedPrompt ? "Original prompt" : s.kind === "questions" ? "Prompt" : "Chain prompt";
    form.querySelector(".sc-stk-original-note").hidden = !sharedPrompt;
    form.querySelector('[data-ed="stk-form-cancel"]').textContent = sharedPrompt ? "Close" : "Cancel";
    form.querySelector('[data-testid="button-sticker-save"]').hidden = false;
    form.setAttribute("aria-label", sharedPrompt ? "Customize Story chain style" : `Edit ${kindTitle}`);
    form.querySelector(".sc-stk-answer").hidden = s.kind !== "answer";
    form.elements.answer.value = s.answer || "";
    const startersEl = form.querySelector("[data-stk-starters]");
    const starters = (!answering && !sharedPrompt) ? (STICKER_STARTERS[s.kind] || []) : [];
    startersEl.hidden = !starters.length;
    startersEl.innerHTML = starters.map(idea => `<button type="button" class="sc-stk-starter" data-stk-starter="${esc(idea)}">${esc(idea)}</button>`).join("");
    for (const btn of form.querySelectorAll("[data-stk-theme]")) {
      btn.setAttribute("aria-pressed", String(btn.dataset.stkTheme === (s.theme || "sunset")));
    }
    root.classList.add("sc-stk-editing"); syncStickerControls();
    if (!sharedPrompt) requestAnimationFrame(() => (s.kind === "answer" ? form.elements.answer : form.elements.prompt).focus());
  }
  function closeStickerForm({ restore = false } = {}) {
    const sticker = stickers.find(item => item.id === stickerFormId);
    if (restore && sticker && stickerFormSnapshot) {
      updateStickerText(sticker, { prompt: stickerFormSnapshot.prompt, answer: stickerFormSnapshot.answer, theme: stickerFormSnapshot.theme });
      dirty = stickerFormSnapshot.dirty;
      paint();
    }
    const form = root.querySelector(".sc-stk-form"); if (form) form.hidden = true;
    stickerFormId = null; stickerFormSnapshot = null; root.classList.remove("sc-stk-editing"); syncStickerControls();
  }
  function saveStickerForm() {
    const form = root.querySelector(".sc-stk-form");
    const s = stickers.find(x => x.id === stickerFormId);
    if (s && form) {
      const sharedPrompt = s.kind !== "answer" && !!s.sourceStickerId;
      updateStickerText(s, {
        prompt: (s.kind === "answer" || sharedPrompt) ? undefined : (form.elements.prompt.value.trim() || DEFAULT_PROMPTS[s.kind]),
        answer: form.elements.answer.value.trim(),
      });
      dirty = true;
      paint();
    }
    closeStickerForm();
  }
  function stickerKeys(event) {
    const s = selectedSticker();
    if (!s || stickerFormId || editingId || closed) return;
    if (event.target.closest?.("input,textarea,select,[contenteditable=true]")) return;
    const step = event.shiftKey ? .05 : .015;
    const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (moves[event.key]) { event.preventDefault(); moveSticker(s, ...moves[event.key]); dirty = true; }
    else if (event.key === "+" || event.key === "=") { event.preventDefault(); resizeSticker(s, 1.1); dirty = true; syncStickerControls(); }
    else if (event.key === "-") { event.preventDefault(); resizeSticker(s, 1 / 1.1); dirty = true; syncStickerControls(); }
    else if (event.key === "Delete" || event.key === "Backspace") { event.preventDefault(); removeSticker(stickers, s.id); selectSticker(null); renderStickerPicker(); dirty = true; }
    else if (event.key === "Enter") { event.preventDefault(); openStickerForm(s); }
  }
  // ---------------- Picture overlays ----------------
  const selectedOverlay = () => project?.layers.find(l => l.id === selectedOverlayId && l.statusOverlay) || null;
  function syncOverlayControls() {
    const bar = root.querySelector(".sc-ov-ctl"); if (!bar) return;
    const l = selectedOverlay();
    bar.hidden = !l || drawMode || !!stickerFormId;
    if (l) {
      bar.querySelector('[data-ed="ov-bigger"]').disabled = l.scale >= 4;
      bar.querySelector('[data-ed="ov-smaller"]').disabled = l.scale <= .2;
    }
    const add = root.querySelector('[data-ed="overlay"]');
    if (add) { const full = overlaySlots(project?.layers) === 0; add.disabled = busy || full; add.setAttribute("aria-label", full ? `Picture limit reached (${MAX_OVERLAYS})` : "Add picture overlay"); }
    syncBackdropBar();
  }
  function selectOverlay(id) {
    selectedOverlayId = id;
    if (id) { selectedStickerId = null; syncStickerControls(); }
    syncOverlayControls();
  }
  function removeOverlay(l) {
    project.layers = project.layers.filter(x => x !== l);
    selectedOverlayId = null; dirty = true; syncOverlayControls();
  }
  async function addOverlays(files) {
    if (!project || !M || !assets) return;
    const seq = openSeq, room = overlaySlots(project.layers);
    const picked = files.filter(isOverlayFile);
    if (picked.length < files.length) toast("Pictures can be JPEG, PNG or WebP.");
    if (picked.length > room) toast(room ? `Only ${room} more picture${room === 1 ? "" : "s"} fit (max ${MAX_OVERLAYS}).` : `You can add up to ${MAX_OVERLAYS} pictures.`);
    let added = null, failed = 0;
    for (const file of picked.slice(0, room)) {
      const url = own(file);
      try {
        const img = await assets.load(url, "image");
        if (closed || seq !== openSeq || !project) return;
        if (!img) throw new Error("decode");
        const count = project.layers.filter(l => l.statusOverlay).length;
        if (count >= MAX_OVERLAYS) break;
        const size = overlaySize(img.naturalWidth || img.width, img.naturalHeight || img.height, project.width, project.height);
        const layer = M.createLayer("image", { media: url, ...size, ...overlayPosition(count), endTime: 3600, statusOverlay: true });
        project.layers.splice(overlayInsertIndex(project.layers), 0, layer);
        added = layer; dirty = true;
      } catch (error) {
        console.error("[status-capture] overlay", error);
        failed++; URL.revokeObjectURL(url); owned.delete(url);
      }
    }
    if (failed) toast(failed === 1 ? "One picture couldn't be opened. Everything else is unchanged." : `${failed} pictures couldn't be opened. Everything else is unchanged.`);
    if (added) selectOverlay(added.id); else syncOverlayControls();
  }
  overlayInput.addEventListener("change", () => {
    const files = [...(overlayInput.files || [])];
    overlayInput.value = ""; // allow picking the same file again
    if (files.length) void addOverlays(files);
  });
  function overlayKeys(event) {
    const l = selectedOverlay();
    if (!l || editingId || stickerFormId || closed || selectedStickerId) return;
    if (event.target.closest?.("input,textarea,select,[contenteditable=true]")) return;
    const step = event.shiftKey ? .05 : .015;
    const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (moves[event.key]) { event.preventDefault(); moveOverlay(l, ...moves[event.key]); dirty = true; }
    else if (event.key === "+" || event.key === "=") { event.preventDefault(); scaleOverlay(l, 1.1); dirty = true; syncOverlayControls(); }
    else if (event.key === "-") { event.preventDefault(); scaleOverlay(l, 1 / 1.1); dirty = true; syncOverlayControls(); }
    else if (event.key === "Delete" || event.key === "Backspace") { event.preventDefault(); removeOverlay(l); }
    else if (event.key === "Escape") { event.preventDefault(); event.stopImmediatePropagation(); selectOverlay(null); }
  }
  function syncFit() {
    const b = root.querySelector('[data-ed="fit"]'); if (!b || !project?.background) return;
    const fitted = project.background.fit === "contain";
    b.textContent = fitted ? "Fill" : "Fit";
    b.setAttribute("aria-label", fitted ? "Fill the screen" : "Show the full photo or video");
    b.setAttribute("aria-pressed", String(fitted));
  }
  const statusText = () => project?.layers.find(l => l.id === statusTextId) || null;
  // Active label for typing/style. point -> place a new (or reused empty) label there; fresh -> new centered label.
  function ensureStatusText({ point = null, fresh = false } = {}) {
    let layer = statusText();
    if (layer && !point && !fresh) return layer;
    if (!M || !project) return null;
    const draft = emptyDraft(project.layers);
    if (draft) layer = draft;
    else {
      if (!canAddLabel(project.layers)) { toast(`You can add up to ${MAX_TEXT_LABELS} text labels. Edit an existing one instead.`); return null; }
      const prev = statusText();
      layer = M.createLayer("text", { text: "", endTime: 3600, statusLabel: true });
      project.layers.push(layer);
      applyStatusStyle(layer, prev?.statusStyle || "classic");
      layer.color = prev?.color || preferredTextColor || "#ffffff";
    }
    const at = placementPoint(point || { x: .5, y: .5 });
    if (point || fresh || draft) { layer.x = at.x; layer.y = at.y; }
    statusTextId = layer.id;
    return layer;
  }
  // Style changes apply to the active label only and keep its placement.
  function applyStatusStyle(layer, style) {
    const place = { x: layer.x ?? .5, y: layer.y ?? .5, scale: layer.scale ?? 1, rotation: layer.rotation ?? 0 };
    Object.assign(layer, statusTextStyle(style, layer.color, layer.background, editorKind === "text" ? null : layer.background));
    fitStatusText(layer);
    Object.assign(layer, place);
  }
  function fitStatusText(layer) {
    measureCtx ||= document.createElement("canvas").getContext("2d");
    const place = { x: layer.x ?? .5, y: layer.y ?? .5, scale: layer.scale ?? 1, rotation: layer.rotation ?? 0 };
    Object.assign(layer, fitTextLayout(measureCtx, M, layer, editorKind === "text"), place);
  }
  function syncTextarea(layer) {
    const ta = root.querySelector(".sc-textarea"); if (!ta) return;
    ta.style.color = layer.color;
    ta.style.fontFamily = M.textStyle(layer).family;
    ta.style.fontWeight = layer.bold === false ? "400" : "700";
    ta.style.textShadow = layer.shadow ? "0 2px 8px rgba(0,0,0,.55)" : "none";
    ta.style.background = layer.backgroundOn ? layer.background : "transparent";
    const fitField = () => {
      if (!ta.isConnected) return;
      const available = root.querySelector(".sc-texted-mid")?.clientHeight || window.innerHeight * .4;
      const maxHeight = Math.max(48, Math.min(window.innerHeight * .4, available - 16));
      let size = Math.max(18, Math.min(34, (layer.fontSize || 64) * .3));
      ta.style.maxHeight = `${maxHeight}px`;
      ta.style.height = "auto";
      ta.style.fontSize = `${size}px`;
      while (ta.scrollHeight > maxHeight && size > 16) ta.style.fontSize = `${--size}px`;
      ta.style.height = `${Math.min(ta.scrollHeight, maxHeight)}px`;
    };
    fitField();
    requestAnimationFrame(fitField);
    for (const b of root.querySelectorAll("[data-style]")) b.setAttribute("aria-pressed", String(b.dataset.style === layer.statusStyle));
    for (const b of root.querySelectorAll("[data-text-color]")) b.setAttribute("aria-pressed", String(b.dataset.textColor === layer.color));
    const bg = editorKind === "text" ? project.background.color : layer.backgroundOn ? layer.background : "";
    for (const b of root.querySelectorAll("[data-bg-color]")) b.setAttribute("aria-pressed", String(b.dataset.bgColor === bg));
    syncColorPicker(layer, bg);
  }
  function syncColorPicker(layer = statusText(), currentBackground = "") {
    const background = currentBackground || (editorKind === "text" ? project?.background?.color : layer?.backgroundOn ? layer.background : "#111318") || DEFAULT_TEXT_BACKDROP;
    const text = layer?.color || preferredTextColor || "#ffffff";
    for (const preview of root.querySelectorAll("[data-color-preview]")) {
      preview.style.setProperty("--c", preview.dataset.colorPreview === "text" ? text : background);
    }
    const bar = root.querySelector("[data-color-bar]");
    const activeScope = bar?.dataset.activeScope || "text";
    const customColor = bar?.querySelector("[data-custom-color]");
    if (customColor) customColor.value = hexFallback(activeScope === "background" ? background : text, activeScope === "background" ? "#1e253d" : "#ffffff");
    for (const button of root.querySelectorAll("[data-text-color]")) button.setAttribute("aria-pressed", String(button.dataset.textColor === text));
    for (const button of root.querySelectorAll("[data-bg-color]")) button.setAttribute("aria-pressed", String(button.dataset.bgColor === background));
  }
  function setColorScope(scope) {
    const bar = root.querySelector("[data-color-bar]");
    if (!bar) return;
    bar.dataset.activeScope = scope;
    const strip = bar.querySelector("[data-color-strip]");
    if (strip) strip.innerHTML = statusScopeSwatchesMarkup(scope, editorKind === "text");
    for (const button of root.querySelectorAll("[data-color-scope]")) {
      button.setAttribute("aria-pressed", String(button.dataset.colorScope === scope));
    }
    syncColorPicker();
  }
  function openColorMixer(scope = "text") {
    const palette = root.querySelector("#sc-mixer-palette");
    if (!palette) return;
    const sameOpen = !palette.hidden && palette.dataset.activeScope === scope;
    if (sameOpen) { closeColorMixer(); return; }
    stickerPickerOpen = false; renderStickerPicker();
    palette.hidden = false;
    setColorScope(scope);
    for (const trigger of root.querySelectorAll("[data-mixer-open]")) {
      trigger.setAttribute("aria-expanded", String(trigger.dataset.mixerOpen === scope));
    }
  }
  function closeColorMixer() {
    const palette = root.querySelector("#sc-mixer-palette");
    if (palette) palette.hidden = true;
    for (const trigger of root.querySelectorAll("[data-mixer-open]")) {
      trigger.setAttribute("aria-expanded", "false");
    }
  }
  function setEditorColor(scope, color) {
    const value = String(color || "").trim();
    const isHex = /^#[0-9a-f]{6}$/i.test(value);
    const isGrad = scope === "background" && editorKind === "text" && /^linear-gradient\(/i.test(value);
    if (!isHex && !isGrad) return;
    let layer = statusText();
    if (scope === "text") {
      preferredTextColor = value;
      if (!layer) layer = project?.layers?.find(l => l.kind === "text") || null;
      if (layer) {
        layer.color = value;
        if (editingId) syncTextarea(layer);
        else paint();
      }
      syncColorPicker(layer);
    } else if (scope === "background") {
      if (editorKind === "text") {
        project.background.color = value;
        // Keep text readable automatically when switching between white paper and dark backdrops.
        const activeLayer = layer || project?.layers?.find(l => l.kind === "text") || null;
        if (value.toLowerCase() === "#ffffff" && (activeLayer?.color || preferredTextColor).toLowerCase() === "#ffffff") {
          preferredTextColor = "#111318";
          if (activeLayer) { activeLayer.color = "#111318"; if (editingId) syncTextarea(activeLayer); }
        } else if (value.toLowerCase() !== "#ffffff" && (activeLayer?.color || preferredTextColor).toLowerCase() === "#111318") {
          preferredTextColor = "#ffffff";
          if (activeLayer) { activeLayer.color = "#ffffff"; if (editingId) syncTextarea(activeLayer); }
        }
        paint();
      } else if (layer && isHex) {
        layer.background = value;
        if (!layer.backgroundOn) applyStatusStyle(layer, "box");
        syncTextarea(layer);
      }
      syncColorPicker(layer, value);
    }
    dirty = true;
  }
  function editorColorInput(event) {
    const input = event.target.closest("[data-custom-color]");
    if (!input) return;
    const scope = root.querySelector("[data-color-bar]")?.dataset.activeScope || "text";
    setEditorColor(scope, input.value);
  }
  function editorColorChange() {}
  function openTextEditor({ layer: target = null, point = null, fresh = false } = {}) {
    if (drawMode) toggleDraw();
    closeColorMixer();
    if (target) statusTextId = target.id;
    const layer = target || ensureStatusText({ point, fresh }); if (!layer) return;
    editingId = layer.id; layer.opacity = 0; // the textarea shows it while typing
    root.classList.add("sc-typing");
    const ed = root.querySelector(".sc-texted"), ta = root.querySelector(".sc-textarea");
    ed.hidden = false; ta.value = layer.text; syncTextarea(layer);
    requestAnimationFrame(() => { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); });
  }
  function finishText() {
    closeColorMixer();
    const layer = statusText();
    root.querySelector(".sc-texted").hidden = true; root.classList.remove("sc-typing");
    root.querySelector(".sc-textarea")?.blur();
    if (layer) {
      layer.opacity = 1;
      if (!layer.text.trim()) { project.layers = project.layers.filter(l => l !== layer); statusTextId = null; }
      else fitStatusText(layer);
    }
    editingId = null;
  }
  async function editorClick(event) {
    const t = event.target.closest("[data-ed],[data-mixer-open],[data-add-sticker],[data-stk-theme],[data-stk-starter],[data-draw-color],[data-bg-color],[data-text-color],[data-color-scope],[data-aud],[data-style],[data-close-friend-id]");
    if (!t || busy) return;
    if (t.dataset.mixerOpen) { openColorMixer(t.dataset.mixerOpen); return; }
    if (t.dataset.drawColor) { drawColor = t.dataset.drawColor; for (const b of root.querySelectorAll("[data-draw-color]")) b.setAttribute("aria-pressed", String(b === t)); return; }
    if (t.dataset.colorScope) { setColorScope(t.dataset.colorScope); return; }
    if (t.dataset.style) { const l = statusText(); if (l) { applyStatusStyle(l, t.dataset.style); syncTextarea(l); dirty = true; } return; }
    if (t.dataset.textColor) { setEditorColor("text", t.dataset.textColor); return; }
    if (t.dataset.bgColor) { setEditorColor("background", t.dataset.bgColor); return; }
    if (t.dataset.aud) { if (!t.disabled) { audience = t.dataset.aud; renderAudienceSelection(); } return; }
    if (t.dataset.closeFriendId) { await toggleCloseFriend(t); return; }
    if (t.dataset.stkTheme) {
      const s = stickers.find(item => item.id === stickerFormId);
      if (s) {
        updateStickerText(s, { theme: t.dataset.stkTheme });
        for (const btn of root.querySelectorAll("[data-stk-theme]")) btn.setAttribute("aria-pressed", String(btn === t));
        dirty = true;
        paint();
      }
      return;
    }
    if (t.dataset.stkStarter) {
      const s = stickers.find(item => item.id === stickerFormId);
      const form = root.querySelector(".sc-stk-form");
      if (s && form && !form.elements.prompt.readOnly) {
        form.elements.prompt.value = t.dataset.stkStarter;
        updateStickerText(s, { prompt: t.dataset.stkStarter });
        dirty = true;
        paint();
      }
      return;
    }
    if (t.dataset.addSticker) {
      if (t.disabled) return;
      const s = addSticker(stickers, t.dataset.addSticker);
      if (s) { dirty = true; stickerPickerOpen = false; renderStickerPicker(); selectSticker(s.id); openStickerForm(s); }
      return;
    }
    const act = t.dataset.ed;
    if (act === "mixer-close") { closeColorMixer(); return; }
    if (act === "audience-settings") { closeColorMixer(); await openAudienceSettings(); return; }
    if (act === "audience-save-list") { await saveCloseFriends(); return; }
    if (act === "audience-close" || act === "audience-done") { closeAudienceSettings(); return; }
    if (act === "pro-studio") {
      closeColorMixer();
      if (drawMode) toggleDraw(); if (editingId) finishText();
      stickerPickerOpen = false; renderStickerPicker();
      await launchStoryProStudio();
      return;
    }
    if (act === "media") {
      closeColorMixer();
      if (drawMode) toggleDraw(); if (editingId) finishText();
      stickerPickerOpen = false; renderStickerPicker();
      fileInput.value = ""; fileInput.click(); return;
    }
    if (act === "overlay") {
      closeColorMixer();
      if (drawMode) toggleDraw(); if (editingId) finishText();
      stickerPickerOpen = false; renderStickerPicker();
      if (overlaySlots(project?.layers) === 0) { toast(`You can add up to ${MAX_OVERLAYS} pictures.`); return; }
      overlayInput.value = ""; overlayInput.click(); return;
    }
    if (act?.startsWith("ov-")) {
      const l = selectedOverlay();
      if (act === "ov-done") selectOverlay(null);
      else if (l && act === "ov-bigger") { scaleOverlay(l, 1.12); dirty = true; syncOverlayControls(); }
      else if (l && act === "ov-smaller") { scaleOverlay(l, 1 / 1.12); dirty = true; syncOverlayControls(); }
      else if (l && act === "ov-remove") removeOverlay(l);
      return;
    }
    if (act === "stickers") { closeColorMixer(); if (drawMode) toggleDraw(); if (editingId) finishText(); stickerPickerOpen = !stickerPickerOpen; if (stickerPickerOpen) selectedStickerId = null; renderStickerPicker(); syncStickerControls(); return; }
    if (act === "stickers-close") { stickerPickerOpen = false; renderStickerPicker(); return; }
    if (act === "fit" && project?.background) {
      project.background.fit = project.background.fit === "contain" ? "cover" : "contain";
      project.background.statusTransform = { x: 0, y: 0, scale: 1 }; dirty = true; syncFit(); return;
    }
    if (act?.startsWith("stk-")) {
      const s = selectedSticker();
      if (act === "stk-form-cancel") closeStickerForm({ restore: true });
      else if (act === "stk-done") selectSticker(null);
      else if (s && act === "stk-edit") openStickerForm(s);
      else if (s && act === "stk-bigger") { resizeSticker(s, 1.12); dirty = true; syncStickerControls(); }
      else if (s && act === "stk-smaller") { resizeSticker(s, 1 / 1.12); dirty = true; syncStickerControls(); }
      else if (s && act === "stk-remove") { removeSticker(stickers, s.id); selectSticker(null); renderStickerPicker(); dirty = true; }
      return;
    }
    if (act === "back") {
      if (dirty && !window.confirm("Discard this Status? It hasn't been sent.")) return;
      selectedStickerId = null; stickerFormId = null; stickerFormSnapshot = null; stickerPickerOpen = false; selectedOverlayId = null;
      if (source === "seed") { close(true); return; }
      dirty = false; video?.pause(); try { assets?.dispose(); } catch {} assets = null; video = null;
      if (source === "camera") { showCapture(); startCamera(); } else showLanding();
    } else if (act === "text") openTextEditor({ fresh: true });
    else if (act === "draw") toggleDraw();
    else if (act === "undo") { const d = project.layers.find(l => l.kind === "drawing"); if (d?.strokes.length) { d.strokes.pop(); d.revision++; } }
    else if (act === "text-done") finishText();
    else if (act === "sound" && video) {
      // Only unmuted from this explicit tap.
      video.muted = !video.muted; if (!video.muted) video.play().catch(() => {});
      t.innerHTML = video.muted ? ICON.muted : ICON.sound; t.setAttribute("aria-label", video.muted ? "Play sound" : "Mute");
    }
    else if (act === "send") send();
  }
  function toggleDraw() {
    if (editorKind === "text" || !M) return;
    drawMode = !drawMode;
    if (drawMode) { selectedStickerId = null; selectedOverlayId = null; stickerPickerOpen = false; renderStickerPicker(); }
    root.querySelector(".sc-drawbar").hidden = !drawMode;
    root.querySelector('[data-ed="draw"]')?.setAttribute("aria-pressed", String(drawMode));
    syncStickerControls(); syncOverlayControls();
    if (drawMode && !project.layers.some(l => l.kind === "drawing")) {
      // Keep the status text on top of strokes.
      const layer = M.createLayer("drawing", { width: project.width, height: project.height, strokes: [], revision: 0, endTime: 3600, color: drawColor, strokeWidth: 14 });
      const i = project.layers.findIndex(l => l.id === statusTextId);
      if (i >= 0) project.layers.splice(i, 0, layer); else project.layers.push(layer);
    }
  }
  function wireCanvas(canvas) {
    let drag = null;
    const point = e => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * project.width, y: (e.clientY - r.top) / r.height * project.height }; };
    const norm = e => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height, px: e.clientX, py: e.clientY }; };
    // ---- Drawing (unchanged) ----
    canvas.addEventListener("pointerdown", e => {
      if (busy || editingId || !M || !drawMode) return;
      canvas.setPointerCapture?.(e.pointerId);
      const d = project.layers.find(l => l.kind === "drawing"); if (!d) return;
      const p = point(e);
      const stroke = { color: drawColor, width: 14, points: [{ x: p.x - project.width / 2, y: p.y - project.height / 2 }] };
      d.strokes.push(stroke); d.revision++; dirty = true; drag = { stroke, d };
    });
    canvas.addEventListener("pointermove", e => {
      if (!drag) return; const p = point(e);
      drag.stroke.points.push({ x: p.x - project.width / 2, y: p.y - project.height / 2 }); drag.d.revision++;
    });
    const end = () => { drag = null; };
    canvas.addEventListener("pointerup", end); canvas.addEventListener("pointercancel", end);

    // ---- Move / pinch (outside drawing): stickers, text, then media ----
    const pointers = new Map();
    let gesture = null, suppressClick = false;
    const textHit = p => hitTextLabel(project.layers, p.x, p.y, project.width, project.height);
    const legacyTextHit = (p) => {
      const l = statusText(); if (!l || !l.text?.trim() || l.statusLabel) return null;
      const lines = Math.max(1, String(l.text).split("\n").length);
      const w = (l.width || 760) * (l.scale || 1) / project.width, h = (l.fontSize || 64) * 1.3 * lines * (l.scale || 1) / project.height;
      return Math.abs(p.x - l.x) <= w / 2 + .03 && Math.abs(p.y - l.y) <= h / 2 + .03 ? l : null;
    };
    const targetAt = p => {
      const s = hitSticker(stickers, p.x, p.y, 9 / 16); if (s) return { type: "sticker", item: s };
      const l = textHit(p) || legacyTextHit(p); if (l) return { type: "text", item: l };
      const o = hitOverlay(project.layers, p.x, p.y, project.width, project.height); if (o) return { type: "overlay", item: o };
      if (project.background?.media) return { type: "media", item: project.background };
      return null;
    };
    const snapshot = t => t.type === "sticker" ? { x: t.item.x, y: t.item.y, width: t.item.width, height: t.item.height, rotation: t.item.rotation }
      : t.type === "text" || t.type === "overlay" ? { x: t.item.x, y: t.item.y, scale: t.item.scale || 1, rotation: t.item.rotation || 0 }
        : { ...clampMediaTransform(t.item.statusTransform) };
    const begin = () => {
      const pts = [...pointers.values()];
      const target = gesture?.target || targetAt(pts[0]);
      gesture = target ? { target, start: snapshot(target), p0: pts.map(p => ({ ...p })), moved: gesture?.moved || false } : null;
    };
    canvas.addEventListener("pointerdown", e => {
      if (busy || editingId || stickerFormId || !M || drawMode) return;
      if (pointers.size >= 2) return;
      try { canvas.setPointerCapture?.(e.pointerId); } catch {}
      pointers.set(e.pointerId, norm(e));
      begin();
    });
    canvas.addEventListener("pointermove", e => {
      if (!pointers.has(e.pointerId) || !gesture) return;
      pointers.set(e.pointerId, norm(e));
      const pts = [...pointers.values()], { target, start, p0 } = gesture;
      if (!gesture.moved && Math.hypot(pts[0].px - p0[0].px, pts[0].py - p0[0].py) < 6 && pts.length < 2) return;
      gesture.moved = true; dirty = true;
      let dx = pts[0].x - p0[0].x, dy = pts[0].y - p0[0].y, k = 1, rot = 0;
      if (pts.length >= 2 && p0.length >= 2) {
        // Pinch in screen-proportional space (y scaled by 16/9 so rotation angles are true).
        const sp = q => ({ x: q.x * 9, y: q.y * 16 });
        const d = pinchDelta(sp(p0[0]), sp(p0[1]), sp(pts[0]), sp(pts[1]));
        dx = d.dx / 9; dy = d.dy / 16; k = d.scale; rot = d.rotation;
      }
      if (target.type === "sticker") {
        const s = target.item;
        s.x = start.x + dx; s.y = start.y + dy; s.rotation = start.rotation + rot;
        s.width = start.width * k; s.height = start.height * k;
        clampSticker(s);
        if (selectedStickerId !== s.id) selectSticker(s.id);
      } else if (target.type === "overlay") {
        const o = target.item;
        o.x = Math.min(1, Math.max(0, start.x + dx)); o.y = Math.min(1, Math.max(0, start.y + dy));
        o.scale = Math.min(4, Math.max(.2, start.scale * k)); o.rotation = start.rotation + rot;
        if (selectedOverlayId !== o.id) selectOverlay(o.id);
      } else if (target.type === "text") {
        const l = target.item;
        l.x = Math.min(.98, Math.max(.02, start.x + dx)); l.y = Math.min(.98, Math.max(.02, start.y + dy));
        l.scale = Math.min(4, Math.max(.3, start.scale * k)); l.rotation = start.rotation + rot;
      } else {
        target.item.statusTransform = clampMediaTransform({ x: start.x + dx, y: start.y + dy, scale: start.scale * k });
      }
    });
    const release = e => {
      if (!pointers.has(e.pointerId)) return;
      pointers.delete(e.pointerId);
      if (gesture?.moved) suppressClick = true;
      if (pointers.size) begin(); // continue with the remaining finger from its current position
      else { if (gesture?.target.type === "sticker" && gesture.moved) syncStickerControls(); gesture = null; }
    };
    canvas.addEventListener("pointerup", release); canvas.addEventListener("pointercancel", release);
    canvas.addEventListener("click", e => {
      if (suppressClick) { suppressClick = false; return; }
      if (drawMode || busy || editingId || stickerFormId || !M) return;
      const palette = root.querySelector("#sc-mixer-palette");
      if (palette && !palette.hidden) { closeColorMixer(); return; }
      const p = norm(e);
      const s = hitSticker(stickers, p.x, p.y, 9 / 16);
      if (s) { selectSticker(s.id); openStickerForm(s); return; }
      const ov = !textHit(p) && hitOverlay(project.layers, p.x, p.y, project.width, project.height);
      if (ov) { selectOverlay(ov.id); return; }
      if (selectedOverlayId) { selectOverlay(null); return; }
      if (selectedStickerId || stickerPickerOpen) { stickerPickerOpen = false; renderStickerPicker(); selectSticker(null); return; }
      const label = textHit(p);
      if (label) { openTextEditor({ layer: label }); return; }
      openTextEditor({ point: p }); // tap anywhere places a new label there
    });
  }
  function renderAudience() {
    const box = root.querySelector(".sc-audience"); if (!box) return;
    if (isPrivate && audience === "public") audience = "close-friends";
    const cfStar = `<svg class="sc-aud-star" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.8 5.7 6.3.9-4.55 4.4 1.1 6.3L12 17l-5.65 2.9 1.1-6.3L2.9 9.2l6.3-.9z" fill="currentColor" stroke="none"/></svg>`;
    const audienceButtons = (testPrefix) => statusAudiences(isPrivate).map(o =>
      `<button type="button" role="radio" class="sc-aud${o.value === "close-friends" ? " sc-aud-cf" : ""}" data-aud="${o.value}" aria-checked="${audience === o.value}" ${o.allowed && privacyKnown ? "" : "disabled"} data-testid="${testPrefix}-${o.value}">${o.value === "close-friends" ? cfStar : ""}<span>${o.label}</span></button>`
    ).join("");
    box.innerHTML = audienceButtons("button-audience");
    const settingsAudiences = root.querySelector(".sc-audience-settings");
    if (settingsAudiences) settingsAudiences.innerHTML = audienceButtons("button-settings-audience");
    const disc = root.querySelector(".sc-disclosure"); if (disc) disc.hidden = !isPrivate;
    const send = root.querySelector(".sc-sendbtn"); if (send && !busy) send.disabled = !privacyKnown;
    renderAudienceSettings();
  }
  function renderAudienceSelection() {
    root.querySelectorAll("[data-aud]").forEach(button => {
      button.setAttribute("aria-checked", String(button.dataset.aud === audience));
    });
  }
  function closeFriendsDirty() {
    return closeFriendsDraft.size !== closeFriendsOriginal.size ||
      [...closeFriendsDraft].some(id => !closeFriendsOriginal.has(id));
  }
  function appendCloseFriendRow(container, profile, action) {
    if (!profile?.id) return;
    const button = document.createElement("button");
    button.type = "button"; button.className = "sc-cf-row";
    button.dataset.closeFriendId = profile.id;
    button.dataset.closeFriendAction = action;
    button.setAttribute("aria-pressed", String(action === "remove"));
    button.disabled = closeFriendsLoading || closeFriendsSaving || closeFriendsSearching;
    const avatar = document.createElement("span"); avatar.className = "sc-cf-avatar";
    const name = String(profile.displayName || profile.name || profile.username || "Friend");
    avatar.textContent = (name.trim()[0] || "F").toUpperCase();
    if (profile.avatar) {
      const image = document.createElement("img");
      image.alt = ""; image.loading = "lazy"; image.src = String(profile.avatar);
      image.addEventListener("error", () => image.remove(), { once: true });
      avatar.replaceChildren(image);
    }
    const person = document.createElement("span"); person.className = "sc-cf-person";
    const label = document.createElement("b"); label.textContent = name;
    const handle = document.createElement("small"); handle.textContent = profile.username ? `@${profile.username}` : "";
    person.append(label, handle);
    const actionLabel = document.createElement("span"); actionLabel.className = "sc-cf-action";
    actionLabel.textContent = action === "remove" ? "Remove" : "Add";
    button.append(avatar, person, actionLabel);
    container.append(button);
  }
  function renderCloseFriendRows() {
    const current = root.querySelector("[data-cf-current]");
    const results = root.querySelector("[data-cf-results]");
    if (!current || !results) return;
    current.replaceChildren(); results.replaceChildren();
    if (closeFriendsLoading) {
      current.textContent = "Loading your Close Friends…";
    } else if (closeFriendsDraft.size) {
      const selected = [...closeFriendsDraft].map(id => api?.user?.(id) || { id, username: "Friend" })
        .sort((a, b) => String(a.displayName || a.name || a.username).localeCompare(String(b.displayName || b.name || b.username)));
      selected.forEach(profile => appendCloseFriendRow(current, profile, "remove"));
    } else {
      const empty = document.createElement("p"); empty.className = "sc-cf-empty";
      empty.textContent = "No one is added yet. Search for a confirmed Friend below.";
      current.append(empty);
    }
    const query = closeFriendsSearchQuery.trim();
    if (closeFriendsSearching) {
      results.textContent = "Searching Friends…";
    } else if (closeFriendsSearchError) {
      results.textContent = "";
    } else if (query.length < 2) {
      results.textContent = "Enter at least 2 characters to find a Friend.";
    } else {
      const candidates = closeFriendsSearchResults.filter(profile => !closeFriendsDraft.has(profile.id));
      if (!candidates.length) {
        results.textContent = "No confirmed Friends match this search.";
      } else {
        candidates.forEach(profile => appendCloseFriendRow(results, profile, "add"));
      }
    }
  }
  function renderAudienceSettings() {
    const panel = root.querySelector(".sc-aud-sheet");
    if (!panel) return;
    panel.hidden = !audienceSettingsOpen;
    panel.setAttribute("aria-hidden", String(!audienceSettingsOpen));
    root.querySelector('[data-ed="audience-settings"]')?.setAttribute("aria-expanded", String(audienceSettingsOpen));
    const count = root.querySelector("[data-cf-count]");
    if (count) count.textContent = `${closeFriendsDraft.size} added`;
    const error = root.querySelector("[data-cf-error]");
    if (error) {
      error.textContent = closeFriendsError || closeFriendsSearchError;
      error.hidden = !error.textContent;
    }
    const save = root.querySelector('[data-ed="audience-save-list"]');
    if (save) {
      save.disabled = closeFriendsLoading || closeFriendsSaving || !closeFriendsDirty();
      save.textContent = closeFriendsSaving ? "Saving…" : "Save list";
    }
    renderCloseFriendRows();
  }
  async function openAudienceSettings() {
    if (busy || audienceSettingsOpen) return;
    audienceSettingsOpen = true;
    closeFriendsLoading = true; closeFriendsSaving = false;
    closeFriendsError = ""; closeFriendsSearchError = ""; closeFriendsSearchQuery = "";
    closeFriendsSearchResults = []; closeFriendsSearchVersion++;
    const search = root.querySelector("[data-cf-search]"); if (search) search.value = "";
    renderAudienceSettings();
    try {
      const a = await loadApi();
      if (a.authMode() === "cloud") {
        const owner = a.cloudAccountId();
        const [ids] = await Promise.all([
          a.refreshCloudCloseFriends(),
          a.refreshCloudRelationships({ force: true }),
          a.refreshCloudBlocks(),
        ]);
        if (closed || !audienceSettingsOpen || owner !== a.cloudAccountId()) return;
        closeFriendsOriginal = new Set(ids);
      } else {
        closeFriendsOriginal = new Set(a.me()?.closeFriends || []);
      }
      closeFriendsDraft = new Set(closeFriendsOriginal);
    } catch (error) {
      closeFriendsError = error?.message || "Close Friends could not be loaded. Try again.";
    } finally {
      closeFriendsLoading = false;
      if (!closed && audienceSettingsOpen) {
        renderAudienceSettings();
        root.querySelector(".sc-aud-close")?.focus();
      }
    }
  }
  async function searchCloseFriends(queryValue) {
    const query = String(queryValue || "").trim();
    const version = ++closeFriendsSearchVersion;
    if (!audienceSettingsOpen || query.length < 2) {
      closeFriendsSearching = false; closeFriendsSearchResults = [];
      renderAudienceSettings(); return;
    }
    closeFriendsSearching = true; closeFriendsSearchError = ""; closeFriendsSearchResults = [];
    renderAudienceSettings();
    try {
      const a = await loadApi();
      const me = a.me();
      if (a.authMode() === "cloud" && !a.cloudRelationshipsLoaded()) {
        await a.refreshCloudRelationships({ force: true });
      }
      const matches = a.authMode() === "cloud"
        ? await a.searchCloudUsers(query)
        : a.db().users.filter(profile => `${profile.username || ""} ${profile.name || ""}`.toLowerCase().includes(query.toLowerCase()));
      if (version !== closeFriendsSearchVersion || !audienceSettingsOpen || closed) return;
      closeFriendsSearchResults = matches.filter(profile =>
        profile.id !== me?.id && a.areFriends(me?.id, profile.id) && !a.blocked(me?.id, profile.id)
      ).slice(0, 30);
    } catch (error) {
      if (version === closeFriendsSearchVersion) closeFriendsSearchError = error?.message || "Friend search could not be completed.";
    } finally {
      if (version === closeFriendsSearchVersion) {
        closeFriendsSearching = false;
        renderAudienceSettings();
      }
    }
  }
  async function toggleCloseFriend(button) {
    const id = button.dataset.closeFriendId;
    if (!id || closeFriendsLoading || closeFriendsSaving) return;
    const a = await loadApi();
    if (closeFriendsDraft.has(id)) {
      closeFriendsDraft.delete(id);
    } else {
      const me = a.me();
      if (!a.areFriends(me?.id, id) || a.blocked(me?.id, id)) {
        closeFriendsError = "Only confirmed Friends can be added to Close Friends.";
        renderAudienceSettings(); return;
      }
      if (closeFriendsDraft.size >= 500) {
        closeFriendsError = "Close Friends can include up to 500 people.";
        renderAudienceSettings(); return;
      }
      closeFriendsDraft.add(id);
    }
    closeFriendsError = "";
    renderAudienceSettings();
  }
  async function saveCloseFriends() {
    if (closeFriendsSaving || closeFriendsLoading || !closeFriendsDirty()) return;
    closeFriendsSaving = true; closeFriendsError = ""; renderAudienceSettings();
    try {
      const a = await loadApi();
      let saved;
      if (a.authMode() === "cloud") {
        saved = await a.replaceCloudCloseFriends([...closeFriendsDraft]);
      } else {
        const me = a.me();
        if (!mutateStore || !me) throw new Error("Sign in to manage Close Friends.");
        mutateStore(db => {
          const owner = db.users.find(user => user.id === me.id);
          if (!owner) throw new Error("Your account could not be found.");
          owner.closeFriends = [...closeFriendsDraft];
        });
        saved = [...closeFriendsDraft];
      }
      closeFriendsOriginal = new Set(saved); closeFriendsDraft = new Set(saved);
      toast("Close Friends saved");
    } catch (error) {
      closeFriendsError = error?.message || "Close Friends could not be saved. Try again.";
    } finally {
      closeFriendsSaving = false;
      renderAudienceSettings();
    }
  }
  function closeAudienceSettings() {
    if (!audienceSettingsOpen) return;
    if (closeFriendsDirty()) {
      if (!window.confirm("Discard unsaved Close Friends changes?")) return;
      closeFriendsDraft = new Set(closeFriendsOriginal);
    }
    audienceSettingsOpen = false;
    closeFriendsSearchVersion++; clearTimeout(closeFriendsSearchTimer);
    closeFriendsSearching = false; closeFriendsSearchResults = [];
    renderAudienceSettings();
    root.querySelector('[data-ed="audience-settings"]')?.focus();
  }
  function audienceSettingsKeydown(event) {
    if (!audienceSettingsOpen) return;
    if (event.key === "Escape") {
      event.preventDefault(); closeAudienceSettings(); return;
    }
    if (event.key !== "Tab") return;
    const panel = root.querySelector(".sc-aud-panel");
    const items = [...(panel?.querySelectorAll('button:not(:disabled),input:not(:disabled)') || [])];
    if (!items.length) return;
    const first = items[0], last = items.at(-1);
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault(); last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault(); first.focus();
    }
  }
  function setVideoProgress(fraction) {
    const button = root.querySelector(".sc-sendbtn");
    const progress = Number(fraction);
    if (!button || button.dataset.preparingVideo !== "true" || !Number.isFinite(progress)) return;
    const percent = Math.max(0, Math.min(100, Math.floor(progress * 100)));
    if (button.dataset.progress === String(percent)) return;
    button.dataset.progress = String(percent);
    button.style.setProperty("--sc-progress", `${percent}%`);
  }
  function setBusy(on, label = "Send to Status") {
    busy = on; root.classList.toggle("sc-busy", on);
    const btn = root.querySelector(".sc-sendbtn");
    if (btn) {
      btn.disabled = on; btn.textContent = label;
      if (on && video && label.startsWith("Preparing video")) {
        btn.dataset.preparingVideo = "true";
        btn.dataset.progress = "0";
        btn.style.setProperty("--sc-progress", "0%");
      } else {
        delete btn.dataset.preparingVideo;
        delete btn.dataset.progress;
        btn.style.removeProperty("--sc-progress");
      }
    }
    for (const b of root.querySelectorAll(".sc-edit button:not(.sc-sendbtn)")) b.disabled = on || (b.dataset.aud === "public" && isPrivate);
  }
  async function send() {
    if (busy || sent || !project) return;
    closeColorMixer();
    if (editingId) finishText();
    if (stickerFormId) saveStickerForm();
    selectedStickerId = null; selectedOverlayId = null; stickerPickerOpen = false; renderStickerPicker(); syncStickerControls(); syncOverlayControls();
    const err = root.querySelector(".sc-error"); err.hidden = true;
    if (isPrivate && audience === "public") audience = "close-friends";
    if (source === "text" && !sourceBlob && !project.layers.some(l => (l.kind === "text" && l.text.trim()) || l.kind === "emoji" || (l.kind === "image" && l.media) || (l.kind === "drawing" && l.strokes.length)) && !stickers.length) {
      err.textContent = "Add text, a picture or a sticker first."; err.hidden = false; return;
    }
    setBusy(true, video ? "Preparing video…" : "Preparing…");
    let blob = null, apiClient = null, storyCapabilities = null, nativeShare = null, overlayBlob = null;
    try {
      await validateSource?.();
      const candidate = video ? nativeVideoStoryPayload(project, { sourcePostId, nativeVideoSource, nativeVideoOverlayDataUrl }) : null;
      if (candidate) {
        apiClient = await loadApi();
        storyCapabilities = await apiClient.getCloudStoryCapabilities();
        if (storyCapabilities?.nativeVideoShares === true) {
          nativeShare = candidate;
          if (nativeShare.overlayDataUrl) {
            const response = await fetch(nativeShare.overlayDataUrl);
            if (!response.ok) throw new Error("The Story snapshot could not be prepared.");
            overlayBlob = await response.blob();
            if (overlayBlob.type !== "image/png") throw new Error("The Story snapshot is not a supported image.");
          }
        }
      }
      if (!nativeShare) {
        setBusy(true, video ? "Preparing video…" : "Preparing…");
        const m = await loadMods();
        await loadStickerArt(stickers.map(s => s.kind), { required: true });
        const out = document.createElement("canvas"); out.width = project.width; out.height = project.height;
        if (video) {
          if (!sourceBlob) {
            try { const response = await fetch(video.currentSrc || video.src); if (response.ok) sourceBlob = await response.blob(); } catch (error) { console.error("[status-capture] fallback source blob", error); }
          }
          video.pause();
          let alive = true; cleanups.push(() => { alive = false; });
          blob = await m.exportCreativeVideo({
            canvas: out, video, background: project.background, duration: project.duration, sourceBlob,
            render: (time, target) => { m.drawProject(target, project, assets, () => null, time, null, {}); drawStatusStickers(target, stickers, target.width, target.height); },
            alive: () => alive && !closed,
            onProgress: setVideoProgress,
          });
        } else {
          m.drawProject(out, project, assets, () => null, 0, null, {});
          drawStatusStickers(out, stickers, out.width, out.height);
          blob = await m.canvasBlob(out);
        }
        out.width = 0;
      }
    } catch (error) {
      if (closed) return;
      setBusy(false); renderAudience(); err.textContent = friendlyError(error, "Couldn't prepare your Status. It's still here; try again."); err.hidden = false;
      if (video) video.play().catch(() => {});
      return;
    }
    try {
      setBusy(true, "Sending…");
      await validateSource?.();
      const a = apiClient || await loadApi();
      project.statusStickers = publishStickers(stickers);
      const story = await a.createCloudStory({
        text:joinLabelText(project.layers,shareText),visibility:audience,
        ...(nativeShare?{sourcePostId:nativeShare.sourcePostId,mediaType:"video",creativeProject:nativeShare.creativeProject,overlayBlob,storyCapabilities}:{mediaBlob:blob,storyCapabilities}),
        stickers:project.statusStickers,answerQuestionId:seedQuestionId,
      });
      sent = true;
      toast("Sent to Status");
      try { onPosted?.(story); } catch (e) { console.error(e); }
      close(true);
    } catch (error) {
      if (error?.publishedId) {
        sent = true; toast("Sent to Status. Refresh if it isn't visible yet.");
        try { onPosted?.({ id: error.publishedId }); } catch (e) { console.error(e); }
        close(true); return;
      }
      if (closed) return;
      setBusy(false); renderAudience();
      if (video) video.play().catch(() => {});
      const privacy = /private account/i.test(error?.message || "");
      if (privacy) { isPrivate = true; audience = "close-friends"; renderAudience(); }
      err.textContent = privacy ? "Your account is private. Status was switched to Close friends; tap send again." : error?.code === "STATUS_SERVER_NOT_READY" ? error.message : friendlyError(error, "Couldn't send your Status. It's still here; try again.");
      err.hidden = false;
    }
  }

  // ---------------- Boot ----------------
  if (seeded) openEditor("seed", null, 0, { background, initialProject });
  else if (source === "text") openEditor("text");
  else if (source === "camera") { showCapture(); startCamera(); }
  else showLanding();
  return { close: () => close() };
}
