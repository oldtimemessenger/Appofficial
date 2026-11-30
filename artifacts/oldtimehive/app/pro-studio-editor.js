// Studio Pro — Full-Blown Photoshop-Grade & Creator Studio Editor
// Tap & edit everything: 120 branded templates (6 categories x 20), rich text styling,
// canvas backdrops, categorized filters, Lightroom/Photoshop color grading, real Layers stack
// with blend modes, interactive pin tags, 8-brush doodle engine, cutout masks, crop & transform.
import "./pro-studio-editor.css";
import { renderIcon } from "./icons.js";
import {
  STUDIO_TEMPLATE_CATEGORIES,
  STUDIO_TEMPLATES,
  STUDIO_FONT_GROUPS,
  STUDIO_TEXT_BOX_STYLES,
  STUDIO_SWATCHES,
  STUDIO_FILTER_CATEGORIES,
  STUDIO_ADJUST_DEFS,
  STUDIO_STICKER_GROUPS,
  STUDIO_BLEND_MODES,
  BLEND_MODE_LABELS,
} from "./pro-studio-templates.js";

const DRAFTS_KEY = "oldtime_pro_studio_drafts_v1";
const RECENTS_KEY = "oldtime_pro_studio_recent_tpls_v1";

function esc(v) {
  return String(v ?? "").replace(/[&<>"']/g, ch => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[ch]));
}

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}

function uid(prefix = "ly") {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

function defaultAdjust() {
  const out = {};
  for (const d of STUDIO_ADJUST_DEFS) out[d.key] = d.def;
  return out;
}

const STUDIO_CANVAS_BACKDROPS = [
  { id: "obsidian", label: "Obsidian", css: "linear-gradient(155deg,#181b24,#090a0d)", stops: ["#181b24", "#090a0d"] },
  { id: "midnight", label: "Midnight", css: "linear-gradient(145deg,#1e3a8a,#0f172a)", stops: ["#1e3a8a", "#0f172a"] },
  { id: "sunset", label: "Sunset", css: "linear-gradient(135deg,#f97316,#db2777,#4c1d95)", stops: ["#f97316", "#db2777", "#4c1d95"] },
  { id: "aurora", label: "Aurora", css: "linear-gradient(140deg,#0f766e,#0284c7,#1e1b4b)", stops: ["#0f766e", "#0284c7", "#1e1b4b"] },
  { id: "gold", label: "Amber", css: "linear-gradient(135deg,#fde047,#f97316,#7c2d12)", stops: ["#fde047", "#f97316", "#7c2d12"] },
  { id: "rose", label: "Velvet", css: "linear-gradient(145deg,#9f1239,#3b0764)", stops: ["#9f1239", "#3b0764"] },
  { id: "matcha", label: "Matcha", css: "linear-gradient(145deg,#d9f99d,#15803d)", stops: ["#d9f99d", "#15803d"] },
  { id: "ivory", label: "Ivory", css: "#f7f4ee", solid: "#f7f4ee" },
  { id: "pure-white", label: "White", css: "#ffffff", solid: "#ffffff" },
  { id: "pure-black", label: "Black", css: "#050506", solid: "#050506" },
  { id: "cobalt", label: "Cobalt", css: "#1456d9", solid: "#1456d9" },
  { id: "crimson", label: "Crimson", css: "#b51e29", solid: "#b51e29" },
];

function createSlide(imageUrl = "", bgColor = "#14161c", bgBackdrop = "obsidian") {
  return {
    id: uid("slide"),
    imageUrl: String(imageUrl || ""),
    bgColor,
    bgBackdrop,
    filterId: "none",
    filterIntensity: 100,
    adjust: defaultAdjust(),
    cropRatio: "free", // free | 1:1 | 4:5 | 3:4 | 9:16 | 16:9
    rotation: 0, // 0, 90, 180, 270
    straighten: 0, // -45..45
    flipH: false,
    flipV: false,
    cutoutMode: "none", // none | spotlight | circle | arch | rounded | polaroid | heart | star
    cutoutBg: "blur", // blur | transparent | #ffffff | #111318 | grad-sunset | grad-ocean | grad-gold
    cutoutFeather: 18,
    layers: [],
    strokes: [],
  };
}

let activeStudioClose = null;
export function closeProStudioEditor() {
  activeStudioClose?.();
}

export function openProStudioEditor({
  imageUrl = "",
  initialSlides = null,
  title = "Studio Pro",
  confirmLabel = "Next",
  initialTool = null,
  initialBg = "obsidian",
  initialText = "",
  onApply = () => {},
  onSwitchToStudioOne = null,
  onSaveDraft = null,
  onClose = () => {},
  toast = () => {},
} = {}) {
  closeProStudioEditor();

  const slides = Array.isArray(initialSlides) && initialSlides.length
    ? initialSlides.map(src => createSlide(src, "#14161c", initialBg))
    : [createSlide(imageUrl, "#14161c", initialBg)];
  if (!imageUrl && initialText) {
    slides[0].layers.push({
      id: uid("txt"),
      kind: "text",
      text: initialText,
      x: 0.5,
      y: 0.46,
      scale: 1,
      rotation: 0,
      fontSize: 64,
      font: "'Plus Jakarta Sans', system-ui, sans-serif",
      weight: 800,
      italic: false,
      upper: false,
      color: initialBg === "ivory" || initialBg === "pure-white" ? "#111318" : "#ffffff",
      bg: "#111318",
      accent: "#facc15",
      stroke: "",
      boxStyle: "plain",
      direction: "horizontal",
      align: "center",
      opacity: 100,
      blendMode: "source-over",
    });
  }
  let activeSlideIdx = 0;

  // Image cache for loaded HTMLImageElements
  const imgCache = new Map();
  const loadImage = url => {
    if (!url) return Promise.resolve(null);
    if (imgCache.has(url)) return Promise.resolve(imgCache.get(url));
    return new Promise(resolve => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => { imgCache.set(url, img); resolve(img); };
      img.onerror = () => resolve(null);
      img.src = url;
    });
  };

  // History per studio session (snapshots of slides array)
  const history = [];
  let historyIdx = -1;
  const pushHistory = () => {
    const snap = JSON.stringify(slides);
    if (history[historyIdx] === snap) return;
    history.splice(historyIdx + 1);
    history.push(snap);
    if (history.length > 35) history.shift();
    historyIdx = history.length - 1;
    syncHistoryButtons();
  };
  const restoreHistory = delta => {
    const next = historyIdx + delta;
    if (next < 0 || next >= history.length) return;
    historyIdx = next;
    const parsed = JSON.parse(history[historyIdx]);
    slides.length = 0;
    for (const s of parsed) slides.push(s);
    activeSlideIdx = Math.min(activeSlideIdx, slides.length - 1);
    selectedLayerId = null;
    syncHistoryButtons();
    renderSlideBar();
    renderSelectionBar();
    renderSheet();
    drawCanvas();
  };

  const slide = () => slides[activeSlideIdx] || slides[0];

  // Editor UI State
  let activeTool = null; // templates | text | stickers | filters | adjust | layers | tags | doodle | cutout | crop
  let tplCategory = "viral-pulse";
  let textSubTab = "presets"; // presets | fonts | customize
  let fontGroup = "trendy";
  let filterCat = "viral";
  let stickerGroup = "stamps";
  let activeAdjustKey = "brightness";
  let selectedLayerId = null;
  let comparingOriginal = false;
  let exitPopoverOpen = false;
  let recentTplIds = readJson(RECENTS_KEY, []);

  // Doodle state
  let brushTool = "solid"; // solid | marker | neon | dashed | arrow | sparkle | eraser
  let brushColor = "#ffffff";
  let brushSize = 10;
  let brushOpacity = 100;
  let activeStroke = null;

  // Pointer drag state for layers
  let dragState = null;

  // Hidden file inputs
  const addSlideInput = document.createElement("input");
  addSlideInput.type = "file";
  addSlideInput.accept = "image/*";
  addSlideInput.hidden = true;

  const addOverlayInput = document.createElement("input");
  addOverlayInput.type = "file";
  addOverlayInput.accept = "image/*";
  addOverlayInput.hidden = true;

  // Build Overlay DOM
  const root = document.createElement("div");
  root.className = "ps-overlay";
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-modal", "true");
  root.setAttribute("aria-label", title);

  const DOCK_TOOLS = [
    ["templates", "Templates", "sparkles"],
    ["text", "Text", "text"],
    ["canvas", "Canvas", "palette"],
    ["stickers", "Stickers", "sticker"],
    ["filters", "Filters", "filters"],
    ["adjust", "Adjust", "sliders"],
    ["layers", "Layers", "layers"],
    ["tags", "Tags", "location"],
    ["doodle", "Doodle", "draw"],
    ["cutout", "Cutout", "cutout"],
    ["crop", "Crop", "crop"],
  ];

  root.innerHTML = `
    <header class="ps-top">
      <div class="ps-top-left">
        <button type="button" class="ps-icon-btn" data-ps-back aria-label="Back or exit">
          ${renderIcon("back", { className: "navic lucide" })}
        </button>
      </div>
      <div class="ps-top-title">
        <strong>${esc(title)}</strong>
        <small data-ps-subtitle>Tap any element to edit</small>
      </div>
      <div class="ps-top-right">
        ${typeof onSwitchToStudioOne === "function" ? `<button type="button" class="ps-switch-studio-btn" data-ps-switch-one aria-label="Switch to Studio One Pro" title="Switch to Studio One Pro">Studio One Pro</button>` : ""}
        <button type="button" class="ps-icon-btn" data-ps-compare aria-label="Hold to compare original" title="Compare original">
          ${renderIcon("eye", { className: "navic lucide" })}
        </button>
        <button type="button" class="ps-icon-btn" data-ps-quick-layers aria-label="Layers panel" title="Layers">
          ${renderIcon("layers", { className: "navic lucide" })}
          <span class="ps-layer-badge" data-ps-layer-count>1</span>
        </button>
        <button type="button" class="ps-icon-btn" data-ps-download aria-label="Export PNG" title="Export PNG">
          ${renderIcon("download", { className: "navic lucide" })}
        </button>
      </div>

      <div class="ps-exit-pop" data-ps-exit-pop hidden>
        <button type="button" class="ps-exit-row is-danger" data-ps-discard>
          ${renderIcon("trash", { className: "navic lucide" })}
          <span>Discard</span>
        </button>
        <button type="button" class="ps-exit-row" data-ps-save-draft>
          ${renderIcon("inbox", { className: "navic lucide" })}
          <span>Save draft</span>
        </button>
      </div>
    </header>

    <main class="ps-stage" data-ps-stage>
      <div class="ps-sel-bar" data-ps-sel-bar hidden></div>

      <div class="ps-canvas-shell">
        <canvas class="ps-canvas" data-ps-canvas width="900" height="1200"></canvas>
      </div>

      <div class="ps-stage-float-left">
        <button type="button" class="ps-float-btn" data-ps-undo aria-label="Undo" title="Undo">
          ${renderIcon("undo", { className: "navic lucide" })}
        </button>
        <button type="button" class="ps-float-btn" data-ps-redo aria-label="Redo" title="Redo">
          ${renderIcon("redo", { className: "navic lucide" })}
        </button>
      </div>

      <div class="ps-stage-float-right">
        <button type="button" class="ps-float-btn" data-ps-quick-crop aria-label="Crop and transform" title="Crop">
          ${renderIcon("crop", { className: "navic lucide" })}
        </button>
      </div>
    </main>

    <section class="ps-sheet" data-ps-sheet hidden>
      <div class="ps-sheet-body" data-ps-sheet-body></div>
      <div class="ps-sheet-foot">
        <button type="button" class="ps-sheet-close-btn" data-ps-sheet-cancel aria-label="Close panel">
          ${renderIcon("close", { className: "navic lucide" })}
        </button>
        <strong data-ps-sheet-title>Templates</strong>
        <button type="button" class="ps-sheet-close-btn is-ok" data-ps-sheet-ok aria-label="Apply tool">
          ${renderIcon("check", { className: "navic lucide" })}
        </button>
      </div>
    </section>

    <footer class="ps-bottom-chrome" data-ps-bottom-chrome>
      <div class="ps-slides-bar" data-ps-slides-bar></div>
      <nav class="ps-tool-dock" role="toolbar" aria-label="Pro Studio Tools">
        ${DOCK_TOOLS.map(([id, label, iconName]) => `
          <button type="button" class="ps-dock-btn" data-ps-tool="${id}">
            ${renderIcon(iconName, { className: "navic lucide" })}
            <span>${label}</span>
          </button>
        `).join("")}
      </nav>
      <div class="ps-primary-wrap">
        <button type="button" class="ps-next-btn" data-ps-apply>${esc(confirmLabel)}</button>
      </div>
    </footer>
  `;

  root.append(addSlideInput, addOverlayInput);
  document.body.appendChild(root);
  const prevOverflow = document.body.style.overflow;
  document.body.style.overflow = "hidden";

  const canvas = root.querySelector("[data-ps-canvas]");
  const ctx = canvas.getContext("2d");
  const exitPop = root.querySelector("[data-ps-exit-pop]");
  const selBar = root.querySelector("[data-ps-sel-bar]");
  const sheetEl = root.querySelector("[data-ps-sheet]");
  const sheetBody = root.querySelector("[data-ps-sheet-body]");
  const sheetTitle = root.querySelector("[data-ps-sheet-title]");
  const bottomChrome = root.querySelector("[data-ps-bottom-chrome]");
  const slidesBar = root.querySelector("[data-ps-slides-bar]");
  const undoBtn = root.querySelector("[data-ps-undo]");
  const redoBtn = root.querySelector("[data-ps-redo]");
  const layerCountEl = root.querySelector("[data-ps-layer-count]");
  const subtitleEl = root.querySelector("[data-ps-subtitle]");

  const cleanup = () => {
    document.removeEventListener("keydown", onKeyDown);
    document.body.style.overflow = prevOverflow;
    root.remove();
    if (activeStudioClose === closeEditor) activeStudioClose = null;
  };

  const closeEditor = () => {
    cleanup();
    onClose?.();
  };
  activeStudioClose = closeEditor;

  function syncHistoryButtons() {
    undoBtn.disabled = historyIdx <= 0;
    redoBtn.disabled = historyIdx >= history.length - 1;
    const count = 1 + (slide().layers?.length || 0) + (slide().strokes?.length ? 1 : 0);
    if (layerCountEl) layerCountEl.textContent = String(count);
  }

  function findFilterCss(filterId) {
    for (const cat of STUDIO_FILTER_CATEGORIES) {
      const hit = cat.items.find(f => f.id === filterId);
      if (hit) return hit.filter;
    }
    return "none";
  }

  function computeCanvasFilter(s) {
    if (comparingOriginal) return "none";
    const parts = [];
    const baseFilter = findFilterCss(s.filterId);
    if (baseFilter && baseFilter !== "none" && s.filterIntensity > 0) {
      parts.push(baseFilter);
    }
    const a = s.adjust || defaultAdjust();
    const bright = 1 + (a.brightness + a.exposure * 0.7) / 100;
    const cont = 1 + (a.contrast + a.structure * 0.35) / 100;
    const sat = Math.max(0, 1 + a.saturation / 100);
    if (Math.abs(bright - 1) > 0.005) parts.push(`brightness(${Math.max(0.2, bright).toFixed(2)})`);
    if (Math.abs(cont - 1) > 0.005) parts.push(`contrast(${Math.max(0.2, cont).toFixed(2)})`);
    if (Math.abs(sat - 1) > 0.005) parts.push(`saturate(${sat.toFixed(2)})`);
    if (a.warmth > 0) parts.push(`sepia(${Math.min(0.65, a.warmth / 140).toFixed(2)})`);
    if (a.warmth < 0) parts.push(`hue-rotate(${Math.round(a.warmth * 0.25)}deg)`);
    if (a.tint !== 0) parts.push(`hue-rotate(${Math.round(a.tint)}deg)`);
    if (a.blur > 0) parts.push(`blur(${(a.blur * 0.6).toFixed(1)}px)`);
    return parts.length ? parts.join(" ") : "none";
  }

  function getCanvasDimensions(s) {
    const map = {
      free: [900, 1200],
      "1:1": [1080, 1080],
      "4:5": [1080, 1350],
      "3:4": [900, 1200],
      "9:16": [900, 1600],
      "16:9": [1280, 720],
    };
    return map[s.cropRatio] || [900, 1200];
  }

  function applyCutoutPath(c, mode, w, h) {
    c.beginPath();
    if (mode === "circle") {
      const r = Math.min(w, h) * 0.42;
      c.arc(w / 2, h / 2, r, 0, Math.PI * 2);
    } else if (mode === "arch") {
      const rx = w * 0.38;
      const top = h * 0.12;
      const bottom = h * 0.88;
      c.moveTo(w / 2 - rx, bottom);
      c.lineTo(w / 2 - rx, top + rx);
      c.arc(w / 2, top + rx, rx, Math.PI, 0, false);
      c.lineTo(w / 2 + rx, bottom);
      c.closePath();
    } else if (mode === "rounded") {
      const pad = Math.min(w, h) * 0.07;
      const rad = 52;
      c.roundRect(pad, pad, w - pad * 2, h - pad * 2, rad);
    } else if (mode === "polaroid") {
      const pad = Math.min(w, h) * 0.07;
      c.rect(pad, pad, w - pad * 2, h * 0.72);
    } else if (mode === "heart") {
      const cx = w / 2, cy = h * 0.44, sz = Math.min(w, h) * 0.36;
      c.moveTo(cx, cy + sz * 0.9);
      c.bezierCurveTo(cx - sz * 1.4, cy + sz * 0.1, cx - sz * 1.1, cy - sz * 0.9, cx, cy - sz * 0.25);
      c.bezierCurveTo(cx + sz * 1.1, cy - sz * 0.9, cx + sz * 1.4, cy + sz * 0.1, cx, cy + sz * 0.9);
      c.closePath();
    } else if (mode === "star") {
      const cx = w / 2, cy = h / 2, outer = Math.min(w, h) * 0.44, inner = outer * 0.46;
      for (let i = 0; i < 10; i++) {
        const ang = (Math.PI / 5) * i - Math.PI / 2;
        const rad = i % 2 === 0 ? outer : inner;
        const x = cx + Math.cos(ang) * rad;
        const y = cy + Math.sin(ang) * rad;
        if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
      }
      c.closePath();
    } else if (mode === "spotlight") {
      c.ellipse(w / 2, h * 0.48, w * 0.38, h * 0.42, 0, 0, Math.PI * 2);
    }
  }

  function fillCutoutBackground(c, bgMode, img, w, h) {
    if (bgMode === "transparent") {
      // Checkerboard preview only in studio; clear on export
      c.fillStyle = "#181a20";
      c.fillRect(0, 0, w, h);
    } else if (bgMode === "blur" && img) {
      c.save();
      c.filter = "blur(24px) brightness(0.75) saturate(1.15)";
      drawCoverImage(c, img, w, h);
      c.restore();
    } else if (bgMode === "grad-sunset") {
      const g = c.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, "#fb7185"); g.addColorStop(0.5, "#f97316"); g.addColorStop(1, "#facc15");
      c.fillStyle = g; c.fillRect(0, 0, w, h);
    } else if (bgMode === "grad-ocean") {
      const g = c.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, "#0f172a"); g.addColorStop(0.5, "#0284c7"); g.addColorStop(1, "#38bdf8");
      c.fillStyle = g; c.fillRect(0, 0, w, h);
    } else if (bgMode === "grad-gold") {
      const g = c.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, "#1c1917"); g.addColorStop(0.5, "#92400e"); g.addColorStop(1, "#fde047");
      c.fillStyle = g; c.fillRect(0, 0, w, h);
    } else {
      c.fillStyle = bgMode || "#ffffff";
      c.fillRect(0, 0, w, h);
    }
  }

  function drawCoverImage(c, img, w, h) {
    const iw = img.naturalWidth || img.width || w;
    const ih = img.naturalHeight || img.height || h;
    const scale = Math.max(w / iw, h / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    c.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
  }

  // Layer hit-boxes for tap-to-select & drag
  let layerBoxes = new Map();

  function drawTextLayer(c, ly, w, h) {
    const px = ly.x * w;
    const py = ly.y * h;
    const fontSize = Math.round((ly.fontSize || 58) * (ly.scale || 1));
    const fontStr = `${ly.italic ? "italic " : ""}${ly.weight || 800} ${fontSize}px ${ly.font || "'Plus Jakarta Sans', system-ui, sans-serif"}`;
    const rawText = ly.upper ? String(ly.text || "").toUpperCase() : String(ly.text || "");
    const lines = rawText.split("\n");

    c.save();
    c.translate(px, py);
    c.rotate(((ly.rotation || 0) * Math.PI) / 180);
    c.globalAlpha = Math.max(0, Math.min(1, (ly.opacity ?? 100) / 100));
    c.globalCompositeOperation = ly.blendMode || "source-over";
    c.font = fontStr;
    c.textBaseline = "middle";
    c.textAlign = ly.align || "center";

    let boxW = 240;
    let boxH = fontSize * 1.3;

    if (ly.direction === "vertical") {
      const chars = rawText.replace(/\n/g, "").split("");
      const step = fontSize * 1.04;
      boxW = fontSize * 1.4;
      boxH = Math.max(step, chars.length * step + 20);
      if (ly.boxStyle === "solid" || ly.boxStyle === "pill" || ly.boxStyle === "tape") {
        c.fillStyle = ly.bg || "#facc15";
        c.beginPath();
        c.roundRect(-boxW / 2, -boxH / 2, boxW, boxH, ly.boxStyle === "pill" ? 999 : 14);
        c.fill();
      }
      chars.forEach((ch, idx) => {
        const cy = -boxH / 2 + step * (idx + 0.5) + 10;
        drawStyledTextRun(c, ch, 0, cy, ly, fontSize);
      });
    } else if (ly.direction === "arc") {
      const chars = rawText.replace(/\n/g, "").split("");
      const radius = Math.max(120, fontSize * 3.1);
      const totalAngle = Math.min(Math.PI * 0.9, chars.length * 0.14);
      boxW = Math.min(w * 0.85, radius * 1.6);
      boxH = fontSize * 2.4;
      chars.forEach((ch, idx) => {
        const frac = chars.length > 1 ? idx / (chars.length - 1) - 0.5 : 0;
        const ang = frac * totalAngle;
        c.save();
        c.rotate(ang);
        c.translate(0, -radius * 0.52);
        drawStyledTextRun(c, ch, 0, 0, ly, fontSize);
        c.restore();
      });
    } else {
      const widths = lines.map(l => c.measureText(l || " ").width);
      const maxLineW = Math.max(80, ...widths);
      const lineH = fontSize * 1.22;
      const padX = ly.boxStyle === "pill" ? 30 : 22;
      const padY = 14;
      boxW = maxLineW + padX * 2;
      boxH = lines.length * lineH + padY * 2;

      if (ly.boxStyle === "solid" || ly.boxStyle === "pill" || ly.boxStyle === "tape") {
        c.fillStyle = ly.bg && ly.bg !== "transparent" ? ly.bg : "#111318";
        c.beginPath();
        const rad = ly.boxStyle === "pill" ? 999 : ly.boxStyle === "tape" ? 4 : 16;
        c.roundRect(-boxW / 2, -boxH / 2, boxW, boxH, rad);
        c.fill();
        if (ly.boxStyle === "pill") {
          c.strokeStyle = "rgba(255,255,255,0.22)";
          c.lineWidth = 2;
          c.stroke();
        }
      }

      const startY = -((lines.length - 1) * lineH) / 2;
      lines.forEach((line, idx) => {
        const tx = ly.align === "left" ? -maxLineW / 2 : ly.align === "right" ? maxLineW / 2 : 0;
        drawStyledTextRun(c, line, tx, startY + idx * lineH, ly, fontSize);
      });
    }

    c.restore();
    return { cx: px, cy: py, w: Math.max(96, boxW), h: Math.max(54, boxH), rotation: ly.rotation || 0 };
  }

  function drawStyledTextRun(c, text, x, y, ly, fontSize) {
    const style = ly.boxStyle || "plain";
    const fg = ly.color || "#ffffff";
    const strokeCol = ly.stroke || (fg === "#111318" ? "#ffffff" : "#111318");

    if (style === "neon") {
      c.save();
      c.shadowColor = ly.accent || "#38bdf8";
      c.shadowBlur = 22;
      c.fillStyle = fg;
      c.fillText(text, x, y);
      c.shadowBlur = 8;
      c.fillText(text, x, y);
      c.restore();
      return;
    }
    if (style === "shadow") {
      c.save();
      c.fillStyle = ly.accent || "rgba(0,0,0,0.68)";
      c.fillText(text, x + 5, y + 6);
      c.fillStyle = fg;
      c.fillText(text, x, y);
      c.restore();
      return;
    }
    if (style === "outline") {
      c.lineJoin = "round";
      c.lineWidth = Math.max(3, fontSize * 0.08);
      c.strokeStyle = fg;
      c.strokeText(text, x, y);
      return;
    }
    if (style === "sticker") {
      c.lineJoin = "round";
      c.lineWidth = Math.max(8, fontSize * 0.18);
      c.strokeStyle = strokeCol;
      c.strokeText(text, x, y);
      c.fillStyle = fg;
      c.fillText(text, x, y);
      return;
    }
    if (ly.stroke) {
      c.lineJoin = "round";
      c.lineWidth = Math.max(4, fontSize * 0.1);
      c.strokeStyle = ly.stroke;
      c.strokeText(text, x, y);
    }
    if (style === "plain") {
      c.save();
      c.shadowColor = "rgba(0,0,0,0.45)";
      c.shadowBlur = 12;
      c.shadowOffsetY = 3;
      c.fillStyle = fg;
      c.fillText(text, x, y);
      c.restore();
    } else {
      c.fillStyle = fg;
      c.fillText(text, x, y);
    }
  }

  function drawStampLayer(c, ly, w, h) {
    const px = ly.x * w;
    const py = ly.y * h;
    const sc = ly.scale || 1;
    c.save();
    c.translate(px, py);
    c.rotate(((ly.rotation || 0) * Math.PI) / 180);
    c.scale(sc, sc);
    c.globalAlpha = Math.max(0, Math.min(1, (ly.opacity ?? 100) / 100));
    c.globalCompositeOperation = ly.blendMode || "source-over";

    let bw = 140, bh = 54;
    if (ly.kind === "emoji") {
      c.font = "76px system-ui, 'Apple Color Emoji', sans-serif";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(ly.text || "✦", 0, 0);
      bw = 86; bh = 86;
    } else if (ly.kind === "tag") {
      const label = ly.text || "Pinned item";
      c.font = "700 24px 'Plus Jakarta Sans', system-ui, sans-serif";
      const tw = c.measureText(label).width;
      bw = tw + 56; bh = 48;
      // Pin dot
      c.fillStyle = "#ffffff";
      c.beginPath();
      c.arc(-bw / 2 + 16, 0, 8, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = "#111318";
      c.lineWidth = 3;
      c.stroke();
      // Pill label
      c.fillStyle = "rgba(17,19,24,0.84)";
      c.beginPath();
      c.roundRect(-bw / 2 + 30, -bh / 2, bw - 30, bh, 999);
      c.fill();
      c.strokeStyle = "rgba(255,255,255,0.28)";
      c.lineWidth = 1.5;
      c.stroke();
      c.fillStyle = "#ffffff";
      c.textAlign = "left";
      c.textBaseline = "middle";
      c.fillText(label, -bw / 2 + 46, 1);
    } else {
      const label = ly.text || "BADGE";
      c.font = "800 26px 'Plus Jakarta Sans', system-ui, sans-serif";
      const tw = c.measureText(label).width;
      bw = tw + 40; bh = 50;
      c.fillStyle = ly.bg || "#facc15";
      c.beginPath();
      c.roundRect(-bw / 2, -bh / 2, bw, bh, 12);
      c.fill();
      c.fillStyle = ly.color || "#111318";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(label, 0, 1);
    }

    c.restore();
    return { cx: px, cy: py, w: bw * sc, h: bh * sc, rotation: ly.rotation || 0 };
  }

  function drawOverlayImageLayer(c, ly, w, h) {
    const img = imgCache.get(ly.imageUrl);
    const px = ly.x * w;
    const py = ly.y * h;
    const baseSize = Math.min(w, h) * 0.42 * (ly.scale || 1);
    const ratio = img && img.naturalHeight ? img.naturalWidth / img.naturalHeight : 1;
    const bw = ratio >= 1 ? baseSize : baseSize * ratio;
    const bh = ratio >= 1 ? baseSize / ratio : baseSize;

    c.save();
    c.translate(px, py);
    c.rotate(((ly.rotation || 0) * Math.PI) / 180);
    c.globalAlpha = Math.max(0, Math.min(1, (ly.opacity ?? 100) / 100));
    c.globalCompositeOperation = ly.blendMode || "source-over";
    c.beginPath();
    c.roundRect(-bw / 2, -bh / 2, bw, bh, 16);
    c.clip();
    if (img) c.drawImage(img, -bw / 2, -bh / 2, bw, bh);
    else {
      c.fillStyle = "#2b2f3a";
      c.fillRect(-bw / 2, -bh / 2, bw, bh);
    }
    c.restore();
    return { cx: px, cy: py, w: bw, h: bh, rotation: ly.rotation || 0 };
  }

  function drawStrokes(c, strokes, w, h) {
    if (!strokes?.length || comparingOriginal) return;
    for (const st of strokes) {
      if (!st.points || st.points.length < 2) continue;
      c.save();
      c.lineCap = "round";
      c.lineJoin = "round";
      c.lineWidth = st.size || 10;
      c.globalAlpha = Math.max(0.05, Math.min(1, (st.opacity ?? 100) / 100));

      if (st.tool === "eraser") {
        c.strokeStyle = "rgba(0,0,0,0.65)";
        c.globalCompositeOperation = "destination-out";
      } else if (st.tool === "marker") {
        c.strokeStyle = st.color || "#facc15";
        c.globalAlpha *= 0.42;
        c.lineWidth = (st.size || 10) * 2.2;
      } else if (st.tool === "neon") {
        c.strokeStyle = "#ffffff";
        c.shadowColor = st.color || "#38bdf8";
        c.shadowBlur = 18;
      } else if (st.tool === "dashed") {
        c.strokeStyle = st.color || "#ffffff";
        c.setLineDash([st.size * 1.8, st.size * 1.5]);
      } else if (st.tool === "sparkle") {
        c.fillStyle = st.color || "#fef08a";
        for (let i = 0; i < st.points.length; i += 3) {
          const pt = st.points[i];
          const sz = (st.size || 10) * 1.4;
          c.font = `${sz}px system-ui`;
          c.textAlign = "center";
          c.textBaseline = "middle";
          c.fillText(i % 6 === 0 ? "✦" : "✧", pt.x * w, pt.y * h);
        }
        c.restore();
        continue;
      } else {
        c.strokeStyle = st.color || "#ffffff";
      }

      c.beginPath();
      st.points.forEach((pt, idx) => {
        const x = pt.x * w, y = pt.y * h;
        if (idx === 0) c.moveTo(x, y); else c.lineTo(x, y);
      });
      c.stroke();

      if (st.tool === "arrow" && st.points.length >= 2) {
        const p1 = st.points[st.points.length - 2];
        const p2 = st.points[st.points.length - 1];
        const ang = Math.atan2((p2.y - p1.y) * h, (p2.x - p1.x) * w);
        const head = Math.max(16, (st.size || 10) * 2.5);
        c.beginPath();
        c.moveTo(p2.x * w, p2.y * h);
        c.lineTo(p2.x * w - head * Math.cos(ang - 0.55), p2.y * h - head * Math.sin(ang - 0.55));
        c.moveTo(p2.x * w, p2.y * h);
        c.lineTo(p2.x * w - head * Math.cos(ang + 0.55), p2.y * h - head * Math.sin(ang + 0.55));
        c.stroke();
      }
      c.restore();
    }
  }

  function renderSlideToContext(targetCtx, s, w, h, { showSelection = true } = {}) {
    targetCtx.clearRect(0, 0, w, h);
    const img = s.imageUrl ? imgCache.get(s.imageUrl) : null;

    // 1. Cutout background or solid backdrop
    if (!comparingOriginal && s.cutoutMode !== "none") {
      fillCutoutBackground(targetCtx, s.cutoutBg, img, w, h);
    } else {
      targetCtx.fillStyle = s.bgColor || "#14161c";
      targetCtx.fillRect(0, 0, w, h);
    }

    // 2. Base image with crop/rotation/flip/filters/cutout mask
    targetCtx.save();
    if (!comparingOriginal && s.cutoutMode !== "none") {
      applyCutoutPath(targetCtx, s.cutoutMode, w, h);
      targetCtx.clip();
    }
    targetCtx.translate(w / 2, h / 2);
    const totalDeg = (s.rotation || 0) + (s.straighten || 0);
    if (totalDeg) targetCtx.rotate((totalDeg * Math.PI) / 180);
    targetCtx.scale(s.flipH ? -1 : 1, s.flipV ? -1 : 1);
    targetCtx.translate(-w / 2, -h / 2);

    targetCtx.filter = computeCanvasFilter(s);
    if (img) {
      drawCoverImage(targetCtx, img, w, h);
    } else {
      const preset = STUDIO_CANVAS_BACKDROPS.find(b => b.id === s.bgBackdrop);
      if (preset?.stops) {
        const grad = targetCtx.createLinearGradient(0, 0, w, h);
        preset.stops.forEach((col, i) => grad.addColorStop(i / Math.max(1, preset.stops.length - 1), col));
        targetCtx.fillStyle = grad;
      } else {
        targetCtx.fillStyle = preset?.solid || s.bgColor || "#14161c";
      }
      targetCtx.fillRect(0, 0, w, h);
    }
    targetCtx.restore();

    // Universal filter reinforcement pass for mobile WebViews (Safari / iOS) where ctx.filter is sometimes skipped
    if (!comparingOriginal && s.filterId && s.filterId !== "none" && s.filterIntensity > 0) {
      const k = (s.filterIntensity ?? 100) / 100;
      targetCtx.save();
      if (["sunbeam", "kodak", "portra", "peach", "savory", "glaze"].includes(s.filterId)) {
        targetCtx.globalCompositeOperation = "soft-light";
        targetCtx.fillStyle = `rgba(255, 186, 96, ${(0.18 * k).toFixed(3)})`;
        targetCtx.fillRect(0, 0, w, h);
      } else if (["velvet", "crisp", "blockbuster", "dusk", "matrix"].includes(s.filterId)) {
        targetCtx.globalCompositeOperation = "overlay";
        targetCtx.fillStyle = `rgba(35, 20, 15, ${(0.20 * k).toFixed(3)})`;
        targetCtx.fillRect(0, 0, w, h);
      } else if (["noir", "silver"].includes(s.filterId)) {
        targetCtx.globalCompositeOperation = "color";
        targetCtx.fillStyle = "#777777";
        targetCtx.fillRect(0, 0, w, h);
      }
      targetCtx.restore();
    }

    // Polaroid frame stroke if polaroid cutout
    if (!comparingOriginal && s.cutoutMode === "polaroid") {
      targetCtx.save();
      targetCtx.strokeStyle = "#ffffff";
      targetCtx.lineWidth = 18;
      const pad = Math.min(w, h) * 0.07;
      targetCtx.strokeRect(pad, pad, w - pad * 2, h * 0.72);
      targetCtx.restore();
    }

    // 3. Post-effects: Fade, Vignette, Film Grain
    if (!comparingOriginal) {
      const a = s.adjust || defaultAdjust();
      if (a.fade > 0) {
        targetCtx.fillStyle = `rgba(245, 240, 232, ${(a.fade / 280).toFixed(3)})`;
        targetCtx.fillRect(0, 0, w, h);
      }
      if (a.vignette > 0) {
        const g = targetCtx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.28, w / 2, h / 2, Math.max(w, h) * 0.72);
        g.addColorStop(0, "rgba(0,0,0,0)");
        g.addColorStop(1, `rgba(0,0,0,${(a.vignette / 115).toFixed(3)})`);
        targetCtx.fillStyle = g;
        targetCtx.fillRect(0, 0, w, h);
      }
      if (a.grain > 0) {
        targetCtx.save();
        targetCtx.globalAlpha = a.grain / 340;
        targetCtx.fillStyle = "#ffffff";
        const dots = Math.round(a.grain * 12);
        for (let i = 0; i < dots; i++) {
          const gx = ((i * 1973 + 31) % 997) / 997 * w;
          const gy = ((i * 3517 + 73) % 991) / 991 * h;
          targetCtx.fillRect(gx, gy, 2.5, 2.5);
        }
        targetCtx.restore();
      }
    }

    // 4. Doodle strokes
    drawStrokes(targetCtx, s.strokes, w, h);

    // 5. Layers (Templates, Text, Stickers, Tags, Photo Overlays)
    const nextBoxes = new Map();
    if (!comparingOriginal) {
      for (const ly of s.layers || []) {
        if (ly.hidden) continue;
        let box = null;
        if (ly.kind === "text") box = drawTextLayer(targetCtx, ly, w, h);
        else if (ly.kind === "image") box = drawOverlayImageLayer(targetCtx, ly, w, h);
        else box = drawStampLayer(targetCtx, ly, w, h);
        if (box) nextBoxes.set(ly.id, box);
      }
    }

    if (showSelection) {
      layerBoxes = nextBoxes;
      if (selectedLayerId && nextBoxes.has(selectedLayerId) && activeTool !== "doodle") {
        const b = nextBoxes.get(selectedLayerId);
        targetCtx.save();
        targetCtx.translate(b.cx, b.cy);
        targetCtx.rotate((b.rotation * Math.PI) / 180);
        targetCtx.strokeStyle = "#facc15";
        targetCtx.lineWidth = 3;
        targetCtx.setLineDash([10, 6]);
        targetCtx.strokeRect(-b.w / 2 - 8, -b.h / 2 - 8, b.w + 16, b.h + 16);
        // Corner handles
        targetCtx.setLineDash([]);
        targetCtx.fillStyle = "#facc15";
        for (const [hx, hy] of [[-b.w / 2 - 8, -b.h / 2 - 8], [b.w / 2 + 8, -b.h / 2 - 8], [-b.w / 2 - 8, b.h / 2 + 8], [b.w / 2 + 8, b.h / 2 + 8]]) {
          targetCtx.beginPath();
          targetCtx.arc(hx, hy, 8, 0, Math.PI * 2);
          targetCtx.fill();
        }
        targetCtx.restore();
      }
    }
  }

  function drawCanvas() {
    const s = slide();
    const [w, h] = getCanvasDimensions(s);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    renderSlideToContext(ctx, s, w, h, { showSelection: true });
    canvas.classList.toggle("is-drawing", activeTool === "doodle");
  }

  function selectedLayer() {
    return (slide().layers || []).find(l => l.id === selectedLayerId) || null;
  }

  function renderSelectionBar() {
    const ly = selectedLayer();
    if (!ly || activeTool === "doodle") {
      selBar.hidden = true;
      selBar.innerHTML = "";
      return;
    }
    selBar.hidden = false;
    selBar.innerHTML = `
      ${ly.kind === "text" || ly.kind === "stamp" || ly.kind === "tag" ? `<button type="button" class="ps-sel-btn is-accent" data-ps-sel="edit">Edit text</button>` : ""}
      <button type="button" class="ps-sel-btn" data-ps-sel="smaller">A−</button>
      <button type="button" class="ps-sel-btn" data-ps-sel="bigger">A+</button>
      <button type="button" class="ps-sel-btn" data-ps-sel="rotate">Rotate</button>
      <button type="button" class="ps-sel-btn" data-ps-sel="dup">Duplicate</button>
      <button type="button" class="ps-sel-btn is-danger" data-ps-sel="del">Delete</button>
    `;
    selBar.querySelectorAll("[data-ps-sel]").forEach(btn => {
      btn.onclick = () => {
        const act = btn.dataset.psSel;
        if (act === "edit") {
          if (ly.kind === "text") {
            openTool("text");
            textSubTab = "customize";
            renderSheet();
            setTimeout(() => root.querySelector("[data-ps-text-input]")?.focus(), 40);
          } else {
            const next = window.prompt("Edit label:", ly.text || "");
            if (next !== null && next.trim()) {
              ly.text = next.trim();
              pushHistory();
              drawCanvas();
            }
          }
        } else if (act === "smaller") {
          ly.scale = Math.max(0.35, Number((ly.scale || 1) - 0.14));
          pushHistory(); drawCanvas();
        } else if (act === "bigger") {
          ly.scale = Math.min(3.5, Number((ly.scale || 1) + 0.14));
          pushHistory(); drawCanvas();
        } else if (act === "rotate") {
          ly.rotation = ((ly.rotation || 0) + 15) % 360;
          pushHistory(); drawCanvas();
        } else if (act === "dup") {
          const copy = { ...structuredClone(ly), id: uid("ly"), x: Math.min(0.9, ly.x + 0.04), y: Math.min(0.9, ly.y + 0.04) };
          slide().layers.push(copy);
          selectedLayerId = copy.id;
          pushHistory(); renderSelectionBar(); drawCanvas();
        } else if (act === "del") {
          slide().layers = slide().layers.filter(item => item.id !== ly.id);
          selectedLayerId = null;
          pushHistory(); renderSelectionBar(); renderSheet(); drawCanvas();
        }
      };
    });
  }

  function applyTemplate(tpl) {
    const s = slide();
    // Remove previously applied template layers so switching templates feels instant & clean
    s.layers = s.layers.filter(l => !l.fromTemplate);

    const baseY = tpl.position === "bottom" ? 0.78 : tpl.position === "center" ? 0.5 : 0.2;
    const boxStyleMap = {
      magazine: "plain",
      "sticker-stroke": "sticker",
      ribbon: "solid",
      "glass-card": "solid",
      polaroid: "solid",
      "outline-stack": "outline",
      "pill-search": "pill",
      neon: "neon",
      "gradient-fill": "shadow",
      tape: "tape",
      editorial: "plain",
      "bold-block": "solid",
      "split-duo": "shadow",
      "retro-3d": "shadow",
      "minimal-mono": "plain",
      "stamp-seal": "solid",
      "comic-pop": "sticker",
      "glow-serif": "neon",
      handwritten: "plain",
    };

    if (tpl.badge) {
      s.layers.push({
        id: uid("tplb"),
        fromTemplate: true,
        kind: "stamp",
        text: tpl.badge,
        x: 0.5,
        y: Math.max(0.08, baseY - 0.085),
        scale: 0.92,
        rotation: 0,
        opacity: 100,
        blendMode: "source-over",
        bg: tpl.accent || "#facc15",
        color: "#111318",
      });
    }

    const mainLayer = {
      id: uid("tplm"),
      fromTemplate: true,
      kind: "text",
      text: tpl.title,
      x: 0.5,
      y: baseY,
      scale: 1,
      rotation: tpl.variant === "tape" ? -3 : 0,
      fontSize: tpl.title.length > 14 ? 54 : 68,
      font: tpl.font,
      weight: tpl.weight || 800,
      italic: tpl.italic,
      upper: tpl.upper,
      color: tpl.fg,
      bg: tpl.bg && tpl.bg !== "transparent" ? tpl.bg : tpl.accent,
      accent: tpl.accent,
      stroke: tpl.stroke || "",
      boxStyle: boxStyleMap[tpl.variant] || "plain",
      direction: "horizontal",
      align: "center",
      opacity: 100,
      blendMode: "source-over",
    };
    s.layers.push(mainLayer);

    if (tpl.subtitle) {
      s.layers.push({
        id: uid("tpls"),
        fromTemplate: true,
        kind: "text",
        text: tpl.subtitle,
        x: 0.5,
        y: Math.min(0.92, baseY + 0.085),
        scale: 1,
        rotation: 0,
        fontSize: 30,
        font: "'Plus Jakarta Sans', system-ui, sans-serif",
        weight: 600,
        italic: false,
        upper: false,
        color: "#ffffff",
        bg: "rgba(17,19,24,0.48)",
        accent: tpl.accent,
        stroke: "",
        boxStyle: "pill",
        direction: "horizontal",
        align: "center",
        opacity: 96,
        blendMode: "source-over",
      });
    }

    if (tpl.sparkles?.length) {
      tpl.sparkles.forEach((sp, i) => {
        s.layers.push({
          id: uid("tplsp"),
          fromTemplate: true,
          kind: "emoji",
          text: sp,
          x: i % 2 === 0 ? 0.16 : 0.84,
          y: Math.min(0.86, baseY + (i === 0 ? 0.12 : -0.04)),
          scale: 0.72,
          rotation: 0,
          opacity: 90,
          blendMode: "source-over",
        });
      });
    }

    selectedLayerId = mainLayer.id;
    recentTplIds = [tpl.id, ...recentTplIds.filter(id => id !== tpl.id)].slice(0, 18);
    writeJson(RECENTS_KEY, recentTplIds);
    pushHistory();
    renderSelectionBar();
    drawCanvas();
    toast(`Applied "${tpl.title}" — tap text to customize`);
  }

  function renderSlideBar() {
    slidesBar.innerHTML = `
      ${slides.map((sl, idx) => `
        <button type="button" class="ps-slide-thumb${idx === activeSlideIdx ? " is-active" : ""}" data-ps-slide="${idx}" aria-label="Slide ${idx + 1}">
          ${sl.imageUrl ? `<img src="${esc(sl.imageUrl)}" alt="">` : `<span style="display:grid;place-items:center;width:100%;height:100%;font-size:11px;font-weight:700;color:#fff">${idx + 1}</span>`}
        </button>
      `).join("")}
      <button type="button" class="ps-slide-add" data-ps-add-slide aria-label="Add photo slide" title="Add slide">+</button>
    `;
    slidesBar.querySelectorAll("[data-ps-slide]").forEach(btn => {
      btn.onclick = () => {
        activeSlideIdx = Number(btn.dataset.psSlide) || 0;
        selectedLayerId = null;
        renderSlideBar();
        renderSelectionBar();
        renderSheet();
        drawCanvas();
      };
    });
    slidesBar.querySelector("[data-ps-add-slide]").onclick = () => {
      addSlideInput.value = "";
      addSlideInput.click();
    };
  }

  function openTool(toolId) {
    activeTool = toolId;
    root.querySelectorAll("[data-ps-tool]").forEach(b => b.classList.toggle("is-active", b.dataset.psTool === toolId));
    if (!toolId) {
      sheetEl.hidden = true;
      bottomChrome.hidden = false;
      subtitleEl.textContent = "Tap any element to edit";
      drawCanvas();
      return;
    }
    bottomChrome.hidden = true;
    sheetEl.hidden = false;
    const titleMap = {
      templates: "Templates",
      text: "Text Studio",
      stickers: "Stickers & Stamps",
      filters: "Filters",
      adjust: "Adjust & Grade",
      layers: "Layers & Blend",
      tags: "Interactive Tags",
      doodle: "Doodle & Brush",
      cutout: "Cutout & Mask",
      crop: "Crop & Transform",
    };
    sheetTitle.textContent = titleMap[toolId] || "Studio";
    subtitleEl.textContent = toolId === "doodle" ? "Draw directly on the photo" : "Tap any element to edit";
    renderSheet();
    drawCanvas();
  }

  function renderSheet() {
    if (!activeTool) return;
    const s = slide();

    if (activeTool === "templates") {
      const catTabs = [{ id: "recents", label: "Recents" }, ...STUDIO_TEMPLATE_CATEGORIES];
      const list = tplCategory === "recents"
        ? recentTplIds.map(id => STUDIO_TEMPLATES.find(t => t.id === id)).filter(Boolean)
        : STUDIO_TEMPLATES.filter(t => t.category === tplCategory);

      sheetBody.innerHTML = `
        <div class="ps-tabs" role="tablist">
          ${catTabs.map(c => `<button type="button" class="ps-tab${tplCategory === c.id ? " is-on" : ""}" data-ps-tpl-cat="${c.id}">${esc(c.label)}</button>`).join("")}
        </div>
        <div class="ps-tpl-grid">
          ${list.length ? list.map(t => `
            <button type="button" class="ps-tpl-card" data-ps-tpl-id="${esc(t.id)}" style="background:${t.bg && t.bg !== "transparent" && t.bg.startsWith("#") ? `${t.bg}22` : "#1d1f27"}">
              ${t.badge ? `<span class="ps-tpl-badge" style="background:${esc(t.accent)};color:#111318">${esc(t.badge)}</span>` : ""}
              <span class="ps-tpl-title" style="font-family:${esc(t.font)};font-weight:${t.weight};color:${esc(t.fg)};${t.italic ? "font-style:italic;" : ""}${t.upper ? "text-transform:uppercase;" : ""}">${esc(t.title)}</span>
              ${t.subtitle ? `<span class="ps-tpl-sub">${esc(t.subtitle)}</span>` : ""}
            </button>
          `).join("") : `<p style="grid-column:1/-1;text-align:center;color:rgba(255,255,255,0.55);font-size:13px;padding:18px 0">Templates you use appear here for quick access.</p>`}
        </div>
      `;
      sheetBody.querySelectorAll("[data-ps-tpl-cat]").forEach(btn => {
        btn.onclick = () => { tplCategory = btn.dataset.psTplCat; renderSheet(); };
      });
      sheetBody.querySelectorAll("[data-ps-tpl-id]").forEach(btn => {
        btn.onclick = () => {
          const tpl = STUDIO_TEMPLATES.find(t => t.id === btn.dataset.psTplId);
          if (tpl) applyTemplate(tpl);
        };
      });
      return;
    }

    if (activeTool === "text") {
      let ly = selectedLayer();
      if (!ly || ly.kind !== "text") {
        ly = s.layers.find(l => l.kind === "text") || null;
        if (ly) selectedLayerId = ly.id;
      }
      const ensureTextLayer = (initialText = "Tap to edit") => {
        let cur = selectedLayer();
        if (cur && cur.kind === "text") return cur;
        cur = {
          id: uid("txt"),
          kind: "text",
          text: initialText,
          x: 0.5,
          y: 0.45,
          scale: 1,
          rotation: 0,
          fontSize: 60,
          font: "'Plus Jakarta Sans', system-ui, sans-serif",
          weight: 800,
          italic: false,
          upper: false,
          color: "#ffffff",
          bg: "#111318",
          accent: "#facc15",
          stroke: "",
          boxStyle: "plain",
          direction: "horizontal",
          align: "center",
          opacity: 100,
          blendMode: "source-over",
        };
        s.layers.push(cur);
        selectedLayerId = cur.id;
        pushHistory();
        renderSelectionBar();
        return cur;
      };

      const curVal = ly ? ly.text : "";
      let tabContent = "";
      if (textSubTab === "presets") {
        const quickPresets = STUDIO_TEMPLATES.slice(0, 18);
        tabContent = `
          <div class="ps-tpl-grid">
            ${quickPresets.map(t => `
              <button type="button" class="ps-tpl-card" data-ps-txt-preset="${esc(t.id)}">
                <span class="ps-tpl-title" style="font-family:${esc(t.font)};font-weight:${t.weight};color:${esc(t.fg)};${t.italic ? "font-style:italic;" : ""}${t.upper ? "text-transform:uppercase;" : ""}">${esc(t.title)}</span>
              </button>
            `).join("")}
          </div>
        `;
      } else if (textSubTab === "fonts") {
        const grp = STUDIO_FONT_GROUPS.find(g => g.id === fontGroup) || STUDIO_FONT_GROUPS[0];
        tabContent = `
          <div class="ps-tabs">
            ${STUDIO_FONT_GROUPS.map(g => `<button type="button" class="ps-tab${g.id === fontGroup ? " is-on" : ""}" data-ps-fgrp="${g.id}">${esc(g.label)}</button>`).join("")}
          </div>
          <div class="ps-tpl-grid">
            ${grp.fonts.map(f => `
              <button type="button" class="ps-tpl-card${ly?.font === f.family ? " is-picked" : ""}" data-ps-font="${esc(f.id)}">
                <span class="ps-tpl-title" style="font-family:${esc(f.family)};font-weight:${f.weight};${f.italic ? "font-style:italic;" : ""};color:#ffffff">${esc(f.label)}</span>
              </button>
            `).join("")}
          </div>
        `;
      } else {
        const curStyle = ly?.boxStyle || "plain";
        const curDir = ly?.direction || "horizontal";
        const curAlign = ly?.align || "center";
        tabContent = `
          <div class="ps-tabs">
            ${STUDIO_TEXT_BOX_STYLES.map(st => `<button type="button" class="ps-tab${curStyle === st.id ? " is-on" : ""}" data-ps-box-style="${st.id}">${st.label}</button>`).join("")}
          </div>
          <div class="ps-swatches">
            <label class="ps-color-picker" title="Custom color">
              <input type="color" data-ps-custom-color value="${esc(ly?.color || "#ffffff")}">
            </label>
            ${STUDIO_SWATCHES.map(hex => `<button type="button" class="ps-swatch${ly?.color === hex ? " is-on" : ""}" data-ps-swatch="${hex}" style="background:${hex}" aria-label="Color ${hex}"></button>`).join("")}
          </div>
          <div class="ps-seg-row">
            <span class="ps-seg-label">Direction</span>
            <div class="ps-seg-btns">
              ${[["horizontal", "Horizontal"], ["vertical", "Vertical"], ["arc", "Curved"]].map(([v, l]) => `<button type="button" class="ps-seg-btn${curDir === v ? " is-on" : ""}" data-ps-dir="${v}">${l}</button>`).join("")}
            </div>
          </div>
          <div class="ps-seg-row">
            <span class="ps-seg-label">Alignment</span>
            <div class="ps-seg-btns">
              ${[["left", "Left"], ["center", "Center"], ["right", "Right"]].map(([v, l]) => `<button type="button" class="ps-seg-btn${curAlign === v ? " is-on" : ""}" data-ps-align="${v}">${l}</button>`).join("")}
            </div>
          </div>
          <div class="ps-slider-row">
            <label>Text Size</label>
            <input type="range" min="24" max="130" value="${Math.round(ly?.fontSize || 60)}" data-ps-text-size>
            <span class="ps-slider-val">${Math.round(ly?.fontSize || 60)}</span>
          </div>
        `;
      }

      sheetBody.innerHTML = `
        <div class="ps-text-input-row">
          <input type="text" data-ps-text-input placeholder="Tap to enter text…" value="${esc(curVal)}">
          <button type="button" class="ps-mini-cta" data-ps-add-text-layer>+ New Text</button>
        </div>
        <div class="ps-subtabs">
          ${[["presets", "Presets"], ["fonts", "Fonts"], ["customize", "Customize"]].map(([id, l]) => `<button type="button" class="ps-subtab${textSubTab === id ? " is-on" : ""}" data-ps-tsub="${id}">${l}</button>`).join("")}
        </div>
        ${tabContent}
      `;

      const inp = sheetBody.querySelector("[data-ps-text-input]");
      inp.oninput = () => {
        const target = ensureTextLayer(inp.value || " ");
        target.text = inp.value;
        drawCanvas();
      };
      inp.onchange = () => pushHistory();
      sheetBody.querySelector("[data-ps-add-text-layer]").onclick = () => {
        const nl = {
          id: uid("txt"), kind: "text", text: inp.value.trim() || "Your headline",
          x: 0.5, y: 0.35 + (s.layers.length % 4) * 0.1, scale: 1, rotation: 0,
          fontSize: 60, font: "'Plus Jakarta Sans', system-ui, sans-serif", weight: 800,
          italic: false, upper: false, color: "#ffffff", bg: "#111318", accent: "#facc15",
          stroke: "", boxStyle: "plain", direction: "horizontal", align: "center", opacity: 100, blendMode: "source-over",
        };
        s.layers.push(nl);
        selectedLayerId = nl.id;
        pushHistory(); renderSelectionBar(); drawCanvas();
      };
      sheetBody.querySelectorAll("[data-ps-tsub]").forEach(b => {
        b.onclick = () => { textSubTab = b.dataset.psTsub; renderSheet(); };
      });
      sheetBody.querySelectorAll("[data-ps-txt-preset]").forEach(b => {
        b.onclick = () => {
          const tpl = STUDIO_TEMPLATES.find(t => t.id === b.dataset.psTxtPreset);
          if (!tpl) return;
          const target = ensureTextLayer(tpl.title);
          if (!inp.value.trim()) target.text = tpl.title;
          target.font = tpl.font; target.weight = tpl.weight; target.italic = tpl.italic;
          target.upper = tpl.upper; target.color = tpl.fg; target.accent = tpl.accent;
          target.stroke = tpl.stroke || "";
          if (tpl.bg && tpl.bg !== "transparent") target.bg = tpl.bg;
          pushHistory(); drawCanvas(); renderSheet();
        };
      });
      sheetBody.querySelectorAll("[data-ps-fgrp]").forEach(b => {
        b.onclick = () => { fontGroup = b.dataset.psFgrp; renderSheet(); };
      });
      sheetBody.querySelectorAll("[data-ps-font]").forEach(b => {
        b.onclick = () => {
          const allFonts = STUDIO_FONT_GROUPS.flatMap(g => g.fonts);
          const f = allFonts.find(item => item.id === b.dataset.psFont);
          if (!f) return;
          const target = ensureTextLayer();
          target.font = f.family; target.weight = f.weight; target.italic = Boolean(f.italic);
          pushHistory(); drawCanvas(); renderSheet();
        };
      });
      sheetBody.querySelectorAll("[data-ps-box-style]").forEach(b => {
        b.onclick = () => {
          const target = ensureTextLayer();
          target.boxStyle = b.dataset.psBoxStyle;
          pushHistory(); drawCanvas(); renderSheet();
        };
      });
      sheetBody.querySelectorAll("[data-ps-swatch]").forEach(b => {
        b.onclick = () => {
          const target = ensureTextLayer();
          target.color = b.dataset.psSwatch;
          pushHistory(); drawCanvas(); renderSheet();
        };
      });
      const cp = sheetBody.querySelector("[data-ps-custom-color]");
      if (cp) cp.oninput = () => { const target = ensureTextLayer(); target.color = cp.value; drawCanvas(); };
      sheetBody.querySelectorAll("[data-ps-dir]").forEach(b => {
        b.onclick = () => { const target = ensureTextLayer(); target.direction = b.dataset.psDir; pushHistory(); drawCanvas(); renderSheet(); };
      });
      sheetBody.querySelectorAll("[data-ps-align]").forEach(b => {
        b.onclick = () => { const target = ensureTextLayer(); target.align = b.dataset.psAlign; pushHistory(); drawCanvas(); renderSheet(); };
      });
      const sizeRange = sheetBody.querySelector("[data-ps-text-size]");
      if (sizeRange) {
        sizeRange.oninput = () => {
          const target = ensureTextLayer();
          target.fontSize = Number(sizeRange.value);
          sizeRange.nextElementSibling.textContent = String(target.fontSize);
          drawCanvas();
        };
        sizeRange.onchange = () => pushHistory();
      }
      return;
    }

    if (activeTool === "stickers") {
      const grp = STUDIO_STICKER_GROUPS.find(g => g.id === stickerGroup) || STUDIO_STICKER_GROUPS[0];
      sheetBody.innerHTML = `
        <div class="ps-tabs">
          ${STUDIO_STICKER_GROUPS.map(g => `<button type="button" class="ps-tab${g.id === stickerGroup ? " is-on" : ""}" data-ps-sgrp="${g.id}">${esc(g.label)}</button>`).join("")}
        </div>
        <div class="ps-sticker-grid">
          ${grp.items.map((st, idx) => st.kind === "emoji"
            ? `<button type="button" class="ps-sticker-emoji" data-ps-add-stk="${idx}">${st.label}</button>`
            : `<button type="button" class="ps-sticker-chip" data-ps-add-stk="${idx}" style="background:${esc(st.bg)};color:${esc(st.fg)}">${esc(st.label)}</button>`
          ).join("")}
        </div>
      `;
      sheetBody.querySelectorAll("[data-ps-sgrp]").forEach(b => {
        b.onclick = () => { stickerGroup = b.dataset.psSgrp; renderSheet(); };
      });
      sheetBody.querySelectorAll("[data-ps-add-stk]").forEach(b => {
        b.onclick = () => {
          const st = grp.items[Number(b.dataset.psAddStk)];
          if (!st) return;
          const nl = {
            id: uid("stk"), kind: st.kind, text: st.label,
            x: 0.5, y: 0.45, scale: 1, rotation: 0,
            bg: st.bg || "#facc15", color: st.fg || "#111318",
            opacity: 100, blendMode: "source-over",
          };
          s.layers.push(nl);
          selectedLayerId = nl.id;
          pushHistory(); renderSelectionBar(); drawCanvas();
        };
      });
      return;
    }

    if (activeTool === "filters") {
      const cat = STUDIO_FILTER_CATEGORIES.find(c => c.id === filterCat) || STUDIO_FILTER_CATEGORIES[0];
      const thumbSrc = s.imageUrl || "";
      sheetBody.innerHTML = `
        <div class="ps-tabs">
          ${STUDIO_FILTER_CATEGORIES.map(c => `<button type="button" class="ps-tab${c.id === filterCat ? " is-on" : ""}" data-ps-fcat="${c.id}">${esc(c.label)}</button>`).join("")}
        </div>
        <div class="ps-filter-strip">
          ${cat.items.map(f => `
            <button type="button" class="ps-filter-card${s.filterId === f.id ? " is-on" : ""}" data-ps-filter="${f.id}">
              <span class="ps-filter-thumb">
                ${thumbSrc ? `<img src="${esc(thumbSrc)}" alt="" style="filter:${esc(f.filter)}">` : `<span style="display:block;width:100%;height:100%;background:linear-gradient(135deg,#3b82f6,#f97316);filter:${esc(f.filter)}"></span>`}
              </span>
              <span>${esc(f.label)}</span>
            </button>
          `).join("")}
        </div>
      `;
      sheetBody.querySelectorAll("[data-ps-fcat]").forEach(b => {
        b.onclick = () => { filterCat = b.dataset.psFcat; renderSheet(); };
      });
      sheetBody.querySelectorAll("[data-ps-filter]").forEach(b => {
        b.onclick = () => {
          s.filterId = b.dataset.psFilter;
          pushHistory(); drawCanvas(); renderSheet();
        };
      });
      return;
    }

    if (activeTool === "adjust") {
      const def = STUDIO_ADJUST_DEFS.find(d => d.key === activeAdjustKey) || STUDIO_ADJUST_DEFS[0];
      const curVal = s.adjust[def.key] ?? def.def;
      sheetBody.innerHTML = `
        <div class="ps-slider-row">
          <label>${esc(def.label)}</label>
          <input type="range" min="${def.min}" max="${def.max}" value="${curVal}" data-ps-adj-range>
          <span class="ps-slider-val" data-ps-adj-val>${curVal}</span>
        </div>
        <div class="ps-adj-rail">
          <button type="button" class="ps-adj-btn" data-ps-auto-enhance>
            <span>Auto</span>
            <small style="font-size:9px;opacity:.7">Enhance</small>
          </button>
          <button type="button" class="ps-adj-btn" data-ps-adj-reset>
            <span>Reset</span>
            <small style="font-size:9px;opacity:.7">All</small>
          </button>
          ${STUDIO_ADJUST_DEFS.map(d => {
            const mod = (s.adjust[d.key] ?? d.def) !== d.def;
            return `<button type="button" class="ps-adj-btn${d.key === activeAdjustKey ? " is-on" : ""}${mod ? " is-modified" : ""}" data-ps-adj-key="${d.key}"><span>${esc(d.label)}</span></button>`;
          }).join("")}
        </div>
      `;
      const range = sheetBody.querySelector("[data-ps-adj-range]");
      const valEl = sheetBody.querySelector("[data-ps-adj-val]");
      range.oninput = () => {
        s.adjust[def.key] = Number(range.value);
        valEl.textContent = String(s.adjust[def.key]);
        drawCanvas();
      };
      range.onchange = () => pushHistory();
      sheetBody.querySelector("[data-ps-auto-enhance]").onclick = () => {
        s.adjust.brightness = 8;
        s.adjust.contrast = 16;
        s.adjust.saturation = 14;
        s.adjust.structure = 18;
        s.adjust.warmth = 6;
        pushHistory(); drawCanvas(); renderSheet();
        toast("Auto Enhance applied");
      };
      sheetBody.querySelector("[data-ps-adj-reset]").onclick = () => {
        s.adjust = defaultAdjust();
        pushHistory(); drawCanvas(); renderSheet();
      };
      sheetBody.querySelectorAll("[data-ps-adj-key]").forEach(b => {
        b.onclick = () => { activeAdjustKey = b.dataset.psAdjKey; renderSheet(); };
      });
      return;
    }

    if (activeTool === "layers") {
      const sel = selectedLayer();
      const reversed = [...(s.layers || [])].reverse();
      sheetBody.innerHTML = `
        <div style="display:flex;gap:8px">
          <button type="button" class="ps-mini-cta" data-ps-add-img-layer>+ Add Photo Layer</button>
          <button type="button" class="ps-tab" data-ps-add-txt-quick>+ Add Text</button>
        </div>
        ${sel ? `
          <div class="ps-slider-row">
            <label>Opacity</label>
            <input type="range" min="10" max="100" value="${Math.round(sel.opacity ?? 100)}" data-ps-ly-opacity>
            <span class="ps-slider-val">${Math.round(sel.opacity ?? 100)}%</span>
          </div>
          <div class="ps-tabs">
            ${STUDIO_BLEND_MODES.map(bm => `<button type="button" class="ps-tab${(sel.blendMode || "source-over") === bm ? " is-on" : ""}" data-ps-blend="${bm}">${BLEND_MODE_LABELS[bm]}</button>`).join("")}
          </div>
        ` : ""}
        <div class="ps-layers-list">
          ${reversed.length ? reversed.map(ly => `
            <div class="ps-layer-row${ly.id === selectedLayerId ? " is-selected" : ""}">
              <div class="ps-layer-info" data-ps-ly-select="${esc(ly.id)}">
                <b>${esc(ly.kind === "image" ? "Photo Layer" : (ly.text || ly.kind))}</b>
                <small>${esc(ly.kind)} · ${Math.round(ly.opacity ?? 100)}% · ${esc(BLEND_MODE_LABELS[ly.blendMode || "source-over"] || "Normal")}</small>
              </div>
              <button type="button" class="ps-layer-act" data-ps-ly-up="${esc(ly.id)}" title="Move up">↑</button>
              <button type="button" class="ps-layer-act" data-ps-ly-down="${esc(ly.id)}" title="Move down">↓</button>
              <button type="button" class="ps-layer-act" data-ps-ly-vis="${esc(ly.id)}" title="Toggle visibility">${ly.hidden ? "🙈" : "👁"}</button>
              <button type="button" class="ps-layer-act is-danger" data-ps-ly-del="${esc(ly.id)}" title="Delete">✕</button>
            </div>
          `).join("") : `<p style="color:rgba(255,255,255,0.55);font-size:13px;margin:6px 0">No overlay layers yet. Add a template, text, sticker, or photo layer.</p>`}
          <div class="ps-layer-row">
            <div class="ps-layer-info">
              <b>Background Photo</b>
              <small>Base canvas · Locked</small>
            </div>
          </div>
        </div>
      `;
      sheetBody.querySelector("[data-ps-add-img-layer]").onclick = () => { addOverlayInput.value = ""; addOverlayInput.click(); };
      sheetBody.querySelector("[data-ps-add-txt-quick]").onclick = () => openTool("text");
      const opRange = sheetBody.querySelector("[data-ps-ly-opacity]");
      if (opRange && sel) {
        opRange.oninput = () => {
          sel.opacity = Number(opRange.value);
          opRange.nextElementSibling.textContent = `${sel.opacity}%`;
          drawCanvas();
        };
        opRange.onchange = () => pushHistory();
      }
      sheetBody.querySelectorAll("[data-ps-blend]").forEach(b => {
        b.onclick = () => { if (!sel) return; sel.blendMode = b.dataset.psBlend; pushHistory(); drawCanvas(); renderSheet(); };
      });
      sheetBody.querySelectorAll("[data-ps-ly-select]").forEach(el => {
        el.onclick = () => { selectedLayerId = el.dataset.psLySelect; renderSelectionBar(); drawCanvas(); renderSheet(); };
      });
      sheetBody.querySelectorAll("[data-ps-ly-up]").forEach(b => {
        b.onclick = () => {
          const idx = s.layers.findIndex(l => l.id === b.dataset.psLyUp);
          if (idx >= 0 && idx < s.layers.length - 1) {
            [s.layers[idx], s.layers[idx + 1]] = [s.layers[idx + 1], s.layers[idx]];
            pushHistory(); drawCanvas(); renderSheet();
          }
        };
      });
      sheetBody.querySelectorAll("[data-ps-ly-down]").forEach(b => {
        b.onclick = () => {
          const idx = s.layers.findIndex(l => l.id === b.dataset.psLyDown);
          if (idx > 0) {
            [s.layers[idx], s.layers[idx - 1]] = [s.layers[idx - 1], s.layers[idx]];
            pushHistory(); drawCanvas(); renderSheet();
          }
        };
      });
      sheetBody.querySelectorAll("[data-ps-ly-vis]").forEach(b => {
        b.onclick = () => {
          const item = s.layers.find(l => l.id === b.dataset.psLyVis);
          if (item) { item.hidden = !item.hidden; pushHistory(); drawCanvas(); renderSheet(); }
        };
      });
      sheetBody.querySelectorAll("[data-ps-ly-del]").forEach(b => {
        b.onclick = () => {
          s.layers = s.layers.filter(l => l.id !== b.dataset.psLyDel);
          if (selectedLayerId === b.dataset.psLyDel) selectedLayerId = null;
          pushHistory(); renderSelectionBar(); drawCanvas(); renderSheet();
        };
      });
      return;
    }

    if (activeTool === "tags") {
      sheetBody.innerHTML = `
        <div class="ps-text-input-row">
          <input type="text" data-ps-tag-input placeholder="Tag a brand, spot, price, or friend (e.g. Nike Dunk · $120)">
          <button type="button" class="ps-mini-cta" data-ps-tag-add>Drop Tag</button>
        </div>
        <div class="ps-tabs">
          ${["📍 Location Spot", "🏷️ Outfit Item", "☕ Café Order", "🎶 Song ID", "✨ Mood Check"].map(preset => `<button type="button" class="ps-tab" data-ps-tag-preset="${esc(preset)}">${esc(preset)}</button>`).join("")}
        </div>
      `;
      const addTag = text => {
        const clean = String(text || "").trim();
        if (!clean) return;
        const nl = {
          id: uid("tag"), kind: "tag", text: clean,
          x: 0.45 + (s.layers.length % 3) * 0.08, y: 0.45 + (s.layers.length % 3) * 0.08,
          scale: 1, rotation: 0, opacity: 100, blendMode: "source-over",
        };
        s.layers.push(nl);
        selectedLayerId = nl.id;
        pushHistory(); renderSelectionBar(); drawCanvas();
      };
      const inp = sheetBody.querySelector("[data-ps-tag-input]");
      sheetBody.querySelector("[data-ps-tag-add]").onclick = () => { addTag(inp.value); inp.value = ""; };
      sheetBody.querySelectorAll("[data-ps-tag-preset]").forEach(b => {
        b.onclick = () => addTag(b.dataset.psTagPreset);
      });
      return;
    }

    if (activeTool === "doodle") {
      sheetBody.innerHTML = `
        <div class="ps-slider-row">
          <label>Brush Size</label>
          <input type="range" min="3" max="42" value="${brushSize}" data-ps-bsize>
          <span class="ps-slider-val">${brushSize}px</span>
        </div>
        <div class="ps-swatches">
          <label class="ps-color-picker"><input type="color" data-ps-bcustom value="${esc(brushColor)}"></label>
          ${STUDIO_SWATCHES.map(hex => `<button type="button" class="ps-swatch${brushColor === hex ? " is-on" : ""}" data-ps-bcolor="${hex}" style="background:${hex}"></button>`).join("")}
        </div>
        <div class="ps-brush-row">
          ${[
            ["solid", "Pen"],
            ["marker", "Highlighter"],
            ["neon", "Neon"],
            ["dashed", "Dashed"],
            ["arrow", "Arrow"],
            ["sparkle", "Sparkle"],
            ["eraser", "Eraser"],
          ].map(([id, label]) => `<button type="button" class="ps-brush-btn${brushTool === id ? " is-on" : ""}" data-ps-btool="${id}">${label}</button>`).join("")}
          <button type="button" class="ps-brush-btn" data-ps-bclear>Clear All</button>
        </div>
      `;
      const sr = sheetBody.querySelector("[data-ps-bsize]");
      sr.oninput = () => { brushSize = Number(sr.value); sr.nextElementSibling.textContent = `${brushSize}px`; };
      sheetBody.querySelector("[data-ps-bcustom]").oninput = e => { brushColor = e.target.value; };
      sheetBody.querySelectorAll("[data-ps-bcolor]").forEach(b => {
        b.onclick = () => { brushColor = b.dataset.psBcolor; if (brushTool === "eraser") brushTool = "solid"; renderSheet(); };
      });
      sheetBody.querySelectorAll("[data-ps-btool]").forEach(b => {
        b.onclick = () => { brushTool = b.dataset.psBtool; renderSheet(); };
      });
      sheetBody.querySelector("[data-ps-bclear]").onclick = () => {
        s.strokes = [];
        pushHistory(); drawCanvas();
      };
      return;
    }

    if (activeTool === "cutout") {
      sheetBody.innerHTML = `
        <div class="ps-tabs">
          ${[
            ["none", "Full Frame"],
            ["spotlight", "Smart Cutout"],
            ["rounded", "Rounded"],
            ["arch", "Arch"],
            ["circle", "Circle"],
            ["polaroid", "Polaroid"],
            ["heart", "Heart"],
            ["star", "Star"],
          ].map(([id, label]) => `<button type="button" class="ps-tab${s.cutoutMode === id ? " is-on" : ""}" data-ps-cut="${id}">${label}</button>`).join("")}
        </div>
        <div class="ps-tabs">
          ${[
            ["blur", "Blur BG"],
            ["#ffffff", "Clean White"],
            ["#111318", "Studio Black"],
            ["grad-sunset", "Sunset"],
            ["grad-ocean", "Ocean"],
            ["grad-gold", "Gold"],
          ].map(([bg, label]) => `<button type="button" class="ps-tab${s.cutoutBg === bg ? " is-on" : ""}" data-ps-cutbg="${bg}">${label}</button>`).join("")}
        </div>
      `;
      sheetBody.querySelectorAll("[data-ps-cut]").forEach(b => {
        b.onclick = () => { s.cutoutMode = b.dataset.psCut; pushHistory(); drawCanvas(); renderSheet(); };
      });
      sheetBody.querySelectorAll("[data-ps-cutbg]").forEach(b => {
        b.onclick = () => { s.cutoutBg = b.dataset.psCutbg; pushHistory(); drawCanvas(); renderSheet(); };
      });
      return;
    }

    if (activeTool === "canvas") {
      sheetBody.innerHTML = `
        <div class="ps-canvas-backdrop-grid">
          ${STUDIO_CANVAS_BACKDROPS.map(b => `
            <button type="button" class="ps-backdrop-card${s.bgBackdrop === b.id && !s.imageUrl ? " is-on" : ""}" data-ps-backdrop="${b.id}">
              <span class="ps-backdrop-swatch" style="background:${b.css}"></span>
              <span>${esc(b.label)}</span>
            </button>
          `).join("")}
        </div>
        <div class="ps-tabs">
          <label class="ps-tab" style="display:inline-flex;align-items:center;gap:6px;cursor:pointer">
            <span>Custom color</span>
            <input type="color" data-ps-canvas-custom value="${esc(s.bgColor || "#14161c")}" style="width:18px;height:18px;border:0;background:transparent;padding:0">
          </label>
          <button type="button" class="ps-tab" data-ps-canvas-upload>Replace with photo</button>
          ${s.imageUrl ? `<button type="button" class="ps-tab" data-ps-canvas-clear-img>Switch to text canvas</button>` : ""}
        </div>
      `;
      sheetBody.querySelectorAll("[data-ps-backdrop]").forEach(btn => {
        btn.onclick = () => {
          s.imageUrl = "";
          s.bgBackdrop = btn.dataset.psBackdrop;
          const preset = STUDIO_CANVAS_BACKDROPS.find(b => b.id === s.bgBackdrop);
          if (preset?.solid) s.bgColor = preset.solid;
          pushHistory(); drawCanvas(); renderSlideBar(); renderSheet();
        };
      });
      const customBg = sheetBody.querySelector("[data-ps-canvas-custom]");
      if (customBg) {
        customBg.oninput = () => {
          s.imageUrl = "";
          s.bgBackdrop = "custom";
          s.bgColor = customBg.value;
          drawCanvas();
        };
        customBg.onchange = () => { pushHistory(); renderSlideBar(); };
      }
      sheetBody.querySelector("[data-ps-canvas-upload]").onclick = () => {
        addSlideInput.dataset.replaceCurrent = "1";
        addSlideInput.value = "";
        addSlideInput.click();
      };
      const clearImgBtn = sheetBody.querySelector("[data-ps-canvas-clear-img]");
      if (clearImgBtn) {
        clearImgBtn.onclick = () => {
          s.imageUrl = "";
          if (!s.bgBackdrop || s.bgBackdrop === "custom") s.bgBackdrop = "obsidian";
          pushHistory(); drawCanvas(); renderSlideBar(); renderSheet();
        };
      }
      return;
    }

    if (activeTool === "crop") {
      sheetBody.innerHTML = `
        <div class="ps-tabs">
          ${["free", "1:1", "4:5", "3:4", "9:16", "16:9"].map(r => `<button type="button" class="ps-tab${s.cropRatio === r ? " is-on" : ""}" data-ps-ratio="${r}">${r.toUpperCase()}</button>`).join("")}
        </div>
        <div class="ps-slider-row">
          <label>Straighten</label>
          <input type="range" min="-45" max="45" value="${s.straighten || 0}" data-ps-straighten>
          <span class="ps-slider-val">${s.straighten || 0}°</span>
        </div>
        <div class="ps-tabs">
          <button type="button" class="ps-tab" data-ps-rot-l>↺ Rotate Left</button>
          <button type="button" class="ps-tab" data-ps-rot-r>↻ Rotate Right</button>
          <button type="button" class="ps-tab${s.flipH ? " is-on" : ""}" data-ps-flip-h>⇄ Flip H</button>
          <button type="button" class="ps-tab${s.flipV ? " is-on" : ""}" data-ps-flip-v>⇅ Flip V</button>
        </div>
      `;
      sheetBody.querySelectorAll("[data-ps-ratio]").forEach(b => {
        b.onclick = () => { s.cropRatio = b.dataset.psRatio; pushHistory(); drawCanvas(); renderSheet(); };
      });
      const stRange = sheetBody.querySelector("[data-ps-straighten]");
      stRange.oninput = () => {
        s.straighten = Number(stRange.value);
        stRange.nextElementSibling.textContent = `${s.straighten}°`;
        drawCanvas();
      };
      stRange.onchange = () => pushHistory();
      sheetBody.querySelector("[data-ps-rot-l]").onclick = () => { s.rotation = (s.rotation - 90 + 360) % 360; pushHistory(); drawCanvas(); };
      sheetBody.querySelector("[data-ps-rot-r]").onclick = () => { s.rotation = (s.rotation + 90) % 360; pushHistory(); drawCanvas(); };
      sheetBody.querySelector("[data-ps-flip-h]").onclick = () => { s.flipH = !s.flipH; pushHistory(); drawCanvas(); renderSheet(); };
      sheetBody.querySelector("[data-ps-flip-v]").onclick = () => { s.flipV = !s.flipV; pushHistory(); drawCanvas(); renderSheet(); };
    }
  }

  // Canvas Pointer Events: Direct Tap & Drag for Layers + Doodle Painting
  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (event.clientX - rect.left) / Math.max(1, rect.width))),
      y: Math.max(0, Math.min(1, (event.clientY - rect.top) / Math.max(1, rect.height))),
      px: ((event.clientX - rect.left) / Math.max(1, rect.width)) * canvas.width,
      py: ((event.clientY - rect.top) / Math.max(1, rect.height)) * canvas.height,
    };
  }

  function hitTestLayer(px, py) {
    const list = slide().layers || [];
    for (let i = list.length - 1; i >= 0; i--) {
      const ly = list[i];
      if (ly.hidden) continue;
      const b = layerBoxes.get(ly.id);
      if (!b) continue;
      const halfW = b.w / 2 + 16;
      const halfH = b.h / 2 + 16;
      if (Math.abs(px - b.cx) <= halfW && Math.abs(py - b.cy) <= halfH) return ly;
    }
    return null;
  }

  let lastTapTime = 0;
  let lastTapId = null;

  canvas.addEventListener("pointerdown", event => {
    const pt = canvasPoint(event);
    canvas.setPointerCapture?.(event.pointerId);

    if (activeTool === "doodle") {
      activeStroke = {
        id: uid("st"),
        tool: brushTool,
        color: brushColor,
        size: brushSize,
        opacity: brushOpacity,
        points: [{ x: pt.x, y: pt.y }],
      };
      slide().strokes.push(activeStroke);
      drawCanvas();
      return;
    }

    const hit = hitTestLayer(pt.px, pt.py);
    if (hit) {
      const now = Date.now();
      const isDoubleTap = hit.id === lastTapId && now - lastTapTime < 320;
      lastTapTime = now;
      lastTapId = hit.id;

      selectedLayerId = hit.id;
      dragState = { layer: hit, startX: pt.x, startY: pt.y, origX: hit.x, origY: hit.y, moved: false };
      canvas.classList.add("is-dragging");
      renderSelectionBar();
      drawCanvas();

      if (isDoubleTap && hit.kind === "text") {
        openTool("text");
        textSubTab = "customize";
        renderSheet();
        setTimeout(() => root.querySelector("[data-ps-text-input]")?.focus(), 40);
      }
    } else {
      selectedLayerId = null;
      renderSelectionBar();
      drawCanvas();
    }
  });

  canvas.addEventListener("pointermove", event => {
    const pt = canvasPoint(event);
    if (activeStroke) {
      activeStroke.points.push({ x: pt.x, y: pt.y });
      drawCanvas();
      return;
    }
    if (!dragState) return;
    const dx = pt.x - dragState.startX;
    const dy = pt.y - dragState.startY;
    if (Math.abs(dx) > 0.003 || Math.abs(dy) > 0.003) dragState.moved = true;
    let nx = Math.max(0.04, Math.min(0.96, dragState.origX + dx));
    let ny = Math.max(0.04, Math.min(0.96, dragState.origY + dy));
    if (Math.abs(nx - 0.5) < 0.018) nx = 0.5;
    if (Math.abs(ny - 0.5) < 0.018) ny = 0.5;
    dragState.layer.x = nx;
    dragState.layer.y = ny;
    drawCanvas();
  });

  const endPointer = () => {
    if (activeStroke) {
      activeStroke = null;
      pushHistory();
      return;
    }
    if (dragState) {
      const moved = dragState.moved;
      dragState = null;
      canvas.classList.remove("is-dragging");
      if (moved) pushHistory();
    }
  };
  canvas.addEventListener("pointerup", endPointer);
  canvas.addEventListener("pointercancel", endPointer);

  // Export composite slide to Blob + DataURL
  async function exportSlide(s) {
    const [w, h] = getCanvasDimensions(s);
    const out = document.createElement("canvas");
    out.width = w;
    out.height = h;
    const octx = out.getContext("2d");
    const prevCompare = comparingOriginal;
    comparingOriginal = false;
    renderSlideToContext(octx, s, w, h, { showSelection: false });
    comparingOriginal = prevCompare;
    const blob = await new Promise(resolve => out.toBlob(resolve, "image/png", 0.96));
    const dataUrl = out.toDataURL("image/png", 0.96);
    return { blob, dataUrl, width: w, height: h };
  }

  // Top bar & dock events
  root.querySelector("[data-ps-back]").onclick = () => {
    if (history.length <= 1) { closeEditor(); return; }
    exitPopoverOpen = !exitPopoverOpen;
    exitPop.hidden = !exitPopoverOpen;
  };
  root.querySelector("[data-ps-discard]").onclick = () => closeEditor();
  root.querySelector("[data-ps-save-draft]").onclick = async () => {
    const exported = await exportSlide(slide());
    const drafts = readJson(DRAFTS_KEY, []);
    drafts.unshift({ id: uid("draft"), savedAt: Date.now(), preview: exported.dataUrl.slice(0, 120000), slideCount: slides.length });
    writeJson(DRAFTS_KEY, drafts.slice(0, 8));
    onSaveDraft?.(exported);
    toast("Saved to Studio drafts");
    closeEditor();
  };

  const compareBtn = root.querySelector("[data-ps-compare]");
  const setCompare = on => {
    comparingOriginal = on;
    compareBtn.classList.toggle("is-active", on);
    drawCanvas();
  };
  compareBtn.addEventListener("pointerdown", () => setCompare(true));
  compareBtn.addEventListener("pointerup", () => setCompare(false));
  compareBtn.addEventListener("pointerleave", () => setCompare(false));
  compareBtn.addEventListener("pointercancel", () => setCompare(false));

  root.querySelector("[data-ps-quick-layers]").onclick = () => openTool(activeTool === "layers" ? null : "layers");
  root.querySelector("[data-ps-quick-crop]").onclick = () => openTool(activeTool === "crop" ? null : "crop");
  root.querySelector("[data-ps-download]").onclick = async () => {
    const { dataUrl } = await exportSlide(slide());
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `studio-pro-${Date.now()}.png`;
    a.click();
    toast("Exported high-res PNG");
  };

  const switchOneBtn = root.querySelector("[data-ps-switch-one]");
  if (switchOneBtn && typeof onSwitchToStudioOne === "function") {
    switchOneBtn.onclick = async () => {
      const exported = await exportSlide(slide());
      cleanup();
      onSwitchToStudioOne(exported);
    };
  }

  undoBtn.onclick = () => restoreHistory(-1);
  redoBtn.onclick = () => restoreHistory(1);
  root.querySelector("[data-ps-sheet-cancel]").onclick = () => openTool(null);
  root.querySelector("[data-ps-sheet-ok]").onclick = () => openTool(null);

  root.querySelectorAll("[data-ps-tool]").forEach(btn => {
    btn.onclick = () => {
      exitPopoverOpen = false;
      exitPop.hidden = true;
      openTool(btn.dataset.psTool);
    };
  });

  root.querySelector("[data-ps-apply]").onclick = async () => {
    const exported = await exportSlide(slide());
    const slidesExported = slides.length > 1
      ? await Promise.all(slides.map(item => exportSlide(item)))
      : [exported];
    cleanup();
    onApply?.({ ...exported, slidesExported });
  };

  addSlideInput.onchange = async () => {
    const file = addSlideInput.files?.[0];
    const replaceCurrent = addSlideInput.dataset.replaceCurrent === "1";
    delete addSlideInput.dataset.replaceCurrent;
    if (!file) return;
    const url = URL.createObjectURL(file);
    await loadImage(url);
    if (replaceCurrent) {
      slide().imageUrl = url;
    } else {
      slides.push(createSlide(url));
      activeSlideIdx = slides.length - 1;
      selectedLayerId = null;
    }
    pushHistory();
    renderSlideBar();
    drawCanvas();
    if (activeTool === "canvas") renderSheet();
  };

  addOverlayInput.onchange = async () => {
    const file = addOverlayInput.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    await loadImage(url);
    const nl = {
      id: uid("img"), kind: "image", imageUrl: url,
      x: 0.5, y: 0.5, scale: 1, rotation: 0, opacity: 100, blendMode: "source-over",
    };
    slide().layers.push(nl);
    selectedLayerId = nl.id;
    pushHistory(); renderSelectionBar(); drawCanvas(); renderSheet();
  };

  const onKeyDown = event => {
    if (event.key === "Escape") {
      if (exitPopoverOpen) { exitPopoverOpen = false; exitPop.hidden = true; }
      else if (activeTool) openTool(null);
      else closeEditor();
    } else if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z") {
      event.preventDefault();
      restoreHistory(event.shiftKey ? 1 : -1);
    }
  };
  document.addEventListener("keydown", onKeyDown);

  // Initial load
  Promise.all(slides.map(s => loadImage(s.imageUrl))).then(() => {
    pushHistory();
    renderSlideBar();
    drawCanvas();
    if (initialTool) {
      openTool(initialTool);
      if (initialTool === "text") {
        setTimeout(() => root.querySelector("[data-ps-text-input]")?.focus(), 60);
      }
    }
  });

  return { close: closeEditor };
}
