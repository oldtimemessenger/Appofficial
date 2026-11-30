// Oldtime Live Face-Aware Camera Overlay & Standalone Photo Fix Studio
// 100% Open-Source Classical Computer Vision (Zero-AI, Zero-Paid).
// Provides:
//   1. mountLivePortraitCamera(...) -> attaches to any live camera stage with 18 Women/Men looks,
//      zero-AI face tracking, Auto Fix, manual Retouch drawer, Hold-to-Compare, and Fix Photo jump.
//   2. openPhotoFixStudio(...) -> full-screen destination to fix any uploaded or snapped photo
//      with Before/After split curtain, 1-tap Auto Fix, 18 Women/Men looks, Retouch sliders & export.

import "./portrait-camera-ui.css";
import { OpenSourceFaceTracker } from "./portrait-face-cv.js";
import {
  PORTRAIT_FILTERS,
  PORTRAIT_FILTER_MAP,
  PORTRAIT_FILTER_CATEGORIES,
  RETOUCH_SLIDERS,
  defaultRetouchState,
  getFilterBadgeSvg,
  isPortraitEnhancementActive,
  PortraitBeautyRenderer,
} from "./portrait-beauty-filters.js";
import { OldtimeARFilterEngine, AR_3D_FILTERS } from "./ar-filter-engine.js";

