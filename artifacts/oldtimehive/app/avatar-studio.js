// ============================================================================
// Oldtime 3D Creative Studio — Original Reorganized 360° Studio Architecture
// Left Floating Lighting Dial · Right Floating Camera Rail · Persistent WebGL
// 4-Station Bottom Studio Deck (Wardrobe · Grooming · Sculpt · Stage)
// 4 Merged Signature Capsules (120 Outfits) · 31 Men & Women Cuts · 3D Portrait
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
} from "./avatar-renderer.js";

import { mountAvatar3DStage } from "./avatar-3d-stage.js";

const AVATAR_STORE_KEY = "oldtime_avatar_studio_v1";
const AVATAR_CLOSET_KEY = "oldtime_avatar_closet_v1";

const GARMENT_PALETTE = [
  "#18181f", "#334155", "#64748b", "#f8fafc", "#e7e2d5", "#a8a29e",
  "#6d28d9", "#4f46e5", "#2563eb", "#06b6d4", "#0f766e", "#15803d",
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
  const dataUrl = avatarSvgToDataUrl(cfg, { mode: "avatar-circle", withBackdrop: true });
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
// Crisp Inline Vector Icons
// ============================================================================
const ICONS = {
  close: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12"/></svg>`,
  back: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>`,
  undo: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 14L4 9l5-5"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/></svg>`,
  dice: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8.5" cy="8.5" r="1.2" fill="currentColor" stroke="none"/><circle cx="15.5" cy="8.5" r="1.2" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none"/><circle cx="8.5" cy="15.5" r="1.2" fill="currentColor" stroke="none"/><circle cx="15.5" cy="15.5" r="1.2" fill="currentColor" stroke="none"/></svg>`,
  orbit: `<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="12" rx="9" ry="4.5"/><path d="M16 15.5l2.5 1-1.2 2.4"/></svg>`,
  search: `<svg class="ot-avs-search-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7.5"/><path d="M20 20l-3.8-3.8"/></svg>`,
  wardrobe: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4a2 2 0 1 1 2 2c0 1-2 1.5-2 3"/><path d="M4 17l8-6 8 6v2H4z"/></svg>`,
  grooming: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="6" r="2.5"/><circle cx="6" cy="18" r="2.5"/><path d="M20 4L8.2 15.8"/><path d="M14.5 14.5L20 20"/><path d="M8.2 8.2L12 12"/></svg>`,
  sculpt: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="9" r="5"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/></svg>`,
  stage: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1"/></svg>`,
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

  let mode = initialMode === "auto"
    ? (existing.created ? "editor" : "intro")
    : initialMode;

  let wizardStep = 0;
  let cameraPreset = mode === "wizard" ? "headshot" : "full";
  let previewMoodIdx = -1;
  let dockCollapsed = false;

  // Reorganized 4-Station Studio State
  let station = "wardrobe"; // wardrobe | grooming | sculpt | stage
  let wardrobeMode = "sets"; // sets | tops | bottoms | shoes | headwear | eyewear | extras
  let capsuleFilter = "all"; // all | urban-pulse | heritage-craft | after-hours | arena-stage
  let outfitSearch = "";
  let hairFilter = "all"; // all | masc | fem | short | braids | medium-long
  let sculptSub = "skin"; // skin | morphs | eyes | features | glam | body
  let bodyGroupFilter = "all";

  // Build stable DOM shell ONCE: persistent 3D Studio Stage + Restored Avatar Layer + HUD
  const overlay = document.createElement("div");
  overlay.className = "ot-avs-overlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", "Oldtime Avatar Studio");
  overlay.innerHTML = `<div class="ot-avs-shell">
    <div class="ot-avs-canvas-mount" aria-label="Interactive 3D studio stage — drag to turn the stage around"></div>
    <div class="ot-avs-avatar-stage" aria-live="polite">
      <div class="ot-avs-avatar-figure"></div>
    </div>
    <div class="ot-avs-hud"></div>
  </div>`;
  document.body.appendChild(overlay);

  const canvasMount = overlay.querySelector(".ot-avs-canvas-mount");
  const avatarStageEl = overlay.querySelector(".ot-avs-avatar-stage");
  const avatarFigureEl = overlay.querySelector(".ot-avs-avatar-figure");
  const hudRoot = overlay.querySelector(".ot-avs-hud");

  // Mount persistent 3D Shazam-inspired Studio Environment ONLY (keeps restored previous avatar model!)
  const stage3D = mountAvatar3DStage(canvasMount, draft, {
    cameraMode: cameraPreset,
    moodId: "",
    interactive: true,
    stageOnly: true,
  });

  const syncAvatarAndStage = () => {
    const moodId = previewMoodIdx >= 0 ? AVATAR_STICKER_MOODS[previewMoodIdx]?.id || "" : "";
    const isHeadshot = cameraPreset === "headshot";
    stage3D.updateConfig(draft, moodId);
    avatarStageEl.className = [
      "ot-avs-avatar-stage",
      isHeadshot ? "is-headshot" : "is-full",
      mode === "intro" ? "is-welcome" : "",
      dockCollapsed && mode === "editor" ? "is-zen" : "",
      `is-angle-${cameraPreset}`,
    ].filter(Boolean).join(" ");
    avatarFigureEl.innerHTML = renderAvatarSvg(draft, {
      mode: isHeadshot ? "headshot" : "full",
      moodId,
      withBackdrop: false,
    });
  };

  const sync3D = syncAvatarAndStage;

  const setCam = preset => {
    cameraPreset = preset;
    stage3D.setCameraPreset(preset);
    syncAvatarAndStage();
  };

  const pushHistory = () => {
    history.push({ ...draft });
    if (history.length > 30) history.shift();
  };

  const updateDraft = (patch, { record = true, rerenderHud = true } = {}) => {
    if (record) pushHistory();
    draft = { ...draft, ...patch };
    sync3D();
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
      headwear: outfit.headwear || "none",
      eyewear: outfit.eyewear || "none",
      accessory: outfit.accessory || "none",
      pattern: outfit.pattern || "none",
    });
  };

  const close = () => {
    document.removeEventListener("keydown", onKey);
    stage3D.dispose();
    overlay.remove();
  };

  const onKey = e => {
    if (e.key === "Escape") {
      e.preventDefault();
      close();
    } else if ((e.key === "h" || e.key === "H") && mode === "editor" && document.activeElement?.tagName !== "INPUT") {
      dockCollapsed = !dockCollapsed;
      renderHud();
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
  // SHARED FLOATING SIDE RAILS (Left: Stage Atmosphere · Right: Camera & Spin)
  // ==========================================================================
  const renderSideRailsHtml = ({ showZenToggle = true } = {}) => {
    const moodObj = previewMoodIdx >= 0 ? AVATAR_STICKER_MOODS[previewMoodIdx] : null;
    return `
      <div class="ot-avs-stage-rails">
        <div class="ot-avs-side-pod" role="group" aria-label="Studio lighting rigs">
          <span class="ot-avs-pod-label">Light</span>
          ${STUDIO_BACKDROPS.map(b => `<button type="button" class="ot-avs-light-orb${draft.backdrop === b.id ? " is-active" : ""}" style="background:${b.css};" data-backdrop="${b.id}" title="${escHtml(b.name)}" aria-label="${escHtml(b.name)}"></button>`).join("")}
        </div>

        <div class="ot-avs-side-pod" role="group" aria-label="360 camera angles">
          <span class="ot-avs-pod-label">Cam</span>
          ${[
            ["full", "Full"],
            ["headshot", "Face"],
            ["threeQuarter", "3/4"],
            ["side", "Side"],
            ["back", "Back"],
          ].map(([id, label]) => `<button type="button" class="ot-avs-cam-btn${cameraPreset === id ? " is-active" : ""}" data-cam-preset="${id}">${label}</button>`).join("")}
          <span class="ot-avs-pod-divider" aria-hidden="true"></span>
          <button type="button" class="ot-avs-cam-btn" data-spin-stage title="Turn stage 90°">↻ 90°</button>
          <button type="button" class="ot-avs-cam-btn${moodObj ? " is-active" : ""}" data-avs-cycle-mood title="Cycle 3D pose">${moodObj ? "Mood" : "Pose"}</button>
          ${showZenToggle ? `<button type="button" class="ot-avs-cam-btn${dockCollapsed ? " is-active" : ""}" data-avs-collapse title="Hide or show studio deck (H)">${dockCollapsed ? "Show" : "Hide"}</button>` : ""}
        </div>
      </div>
    `;
  };

  const bindSideRailEvents = () => {
    hudRoot.querySelectorAll("[data-backdrop]").forEach(btn => {
      btn.onclick = () => updateDraft({ backdrop: btn.dataset.backdrop });
    });
    hudRoot.querySelectorAll("[data-cam-preset]").forEach(btn => {
      btn.onclick = () => {
        setCam(btn.dataset.camPreset);
        renderHud();
      };
    });
    hudRoot.querySelector("[data-spin-stage]")?.addEventListener("click", () => {
      stage3D.spinBy(Math.PI * 0.5);
    });
    hudRoot.querySelector("[data-avs-cycle-mood]")?.addEventListener("click", () => {
      previewMoodIdx = previewMoodIdx + 1 >= AVATAR_STICKER_MOODS.length ? -1 : previewMoodIdx + 1;
      sync3D();
      renderHud();
    });
    hudRoot.querySelector("[data-avs-collapse]")?.addEventListener("click", () => {
      dockCollapsed = !dockCollapsed;
      renderHud();
    });
  };

  // ==========================================================================
  // SHARED CONTROL SECTION BUILDERS
  // ==========================================================================
  const renderSkinSwatchesHtml = () => `<div class="ot-avs-swatches">
    ${SKIN_TONES.map(tone => `<button type="button" class="ot-avs-swatch${draft.skinTone === tone.id ? " is-selected" : ""}" style="background: radial-gradient(circle at 32% 28%, ${tone.hi}, ${tone.base} 62%, ${tone.shadow});" data-skin="${tone.id}" title="${escHtml(tone.name)}" aria-label="${escHtml(tone.name)}"></button>`).join("")}
  </div>`;

  const renderGroomingBody = () => {
    const hairFilterTabs = [
      ["all", `All (${HAIRSTYLES.length})`],
      ["masc", "Men's Cuts"],
      ["fem", "Women's"],
      ["short", "Fades & Short"],
      ["braids", "Braids & Locs"],
      ["medium-long", "Medium & Long"],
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
      <div class="ot-avs-section-head">
        <h3 class="ot-avs-section-title">Hair color</h3>
        <span class="ot-avs-section-count">20 tones + custom</span>
      </div>
      <div class="ot-avs-swatches is-compact">
        <label class="ot-avs-color-wheel" title="Custom hair color">
          <input type="color" value="${escHtml(draft.hairColor)}" data-hair-color-custom aria-label="Custom hair color" />
        </label>
        ${HAIR_COLORS.map(c => `<button type="button" class="ot-avs-swatch${draft.hairColor.toLowerCase() === c.hex.toLowerCase() ? " is-selected" : ""}" style="background:${c.hex};" data-hair-color="${c.hex}" title="${escHtml(c.name)}" aria-label="${escHtml(c.name)}"></button>`).join("")}
      </div>

      <div class="ot-avs-section-head">
        <h3 class="ot-avs-section-title">Hair texture</h3>
        <span class="ot-avs-section-count">${escHtml(HAIR_TEXTURES.find(t => t.id === draft.hairTexture)?.label || "")}</span>
      </div>
      <div class="ot-avs-subtabs" style="padding: 0 0 10px;">
        ${HAIR_TEXTURES.map(t => `<button type="button" class="ot-avs-subtab${draft.hairTexture === t.id ? " is-active" : ""}" data-hair-texture="${t.id}">${escHtml(t.label)}</button>`).join("")}
      </div>

      <div class="ot-avs-section-head">
        <h3 class="ot-avs-section-title">3D Hairstyles</h3>
        <span class="ot-avs-section-count">${filtered.length} cuts</span>
      </div>
      <div class="ot-avs-subtabs" style="padding: 0 0 10px;">
        ${hairFilterTabs.map(([id, label]) => `<button type="button" class="ot-avs-subtab${hairFilter === id ? " is-active" : ""}" data-hair-filter="${id}">${escHtml(label)}</button>`).join("")}
      </div>
      <div class="ot-avs-grid-3">
        ${filtered.map(h => `<button type="button" class="ot-avs-card${draft.hairstyle === h.id ? " is-selected" : ""}" data-hairstyle="${h.id}">
          <span class="ot-avs-card-thumb is-square">${renderHairPreviewSvg(h.id, draft.hairColor, draft.hairTexture)}</span>
          <span class="ot-avs-card-label">${escHtml(h.name)}</span>
        </button>`).join("")}
      </div>

      <div class="ot-avs-section-head">
        <h3 class="ot-avs-section-title">Facial hair</h3>
        <span class="ot-avs-section-count">${FACIAL_HAIR_STYLES.length} styles</span>
      </div>
      <div class="ot-avs-option-grid">
        ${FACIAL_HAIR_STYLES.map(fh => `<button type="button" class="ot-avs-option-btn${draft.facialHair === fh.id ? " is-selected" : ""}" data-facial-hair="${fh.id}">${escHtml(fh.name)}</button>`).join("")}
      </div>
    `;
  };

  const renderFaceShapeAndSlidersHtml = () => `
    <div class="ot-avs-grid-3">
      ${FACE_SHAPES.map(shape => `<button type="button" class="ot-avs-card${draft.faceShape === shape.id ? " is-selected" : ""}" data-face-shape="${shape.id}">
        <span class="ot-avs-card-thumb is-square">${renderFacePreviewSvg(shape)}</span>
        <span class="ot-avs-card-label">${escHtml(shape.name)}</span>
      </button>`).join("")}
    </div>
    <div class="ot-avs-sliders">
      ${[
        ["faceWidth", "Face width"],
        ["cheekFullness", "Cheek fullness"],
        ["jawSize", "Jaw size"],
        ["chinSize", "Chin size"],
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
      <div class="ot-avs-subtabs" style="padding: 0 0 10px;">
        ${[["all", "All"], ["fem", "Feminine"], ["masc", "Masculine"]].map(([id, label]) => `<button type="button" class="ot-avs-subtab${bodyGroupFilter === id ? " is-active" : ""}" data-body-group="${id}">${label}</button>`).join("")}
      </div>
      <div class="ot-avs-grid-4">
        ${filtered.map(preset => `<button type="button" class="ot-avs-card${draft.bodyPreset === preset.id ? " is-selected" : ""}" data-body-preset="${preset.id}">
          <span class="ot-avs-card-thumb">${renderBodyPreviewSvg(preset)}</span>
          <span class="ot-avs-card-label">${escHtml(preset.name)}</span>
        </button>`).join("")}
      </div>
      <div class="ot-avs-sliders">
        ${[
          ["build", "Build"],
          ["muscles", "Muscles"],
          ["bust", "Chest / Bust"],
          ["hips", "Hips & silhouette"],
        ].map(([key, label]) => `<div class="ot-avs-slider-row">
          <div class="ot-avs-slider-meta"><span>${label}</span><span data-slider-val="${key}">${Math.round(draft[key])}</span></div>
          <input class="ot-avs-slider" type="range" min="0" max="100" value="${Math.round(draft[key])}" data-slider="${key}" aria-label="${label}" />
        </div>`).join("")}
      </div>
    `;
  };

  // ==========================================================================
  // 1) SINGLE-SCREEN STUDIO WELCOME · 2) 4-STEP QUICK BUILD · 3) FULL 3D STUDIO
  // ==========================================================================
  const renderIntroHud = () => {
    hudRoot.innerHTML = `
      <div class="ot-avs-topbar">
        <div class="ot-avs-top-left">
          <button type="button" class="ot-avs-circle-btn" data-avs-close aria-label="Close Studio">${ICONS.close}</button>
          <span class="ot-avs-brand-crest">${ICONS.orbit}<span>OldTime 3D Studio</span></span>
        </div>
        <div class="ot-avs-top-right">
          <button type="button" class="ot-avs-circle-btn" data-avs-random title="Remix 3D look" aria-label="Remix 3D look">${ICONS.dice}</button>
        </div>
      </div>

      ${renderSideRailsHtml({ showZenToggle: false })}

      <div class="ot-avs-welcome-card">
        <h2 class="ot-avs-welcome-title">Build your OldTime 3D Look</h2>
        <p class="ot-avs-welcome-sub">Drag anywhere above to spin the 360° studio stage, swap live lighting rigs on the left, or inspect angles on the right.</p>
        <div class="ot-avs-welcome-stats">
          <span class="ot-avs-welcome-stat">31 Men & Women Cuts</span>
          <span class="ot-avs-welcome-stat">4 Signature Capsules · 120 Fits</span>
          <span class="ot-avs-welcome-stat">3D Portrait & 12 Stickers</span>
        </div>
        <div class="ot-avs-welcome-actions">
          <button type="button" class="ot-avs-primary-btn" data-intro-start>Quick Build (4 Steps)</button>
          <button type="button" class="ot-avs-ghost-btn" style="min-height:44px;border-radius:14px;" data-intro-skip>Open Full Studio</button>
        </div>
      </div>
    `;

    hudRoot.querySelector("[data-avs-close]").onclick = close;
    hudRoot.querySelector("[data-avs-random]").onclick = () => {
      pushHistory();
      draft = randomizeConfig(draft);
      sync3D();
    };
    hudRoot.querySelector("[data-intro-start]").onclick = () => {
      mode = "wizard";
      wizardStep = 0;
      setCam("headshot");
      renderHud();
    };
    hudRoot.querySelector("[data-intro-skip]").onclick = () => {
      mode = "editor";
      setCam("full");
      renderHud();
    };
    bindSideRailEvents();
  };

  const WIZARD_STEPS = [
    { title: "1. Skin Tone", sub: "24 realistic and expressive PBR studio skin tones." },
    { title: "2. Haircut, Texture & Beard", sub: "31 sculpted 3D cuts — drag above to check every side." },
    { title: "3. Facial Proportions", sub: "Pick a base structure and fine-tune live 3D morphs." },
    { title: "4. Physique & Silhouette", sub: "Choose a balanced frame or dial in build & muscle." },
  ];

  const renderWizardHud = () => {
    const meta = WIZARD_STEPS[wizardStep];
    let stepBody = "";
    if (wizardStep === 0) stepBody = renderSkinSwatchesHtml();
    else if (wizardStep === 1) stepBody = renderGroomingBody();
    else if (wizardStep === 2) stepBody = renderFaceShapeAndSlidersHtml();
    else stepBody = renderBodySectionHtml();

    hudRoot.innerHTML = `
      <div class="ot-avs-topbar">
        <div class="ot-avs-top-left">
          <button type="button" class="ot-avs-circle-btn" data-wiz-back aria-label="Back">${ICONS.back}</button>
          <span class="ot-avs-brand-crest">${ICONS.orbit}<span>Quick Build ${wizardStep + 1}/4</span></span>
        </div>
        <div class="ot-avs-top-right">
          <button type="button" class="ot-avs-circle-btn" data-avs-random title="Remix" aria-label="Remix">${ICONS.dice}</button>
          <button type="button" class="ot-avs-circle-btn" data-avs-close aria-label="Close">${ICONS.close}</button>
        </div>
      </div>

      ${renderSideRailsHtml({ showZenToggle: false })}

      <div class="ot-avs-dock-wrap">
        <div class="ot-avs-dock">
          <div class="ot-avs-wizard-head">
            <h2 class="ot-avs-wizard-title">${escHtml(meta.title)}</h2>
            <p class="ot-avs-wizard-sub">${escHtml(meta.sub)}</p>
          </div>
          <div class="ot-avs-body">${stepBody}</div>
          <div class="ot-avs-wizard-footer">
            <div class="ot-avs-progress-bars" aria-label="Step ${wizardStep + 1} of 4">
              ${[0, 1, 2, 3].map(i => `<span class="ot-avs-progress-seg${i <= wizardStep ? " is-done" : ""}"></span>`).join("")}
            </div>
            <div class="ot-avs-wizard-btns">
              <button type="button" class="ot-avs-primary-btn" data-wiz-next>
                ${wizardStep === 3 ? "Enter Full 3D Studio" : "Continue"}
              </button>
            </div>
          </div>
        </div>
      </div>
    `;

    hudRoot.querySelector("[data-avs-close]").onclick = close;
    hudRoot.querySelector("[data-avs-random]").onclick = () => {
      pushHistory();
      draft = randomizeConfig(draft);
      sync3D();
      renderHud();
    };
    hudRoot.querySelector("[data-wiz-back]").onclick = () => {
      if (wizardStep === 0) {
        mode = "intro";
        setCam("threeQuarter");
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
        saveUserAvatarConfig({ ...draft, snapshotDataUrl: "" });
        mode = "editor";
        station = "wardrobe";
        setCam("full");
        renderHud();
      }
    };
    bindSideRailEvents();
    bindCommonControls();
  };

  // ==========================================================================
  // 4-STATION FULL STUDIO CONTENT BUILDERS
  // ==========================================================================
  const renderWardrobeStationBody = () => {
    if (wardrobeMode === "sets") {
      const needle = outfitSearch.trim().toLowerCase();
      const activeCapsule = OUTFIT_COLLECTIONS.find(c => c.id === capsuleFilter);
      const filtered = OUTFITS_120.filter(o => {
        if (capsuleFilter !== "all" && o.collection !== capsuleFilter) return false;
        if (needle && !`${o.name} ${o.collection} ${o.top} ${o.bottom}`.toLowerCase().includes(needle)) return false;
        return true;
      });
      return `
        <div class="ot-avs-capsule-strip" role="tablist" aria-label="Signature wardrobe capsules">
          <button type="button" class="ot-avs-capsule-tile${capsuleFilter === "all" ? " is-active" : ""}" style="background: linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%);" data-capsule-filter="all">
            <span class="ot-avs-capsule-name">All Capsules</span>
            <span class="ot-avs-capsule-meta">120 full fits</span>
          </button>
          ${OUTFIT_COLLECTIONS.map(col => `<button type="button" class="ot-avs-capsule-tile${capsuleFilter === col.id ? " is-active" : ""}" style="background: ${col.bannerBg};" data-capsule-filter="${col.id}">
            <span class="ot-avs-capsule-name">${escHtml(col.title)}</span>
            <span class="ot-avs-capsule-meta">30 curated fits</span>
          </button>`).join("")}
        </div>
        ${activeCapsule ? `<p class="ot-avs-capsule-desc">${escHtml(activeCapsule.subtitle)}</p>` : ""}
        <div class="ot-avs-search-wrap">
          ${ICONS.search}
          <input type="search" class="ot-avs-search-input" data-outfit-search placeholder="Search 120 outfits by vibe, jacket, hoodie, denim…" value="${escHtml(outfitSearch)}" />
        </div>
        <div class="ot-avs-grid-3">
          ${filtered.map(outfit => `<button type="button" class="ot-avs-card${draft.outfitId === outfit.id ? " is-selected" : ""}" data-outfit-id="${outfit.id}">
            <span class="ot-avs-card-thumb">${renderOutfitPreviewSvg(outfit)}</span>
            <span class="ot-avs-card-label">${escHtml(outfit.name)}</span>
          </button>`).join("")}
        </div>
      `;
    }

    if (wardrobeMode === "tops") {
      return `
        <div class="ot-avs-section-head"><h3 class="ot-avs-section-title">Top color</h3></div>
        <div class="ot-avs-swatches is-compact">
          ${GARMENT_PALETTE.map(hex => `<button type="button" class="ot-avs-swatch${draft.topColor.toLowerCase() === hex ? " is-selected" : ""}" style="background:${hex};" data-garment-color="topColor:${hex}" aria-label="Color ${hex}"></button>`).join("")}
        </div>
        <div class="ot-avs-section-head"><h3 class="ot-avs-section-title">Tops & Outerwear</h3><span class="ot-avs-section-count">${TOP_STYLES.length} pieces</span></div>
        <div class="ot-avs-option-grid">
          ${TOP_STYLES.map(t => `<button type="button" class="ot-avs-option-btn${draft.top === t.id ? " is-selected" : ""}" data-top="${t.id}">${escHtml(t.name)}</button>`).join("")}
        </div>
      `;
    }

    if (wardrobeMode === "bottoms") {
      return `
        <div class="ot-avs-section-head"><h3 class="ot-avs-section-title">Bottom color</h3></div>
        <div class="ot-avs-swatches is-compact">
          ${GARMENT_PALETTE.map(hex => `<button type="button" class="ot-avs-swatch${draft.bottomColor.toLowerCase() === hex ? " is-selected" : ""}" style="background:${hex};" data-garment-color="bottomColor:${hex}" aria-label="Color ${hex}"></button>`).join("")}
        </div>
        <div class="ot-avs-section-head"><h3 class="ot-avs-section-title">Bottoms</h3><span class="ot-avs-section-count">${BOTTOM_STYLES.length} pieces</span></div>
        <div class="ot-avs-option-grid">
          ${BOTTOM_STYLES.map(b => `<button type="button" class="ot-avs-option-btn${draft.bottom === b.id ? " is-selected" : ""}" data-bottom="${b.id}">${escHtml(b.name)}</button>`).join("")}
        </div>
      `;
    }

    if (wardrobeMode === "shoes") {
      return `
        <div class="ot-avs-section-head"><h3 class="ot-avs-section-title">Footwear color</h3></div>
        <div class="ot-avs-swatches is-compact">
          ${GARMENT_PALETTE.map(hex => `<button type="button" class="ot-avs-swatch${draft.shoeColor.toLowerCase() === hex ? " is-selected" : ""}" style="background:${hex};" data-garment-color="shoeColor:${hex}" aria-label="Color ${hex}"></button>`).join("")}
        </div>
        <div class="ot-avs-section-head"><h3 class="ot-avs-section-title">Footwear</h3><span class="ot-avs-section-count">${SHOE_STYLES.length} styles</span></div>
        <div class="ot-avs-option-grid">
          ${SHOE_STYLES.map(s => `<button type="button" class="ot-avs-option-btn${draft.shoes === s.id ? " is-selected" : ""}" data-shoes="${s.id}">${escHtml(s.name)}</button>`).join("")}
        </div>
      `;
    }

    if (wardrobeMode === "headwear") {
      return `<div class="ot-avs-section-head"><h3 class="ot-avs-section-title">Headwear</h3><span class="ot-avs-section-count">${HEADWEAR_STYLES.length} options</span></div>
      <div class="ot-avs-option-grid">
        ${HEADWEAR_STYLES.map(h => `<button type="button" class="ot-avs-option-btn${draft.headwear === h.id ? " is-selected" : ""}" data-headwear="${h.id}">${escHtml(h.name)}</button>`).join("")}
      </div>`;
    }

    if (wardrobeMode === "eyewear") {
      return `<div class="ot-avs-section-head"><h3 class="ot-avs-section-title">Eyewear & Shades</h3><span class="ot-avs-section-count">${EYEWEAR_STYLES.length} options</span></div>
      <div class="ot-avs-option-grid">
        ${EYEWEAR_STYLES.map(e => `<button type="button" class="ot-avs-option-btn${draft.eyewear === e.id ? " is-selected" : ""}" data-eyewear="${e.id}">${escHtml(e.name)}</button>`).join("")}
      </div>`;
    }

    return `<div class="ot-avs-section-head"><h3 class="ot-avs-section-title">Jewelry & Finishing</h3><span class="ot-avs-section-count">${ACCESSORY_STYLES.length} options</span></div>
      <div class="ot-avs-option-grid">
        ${ACCESSORY_STYLES.map(a => `<button type="button" class="ot-avs-option-btn${draft.accessory === a.id ? " is-selected" : ""}" data-accessory="${a.id}">${escHtml(a.name)}</button>`).join("")}
      </div>`;
  };

  const renderSculptStationBody = () => {
    if (sculptSub === "skin") {
      return `
        <div class="ot-avs-section-head"><h3 class="ot-avs-section-title">PBR Skin Tone</h3><span class="ot-avs-section-count">24 shades</span></div>
        ${renderSkinSwatchesHtml()}
        <div class="ot-avs-section-head"><h3 class="ot-avs-section-title">Skin Details</h3></div>
        <div class="ot-avs-option-grid">
          <button type="button" class="ot-avs-option-btn${!draft.freckles ? " is-selected" : ""}" data-freckles="0">Clear Skin</button>
          <button type="button" class="ot-avs-option-btn${draft.freckles ? " is-selected" : ""}" data-freckles="1">Sun Freckles</button>
        </div>
      `;
    }
    if (sculptSub === "morphs") {
      return `
        <div class="ot-avs-section-head"><h3 class="ot-avs-section-title">3D Face Structure & Morphs</h3></div>
        ${renderFaceShapeAndSlidersHtml()}
      `;
    }
    if (sculptSub === "eyes") {
      return `
        <div class="ot-avs-section-head"><h3 class="ot-avs-section-title">Iris Color</h3></div>
        <div class="ot-avs-swatches is-compact">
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
    if (sculptSub === "features") {
      return `
        <div class="ot-avs-section-head"><h3 class="ot-avs-section-title">Nose Bridge</h3></div>
        <div class="ot-avs-option-grid">
          ${NOSE_STYLES.map(n => `<button type="button" class="ot-avs-option-btn${draft.noseStyle === n.id ? " is-selected" : ""}" data-nose-style="${n.id}">${escHtml(n.name)}</button>`).join("")}
        </div>
        <div class="ot-avs-section-head"><h3 class="ot-avs-section-title">Mouth & Expression</h3></div>
        <div class="ot-avs-option-grid">
          ${MOUTH_STYLES.map(m => `<button type="button" class="ot-avs-option-btn${draft.mouthStyle === m.id ? " is-selected" : ""}" data-mouth-style="${m.id}">${escHtml(m.name)}</button>`).join("")}
        </div>
      `;
    }
    if (sculptSub === "glam") {
      return `
        <div class="ot-avs-section-head"><h3 class="ot-avs-section-title">Lip Finish & Shade</h3></div>
        <div class="ot-avs-option-grid">
          ${MAKEUP_LIPS.map(lip => `<button type="button" class="ot-avs-option-btn${draft.lipMakeup === lip.id ? " is-selected" : ""}" data-lip-makeup="${lip.id}">
            ${lip.hex && lip.hex !== "gloss" ? `<span style="width:15px;height:15px;border-radius:999px;background:${lip.hex};display:inline-block;border:1px solid rgba(255,255,255,0.28);"></span>` : ""}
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

  const renderStageStationBody = () => {
    const savedFits = getSavedClosetOutfits();
    return `
      <div class="ot-avs-profile-apply-card">
        <div class="ot-avs-profile-apply-left">
          <div class="ot-avs-profile-apply-circle">${renderUserAvatarCircleHtml(draft, { withBackdrop: true })}</div>
          <div class="ot-avs-profile-apply-copy">
            <b>Use 3D Portrait as Profile Picture</b>
            <span>Renders a studio-lit 512px 3D headshot straight to your profile</span>
          </div>
        </div>
        <button type="button" class="ot-avs-save-btn" data-apply-profile-avatar>Apply</button>
      </div>

      <div class="ot-avs-section-head">
        <h3 class="ot-avs-section-title">360° Studio Lighting Rig</h3>
        <span class="ot-avs-section-count">6 environments</span>
      </div>
      <div class="ot-avs-stage-grid">
        ${STUDIO_BACKDROPS.map(b => `<button type="button" class="ot-avs-stage-card${draft.backdrop === b.id ? " is-selected" : ""}" style="background:${b.css};" data-backdrop="${b.id}">${escHtml(b.name)}</button>`).join("")}
      </div>

      <div class="ot-avs-section-head">
        <h3 class="ot-avs-section-title">Saved Outfit Vault (${savedFits.length})</h3>
        <button type="button" class="ot-avs-ghost-btn" style="height:28px;padding:0 11px;font-size:11.5px;" data-save-closet-fit>+ Save current fit</button>
      </div>
      ${savedFits.length ? `<div class="ot-avs-grid-3" style="margin-bottom:14px;">
        ${savedFits.map(fit => `<div class="ot-avs-saved-fit-card">
          <button type="button" class="ot-avs-card" style="width:100%;" data-load-fit="${fit.id}">
            <span class="ot-avs-card-thumb">${renderOutfitPreviewSvg(fit)}</span>
            <span class="ot-avs-card-label">${escHtml(fit.name)}</span>
          </button>
          <button type="button" class="ot-avs-saved-fit-del" data-del-fit="${fit.id}" aria-label="Remove saved outfit">&times;</button>
        </div>`).join("")}
      </div>` : `<p style="margin:0 0 14px;font-size:12px;color:#94a3b8;">Store your custom looks here to switch outfits in one click.</p>`}

      <div class="ot-avs-section-head">
        <h3 class="ot-avs-section-title">Your Personal Stickers (12)</h3>
        <span class="ot-avs-section-count">Live in Chat & Comments</span>
      </div>
      <div class="ot-avs-stickers-preview-grid">
        ${AVATAR_STICKER_MOODS.map(m => `<div class="ot-avs-stk-preview-tile">
          <span class="ot-stk-anim-${m.anim || "float"}">${renderAvatarSvg(draft, { mode: "sticker", moodId: m.id })}</span>
          <span>${escHtml(m.label)}</span>
        </div>`).join("")}
      </div>
    `;
  };

  const renderEditorHud = () => {
    const wardrobeSubTabs = [
      ["sets", "Capsules (120)"],
      ["tops", "Tops"],
      ["bottoms", "Bottoms"],
      ["shoes", "Shoes"],
      ["headwear", "Headwear"],
      ["eyewear", "Eyewear"],
      ["extras", "Jewelry"],
    ];
    const sculptSubTabs = [
      ["skin", "Skin"],
      ["morphs", "Face Shape"],
      ["eyes", "Eyes & Brows"],
      ["features", "Nose & Mouth"],
      ["glam", "Glam"],
      ["body", "Body"],
    ];

    let subBarHtml = "";
    let bodyHtml = "";
    if (station === "wardrobe") {
      subBarHtml = `<div class="ot-avs-subtabs" role="tablist" aria-label="Wardrobe builder">
        ${wardrobeSubTabs.map(([id, label]) => `<button type="button" role="tab" class="ot-avs-subtab${wardrobeMode === id ? " is-active" : ""}" aria-selected="${wardrobeMode === id}" data-wardrobe-mode="${id}">${label}</button>`).join("")}
      </div>`;
      bodyHtml = renderWardrobeStationBody();
    } else if (station === "grooming") {
      bodyHtml = renderGroomingBody();
    } else if (station === "sculpt") {
      subBarHtml = `<div class="ot-avs-subtabs" role="tablist" aria-label="Character sculpting">
        ${sculptSubTabs.map(([id, label]) => `<button type="button" role="tab" class="ot-avs-subtab${sculptSub === id ? " is-active" : ""}" aria-selected="${sculptSub === id}" data-sculpt-sub="${id}">${label}</button>`).join("")}
      </div>`;
      bodyHtml = renderSculptStationBody();
    } else {
      bodyHtml = renderStageStationBody();
    }

    hudRoot.innerHTML = `
      <div class="ot-avs-topbar">
        <div class="ot-avs-top-left">
          <button type="button" class="ot-avs-circle-btn" data-avs-close aria-label="Close Studio">${ICONS.close}</button>
          <span class="ot-avs-brand-crest">${ICONS.orbit}<span>OldTime 3D</span></span>
        </div>
        <div class="ot-avs-top-right">
          <button type="button" class="ot-avs-circle-btn" data-avs-undo ${history.length ? "" : "disabled"} title="Undo" aria-label="Undo">${ICONS.undo}</button>
          <button type="button" class="ot-avs-circle-btn" data-avs-random title="Remix look" aria-label="Remix look">${ICONS.dice}</button>
          <button type="button" class="ot-avs-save-btn" data-avs-save>Save</button>
        </div>
      </div>

      ${renderSideRailsHtml({ showZenToggle: true })}

      <div class="ot-avs-dock-wrap">
        <div class="ot-avs-dock${dockCollapsed ? " is-collapsed" : ""}">
          ${subBarHtml}
          <div class="ot-avs-body">${bodyHtml}</div>
          <nav class="ot-avs-station-bar" role="tablist" aria-label="Studio stations">
            ${[
              ["wardrobe", "Wardrobe", ICONS.wardrobe],
              ["grooming", "Grooming", ICONS.grooming],
              ["sculpt", "Sculpt", ICONS.sculpt],
              ["stage", "Stage", ICONS.stage],
            ].map(([id, label, icon]) => `<button type="button" role="tab" class="ot-avs-station-btn${station === id ? " is-active" : ""}" aria-selected="${station === id}" data-station="${id}">${icon}<span>${label}</span></button>`).join("")}
          </nav>
        </div>
      </div>
    `;

    hudRoot.querySelector("[data-avs-close]").onclick = close;
    hudRoot.querySelector("[data-avs-save]").onclick = () => commitSave({ applyToProfile: false });
    hudRoot.querySelector("[data-avs-undo]").onclick = () => {
      if (!history.length) return;
      draft = history.pop();
      sync3D();
      renderHud();
    };
    hudRoot.querySelector("[data-avs-random]").onclick = () => {
      pushHistory();
      draft = randomizeConfig(draft);
      sync3D();
      renderHud();
    };

    bindSideRailEvents();

    hudRoot.querySelectorAll("[data-station]").forEach(btn => {
      btn.onclick = () => {
        station = btn.dataset.station;
        dockCollapsed = false;
        if (station === "grooming") setCam("headshot");
        else if (station === "sculpt") setCam(sculptSub === "body" ? "full" : "headshot");
        else setCam("full");
        renderHud();
      };
    });

    hudRoot.querySelectorAll("[data-wardrobe-mode]").forEach(btn => {
      btn.onclick = () => {
        wardrobeMode = btn.dataset.wardrobeMode;
        setCam(["headwear", "eyewear"].includes(wardrobeMode) ? "headshot" : "full");
        renderHud();
      };
    });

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
        const pos = e.target.selectionStart;
        renderHud();
        const nextInput = hudRoot.querySelector("[data-outfit-search]");
        if (nextInput) {
          nextInput.focus();
          try { nextInput.setSelectionRange(pos, pos); } catch { /* ignore */ }
        }
      };
    }

    hudRoot.querySelectorAll("[data-outfit-id]").forEach(btn => {
      btn.onclick = () => {
        const found = OUTFITS_120.find(o => o.id === btn.dataset.outfitId);
        if (found) applyOutfit(found);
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
    hudRoot.querySelectorAll("[data-headwear]").forEach(btn => {
      btn.onclick = () => updateDraft({ headwear: btn.dataset.headwear, outfitId: "" });
    });
    hudRoot.querySelectorAll("[data-eyewear]").forEach(btn => {
      btn.onclick = () => updateDraft({ eyewear: btn.dataset.eyewear, outfitId: "" });
    });
    hudRoot.querySelectorAll("[data-accessory]").forEach(btn => {
      btn.onclick = () => updateDraft({ accessory: btn.dataset.accessory, outfitId: "" });
    });

    hudRoot.querySelectorAll("[data-sculpt-sub]").forEach(btn => {
      btn.onclick = () => {
        sculptSub = btn.dataset.sculptSub;
        setCam(sculptSub === "body" ? "full" : "headshot");
        renderHud();
      };
    });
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

    hudRoot.querySelector("[data-apply-profile-avatar]")?.addEventListener("click", () => {
      commitSave({ applyToProfile: true });
    });
    hudRoot.querySelector("[data-save-closet-fit]")?.addEventListener("click", () => {
      const currentOutfit = OUTFITS_120.find(o => o.id === draft.outfitId);
      saveClosetOutfit(currentOutfit ? currentOutfit.name : "Custom Studio Fit", draft);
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

    bindCommonControls();
  };

  const bindCommonControls = () => {
    hudRoot.querySelectorAll("[data-skin]").forEach(btn => {
      btn.onclick = () => updateDraft({ skinTone: btn.dataset.skin });
    });
    hudRoot.querySelectorAll("[data-hair-color]").forEach(btn => {
      btn.onclick = () => updateDraft({ hairColor: btn.dataset.hairColor });
    });
    const customColor = hudRoot.querySelector("[data-hair-color-custom]");
    if (customColor) {
      customColor.oninput = e => updateDraft({ hairColor: e.target.value }, { record: false, rerenderHud: false });
      customColor.onchange = e => updateDraft({ hairColor: e.target.value }, { record: true, rerenderHud: true });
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
        const shape = FACE_SHAPES.find(s => s.id === btn.dataset.faceShape);
        if (!shape) return;
        updateDraft({
          faceShape: shape.id,
          faceWidth: shape.faceWidth,
          cheekFullness: shape.cheekFullness,
          jawSize: shape.jawSize,
          chinSize: shape.chinSize,
        });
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
        const preset = BODY_PRESETS.find(b => b.id === btn.dataset.bodyPreset);
        if (!preset) return;
        updateDraft({
          bodyPreset: preset.id,
          build: preset.build,
          muscles: preset.muscles,
          bust: preset.bust,
          hips: preset.hips,
        });
      };
    });
    hudRoot.querySelectorAll("[data-slider]").forEach(input => {
      const key = input.dataset.slider;
      input.oninput = e => {
        const val = Number(e.target.value);
        const label = hudRoot.querySelector(`[data-slider-val="${key}"]`);
        if (label) label.textContent = String(Math.round(val));
        updateDraft({ [key]: val }, { record: false, rerenderHud: false });
      };
      input.onchange = e => {
        pushHistory();
        draft = { ...draft, [key]: Number(e.target.value) };
      };
    });
  };

  const renderHud = () => {
    const prevScroll = hudRoot.querySelector(".ot-avs-body")?.scrollTop || 0;
    syncAvatarAndStage();
    if (mode === "intro") renderIntroHud();
    else if (mode === "wizard") renderWizardHud();
    else renderEditorHud();
    const nextBody = hudRoot.querySelector(".ot-avs-body");
    if (nextBody && prevScroll > 0) nextBody.scrollTop = prevScroll;
  };

  if (mode === "intro") setCam("threeQuarter");
  renderHud();
  return { close };
}
