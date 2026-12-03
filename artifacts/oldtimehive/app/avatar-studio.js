// ============================================================================
// Oldtime Avatar Studio — Crisp Sticker-Matched Character & Wardrobe Studio
// Renders the exact illustrated sticker avatar (renderAvatarSvg) live at 60fps
// with smooth zoom presets (Face / Full / Feet), moods, 120 outfits & closet
// ============================================================================

import {
  SKIN_TONES,
  HAIR_COLORS,
  HAIR_TEXTURES,
  HAIRSTYLES,
  FACE_SHAPES,
  EYE_STYLES,
  EYE_COLORS,
  EYEBROW_STYLES,
  NOSE_STYLES,
  MOUTH_STYLES,
  FACIAL_HAIR_STYLES,
  MAKEUP_LIPS,
  MAKEUP_EYES,
  BODY_PRESETS,
  TOP_STYLES,
  BOTTOM_STYLES,
  SHOE_STYLES,
  SOCK_STYLES,
  BAG_STYLES,
  HEADWEAR_STYLES,
  EYEWEAR_STYLES,
  ACCESSORY_STYLES,
  STUDIO_BACKDROPS,
  OUTFIT_COLLECTIONS,
  OUTFITS_120,
  AVATAR_STICKER_MOODS,
  DEFAULT_AVATAR_CONFIG,
} from "./avatar-catalog.js";

import {
  renderAvatarSvg,
  avatarSvgToDataUrl,
  renderHairPreviewSvg,
  renderOutfitPreviewSvg,
  renderBodyPreviewSvg,
  renderFacePreviewSvg,
  renderFashionItemPreviewSvg,
} from "./avatar-renderer.js";

// Sticker-matched 2D SVG live stage — zero 3D mannequin dependency.

const AVATAR_STORE_KEY = "oldtime_avatar_studio_v1";
const AVATAR_CLOSET_KEY = "oldtime_avatar_closet_v1";

const GARMENT_PALETTE = [
  "#18181f", "#334155", "#64748b", "#f8fafc", "#e7e2d5", "#a8a29e",
  "#0ea5e9", "#2563eb", "#1d4ed8", "#06b6d4", "#0f766e", "#15803d",
  "#84cc16", "#eab308", "#f97316", "#dc2626", "#9f1239", "#ec4899",
  "#f472b6", "#c4b5fd", "#7c3a21", "#4a2518",
];

// ============================================================================
// Persistent Store & Public Exports
// ============================================================================
export function getUserAvatarConfig() {
  try {
    const raw = JSON.parse(localStorage.getItem(AVATAR_STORE_KEY) || "null");
    if (raw && typeof raw === "object") {
      return { ...DEFAULT_AVATAR_CONFIG, ...raw };
    }
  } catch { /* ignore */ }
  return { ...DEFAULT_AVATAR_CONFIG };
}

export function hasCreatedUserAvatar() {
  return Boolean(getUserAvatarConfig().created);
}

export function saveUserAvatarConfig(nextConfig) {
  const merged = { ...DEFAULT_AVATAR_CONFIG, ...(nextConfig || {}), created: true };
  try {
    localStorage.setItem(AVATAR_STORE_KEY, JSON.stringify(merged));
  } catch {
    try {
      const slim = { ...merged, snapshotDataUrl: "" };
      localStorage.setItem(AVATAR_STORE_KEY, JSON.stringify(slim));
    } catch { /* ignore */ }
  }
  window.dispatchEvent(new CustomEvent("oldtime-avatar-updated", { detail: { config: merged } }));
  return merged;
}

export function getSavedClosetOutfits() {
  try {
    const raw = JSON.parse(localStorage.getItem(AVATAR_CLOSET_KEY) || "[]");
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

export function saveClosetOutfit(name, cfg) {
  const list = getSavedClosetOutfits();
  const entry = {
    id: `fit-${Date.now()}`,
    name: String(name || `Studio Fit ${list.length + 1}`).trim(),
    top: cfg.top,
    topColor: cfg.topColor,
    topAccent: cfg.topAccent,
    bottom: cfg.bottom,
    bottomColor: cfg.bottomColor,
    shoes: cfg.shoes,
    shoeColor: cfg.shoeColor,
    socks: cfg.socks || "none",
    bag: cfg.bag || "none",
    headwear: cfg.headwear,
    eyewear: cfg.eyewear,
    accessory: cfg.accessory,
    pattern: cfg.pattern,
  };
  const next = [entry, ...list].slice(0, 24);
  try {
    localStorage.setItem(AVATAR_CLOSET_KEY, JSON.stringify(next));
  } catch { /* ignore */ }
  return next;
}

export function deleteClosetOutfit(id) {
  const next = getSavedClosetOutfits().filter(item => item.id !== id);
  try {
    localStorage.setItem(AVATAR_CLOSET_KEY, JSON.stringify(next));
  } catch { /* ignore */ }
  return next;
}

export function getUserAvatarDataUrl(cfg = getUserAvatarConfig()) {
  return avatarSvgToDataUrl(cfg, { mode: "avatar-circle", withBackdrop: true });
}

export async function avatarToPngFile(cfg = getUserAvatarConfig(), size = 512) {
  const dataUrl = getUserAvatarDataUrl(cfg);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = dataUrl;
    });
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, size, size);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/png", 0.94));
    if (!blob) return null;
    return new File([blob], "oldtime-avatar.png", { type: "image/png" });
  } catch {
    return null;
  }
}

export function renderUserAvatarCircleHtml(cfg = getUserAvatarConfig(), { withBackdrop = true, className = "" } = {}) {
  return renderAvatarSvg(cfg, { mode: "avatar-circle", withBackdrop, className });
}