const esc = v => String(v ?? "").replace(/[&<>"']/g, ch => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[ch]));

const ICONS = {
  wand: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 4V2"/><path d="M15 16v-2"/><path d="M8 9h2"/><path d="M20 9h2"/><path d="M17.8 11.8 19 13"/><path d="M15 9h.01"/><path d="M17.8 6.2 19 5"/><path d="m3 21 9-9"/><path d="M12.2 6.2 11 5"/></svg>`,
  sliders: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" y1="6" x2="20" y2="6"/><circle cx="9" cy="6" r="2.2" fill="currentColor"/><line x1="4" y1="12" x2="20" y2="12"/><circle cx="15" cy="12" r="2.2" fill="currentColor"/><line x1="4" y1="18" x2="20" y2="18"/><circle cx="10" cy="18" r="2.2" fill="currentColor"/></svg>`,
  compare: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><line x1="12" y1="2" x2="12" y2="22"/></svg>`,
  fixPhoto: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>`,
  close: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/></svg>`,
  download: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 20h14"/></svg>`,
  upload: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3"/><path d="m7 8 5-5 5 5"/><path d="M5 20h14"/></svg>`,
};

function filteredList(category) {
  if (category === "women") return PORTRAIT_FILTERS.filter(f => f.id === "none" || f.category === "women");
  if (category === "men") return PORTRAIT_FILTERS.filter(f => f.id === "none" || f.category === "men");
  return PORTRAIT_FILTERS;
}

// ============================================================================
// 1. LIVE CAMERA FACE-AWARE OVERLAY (attaches to Creative Studio & Stories)
// ============================================================================
export function mountLivePortraitCamera({
  stageEl,
  videoEl,
  isMirrored = () => true,
  onFixPhoto = null,
  compact = false,
  toast = () => {},
} = {}) {
  if (!stageEl || !videoEl) return null;

  const tracker = new OpenSourceFaceTracker();
  const renderer = new PortraitBeautyRenderer();
  const state = defaultRetouchState();

  let category = "all";
  let activeSliderKey = "intensity";
  let retouchOpen = false;
  let comparingOriginal = false;
  let currentFace = null;
  let currentAutoFix = null;
  let faceLockAnimStart = 0;
  let hadFace = false;
  let rafId = 0;
  let disposed = false;

  // Processed live canvas mounted cleanly above <video>
  const liveCanvas = document.createElement("canvas");
  liveCanvas.className = "ot-portrait-live-canvas";
  liveCanvas.setAttribute("aria-hidden", "true");
  stageEl.appendChild(liveCanvas);

  // 3D AR Canvas overlay for Three.js 3D accessories (MediaPipe FaceMesh + Three.js)
  const arCanvas = document.createElement("canvas");
  arCanvas.className = "ot-ar-three-canvas";
  arCanvas.setAttribute("aria-hidden", "true");
  arCanvas.style.cssText = "position:absolute; inset:0; width:100%; height:100%; pointer-events:none; z-index:2;";
  stageEl.appendChild(arCanvas);

  const arEngine = new OldtimeARFilterEngine(videoEl, arCanvas, stageEl);
  void arEngine.init();
  let active3DId = "none";

  // Quiet status readout (Face locked / Auto Fix)
  const statusLine = document.createElement("div");
  statusLine.className = "ot-cam-status-line";
  statusLine.setAttribute("aria-live", "polite");
  stageEl.appendChild(statusLine);

  // Right-hand portrait tool rail
  const rail = document.createElement("div");
  rail.className = "ot-cam-beauty-rail";
  rail.setAttribute("aria-label", "Portrait camera tools");
  rail.innerHTML = `
    <button type="button" class="ot-cam-rail-btn is-autofix" data-ot-act="autofix" aria-pressed="false" aria-label="Auto adjust lighting and skin" title="Auto Fix">
      ${ICONS.wand}<span>Auto Fix</span>
    </button>
    <button type="button" class="ot-cam-rail-btn" data-ot-act="retouch" aria-pressed="false" aria-label="Retouch controls" title="Retouch">
      ${ICONS.sliders}<span>Retouch</span>
    </button>
    <button type="button" class="ot-cam-rail-btn" data-ot-act="compare" aria-pressed="false" aria-label="Hold to compare original" title="Hold to compare">
      ${ICONS.compare}<span>Compare</span>
    </button>
    ${onFixPhoto ? `<button type="button" class="ot-cam-rail-btn" data-ot-act="fix-photo" aria-label="Fix an existing photo" title="Fix Photo">
      ${ICONS.fixPhoto}<span>Fix Photo</span>
    </button>` : ""}
  `;
  stageEl.appendChild(rail);

  // Bottom circular lens carousel + 3D AR strip + category tabs
  const dock = document.createElement("div");
  dock.className = "ot-cam-lens-dock";
  if (compact) dock.style.paddingBottom = "8px";
  dock.innerHTML = `
    <div class="ot-cam-look-readout" data-ot-readout></div>
    <div class="ot-cam-ar-strip" role="listbox" aria-label="3D AR accessories" data-ot-ar-strip>
      ${AR_3D_FILTERS.map(ar => `
        <button type="button" class="ot-ar-item${ar.id === active3DId ? " is-active" : ""}" data-ot-ar="${ar.id}" role="option" aria-selected="${ar.id === active3DId}">
          <span>${ar.icon}</span>
          <small>${esc(ar.name)}</small>
        </button>
      `).join("")}
    </div>
    <div class="ot-cam-lens-strip" role="listbox" aria-label="Portrait filters" data-ot-strip></div>
    <div class="ot-cam-cat-tabs" role="tablist" aria-label="Filter categories" data-ot-cats>
      ${PORTRAIT_FILTER_CATEGORIES.map(c => `
        <button type="button" class="ot-cam-cat-btn" role="tab" data-ot-cat="${c.id}" aria-selected="${c.id === category}">${esc(c.label)}</button>
      `).join("")}
    </div>
  `;
  stageEl.appendChild(dock);

  dock.addEventListener("click", e => {
    const btn = e.target.closest("[data-ot-ar]");
    if (!btn) return;
    e.stopPropagation();
    active3DId = btn.dataset.otAr;
    arEngine.setFilter(active3DId);
    dock.querySelectorAll("[data-ot-ar]").forEach(b => {
      b.classList.toggle("is-active", b.dataset.otAr === active3DId);
      b.setAttribute("aria-selected", String(b.dataset.otAr === active3DId));
    });
    const selectedAr = AR_3D_FILTERS.find(a => a.id === active3DId);
    toast(selectedAr ? `3D AR: ${selectedAr.name}` : "3D AR off");
  });

  // Slide-up Retouch Drawer
  const drawer = document.createElement("div");
  drawer.className = "ot-cam-retouch-drawer";
  drawer.hidden = true;
  drawer.innerHTML = `
    <div class="ot-retouch-head">
      <b>Portrait Retouch</b>
      <div class="ot-retouch-actions">
        <button type="button" class="ot-retouch-chip" data-ot-reset>Reset</button>
        <button type="button" class="ot-retouch-chip is-primary" data-ot-close-retouch>Done</button>
      </div>
    </div>
    <div class="ot-retouch-tabs" role="tablist" aria-label="Retouch tools" data-ot-retouch-tabs></div>
    <div class="ot-retouch-slider-row">
      <label for="ot-live-retouch-range" data-ot-slider-label>Look Strength</label>
      <input id="ot-live-retouch-range" type="range" min="0" max="100" step="1" value="85" data-ot-slider-input>
      <output data-ot-slider-out>85%</output>
    </div>
  `;
  stageEl.appendChild(drawer);

  const readoutEl = dock.querySelector("[data-ot-readout]");
  const stripEl = dock.querySelector("[data-ot-strip]");
  const catsEl = dock.querySelector("[data-ot-cats]");
  const retouchTabsEl = drawer.querySelector("[data-ot-retouch-tabs]");
  const sliderLabelEl = drawer.querySelector("[data-ot-slider-label]");
  const sliderInputEl = drawer.querySelector("[data-ot-slider-input]");
  const sliderOutEl = drawer.querySelector("[data-ot-slider-out]");

  function renderStatusLine() {
    const parts = [];
    if (comparingOriginal) {
      parts.push("Original");
    } else {
      if (currentFace) parts.push("Face locked");
      if (state.autoFix) parts.push(currentAutoFix?.summary ? `Auto Fix · ${currentAutoFix.summary}` : "Auto Fix");
    }
    statusLine.textContent = parts.join(" · ");
    statusLine.classList.toggle("is-visible", parts.length > 0);
  }

  function renderReadout() {
    const f = PORTRAIT_FILTER_MAP[state.filterId] || PORTRAIT_FILTERS[0];
    if (f.id === "none" && !state.autoFix) {
      readoutEl.innerHTML = `<span>Original</span>`;
    } else if (f.id === "none" && state.autoFix) {
      readoutEl.innerHTML = `<span>Auto Fix</span><small>Smart portrait balance</small>`;
    } else {
      readoutEl.innerHTML = `<span>${esc(f.name)}</span><small>${esc(f.tagline)}</small>`;
    }
  }

  function renderCarousel() {
    const items = filteredList(category);
    stripEl.innerHTML = items.map(f => `
      <button type="button" class="ot-lens-item${f.id === state.filterId ? " is-active" : ""}" role="option" aria-selected="${f.id === state.filterId}" data-ot-filter="${f.id}">
        <span class="ot-lens-orb">${getFilterBadgeSvg(f)}</span>
        <span class="ot-lens-label">${esc(f.name)}</span>
      </button>
    `).join("");
    renderReadout();
    const activeBtn = stripEl.querySelector(".ot-lens-item.is-active");
    if (activeBtn) {
      activeBtn.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
  }

  function renderRetouchControls() {
    retouchTabsEl.innerHTML = RETOUCH_SLIDERS.map(s => {
      const val = state[s.key] ?? s.def;
      const changed = s.key === "intensity" ? false : Math.abs(val - s.def) > 0;
      return `<button type="button" class="ot-retouch-tab${changed ? " has-value" : ""}" role="tab" aria-selected="${s.key === activeSliderKey}" data-ot-slider="${s.key}">${esc(s.label)}</button>`;
    }).join("");
    const def = RETOUCH_SLIDERS.find(s => s.key === activeSliderKey) || RETOUCH_SLIDERS[0];
    const cur = state[def.key] ?? def.def;
    sliderLabelEl.textContent = def.label;
    sliderInputEl.min = String(def.min);
    sliderInputEl.max = String(def.max);
    sliderInputEl.value = String(cur);
    sliderOutEl.textContent = `${cur}${def.unit || ""}`;
  }

  function syncRailButtons() {
    const autoBtn = rail.querySelector('[data-ot-act="autofix"]');
    const retouchBtn = rail.querySelector('[data-ot-act="retouch"]');
    const cmpBtn = rail.querySelector('[data-ot-act="compare"]');
    autoBtn?.setAttribute("aria-pressed", String(state.autoFix));
    retouchBtn?.setAttribute("aria-pressed", String(retouchOpen));
    cmpBtn?.setAttribute("aria-pressed", String(comparingOriginal));
    drawer.hidden = !retouchOpen;
    dock.hidden = retouchOpen;
  }

  // Event listeners
  stripEl.addEventListener("click", e => {
    const btn = e.target.closest("[data-ot-filter]");
    if (!btn) return;
    e.stopPropagation();
    state.filterId = btn.dataset.otFilter;
    if (state.filterId !== "none" && state.intensity === 0) state.intensity = 85;
    renderCarousel();
    renderRetouchControls();
  });

  catsEl.addEventListener("click", e => {
    const btn = e.target.closest("[data-ot-cat]");
    if (!btn) return;
    e.stopPropagation();
    category = btn.dataset.otCat;
    catsEl.querySelectorAll("[data-ot-cat]").forEach(el => {
      el.setAttribute("aria-selected", String(el.dataset.otCat === category));
    });
    renderCarousel();
  });

  rail.addEventListener("click", e => {
    const btn = e.target.closest("[data-ot-act]");
    if (!btn) return;
    e.stopPropagation();
    const act = btn.dataset.otAct;
    if (act === "autofix") {
      state.autoFix = !state.autoFix;
      syncRailButtons();
      renderReadout();
      renderStatusLine();
      toast(state.autoFix ? "Auto Fix active" : "Auto Fix off");
    } else if (act === "retouch") {
      retouchOpen = !retouchOpen;
      if (retouchOpen) renderRetouchControls();
      syncRailButtons();
    } else if (act === "fix-photo") {
      onFixPhoto?.();
    }
  });

  // Hold-to-compare original on pointerdown/up
  const compareBtn = rail.querySelector('[data-ot-act="compare"]');
  if (compareBtn) {
    const startCompare = e => { e.stopPropagation(); comparingOriginal = true; syncRailButtons(); renderStatusLine(); };
    const endCompare = () => { if (!comparingOriginal) return; comparingOriginal = false; syncRailButtons(); renderStatusLine(); };
    compareBtn.addEventListener("pointerdown", startCompare);
    compareBtn.addEventListener("pointerup", endCompare);
    compareBtn.addEventListener("pointerleave", endCompare);
    compareBtn.addEventListener("pointercancel", endCompare);
  }

  retouchTabsEl.addEventListener("click", e => {
    const btn = e.target.closest("[data-ot-slider]");
    if (!btn) return;
    e.stopPropagation();
    activeSliderKey = btn.dataset.otSlider;
    renderRetouchControls();
  });

  sliderInputEl.addEventListener("input", () => {
    const def = RETOUCH_SLIDERS.find(s => s.key === activeSliderKey) || RETOUCH_SLIDERS[0];
    const val = Number(sliderInputEl.value);
    state[def.key] = val;
    sliderOutEl.textContent = `${val}${def.unit || ""}`;
    renderRetouchControls();
  });

  drawer.querySelector("[data-ot-reset]")?.addEventListener("click", e => {
    e.stopPropagation();
    const prevFilter = state.filterId;
    Object.assign(state, defaultRetouchState());
    state.filterId = prevFilter;
    renderRetouchControls();
    syncRailButtons();
    renderReadout();
    toast("Retouch reset");
  });

  drawer.querySelector("[data-ot-close-retouch]")?.addEventListener("click", e => {
    e.stopPropagation();
    retouchOpen = false;
    syncRailButtons();
  });

  renderCarousel();
  renderRetouchControls();
  syncRailButtons();

  // Live animation loop: runs zero-AI classical CV face tracker + real-time portrait compositor
  const tick = now => {
    if (disposed) return;
    rafId = requestAnimationFrame(tick);
    if (!videoEl.videoWidth || !videoEl.videoHeight || videoEl.readyState < 2) return;

    const rect = stageEl.getBoundingClientRect();
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    const targetW = Math.max(240, Math.min(720, Math.round((rect.width || 360) * dpr)));
    const targetH = Math.max(320, Math.min(1280, Math.round((rect.height || 640) * dpr)));
    if (liveCanvas.width !== targetW) liveCanvas.width = targetW;
    if (liveCanvas.height !== targetH) liveCanvas.height = targetH;

    const mirror = Boolean(isMirrored());
    const { face, autoFix } = tracker.updateLive(videoEl, { mirror, computeAutoFix: state.autoFix });
    currentFace = face;
    currentAutoFix = autoFix;

    if (face && !hadFace) {
      hadFace = true;
      faceLockAnimStart = now;
      renderStatusLine();
    } else if (!face && hadFace) {
      hadFace = false;
      renderStatusLine();
    } else if (state.autoFix && now - faceLockAnimStart > 1200) {
      renderStatusLine();
    }

    // Subtle viewfinder corner bracket fades in smoothly when face locks, then softly recedes to 0.28
    let bracketOpacity = 0;
    if (face && !comparingOriginal) {
      const elapsed = now - faceLockAnimStart;
      bracketOpacity = elapsed < 1400 ? 0.72 : 0.22;
    }

    renderer.renderFrame(liveCanvas, videoEl, {
      mirror,
      state,
      autoFix: currentAutoFix,
      face: currentFace,
      showOriginal: comparingOriginal,
      drawFaceBracket: true,
      faceBracketOpacity: bracketOpacity,
    });
  };
  rafId = requestAnimationFrame(tick);

  return {
    getState: () => ({ ...state }),
    isActive: () => isPortraitEnhancementActive(state),
    // Capture a full-resolution processed photo matching the live preview!
    capturePhotoCanvas(width = 1080, height = 1920) {
      const out = document.createElement("canvas");
      out.width = width;
      out.height = height;
      const mirror = Boolean(isMirrored());
      const fresh = tracker.analyzeStill(videoEl, { mirror });
      renderer.renderFrame(out, videoEl, {
        mirror,
        state,
        autoFix: fresh.autoFix || currentAutoFix,
        face: fresh.face || currentFace,
        showOriginal: false,
        drawFaceBracket: false,
      });
      return out;
    },
    // Stream processed canvas for video recording (keeps live filters + auto-fix in recorded video!)
    captureStream(fps = 30) {
      if (typeof liveCanvas.captureStream !== "function") return null;
      return liveCanvas.captureStream(fps);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(rafId);
      arEngine.dispose();
      arCanvas.width = 0;
      arCanvas.height = 0;
      arCanvas.remove();
      tracker.dispose();
      renderer.dispose();
      liveCanvas.width = 0;
      liveCanvas.height = 0;
      liveCanvas.remove();
      statusLine.remove();
      rail.remove();
      dock.remove();
      drawer.remove();
    },
  };
}

// ============================================================================
// 2. OLDTIME PHOTO FIX & PORTRAIT STUDIO (Fix Any Photo Destination)
// ============================================================================
let activeFixStudioClose = null;
export function closePhotoFixStudio() {
  activeFixStudioClose?.();
}

export function openPhotoFixStudio({
  imageUrl = "",
  file = null,
  confirmLabel = "Use Photo",
  onApply = null,
  onClose = () => {},
  toast = () => {},
} = {}) {
  closePhotoFixStudio();

  const tracker = new OpenSourceFaceTracker();
  const renderer = new PortraitBeautyRenderer();
  const state = defaultRetouchState();

  let category = "all";
  let modeTab = "filters"; // filters | retouch
  let activeSliderKey = "smooth";
  let splitActive = false;
  let splitRatio = 0.5;
  let comparingOriginal = false;
  let sourceImage = null;
  let objectUrlToRevoke = "";
  let detectedFace = null;
  let computedAutoFix = null;
  let closed = false;

  const root = document.createElement("section");
  root.className = "ot-fix-studio";
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-modal", "true");
  root.setAttribute("aria-label", "Oldtime Photo Fix Studio");

  root.innerHTML = `
    <header class="ot-fix-top">
      <div class="ot-fix-top-left">
        <button type="button" class="ot-fix-icon-btn" data-fx-close aria-label="Close Photo Fix">${ICONS.close}</button>
        <span class="ot-fix-title">Photo Fix</span>
      </div>
      <div class="ot-fix-top-right">
        <button type="button" class="ot-fix-icon-btn" data-fx-pick aria-label="Choose another photo">${ICONS.upload}<span>Photo</span></button>
        <button type="button" class="ot-fix-icon-btn" data-fx-download aria-label="Save photo to device" disabled>${ICONS.download}<span>Save</span></button>
        ${onApply ? `<button type="button" class="ot-fix-icon-btn is-primary" data-fx-apply disabled>${esc(confirmLabel)}</button>` : ""}
      </div>
    </header>

    <div class="ot-fix-stage" data-fx-stage>
      <div class="ot-fix-empty" data-fx-empty>
        <h3>Fix &amp; Beautify Any Photo</h3>
        <p>Instant zero-AI face detection, smart Auto Fix for dark or glaring lighting, and 18 curated looks for women &amp; men.</p>
        <button type="button" class="ot-fix-upload-cta" data-fx-pick>Choose a Photo</button>
      </div>
      <div class="ot-fix-canvas-wrap" data-fx-wrap hidden>
        <canvas class="ot-fix-canvas" data-fx-canvas></canvas>
        <div class="ot-fix-split-line" data-fx-split-line hidden>
          <div class="ot-fix-split-handle" data-fx-split-handle aria-label="Drag to compare before and after">↔</div>
        </div>
        <div class="ot-fix-meta-row">
          <span class="ot-fix-info-text" data-fx-info>Ready</span>
          <div class="ot-fix-stage-actions">
            <button type="button" class="ot-fix-stage-btn" data-fx-split aria-pressed="false">Before / After</button>
            <button type="button" class="ot-fix-stage-btn" data-fx-hold-orig aria-pressed="false">Hold Original</button>
          </div>
        </div>
      </div>
    </div>

    <div class="ot-fix-controls" data-fx-controls>
      <div class="ot-fix-toolbar">
        <div class="ot-fix-mode-tabs" role="tablist">
          <button type="button" class="ot-fix-mode-btn" role="tab" data-fx-mode="filters" aria-selected="true">18 Looks</button>
          <button type="button" class="ot-fix-mode-btn" role="tab" data-fx-mode="retouch" aria-selected="false">Retouch</button>
        </div>
        <button type="button" class="ot-fix-autofix-btn" data-fx-autofix aria-pressed="false">
          ${ICONS.wand}<span>Auto Fix</span>
        </button>
      </div>

      <div class="ot-fix-pane" data-fx-pane="filters">
        <div class="ot-cam-cat-tabs" role="tablist" style="padding:0 0 8px">
          ${PORTRAIT_FILTER_CATEGORIES.map(c => `
            <button type="button" class="ot-cam-cat-btn" role="tab" data-fx-cat="${c.id}" aria-selected="${c.id === category}">${esc(c.label)}</button>
          `).join("")}
        </div>
        <div class="ot-fix-filter-strip" data-fx-filter-strip></div>
        <div class="ot-retouch-slider-row" style="margin-top:8px">
          <label for="ot-fx-strength">Look Strength</label>
          <input id="ot-fx-strength" type="range" min="0" max="100" step="1" value="85" data-fx-strength>
          <output data-fx-strength-out>85%</output>
        </div>
      </div>

      <div class="ot-fix-pane" data-fx-pane="retouch" hidden>
        <div class="ot-retouch-tabs" role="tablist" data-fx-retouch-tabs></div>
        <div class="ot-retouch-slider-row" style="margin-top:10px">
          <label for="ot-fx-retouch-range" data-fx-retouch-label>Skin Smooth</label>
          <input id="ot-fx-retouch-range" type="range" min="0" max="100" step="1" value="0" data-fx-retouch-range>
          <output data-fx-retouch-out>0</output>
        </div>
        <div style="display:flex;justify-content:flex-end;margin-top:8px">
          <button type="button" class="ot-retouch-chip" data-fx-reset>Reset All</button>
        </div>
      </div>
    </div>
    <input type="file" accept="image/*" hidden data-fx-file>
  `;
  document.body.appendChild(root);

  const emptyEl = root.querySelector("[data-fx-empty]");
  const wrapEl = root.querySelector("[data-fx-wrap]");
  const canvasEl = root.querySelector("[data-fx-canvas]");
  const infoEl = root.querySelector("[data-fx-info]");
  const splitLineEl = root.querySelector("[data-fx-split-line]");
  const splitHandleEl = root.querySelector("[data-fx-split-handle]");
  const splitBtn = root.querySelector("[data-fx-split]");
  const holdOrigBtn = root.querySelector("[data-fx-hold-orig]");
  const autoFixBtn = root.querySelector("[data-fx-autofix]");
  const filterStripEl = root.querySelector("[data-fx-filter-strip]");
  const strengthInput = root.querySelector("[data-fx-strength]");
  const strengthOut = root.querySelector("[data-fx-strength-out]");
  const retouchTabsEl = root.querySelector("[data-fx-retouch-tabs]");
  const retouchLabelEl = root.querySelector("[data-fx-retouch-label]");
  const retouchInputEl = root.querySelector("[data-fx-retouch-range]");
  const retouchOutEl = root.querySelector("[data-fx-retouch-out]");
  const fileInput = root.querySelector("[data-fx-file]");
  const downloadBtn = root.querySelector("[data-fx-download]");
  const applyBtn = root.querySelector("[data-fx-apply]");

  function updateInfoBanner() {
    const parts = [];
    if (detectedFace) parts.push("Face detected");
    if (state.autoFix && computedAutoFix?.summary) parts.push(`Auto Fix · ${computedAutoFix.summary}`);
    else if (state.filterId !== "none") {
      const f = PORTRAIT_FILTER_MAP[state.filterId];
      if (f) parts.push(f.name);
    }
    infoEl.textContent = parts.length ? parts.join(" · ") : "Original photo";
  }

  function redraw() {
    if (!sourceImage || closed) return;
    const nw = sourceImage.naturalWidth || sourceImage.width || 1080;
    const nh = sourceImage.naturalHeight || sourceImage.height || 1350;
    const scale = Math.min(1, 1440 / Math.max(nw, nh));
    const w = Math.max(1, Math.round(nw * scale));
    const h = Math.max(1, Math.round(nh * scale));
    if (canvasEl.width !== w) canvasEl.width = w;
    if (canvasEl.height !== h) canvasEl.height = h;

    renderer.renderFrame(canvasEl, sourceImage, {
      mirror: false,
      state,
      autoFix: computedAutoFix,
      face: detectedFace,
      showOriginal: comparingOriginal,
      splitRatio: splitActive && !comparingOriginal ? splitRatio : null,
      drawFaceBracket: false,
    });
    splitLineEl.hidden = !splitActive || comparingOriginal;
    if (splitActive) splitLineEl.style.left = `${(splitRatio * 100).toFixed(2)}%`;
    updateInfoBanner();
  }

  function renderFilterStrip() {
    const list = filteredList(category);
    filterStripEl.innerHTML = list.map(f => `
      <button type="button" class="ot-lens-item${f.id === state.filterId ? " is-active" : ""}" data-fx-filter="${f.id}">
        <span class="ot-lens-orb">${getFilterBadgeSvg(f)}</span>
        <span class="ot-lens-label">${esc(f.name)}</span>
      </button>
    `).join("");
  }

  function renderRetouchTabs() {
    const sliders = RETOUCH_SLIDERS.filter(s => s.key !== "intensity");
    retouchTabsEl.innerHTML = sliders.map(s => {
      const v = state[s.key] ?? s.def;
      const changed = Math.abs(v - s.def) > 0;
      return `<button type="button" class="ot-retouch-tab${changed ? " has-value" : ""}" role="tab" aria-selected="${s.key === activeSliderKey}" data-fx-rkey="${s.key}">${esc(s.label)}</button>`;
    }).join("");
    const def = sliders.find(s => s.key === activeSliderKey) || sliders[0];
    const cur = state[def.key] ?? def.def;
    retouchLabelEl.textContent = def.label;
    retouchInputEl.min = String(def.min);
    retouchInputEl.max = String(def.max);
    retouchInputEl.value = String(cur);
    retouchOutEl.textContent = `${cur}${def.unit || ""}`;
  }

  function loadPhotoSrc(src) {
    if (!src) return;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (closed) return;
      sourceImage = img;
      const analysis = tracker.analyzeStill(img, { mirror: false });
      detectedFace = analysis.face;
      computedAutoFix = analysis.autoFix;
      emptyEl.hidden = true;
      wrapEl.hidden = false;
      if (downloadBtn) downloadBtn.disabled = false;
      if (applyBtn) applyBtn.disabled = false;
      redraw();
    };
    img.onerror = () => toast("Couldn't open that photo. Try another one.");
    img.src = src;
  }

  function exportFinalBlob() {
    return new Promise((resolve, reject) => {
      if (!sourceImage) return reject(new Error("No photo loaded."));
      const nw = sourceImage.naturalWidth || sourceImage.width;
      const nh = sourceImage.naturalHeight || sourceImage.height;
      const scale = Math.min(1, 2048 / Math.max(nw, nh));
      const out = document.createElement("canvas");
      out.width = Math.max(1, Math.round(nw * scale));
      out.height = Math.max(1, Math.round(nh * scale));
      renderer.renderFrame(out, sourceImage, {
        mirror: false,
        state,
        autoFix: computedAutoFix,
        face: detectedFace,
        showOriginal: false,
        splitRatio: null,
        drawFaceBracket: false,
      });
      out.toBlob(blob => {
        out.width = 0;
        if (blob) resolve(blob);
        else reject(new Error("Couldn't export photo."));
      }, "image/jpeg", 0.93);
    });
  }

  const close = () => {
    if (closed) return;
    closed = true;
    activeFixStudioClose = null;
    if (objectUrlToRevoke) URL.revokeObjectURL(objectUrlToRevoke);
    tracker.dispose();
    renderer.dispose();
    root.remove();
    onClose?.();
  };
  activeFixStudioClose = close;

  // Bind UI events
  root.querySelector("[data-fx-close]").onclick = close;
  root.querySelectorAll("[data-fx-pick]").forEach(btn => {
    btn.onclick = () => { fileInput.value = ""; fileInput.click(); };
  });
  fileInput.onchange = () => {
    const f = fileInput.files?.[0];
    if (!f) return;
    if (objectUrlToRevoke) URL.revokeObjectURL(objectUrlToRevoke);
    objectUrlToRevoke = URL.createObjectURL(f);
    loadPhotoSrc(objectUrlToRevoke);
  };

  root.querySelectorAll("[data-fx-mode]").forEach(btn => {
    btn.onclick = () => {
      modeTab = btn.dataset.fxMode;
      root.querySelectorAll("[data-fx-mode]").forEach(b => b.setAttribute("aria-selected", String(b.dataset.fxMode === modeTab)));
      root.querySelectorAll("[data-fx-pane]").forEach(p => { p.hidden = p.dataset.fxPane !== modeTab; });
    };
  });

  root.querySelectorAll("[data-fx-cat]").forEach(btn => {
    btn.onclick = () => {
      category = btn.dataset.fxCat;
      root.querySelectorAll("[data-fx-cat]").forEach(b => b.setAttribute("aria-selected", String(b.dataset.fxCat === category)));
      renderFilterStrip();
    };
  });

  filterStripEl.addEventListener("click", e => {
    const btn = e.target.closest("[data-fx-filter]");
    if (!btn) return;
    state.filterId = btn.dataset.fxFilter;
    if (state.filterId !== "none" && state.intensity === 0) {
      state.intensity = 85;
      strengthInput.value = "85";
      strengthOut.textContent = "85%";
    }
    renderFilterStrip();
    redraw();
  });

  strengthInput.oninput = () => {
    state.intensity = Number(strengthInput.value);
    strengthOut.textContent = `${state.intensity}%`;
    redraw();
  };

  autoFixBtn.onclick = () => {
    state.autoFix = !state.autoFix;
    autoFixBtn.setAttribute("aria-pressed", String(state.autoFix));
    redraw();
    toast(state.autoFix ? `Auto Fix applied${computedAutoFix?.summary ? ` (${computedAutoFix.summary})` : ""}` : "Auto Fix off");
  };

  retouchTabsEl.addEventListener("click", e => {
    const btn = e.target.closest("[data-fx-rkey]");
    if (!btn) return;
    activeSliderKey = btn.dataset.fxRkey;
    renderRetouchTabs();
  });

  retouchInputEl.oninput = () => {
    const val = Number(retouchInputEl.value);
    state[activeSliderKey] = val;
    retouchOutEl.textContent = String(val);
    renderRetouchTabs();
    redraw();
  };

  root.querySelector("[data-fx-reset]").onclick = () => {
    Object.assign(state, defaultRetouchState());
    autoFixBtn.setAttribute("aria-pressed", "false");
    strengthInput.value = "85";
    strengthOut.textContent = "85%";
    renderFilterStrip();
    renderRetouchTabs();
    redraw();
    toast("Reset to original");
  };

  splitBtn.onclick = () => {
    splitActive = !splitActive;
    splitBtn.setAttribute("aria-pressed", String(splitActive));
    redraw();
  };

  // Dragging Before/After handle
  let draggingSplit = false;
  const moveSplit = clientX => {
    const r = canvasEl.getBoundingClientRect();
    if (!r.width) return;
    splitRatio = Math.max(0.06, Math.min(0.94, (clientX - r.left) / r.width));
    redraw();
  };
  splitHandleEl.addEventListener("pointerdown", e => {
    draggingSplit = true;
    splitHandleEl.setPointerCapture?.(e.pointerId);
    moveSplit(e.clientX);
  });
  splitHandleEl.addEventListener("pointermove", e => { if (draggingSplit) moveSplit(e.clientX); });
  splitHandleEl.addEventListener("pointerup", () => { draggingSplit = false; });
  splitHandleEl.addEventListener("pointercancel", () => { draggingSplit = false; });

  const startHold = () => { comparingOriginal = true; holdOrigBtn.setAttribute("aria-pressed", "true"); redraw(); };
  const endHold = () => { if (!comparingOriginal) return; comparingOriginal = false; holdOrigBtn.setAttribute("aria-pressed", "false"); redraw(); };
  holdOrigBtn.addEventListener("pointerdown", startHold);
  holdOrigBtn.addEventListener("pointerup", endHold);
  holdOrigBtn.addEventListener("pointerleave", endHold);
  holdOrigBtn.addEventListener("pointercancel", endHold);

  downloadBtn.onclick = async () => {
    try {
      downloadBtn.disabled = true;
      const blob = await exportFinalBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `oldtime-fix-${Date.now()}.jpg`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      toast("Saved fixed photo");
    } catch (err) {
      toast(err.message || "Couldn't save photo.");
    } finally {
      if (!closed) downloadBtn.disabled = false;
    }
  };

  if (applyBtn) {
    applyBtn.onclick = async () => {
      try {
        applyBtn.disabled = true;
        const blob = await exportFinalBlob();
        close();
        await onApply?.({ blob, state: { ...state } });
      } catch (err) {
        toast(err.message || "Couldn't apply photo.");
        if (!closed) applyBtn.disabled = false;
      }
    };
  }

  renderFilterStrip();
  renderRetouchTabs();

  if (file) {
    objectUrlToRevoke = URL.createObjectURL(file);
    loadPhotoSrc(objectUrlToRevoke);
  } else if (imageUrl) {
    loadPhotoSrc(imageUrl);
  }

  return { close };
}