export function renderPersonalAvatarStickerHtml(moodId, { size = "md", className = "", config = null } = {}) {
  const mood = AVATAR_STICKER_MOODS.find(m => m.id === moodId) || AVATAR_STICKER_MOODS[0];
  const cfg = config || getUserAvatarConfig();
  const animClass = mood.anim ? ` ot-stk-anim-${mood.anim}` : "";
  const sizeClass = ` ot-stk-size-${size}`;
  const extra = className ? ` ${className}` : "";
  const safeLabel = mood.label.replace(/"/g, "&quot;");
  const svg = renderAvatarSvg(cfg, { mode: "sticker", moodId: mood.id, withBackdrop: false });
  return `<span class="ot-sticker-wrap ot-avatar-sticker-wrap${sizeClass}${animClass}${extra}" data-avatar-sticker="${mood.id}" title="${safeLabel}">${svg}</span>`;
}

// ============================================================================
// Crisp Minimal Studio & Category Icons (Zero Duplicate Icons!)
// ============================================================================
const ICONS = {
  close: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12"/></svg>`,
  back: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>`,
  undo: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 14L4 9l5-5"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/></svg>`,
  redo: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 14l5-5-5-5"/><path d="M4 20v-7a4 4 0 0 1 4-4h12"/></svg>`,
  dice: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8.5" cy="8.5" r="1.2" fill="currentColor" stroke="none"/><circle cx="15.5" cy="8.5" r="1.2" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none"/><circle cx="8.5" cy="15.5" r="1.2" fill="currentColor" stroke="none"/><circle cx="15.5" cy="15.5" r="1.2" fill="currentColor" stroke="none"/></svg>`,
  spin: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18"/><path d="M8 7l-4 5 4 5"/><path d="M16 7l4 5-4 5"/></svg>`,
  zoomFace: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="9.5" r="4.5"/><path d="M5.5 20a6.5 6.5 0 0 1 13 0"/></svg>`,
  zoomFull: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="4.5" r="2.2"/><path d="M9.5 9h5l1 5.5h-2l-.5 6.5h-2l-.5-6.5h-2z"/></svg>`,
  pose: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8.5 14.5c1 1.6 2.2 2.3 3.5 2.3s2.5-.7 3.5-2.3"/><circle cx="9.2" cy="10" r="1" fill="currentColor" stroke="none"/><circle cx="14.8" cy="10" r="1" fill="currentColor" stroke="none"/></svg>`,
  search: `<svg class="ot-avs-search-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7.5"/><path d="M20 20l-3.8-3.8"/></svg>`,
  deselect: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/></svg>`,
  // Fashion Sub-Category Icons
  outfits: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4a2 2 0 1 1 2 2c0 1-2 1.6-2 3"/><path d="M4 17l8-6 8 6v2H4z"/></svg>`,
  tops: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4l-5 3 2 4 2.5-1.2V20h9V9.8L19 11l2-4-5-3-2 2h-4z"/></svg>`,
  bottoms: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h12l1 16h-5l-2-9-2 9H5z"/></svg>`,
  shoes: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 15v-5l4 1.5L10.5 9l4 4.5 4.2 1.2c1.3.4 2.3 1.4 2.3 2.8V19H4z"/></svg>`,
  socks: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6v9l3.2 2.4a2.8 2.8 0 0 1-1.7 5.1h-4.7A3.8 3.8 0 0 1 8 15.7V3z"/></svg>`,
  headwear: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 15a8 8 0 0 1 16 0"/><path d="M2.5 15h19v2.5a1.5 1.5 0 0 1-1.5 1.5H4a1.5 1.5 0 0 1-1.5-1.5z"/></svg>`,
  eyewear: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="9" width="7.5" height="6" rx="2.5"/><rect x="14" y="9" width="7.5" height="6" rx="2.5"/><path d="M10 12h4"/></svg>`,
  bags: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 8V6a4 4 0 0 1 8 0v2"/><rect x="4" y="8" width="16" height="12" rx="3"/></svg>`,
  extras: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6c0 6 3 10 6 10s6-4 6-10"/><polygon points="12,15 14.5,18.5 12,21.5 9.5,18.5"/></svg>`,
  // Avatar Sub-Category Icons
  skin: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" opacity="0.2"/></svg>`,
  hair: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 14c0-5 3-9 7-9s7 4 7 9c-1.5-2-3.5-3-7-3s-5.5 1-7 3z"/><path d="M7 14v3.5a5 5 0 0 0 10 0V14"/></svg>`,
  beard: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 10c0 5.5 3 10 7 10s7-4.5 7-10c-2 1.2-4.2 1.8-7 1.8S7 11.2 5 10z"/></svg>`,
  eyes: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12s3.5-5.5 9.5-5.5S21.5 12 21.5 12s-3.5 5.5-9.5 5.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.6"/></svg>`,
  features: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v8.5l2 1.5"/><path d="M8.5 18c1.2 1 2.4 1.5 3.5 1.5s2.3-.5 3.5-1.5"/></svg>`,
  morphs: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 10a6 6 0 0 1 12 0v3a6 6 0 0 1-12 0z"/><path d="M4 12h2M18 12h2"/></svg>`,
  glam: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6z"/><path d="M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/></svg>`,
  body: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="2.2"/><path d="M8 9.5h8l1.2 5.5h-2.4l-.8 6h-4l-.8-6H6.8z"/></svg>`,
};

function escHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomizeConfig(current) {
  const skin = pickRandom(SKIN_TONES.slice(0, 18));
  const hair = pickRandom(HAIRSTYLES);
  const hairCol = pickRandom(HAIR_COLORS.slice(0, 14));
  const texture = pickRandom(HAIR_TEXTURES);
  const face = pickRandom(FACE_SHAPES);
  const body = pickRandom(BODY_PRESETS);
  const outfit = pickRandom(OUTFITS_120);
  const eyeStyle = pickRandom(EYE_STYLES.slice(0, 6));
  const eyeColor = pickRandom(EYE_COLORS.slice(0, 7));
  const brow = pickRandom(EYEBROW_STYLES);
  const mouth = pickRandom(MOUTH_STYLES.slice(0, 6));
  const facialHair = body.group === "masc" && Math.random() > 0.4 ? pickRandom(FACIAL_HAIR_STYLES) : { id: "none" };
  return {
    ...current,
    skinTone: skin.id,
    hairstyle: hair.id,
    hairColor: hairCol.hex,
    hairTexture: texture.id,
    faceShape: face.id,
    faceWidth: face.faceWidth,
    cheekFullness: face.cheekFullness,
    jawSize: face.jawSize,
    chinSize: face.chinSize,
    eyeStyle: eyeStyle.id,
    eyeColor: eyeColor.hex,
    eyebrowStyle: brow.id,
    mouthStyle: mouth.id,
    facialHair: facialHair.id || "none",
    bodyPreset: body.id,
    build: body.build,
    muscles: body.muscles,
    bust: body.bust,
    hips: body.hips,
    outfitId: outfit.id,
    top: outfit.top,
    topColor: outfit.topColor,
    topAccent: outfit.topAccent,
    bottom: outfit.bottom,
    bottomColor: outfit.bottomColor,
    shoes: outfit.shoes,
    shoeColor: outfit.shoeColor,
    socks: "none",
    bag: "none",
    headwear: outfit.headwear,
    eyewear: outfit.eyewear,
    accessory: outfit.accessory,
    pattern: outfit.pattern,
  };
}

// ============================================================================
// MAIN STUDIO MODAL: openAvatarStudio({ onSave, onApplyProfilePhoto, initialMode })
// ============================================================================
export function openAvatarStudio({
  onSave = null,
  onApplyProfilePhoto = null,
  initialMode = "auto",
} = {}) {
  document.querySelector(".ot-avs-overlay")?.remove();

  const existing = getUserAvatarConfig();
  let draft = { ...existing };
  const history = [];
  const redoStack = [];

  let mode = initialMode === "auto"
    ? (existing.created ? "editor" : "intro")
    : initialMode;

  let wizardStep = 0;
  let cameraPreset = mode === "wizard" ? "headshot" : "full";
  let previewMoodIdx = -1;
  let stageMirrored = false;

  // Clean 3-Tab Studio State (Fashion · Closet · Avatar)
  let mainTab = "fashion"; // fashion | closet | avatar
  let fashionSub = "outfits"; // outfits | tops | bottoms | shoes | socks | headwear | eyewear | bags | extras
  let capsuleFilter = "all";
  let outfitSearch = "";
  let avatarSub = "hair"; // skin | hair | beard | eyes | features | morphs | glam | body
  let hairFilter = "all";
  let bodyGroupFilter = "all";

  // Build crisp 2D sticker-matched stage + HUD (matches chat stickers 1:1!)
  const overlay = document.createElement("div");
  overlay.className = "ot-avs-overlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", "Oldtime Avatar Studio");
  overlay.innerHTML = `<div class="ot-avs-shell">
    <div class="ot-avs-sticker-stage is-cam-${cameraPreset}" aria-label="Live sticker avatar preview">
      <div class="ot-avs-sticker-figure"></div>
      <div class="ot-avs-sticker-shadow" aria-hidden="true"></div>
      <div class="ot-avs-mood-badge" hidden></div>
    </div>
    <div class="ot-avs-hud"></div>
  </div>`;
  document.body.appendChild(overlay);

  const stageEl = overlay.querySelector(".ot-avs-sticker-stage");
  const figureEl = overlay.querySelector(".ot-avs-sticker-figure");
  const moodBadgeEl = overlay.querySelector(".ot-avs-mood-badge");
  const hudRoot = overlay.querySelector(".ot-avs-hud");

  const syncStage = () => {
    const moodObj = previewMoodIdx >= 0 ? AVATAR_STICKER_MOODS[previewMoodIdx] : null;
    const moodId = moodObj?.id || "";
    const backdropObj = STUDIO_BACKDROPS.find(b => b.id === draft.backdrop) || STUDIO_BACKDROPS[0];
    if (stageEl) {
      stageEl.style.background = backdropObj?.css || "linear-gradient(180deg, #f5f7fb 0%, #e4e9f2 100%)";
      stageEl.className = `ot-avs-sticker-stage is-cam-${cameraPreset}${stageMirrored ? " is-mirrored" : ""}${backdropObj?.isLight ? " is-light-bg" : ""}`;
    }
    if (figureEl) {
      const animClass = moodObj?.anim ? ` ot-stk-anim-${moodObj.anim}` : "";
      figureEl.className = `ot-avs-sticker-figure${animClass}`;
      figureEl.innerHTML = renderAvatarSvg(draft, {
        mode: "full",
        moodId,
        withBackdrop: false,
      });
    }
    if (moodBadgeEl) {
      if (moodObj) {
        moodBadgeEl.hidden = false;
        moodBadgeEl.textContent = moodObj.label;
      } else {
        moodBadgeEl.hidden = true;
        moodBadgeEl.textContent = "";
      }
    }
  };

  const setCam = preset => {
    cameraPreset = preset || "full";
    syncStage();
  };

  const pushHistory = () => {
    history.push({ ...draft });
    if (history.length > 36) history.shift();
    redoStack.length = 0;
  };

  const undo = () => {
    if (!history.length) return;
    redoStack.push({ ...draft });
    draft = history.pop();
    syncStage();
    renderHud();
  };

  const redo = () => {
    if (!redoStack.length) return;
    history.push({ ...draft });
    draft = redoStack.pop();
    syncStage();
    renderHud();
  };

  const updateDraft = (patch, { record = true, rerenderHud = true } = {}) => {
    if (record) pushHistory();
    draft = { ...draft, ...patch };
    syncStage();
    if (rerenderHud) renderHud();
  };

  const applyOutfit = outfit => {
    updateDraft({
      outfitId: outfit.id || "",
      top: outfit.top,
      topColor: outfit.topColor,
      topAccent: outfit.topAccent || "#f8fafc",
      bottom: outfit.bottom,
      bottomColor: outfit.bottomColor,
      shoes: outfit.shoes,
      shoeColor: outfit.shoeColor,
      socks: outfit.socks || "none",
      bag: outfit.bag || "none",
      headwear: outfit.headwear || "none",
      eyewear: outfit.eyewear || "none",
      accessory: outfit.accessory || "none",
      pattern: outfit.pattern || "none",
    });
  };

  const close = () => {
    document.removeEventListener("keydown", onKey);
    overlay.remove();
  };

  const onKey = e => {
    if (e.key === "Escape") {
      e.preventDefault();
      close();
    } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
      e.preventDefault();
      if (e.shiftKey) redo();
      else undo();
    }
  };
  document.addEventListener("keydown", onKey);

  const commitSave = ({ applyToProfile = false } = {}) => {
    const saved = saveUserAvatarConfig({
      ...draft,
      snapshotDataUrl: "",
      created: true,
      useAsProfilePhoto: applyToProfile ? true : draft.useAsProfilePhoto,
    });
    const dataUrl = getUserAvatarDataUrl(saved);
    if (typeof onSave === "function") onSave(saved, dataUrl);
    if (applyToProfile && typeof onApplyProfilePhoto === "function") {
      onApplyProfilePhoto(saved, dataUrl);
    }
    close();
  };

  // ==========================================================================
  // FLOATING STAGE ACTION PILLS (Left: Undo/Redo/Shuffle · Right: Zoom/Spin/Pose)
  // ==========================================================================
  const renderStagePillsHtml = () => {
    const moodObj = previewMoodIdx >= 0 ? AVATAR_STICKER_MOODS[previewMoodIdx] : null;
    const isFaceZoom = cameraPreset === "headshot";
    const isFeetZoom = cameraPreset === "feet";
    return `
      <div class="ot-avs-stage-spacer">
        <div class="ot-avs-stage-pills">
          <div class="ot-avs-pill-cluster">
            <button type="button" class="ot-avs-float-pill" data-avs-undo ${history.length ? "" : "disabled"} title="Undo" aria-label="Undo">${ICONS.undo}</button>
            <button type="button" class="ot-avs-float-pill" data-avs-redo ${redoStack.length ? "" : "disabled"} title="Redo" aria-label="Redo">${ICONS.redo}</button>
            <button type="button" class="ot-avs-float-pill" data-avs-random title="Randomize look" aria-label="Randomize look">${ICONS.dice}</button>
          </div>

          <div class="ot-avs-pill-cluster">
            <button type="button" class="ot-avs-float-pill${isFaceZoom ? " is-active" : ""}" data-cam-toggle="headshot" title="Face close-up" aria-label="Toggle face close-up">${ICONS.zoomFace}</button>
            <button type="button" class="ot-avs-float-pill${!isFaceZoom && !isFeetZoom ? " is-active" : ""}" data-cam-toggle="full" title="Full body view" aria-label="Full body view">${ICONS.zoomFull}</button>
            <button type="button" class="ot-avs-float-pill${stageMirrored ? " is-active" : ""}" data-mirror-stage title="Flip pose" aria-label="Flip pose">${ICONS.spin}</button>
            <button type="button" class="ot-avs-float-pill${moodObj ? " is-active" : ""}" data-avs-cycle-mood title="Switch sticker expression" aria-label="Switch sticker expression">${ICONS.pose}</button>
          </div>
        </div>
      </div>
    `;
  };

  const bindStagePillEvents = () => {
    hudRoot.querySelector("[data-avs-undo]")?.addEventListener("click", undo);
    hudRoot.querySelector("[data-avs-redo]")?.addEventListener("click", redo);
    hudRoot.querySelector("[data-avs-random]")?.addEventListener("click", () => {
      pushHistory();
      draft = randomizeConfig(draft);
      syncStage();
      renderHud();
    });
    hudRoot.querySelectorAll("[data-cam-toggle]").forEach(btn => {
      btn.onclick = () => {
        setCam(btn.dataset.camToggle);
        renderHud();
      };
    });
    hudRoot.querySelector("[data-mirror-stage]")?.addEventListener("click", () => {
      stageMirrored = !stageMirrored;
      syncStage();
      renderHud();
    });
    hudRoot.querySelector("[data-avs-cycle-mood]")?.addEventListener("click", () => {
      previewMoodIdx = previewMoodIdx + 1 >= AVATAR_STICKER_MOODS.length ? -1 : previewMoodIdx + 1;
      syncStage();
      renderHud();
    });
  };

  // ==========================================================================
  // SHARED AVATAR FEATURE SECTIONS
  // ==========================================================================
  const renderSkinSwatchesHtml = () => `<div class="ot-avs-swatches">
    ${SKIN_TONES.map(tone => `<button type="button" class="ot-avs-swatch${draft.skinTone === tone.id ? " is-selected" : ""}" style="background: radial-gradient(circle at 32% 28%, ${tone.hi}, ${tone.base} 62%, ${tone.shadow});" data-skin="${tone.id}" title="${escHtml(tone.name)}" aria-label="${escHtml(tone.name)}"></button>`).join("")}
  </div>`;

  const renderHairSectionHtml = () => {
    const hairFilterTabs = [
      ["all", `All (${HAIRSTYLES.length})`],
      ["masc", "Men's"],
      ["fem", "Women's"],
      ["short", "Short"],
      ["braids", "Braids"],
      ["medium-long", "Long"],
    ];
    const filtered = HAIRSTYLES.filter(h => {
      if (hairFilter === "all") return true;
      if (hairFilter === "masc") return h.gender === "masc" || h.gender === "all";
      if (hairFilter === "fem") return h.gender === "fem" || h.gender === "all";
      if (hairFilter === "short") return h.group === "short";
      if (hairFilter === "braids") return h.group === "braids";
      return h.group === "medium" || h.group === "long" || h.group === "updos";
    });
    return `
      <div class="ot-avs-swatch-strip">
        <label class="ot-avs-color-wheel" title="Custom hair color">
          <input type="color" value="${escHtml(draft.hairColor)}" data-hair-color-custom aria-label="Custom hair color" />
        </label>
        ${HAIR_COLORS.map(c => `<button type="button" class="ot-avs-swatch${draft.hairColor.toLowerCase() === c.hex.toLowerCase() ? " is-selected" : ""}" style="background:${c.hex};" data-hair-color="${c.hex}" title="${escHtml(c.name)}" aria-label="${escHtml(c.name)}"></button>`).join("")}
      </div>
      <div class="ot-avs-chip-row">
        ${HAIR_TEXTURES.map(t => `<button type="button" class="ot-avs-chip${draft.hairTexture === t.id ? " is-active" : ""}" data-hair-texture="${t.id}">${escHtml(t.label)}</button>`).join("")}
      </div>
      <div class="ot-avs-chip-row">
        ${hairFilterTabs.map(([id, label]) => `<button type="button" class="ot-avs-chip${hairFilter === id ? " is-active" : ""}" data-hair-filter="${id}">${escHtml(label)}</button>`).join("")}
      </div>
      <div class="ot-avs-grid-3">
        ${filtered.map(h => `<button type="button" class="ot-avs-tile${draft.hairstyle === h.id ? " is-selected" : ""}" data-hairstyle="${h.id}">
          <span class="ot-avs-tile-art">${renderHairPreviewSvg(h.id, draft.hairColor, draft.hairTexture)}</span>
          <span class="ot-avs-tile-label">${escHtml(h.name)}</span>
        </button>`).join("")}
      </div>
    `;
  };

  const renderFaceShapeAndSlidersHtml = () => `
    <div class="ot-avs-grid-3">
      ${FACE_SHAPES.map(shape => `<button type="button" class="ot-avs-tile${draft.faceShape === shape.id ? " is-selected" : ""}" data-face-shape="${shape.id}">
        <span class="ot-avs-tile-art">${renderFacePreviewSvg(shape)}</span>
        <span class="ot-avs-tile-label">${escHtml(shape.name)}</span>
      </button>`).join("")}
    </div>
    <div class="ot-avs-sliders">
      ${[
        ["faceWidth", "Face width"],
        ["cheekFullness", "Cheek fullness"],
        ["jawSize", "Jaw width"],
        ["chinSize", "Chin shape"],
      ].map(([key, label]) => `<div class="ot-avs-slider-row">
        <div class="ot-avs-slider-meta"><span>${label}</span><span data-slider-val="${key}">${Math.round(draft[key])}</span></div>
        <input class="ot-avs-slider" type="range" min="0" max="100" value="${Math.round(draft[key])}" data-slider="${key}" aria-label="${label}" />
      </div>`).join("")}
    </div>
  `;

  const renderBodySectionHtml = () => {
    const filtered = bodyGroupFilter === "all"
      ? BODY_PRESETS
      : BODY_PRESETS.filter(b => b.group === bodyGroupFilter);
    return `
      <div class="ot-avs-chip-row">
        ${[["all", "All"], ["fem", "Feminine"], ["masc", "Masculine"]].map(([id, label]) => `<button type="button" class="ot-avs-chip${bodyGroupFilter === id ? " is-active" : ""}" data-body-group="${id}">${label}</button>`).join("")}
      </div>
      <div class="ot-avs-grid-4">
        ${filtered.map(preset => `<button type="button" class="ot-avs-tile${draft.bodyPreset === preset.id ? " is-selected" : ""}" data-body-preset="${preset.id}">
          <span class="ot-avs-tile-art">${renderBodyPreviewSvg(preset)}</span>
          <span class="ot-avs-tile-label">${escHtml(preset.name)}</span>
        </button>`).join("")}
      </div>
      <div class="ot-avs-sliders">
        ${[
          ["build", "Build"],
          ["muscles", "Muscle tone"],
          ["bust", "Chest / Bust"],
          ["hips", "Hips"],
        ].map(([key, label]) => `<div class="ot-avs-slider-row">
          <div class="ot-avs-slider-meta"><span>${label}</span><span data-slider-val="${key}">${Math.round(draft[key])}</span></div>
          <input class="ot-avs-slider" type="range" min="0" max="100" value="${Math.round(draft[key])}" data-slider="${key}" aria-label="${label}" />
        </div>`).join("")}
      </div>
    `;
  };

  // ==========================================================================
  // 1) WELCOME INTRO · 2) 4-STEP QUICK BUILD · 3) BITMOJI-RIVAL 3-TAB STUDIO
  // ==========================================================================
  const renderIntroHud = () => {
    hudRoot.innerHTML = `
      <div class="ot-avs-topbar">
        <button type="button" class="ot-avs-close-btn" data-avs-close aria-label="Close Studio">${ICONS.close}</button>
        <button type="button" class="ot-avs-save-pill" data-intro-skip>Customize</button>
      </div>

      ${renderStagePillsHtml()}

      <div class="ot-avs-welcome-card">
        <h2 class="ot-avs-welcome-title">Create your Avatar</h2>
        <p class="ot-avs-welcome-sub">Style your illustrated character to match your personal chat stickers — customize outfits, hair, expressions, and backdrops.</p>
        <div class="ot-avs-welcome-actions">
          <button type="button" class="ot-avs-primary-btn" data-intro-start>Quick Setup</button>
          <button type="button" class="ot-avs-secondary-btn" data-intro-skip>Open Full Studio</button>
        </div>
      </div>
    `;

    hudRoot.querySelector("[data-avs-close]").onclick = close;
    hudRoot.querySelector("[data-intro-start]").onclick = () => {
      mode = "wizard";
      wizardStep = 0;
      setCam("headshot");
      renderHud();
    };
    hudRoot.querySelectorAll("[data-intro-skip]").forEach(btn => {
      btn.onclick = () => {
        mode = "editor";
        mainTab = "fashion";
        fashionSub = "outfits";
        setCam("full");
        renderHud();
      };
    });
    bindStagePillEvents();
  };

  const WIZARD_STEPS = [
    { title: "Skin Tone", sub: "24 expressive studio tones." },
    { title: "Hairstyle & Texture", sub: "31 illustrated cuts matching your stickers." },
    { title: "Face Structure", sub: "Pick a base shape or fine-tune sliders." },
    { title: "Body Silhouette", sub: "Choose your build and proportions." },
  ];

  const renderWizardHud = () => {
    const meta = WIZARD_STEPS[wizardStep];
    let stepBody = "";
    if (wizardStep === 0) stepBody = renderSkinSwatchesHtml();
    else if (wizardStep === 1) stepBody = renderHairSectionHtml();
    else if (wizardStep === 2) stepBody = renderFaceShapeAndSlidersHtml();
    else stepBody = renderBodySectionHtml();

    hudRoot.innerHTML = `
      <div class="ot-avs-topbar">
        <button type="button" class="ot-avs-close-btn" data-wiz-back aria-label="Back">${ICONS.back}</button>
        <button type="button" class="ot-avs-save-pill" data-avs-close>Skip</button>
      </div>

      ${renderStagePillsHtml()}

      <div class="ot-avs-drawer-wrap">
        <div class="ot-avs-drawer">
          <div class="ot-avs-wizard-head">
            <div>
              <h2 class="ot-avs-wizard-title">${escHtml(meta.title)}</h2>
              <p class="ot-avs-wizard-sub">${escHtml(meta.sub)}</p>
            </div>
            <span class="ot-avs-step-pill">${wizardStep + 1} / 4</span>
          </div>
          <div class="ot-avs-body">${stepBody}</div>
          <div class="ot-avs-wizard-footer">
            <div class="ot-avs-progress-bars">
              ${[0, 1, 2, 3].map(i => `<span class="ot-avs-progress-seg${i <= wizardStep ? " is-done" : ""}"></span>`).join("")}
            </div>
            <button type="button" class="ot-avs-primary-btn" data-wiz-next>
              ${wizardStep === 3 ? "Style Your Wardrobe" : "Continue"}
            </button>
          </div>
        </div>
      </div>
    `;

    hudRoot.querySelector("[data-avs-close]").onclick = () => {
      mode = "editor";
      setCam("full");
      renderHud();
    };
    hudRoot.querySelector("[data-wiz-back]").onclick = () => {
      if (wizardStep === 0) {
        mode = "intro";
        setCam("full");
      } else {
        wizardStep -= 1;
        setCam(wizardStep === 3 ? "full" : "headshot");
      }
      renderHud();
    };
    hudRoot.querySelector("[data-wiz-next]").onclick = () => {
      if (wizardStep < 3) {
        wizardStep += 1;
        setCam(wizardStep === 3 ? "full" : "headshot");
        renderHud();
      } else {
        draft.created = true;
        saveUserAvatarConfig({ ...draft });
        mode = "editor";
        mainTab = "fashion";
        fashionSub = "outfits";
        setCam("full");
        renderHud();
      }
    };
    bindStagePillEvents();
    bindCommonControls();
  };

  // ==========================================================================
  // TAB 1: FASHION (Icon Sub-Rail · Color/Deselect Strip · 3-Col Visual Tiles)
  // ==========================================================================
  const FASHION_SUBS = [
    { id: "outfits", label: "Outfits", icon: ICONS.outfits, cam: "full" },
    { id: "tops", label: "Tops & Dresses", icon: ICONS.tops, cam: "full" },
    { id: "bottoms", label: "Bottoms", icon: ICONS.bottoms, cam: "full" },
    { id: "shoes", label: "Shoes & Sandals", icon: ICONS.shoes, cam: "feet" },
    { id: "socks", label: "Socks", icon: ICONS.socks, cam: "feet" },
    { id: "headwear", label: "Hats", icon: ICONS.headwear, cam: "headshot" },
    { id: "eyewear", label: "Eyewear", icon: ICONS.eyewear, cam: "headshot" },
    { id: "bags", label: "Bags", icon: ICONS.bags, cam: "full" },
    { id: "extras", label: "Jewelry", icon: ICONS.extras, cam: "full" },
  ];

  const renderColorStrip = (colorKey, currentHex, deselectAttr = "") => `
    <div class="ot-avs-swatch-strip">
      ${deselectAttr ? `<button type="button" class="ot-avs-deselect-btn" ${deselectAttr}>${ICONS.deselect}<span>Deselect</span></button>` : ""}
      ${GARMENT_PALETTE.map(hex => `<button type="button" class="ot-avs-swatch${(currentHex || "").toLowerCase() === hex ? " is-selected" : ""}" style="background:${hex};" data-garment-color="${colorKey}:${hex}" aria-label="Color ${hex}"></button>`).join("")}
    </div>
  `;

  const renderFashionBody = () => {
    if (fashionSub === "outfits") {
      const needle = outfitSearch.trim().toLowerCase();
      const filtered = OUTFITS_120.filter(o => {
        if (capsuleFilter !== "all" && o.collection !== capsuleFilter) return false;
        if (needle && !`${o.name} ${o.collection} ${o.top} ${o.bottom}`.toLowerCase().includes(needle)) return false;
        return true;
      });
      return `
        <div class="ot-avs-chip-row">
          <button type="button" class="ot-avs-chip${capsuleFilter === "all" ? " is-active" : ""}" data-capsule-filter="all">All (120)</button>
          ${OUTFIT_COLLECTIONS.map(col => `<button type="button" class="ot-avs-chip${capsuleFilter === col.id ? " is-active" : ""}" data-capsule-filter="${col.id}">${escHtml(col.title)}</button>`).join("")}
        </div>
        <div class="ot-avs-search-wrap">
          ${ICONS.search}
          <input type="search" class="ot-avs-search-input" data-outfit-search placeholder="Search outfits, vests, denim, hoodies…" value="${escHtml(outfitSearch)}" />
        </div>
        <div class="ot-avs-grid-3">
          ${filtered.map(outfit => `<button type="button" class="ot-avs-tile${draft.outfitId === outfit.id ? " is-selected" : ""}" data-outfit-id="${outfit.id}">
            <span class="ot-avs-tile-art">${renderOutfitPreviewSvg(outfit)}</span>
            <span class="ot-avs-tile-label">${escHtml(outfit.name)}</span>
          </button>`).join("")}
        </div>
      `;
    }

    if (fashionSub === "tops") {
      return `
        ${renderColorStrip("topColor", draft.topColor)}
        <div class="ot-avs-grid-3">
          ${TOP_STYLES.map(t => `<button type="button" class="ot-avs-tile${draft.top === t.id ? " is-selected" : ""}" data-top="${t.id}">
            <span class="ot-avs-tile-art">${renderFashionItemPreviewSvg("tops", t.id, draft)}</span>
            <span class="ot-avs-tile-label">${escHtml(t.name)}</span>
          </button>`).join("")}
        </div>
      `;
    }

    if (fashionSub === "bottoms") {
      return `
        ${renderColorStrip("bottomColor", draft.bottomColor)}
        <div class="ot-avs-grid-3">
          ${BOTTOM_STYLES.map(b => `<button type="button" class="ot-avs-tile${draft.bottom === b.id ? " is-selected" : ""}" data-bottom="${b.id}">
            <span class="ot-avs-tile-art">${renderFashionItemPreviewSvg("bottoms", b.id, draft)}</span>
            <span class="ot-avs-tile-label">${escHtml(b.name)}</span>
          </button>`).join("")}
        </div>
      `;
    }

    if (fashionSub === "shoes") {
      return `
        ${renderColorStrip("shoeColor", draft.shoeColor)}
        <div class="ot-avs-grid-3">
          ${SHOE_STYLES.map(s => `<button type="button" class="ot-avs-tile${draft.shoes === s.id ? " is-selected" : ""}" data-shoes="${s.id}">
            <span class="ot-avs-tile-art">${renderFashionItemPreviewSvg("shoes", s.id, draft)}</span>
            <span class="ot-avs-tile-label">${escHtml(s.name)}</span>
          </button>`).join("")}
        </div>
      `;
    }

    if (fashionSub === "socks") {
      return `
        <div class="ot-avs-grid-3">
          ${SOCK_STYLES.map(sk => `<button type="button" class="ot-avs-tile${(draft.socks || "none") === sk.id ? " is-selected" : ""}" data-socks="${sk.id}">
            <span class="ot-avs-tile-art">${renderFashionItemPreviewSvg("socks", sk.id, draft)}</span>
            <span class="ot-avs-tile-label">${escHtml(sk.name)}</span>
          </button>`).join("")}
        </div>
      `;
    }

    if (fashionSub === "headwear") {
      return `
        <div class="ot-avs-grid-3">
          ${HEADWEAR_STYLES.map(h => `<button type="button" class="ot-avs-tile${draft.headwear === h.id ? " is-selected" : ""}" data-headwear="${h.id}">
            <span class="ot-avs-tile-art">${renderFashionItemPreviewSvg("headwear", h.id, draft)}</span>
            <span class="ot-avs-tile-label">${escHtml(h.name)}</span>
          </button>`).join("")}
        </div>
      `;
    }

    if (fashionSub === "eyewear") {
      return `
        <div class="ot-avs-grid-3">
          ${EYEWEAR_STYLES.map(e => `<button type="button" class="ot-avs-tile${draft.eyewear === e.id ? " is-selected" : ""}" data-eyewear="${e.id}">
            <span class="ot-avs-tile-art">${renderFashionItemPreviewSvg("eyewear", e.id, draft)}</span>
            <span class="ot-avs-tile-label">${escHtml(e.name)}</span>
          </button>`).join("")}
        </div>
      `;
    }

    if (fashionSub === "bags") {
      return `
        <div class="ot-avs-grid-3">
          ${BAG_STYLES.map(bg => `<button type="button" class="ot-avs-tile${(draft.bag || "none") === bg.id ? " is-selected" : ""}" data-bag="${bg.id}">
            <span class="ot-avs-tile-art">${renderFashionItemPreviewSvg("bags", bg.id, draft)}</span>
            <span class="ot-avs-tile-label">${escHtml(bg.name)}</span>
          </button>`).join("")}
        </div>
      `;
    }

    return `
      <div class="ot-avs-grid-3">
        ${ACCESSORY_STYLES.map(a => `<button type="button" class="ot-avs-tile${draft.accessory === a.id ? " is-selected" : ""}" data-accessory="${a.id}">
          <span class="ot-avs-tile-art">${renderFashionItemPreviewSvg("extras", a.id, draft)}</span>
          <span class="ot-avs-tile-label">${escHtml(a.name)}</span>
        </button>`).join("")}
      </div>
    `;
  };

  // ==========================================================================
  // TAB 2: CLOSET (Saved Looks · 3D Profile Portrait · Backdrops · Stickers)
  // ==========================================================================
  const renderClosetBody = () => {
    const savedFits = getSavedClosetOutfits();
    return `
      <div class="ot-avs-profile-apply-card">
        <div class="ot-avs-profile-apply-left">
          <div class="ot-avs-profile-apply-circle">${renderUserAvatarCircleHtml(draft, { withBackdrop: true })}</div>
          <div class="ot-avs-profile-apply-copy">
            <b>Use Avatar as Profile Photo</b>
            <span>Applies a crisp 512px sticker portrait straight to your profile</span>
          </div>
        </div>
        <button type="button" class="ot-avs-apply-btn" data-apply-profile-avatar>Apply</button>
      </div>

      <div class="ot-avs-section-head">
        <h3 class="ot-avs-section-title">Saved Looks (${savedFits.length})</h3>
        <button type="button" class="ot-avs-mini-action" data-save-closet-fit>+ Save current look</button>
      </div>
      ${savedFits.length ? `<div class="ot-avs-grid-3" style="margin-bottom:14px;">
        ${savedFits.map(fit => `<div class="ot-avs-saved-fit-card">
          <button type="button" class="ot-avs-tile" style="width:100%;" data-load-fit="${fit.id}">
            <span class="ot-avs-tile-art">${renderOutfitPreviewSvg(fit)}</span>
            <span class="ot-avs-tile-label">${escHtml(fit.name)}</span>
          </button>
          <button type="button" class="ot-avs-saved-fit-del" data-del-fit="${fit.id}" aria-label="Remove saved outfit">&times;</button>
        </div>`).join("")}
      </div>` : `<p class="ot-avs-muted-note">Save your favorite custom outfits here to swap styles with one tap.</p>`}

      <div class="ot-avs-section-head">
        <h3 class="ot-avs-section-title">Studio Backdrop</h3>
        <span class="ot-avs-section-count">${STUDIO_BACKDROPS.length} scenes</span>
      </div>
      <div class="ot-avs-stage-grid">
        ${STUDIO_BACKDROPS.map(b => `<button type="button" class="ot-avs-stage-card${draft.backdrop === b.id ? " is-selected" : ""}${b.isLight ? " is-light-card" : ""}" style="background:${b.css};" data-backdrop="${b.id}">${escHtml(b.name)}</button>`).join("")}
      </div>

      <div class="ot-avs-section-head">
        <h3 class="ot-avs-section-title">Personal Stickers (${AVATAR_STICKER_MOODS.length})</h3>
        <span class="ot-avs-section-count">Ready in Chat</span>
      </div>
      <div class="ot-avs-stickers-preview-grid">
        ${AVATAR_STICKER_MOODS.map(m => `<div class="ot-avs-stk-preview-tile">
          <span class="ot-stk-anim-${m.anim || "float"}">${renderAvatarSvg(draft, { mode: "sticker", moodId: m.id })}</span>
          <span>${escHtml(m.label)}</span>
        </div>`).join("")}
      </div>
    `;
  };

  // ==========================================================================
  // TAB 3: AVATAR (Skin · Hair · Beard · Eyes · Features · Face · Glam · Body)
  // ==========================================================================
  const AVATAR_SUBS = [
    { id: "skin", label: "Skin", icon: ICONS.skin, cam: "headshot" },
    { id: "hair", label: "Hair", icon: ICONS.hair, cam: "headshot" },
    { id: "beard", label: "Facial Hair", icon: ICONS.beard, cam: "headshot" },
    { id: "eyes", label: "Eyes & Brows", icon: ICONS.eyes, cam: "headshot" },
    { id: "features", label: "Nose & Mouth", icon: ICONS.features, cam: "headshot" },
    { id: "morphs", label: "Face Shape", icon: ICONS.morphs, cam: "headshot" },
    { id: "glam", label: "Glam", icon: ICONS.glam, cam: "headshot" },
    { id: "body", label: "Body", icon: ICONS.body, cam: "full" },
  ];

  const renderAvatarBody = () => {
    if (avatarSub === "skin") {
      return `
        <div class="ot-avs-section-head"><h3 class="ot-avs-section-title">Skin Tone</h3><span class="ot-avs-section-count">24 tones</span></div>
        ${renderSkinSwatchesHtml()}
        <div class="ot-avs-section-head"><h3 class="ot-avs-section-title">Details</h3></div>
        <div class="ot-avs-option-grid">
          <button type="button" class="ot-avs-option-btn${!draft.freckles ? " is-selected" : ""}" data-freckles="0">Clear Skin</button>
          <button type="button" class="ot-avs-option-btn${draft.freckles ? " is-selected" : ""}" data-freckles="1">Sun Freckles</button>
        </div>
      `;
    }
    if (avatarSub === "hair") return renderHairSectionHtml();
    if (avatarSub === "beard") {
      return `
        <div class="ot-avs-section-head"><h3 class="ot-avs-section-title">Facial Hair</h3><span class="ot-avs-section-count">${FACIAL_HAIR_STYLES.length} styles</span></div>
        <div class="ot-avs-option-grid">
          ${FACIAL_HAIR_STYLES.map(fh => `<button type="button" class="ot-avs-option-btn${draft.facialHair === fh.id ? " is-selected" : ""}" data-facial-hair="${fh.id}">${escHtml(fh.name)}</button>`).join("")}
        </div>
      `;
    }
    if (avatarSub === "eyes") {
      return `
        <div class="ot-avs-section-head"><h3 class="ot-avs-section-title">Eye Color</h3></div>
        <div class="ot-avs-swatch-strip">
          ${EYE_COLORS.map(ec => `<button type="button" class="ot-avs-swatch${draft.eyeColor === ec.hex ? " is-selected" : ""}" style="background:${ec.hex};" data-eye-color="${ec.hex}" title="${escHtml(ec.name)}" aria-label="${escHtml(ec.name)}"></button>`).join("")}
        </div>
        <div class="ot-avs-section-head"><h3 class="ot-avs-section-title">Eye Shape</h3></div>
        <div class="ot-avs-option-grid">
          ${EYE_STYLES.map(e => `<button type="button" class="ot-avs-option-btn${draft.eyeStyle === e.id ? " is-selected" : ""}" data-eye-style="${e.id}">${escHtml(e.name)}</button>`).join("")}
        </div>
        <div class="ot-avs-section-head"><h3 class="ot-avs-section-title">Eyebrows</h3></div>
        <div class="ot-avs-option-grid">
          ${EYEBROW_STYLES.map(b => `<button type="button" class="ot-avs-option-btn${draft.eyebrowStyle === b.id ? " is-selected" : ""}" data-brow-style="${b.id}">${escHtml(b.name)}</button>`).join("")}
        </div>
      `;
    }
    if (avatarSub === "features") {
      return `
        <div class="ot-avs-section-head"><h3 class="ot-avs-section-title">Nose</h3></div>
        <div class="ot-avs-option-grid">
          ${NOSE_STYLES.map(n => `<button type="button" class="ot-avs-option-btn${draft.noseStyle === n.id ? " is-selected" : ""}" data-nose-style="${n.id}">${escHtml(n.name)}</button>`).join("")}
        </div>
        <div class="ot-avs-section-head"><h3 class="ot-avs-section-title">Mouth &amp; Expression</h3></div>
        <div class="ot-avs-option-grid">
          ${MOUTH_STYLES.map(m => `<button type="button" class="ot-avs-option-btn${draft.mouthStyle === m.id ? " is-selected" : ""}" data-mouth-style="${m.id}">${escHtml(m.name)}</button>`).join("")}
        </div>
      `;
    }
    if (avatarSub === "morphs") return renderFaceShapeAndSlidersHtml();
    if (avatarSub === "glam") {
      return `
        <div class="ot-avs-section-head"><h3 class="ot-avs-section-title">Lip Shade</h3></div>
        <div class="ot-avs-option-grid">
          ${MAKEUP_LIPS.map(lip => `<button type="button" class="ot-avs-option-btn${draft.lipMakeup === lip.id ? " is-selected" : ""}" data-lip-makeup="${lip.id}">
            ${lip.hex && lip.hex !== "gloss" ? `<span class="ot-avs-lip-dot" style="background:${lip.hex};"></span>` : ""}
            <span>${escHtml(lip.name)}</span>
          </button>`).join("")}
        </div>
        <div class="ot-avs-section-head"><h3 class="ot-avs-section-title">Eye Glam</h3></div>
        <div class="ot-avs-option-grid">
          ${MAKEUP_EYES.map(em => `<button type="button" class="ot-avs-option-btn${draft.eyeMakeup === em.id ? " is-selected" : ""}" data-eye-makeup="${em.id}">${escHtml(em.name)}</button>`).join("")}
        </div>
        <div class="ot-avs-sliders">
          <div class="ot-avs-slider-row">
            <div class="ot-avs-slider-meta"><span>Blush warmth</span><span data-slider-val="blush">${Math.round(draft.blush)}</span></div>
            <input class="ot-avs-slider" type="range" min="0" max="100" value="${Math.round(draft.blush)}" data-slider="blush" aria-label="Blush warmth" />
          </div>
        </div>
      `;
    }
    return renderBodySectionHtml();
  };

  // ==========================================================================
  // FULL EDITOR HUD (Bright Topbar + Floating Stage Pills + White 3-Tab Drawer)
  // ==========================================================================
  const renderEditorHud = () => {
    let iconRailHtml = "";
    let bodyHtml = "";

    if (mainTab === "fashion") {
      iconRailHtml = `<div class="ot-avs-icon-rail" role="tablist" aria-label="Fashion categories">
        ${FASHION_SUBS.map(sub => `<button type="button" role="tab" class="ot-avs-icon-tab${fashionSub === sub.id ? " is-active" : ""}" aria-selected="${fashionSub === sub.id}" data-fashion-sub="${sub.id}" title="${escHtml(sub.label)}" aria-label="${escHtml(sub.label)}">
          ${sub.icon}
          <span class="ot-avs-icon-dot" aria-hidden="true"></span>
        </button>`).join("")}
      </div>`;
      bodyHtml = renderFashionBody();
    } else if (mainTab === "closet") {
      bodyHtml = renderClosetBody();
    } else {
      iconRailHtml = `<div class="ot-avs-icon-rail" role="tablist" aria-label="Avatar features">
        ${AVATAR_SUBS.map(sub => `<button type="button" role="tab" class="ot-avs-icon-tab${avatarSub === sub.id ? " is-active" : ""}" aria-selected="${avatarSub === sub.id}" data-avatar-sub="${sub.id}" title="${escHtml(sub.label)}" aria-label="${escHtml(sub.label)}">
          ${sub.icon}
          <span class="ot-avs-icon-dot" aria-hidden="true"></span>
        </button>`).join("")}
      </div>`;
      bodyHtml = renderAvatarBody();
    }

    hudRoot.innerHTML = `
      <div class="ot-avs-topbar">
        <button type="button" class="ot-avs-close-btn" data-avs-close aria-label="Close Studio">${ICONS.close}</button>
        <button type="button" class="ot-avs-save-pill" data-avs-save>Save</button>
      </div>

      ${renderStagePillsHtml()}

      <div class="ot-avs-drawer-wrap">
        <div class="ot-avs-drawer">
          <div class="ot-avs-main-tabs" role="tablist" aria-label="Studio sections">
            ${[
              ["fashion", "Fashion"],
              ["closet", "Closet"],
              ["avatar", "Avatar"],
            ].map(([id, label]) => `<button type="button" role="tab" class="ot-avs-main-tab${mainTab === id ? " is-active" : ""}" aria-selected="${mainTab === id}" data-main-tab="${id}">${label}</button>`).join("")}
          </div>
          ${iconRailHtml}
          <div class="ot-avs-body">${bodyHtml}</div>
        </div>
      </div>
    `;

    hudRoot.querySelector("[data-avs-close]").onclick = close;
    hudRoot.querySelector("[data-avs-save]").onclick = () => commitSave({ applyToProfile: false });

    hudRoot.querySelectorAll("[data-main-tab]").forEach(btn => {
      btn.onclick = () => {
        mainTab = btn.dataset.mainTab;
        if (mainTab === "fashion") {
          const meta = FASHION_SUBS.find(s => s.id === fashionSub);
          setCam(meta?.cam || "full");
        } else if (mainTab === "avatar") {
          const meta = AVATAR_SUBS.find(s => s.id === avatarSub);
          setCam(meta?.cam || "headshot");
        } else {
          setCam("full");
        }
        renderHud();
      };
    });

    hudRoot.querySelectorAll("[data-fashion-sub]").forEach(btn => {
      btn.onclick = () => {
        fashionSub = btn.dataset.fashionSub;
        const meta = FASHION_SUBS.find(s => s.id === fashionSub);
        setCam(meta?.cam || "full");
        renderHud();
      };
    });

    hudRoot.querySelectorAll("[data-avatar-sub]").forEach(btn => {
      btn.onclick = () => {
        avatarSub = btn.dataset.avatarSub;
        const meta = AVATAR_SUBS.find(s => s.id === avatarSub);
        setCam(meta?.cam || "headshot");
        renderHud();
      };
    });

    bindStagePillEvents();
    bindCommonControls();
  };

  // ==========================================================================
  // SHARED CONTROL EVENT BINDING
  // ==========================================================================
  const bindCommonControls = () => {
    hudRoot.querySelectorAll("[data-skin]").forEach(btn => {
      btn.onclick = () => updateDraft({ skinTone: btn.dataset.skin });
    });
    hudRoot.querySelectorAll("[data-hair-color]").forEach(btn => {
      btn.onclick = () => updateDraft({ hairColor: btn.dataset.hairColor });
    });
    const customHair = hudRoot.querySelector("[data-hair-color-custom]");
    if (customHair) {
      customHair.oninput = e => updateDraft({ hairColor: e.target.value }, { record: false, rerenderHud: false });
      customHair.onchange = e => updateDraft({ hairColor: e.target.value });
    }
    hudRoot.querySelectorAll("[data-hair-texture]").forEach(btn => {
      btn.onclick = () => updateDraft({ hairTexture: btn.dataset.hairTexture });
    });
    hudRoot.querySelectorAll("[data-hair-filter]").forEach(btn => {
      btn.onclick = () => {
        hairFilter = btn.dataset.hairFilter;
        renderHud();
      };
    });
    hudRoot.querySelectorAll("[data-hairstyle]").forEach(btn => {
      btn.onclick = () => updateDraft({ hairstyle: btn.dataset.hairstyle });
    });
    hudRoot.querySelectorAll("[data-facial-hair]").forEach(btn => {
      btn.onclick = () => updateDraft({ facialHair: btn.dataset.facialHair });
    });
    hudRoot.querySelectorAll("[data-face-shape]").forEach(btn => {
      btn.onclick = () => {
        const s = FACE_SHAPES.find(f => f.id === btn.dataset.faceShape);
        if (s) {
          updateDraft({
            faceShape: s.id,
            faceWidth: s.faceWidth,
            cheekFullness: s.cheekFullness,
            jawSize: s.jawSize,
            chinSize: s.chinSize,
          });
        }
      };
    });
    hudRoot.querySelectorAll("[data-body-group]").forEach(btn => {
      btn.onclick = () => {
        bodyGroupFilter = btn.dataset.bodyGroup;
        renderHud();
      };
    });
    hudRoot.querySelectorAll("[data-body-preset]").forEach(btn => {
      btn.onclick = () => {
        const p = BODY_PRESETS.find(b => b.id === btn.dataset.bodyPreset);
        if (p) {
          updateDraft({
            bodyPreset: p.id,
            build: p.build,
            muscles: p.muscles,
            bust: p.bust,
            hips: p.hips,
          });
        }
      };
    });
    hudRoot.querySelectorAll("[data-slider]").forEach(input => {
      const key = input.dataset.slider;
      input.oninput = e => {
        const val = Number(e.target.value);
        const valEl = hudRoot.querySelector(`[data-slider-val="${key}"]`);
        if (valEl) valEl.textContent = String(Math.round(val));
        draft = { ...draft, [key]: val };
        syncStage();
      };
      input.onchange = e => {
        pushHistory();
        draft = { ...draft, [key]: Number(e.target.value) };
        syncStage();
      };
    });

    // Fashion & Wardrobe Controls
    hudRoot.querySelectorAll("[data-capsule-filter]").forEach(btn => {
      btn.onclick = () => {
        capsuleFilter = btn.dataset.capsuleFilter;
        renderHud();
      };
    });
    const searchInput = hudRoot.querySelector("[data-outfit-search]");
    if (searchInput) {
      searchInput.oninput = e => {
        outfitSearch = e.target.value;
        const pos = e.target.selectionStart || outfitSearch.length;
        renderHud();
        const nextInput = hudRoot.querySelector("[data-outfit-search]");
        if (nextInput) {
          nextInput.focus();
          nextInput.setSelectionRange(pos, pos);
        }
      };
    }
    hudRoot.querySelectorAll("[data-outfit-id]").forEach(btn => {
      btn.onclick = () => {
        const fit = OUTFITS_120.find(o => o.id === btn.dataset.outfitId);
        if (fit) applyOutfit(fit);
      };
    });
    hudRoot.querySelectorAll("[data-garment-color]").forEach(btn => {
      btn.onclick = () => {
        const [field, hex] = btn.dataset.garmentColor.split(":");
        updateDraft({ [field]: hex, outfitId: "" });
      };
    });
    hudRoot.querySelectorAll("[data-top]").forEach(btn => {
      btn.onclick = () => updateDraft({ top: btn.dataset.top, outfitId: "" });
    });
    hudRoot.querySelectorAll("[data-bottom]").forEach(btn => {
      btn.onclick = () => updateDraft({ bottom: btn.dataset.bottom, outfitId: "" });
    });
    hudRoot.querySelectorAll("[data-shoes]").forEach(btn => {
      btn.onclick = () => updateDraft({ shoes: btn.dataset.shoes, outfitId: "" });
    });
    hudRoot.querySelectorAll("[data-socks]").forEach(btn => {
      btn.onclick = () => updateDraft({ socks: btn.dataset.socks });
    });
    hudRoot.querySelectorAll("[data-bag]").forEach(btn => {
      btn.onclick = () => updateDraft({ bag: btn.dataset.bag });
    });
    hudRoot.querySelectorAll("[data-headwear]").forEach(btn => {
      btn.onclick = () => updateDraft({ headwear: btn.dataset.headwear });
    });
    hudRoot.querySelectorAll("[data-eyewear]").forEach(btn => {
      btn.onclick = () => updateDraft({ eyewear: btn.dataset.eyewear });
    });
    hudRoot.querySelectorAll("[data-accessory]").forEach(btn => {
      btn.onclick = () => updateDraft({ accessory: btn.dataset.accessory });
    });

    // Face Features & Glam
    hudRoot.querySelectorAll("[data-eye-color]").forEach(btn => {
      btn.onclick = () => updateDraft({ eyeColor: btn.dataset.eyeColor });
    });
    hudRoot.querySelectorAll("[data-eye-style]").forEach(btn => {
      btn.onclick = () => updateDraft({ eyeStyle: btn.dataset.eyeStyle });
    });
    hudRoot.querySelectorAll("[data-brow-style]").forEach(btn => {
      btn.onclick = () => updateDraft({ eyebrowStyle: btn.dataset.browStyle });
    });
    hudRoot.querySelectorAll("[data-nose-style]").forEach(btn => {
      btn.onclick = () => updateDraft({ noseStyle: btn.dataset.noseStyle });
    });
    hudRoot.querySelectorAll("[data-mouth-style]").forEach(btn => {
      btn.onclick = () => updateDraft({ mouthStyle: btn.dataset.mouthStyle });
    });
    hudRoot.querySelectorAll("[data-lip-makeup]").forEach(btn => {
      btn.onclick = () => updateDraft({ lipMakeup: btn.dataset.lipMakeup });
    });
    hudRoot.querySelectorAll("[data-eye-makeup]").forEach(btn => {
      btn.onclick = () => updateDraft({ eyeMakeup: btn.dataset.eyeMakeup });
    });
    hudRoot.querySelectorAll("[data-freckles]").forEach(btn => {
      btn.onclick = () => updateDraft({ freckles: btn.dataset.freckles === "1" });
    });

    // Closet & Backdrops
    hudRoot.querySelectorAll("[data-backdrop]").forEach(btn => {
      btn.onclick = () => updateDraft({ backdrop: btn.dataset.backdrop });
    });
    hudRoot.querySelector("[data-apply-profile-avatar]")?.addEventListener("click", () => {
      commitSave({ applyToProfile: true });
    });
    hudRoot.querySelector("[data-save-closet-fit]")?.addEventListener("click", () => {
      const label = TOP_STYLES.find(t => t.id === draft.top)?.name || "Custom Fit";
      saveClosetOutfit(label, draft);
      renderHud();
    });
    hudRoot.querySelectorAll("[data-load-fit]").forEach(btn => {
      btn.onclick = () => {
        const fit = getSavedClosetOutfits().find(f => f.id === btn.dataset.loadFit);
        if (fit) applyOutfit(fit);
      };
    });
    hudRoot.querySelectorAll("[data-del-fit]").forEach(btn => {
      btn.onclick = e => {
        e.stopPropagation();
        deleteClosetOutfit(btn.dataset.delFit);
        renderHud();
      };
    });
  };

  const renderHud = () => {
    if (mode === "intro") renderIntroHud();
    else if (mode === "wizard") renderWizardHud();
    else renderEditorHud();
  };

  syncStage();
  renderHud();
  return { close };
}
