import "./portrait-camera-ui.css";
import {
  BasicImageAdjustmentRenderer,
  IMAGE_ADJUSTMENT_CONTROLS,
  defaultImageAdjustments,
  hasImageAdjustments,
} from "./basic-image-adjustments.js";

const ICONS = {
  sliders: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="2" fill="currentColor"/><circle cx="15" cy="12" r="2" fill="currentColor"/><circle cx="10" cy="18" r="2" fill="currentColor"/></svg>`,
  compare: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M12 3v18"/></svg>`,
  photo: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="7" width="13.5" height="13.5" rx="1.4"/><path d="M3.5 17.8 7.5 14 10.1 16.5 13.4 12.2 17 16.3"/><path d="M6.6 7 7.1 4.1a1.1 1.1 0 0 1 1.25-.9l11.1 1.85a1.1 1.1 0 0 1 .9 1.25l-1.9 11.4a1.1 1.1 0 0 1-1.25.9l-.2-.04"/></svg>`,
  close: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>`,
  upload: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3m-5 5 5-5 5 5M5 20h14"/></svg>`,
  reset: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>`,
  download: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M5 20h14"/></svg>`,
};

const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[char]));

function adjustmentMarkup(state, selectedKey = "brightness", prefix = "camera") {
  return `<div class="${prefix}-adjust-controls">
    <div class="${prefix}-adjust-tabs" role="tablist" aria-label="Image adjustments">
      ${IMAGE_ADJUSTMENT_CONTROLS.map(control => `<button
        type="button"
        class="${prefix}-adjust-tab${selectedKey === control.key ? " is-active" : ""}"
        data-adjust-key="${control.key}"
        role="tab"
        aria-selected="${selectedKey === control.key}"
      >${control.label}</button>`).join("")}
    </div>
    ${IMAGE_ADJUSTMENT_CONTROLS.map(control => `<label
      class="${prefix}-adjust-slider-row"
      data-adjust-row="${control.key}"
      ${selectedKey === control.key ? "" : "hidden"}
    >
      <span>${control.label}</span>
      <input
        type="range"
        min="${control.min}"
        max="${control.max}"
        step="1"
        value="${state[control.key] ?? control.defaultValue}"
        data-adjust-slider="${control.key}"
        aria-label="${control.label}"
      />
      <output data-adjust-value="${control.key}">${state[control.key] ?? control.defaultValue}</output>
    </label>`).join("")}
  </div>`;
}

function setCanvasSize(canvas, width, height, limit = Infinity) {
  const scale = Math.min(1, limit / Math.max(width, height));
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
}

// Live camera adjustments are global color controls only. No tracking or face
// detection is needed, and the original camera remains visible at neutral values.
export function mountLivePortraitCamera({
  stageEl,
  videoEl,
  isMirrored = () => true,
  onFixPhoto = null,
  compact = false,
  toast = () => {},
} = {}) {
  if (!stageEl || !videoEl) return null;
  stageEl.querySelector(".ot-basic-camera-ui")?.remove();

  const renderer = new BasicImageAdjustmentRenderer();
  let selectedKey = "brightness";
  let drawerOpen = false;
  let comparingOriginal = false;
  let disposed = false;
  let frameId = 0;

  const ui = document.createElement("div");
  ui.className = `ot-basic-camera-ui${compact ? " is-compact" : ""}`;
  ui.innerHTML = `
    <canvas class="ot-basic-camera-canvas" aria-hidden="true"></canvas>
    <div class="ot-basic-camera-actions" role="toolbar" aria-label="Camera adjustments">
      <button type="button" class="ot-basic-camera-button" data-camera-adjust aria-expanded="false">
        ${ICONS.sliders}<span>Adjust</span>
      </button>
      <button type="button" class="ot-basic-camera-button" data-camera-compare aria-label="Hold to compare original">
        ${ICONS.compare}<span>Compare</span>
      </button>
      <button type="button" class="ot-basic-camera-button" data-camera-fix>
        ${ICONS.photo}<span>Fix Photo</span>
      </button>
    </div>
    <section class="ot-basic-camera-drawer" data-camera-drawer hidden aria-label="Basic image adjustments">
      <div class="ot-basic-camera-drawer-top">
        <strong>Adjust</strong>
        <button type="button" data-camera-reset>${ICONS.reset}<span>Reset</span></button>
      </div>
      ${adjustmentMarkup(renderer.state, selectedKey)}
    </section>
    <p class="ot-basic-camera-status" data-camera-status aria-live="polite"></p>
  `;
  stageEl.append(ui);

  const canvas = ui.querySelector(".ot-basic-camera-canvas");
  const drawer = ui.querySelector("[data-camera-drawer]");
  const adjustButton = ui.querySelector("[data-camera-adjust]");
  const compareButton = ui.querySelector("[data-camera-compare]");
  const status = ui.querySelector("[data-camera-status]");

  const render = () => {
    if (disposed) return;
    const width = videoEl.videoWidth || stageEl.clientWidth || 1;
    const height = videoEl.videoHeight || stageEl.clientHeight || 1;
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    renderer.renderFrame(canvas, videoEl, {
      mirror: Boolean(isMirrored()),
      showOriginal: comparingOriginal,
    });
    const visible = hasImageAdjustments(renderer.state) || comparingOriginal;
    canvas.classList.toggle("is-visible", visible);
    status.textContent = hasImageAdjustments(renderer.state) ? "Adjustments on" : "Original camera";
    frameId = requestAnimationFrame(render);
  };
  frameId = requestAnimationFrame(render);

  const setDrawer = open => {
    drawerOpen = open;
    drawer.hidden = !open;
    adjustButton.setAttribute("aria-expanded", String(open));
    ui.classList.toggle("has-drawer", open);
  };
  adjustButton.addEventListener("click", () => setDrawer(!drawerOpen));
  ui.querySelector("[data-camera-fix]").addEventListener("click", () => {
    if (typeof onFixPhoto === "function") onFixPhoto();
    else toast("Open a photo to adjust it.");
  });
  ui.querySelector("[data-camera-reset]").addEventListener("click", () => {
    renderer.reset();
    for (const input of ui.querySelectorAll("[data-adjust-slider]")) {
      input.value = "0";
      const output = ui.querySelector(`[data-adjust-value="${input.dataset.adjustSlider}"]`);
      if (output) output.value = "0";
    }
  });

  compareButton.addEventListener("pointerdown", event => {
    if (event.button !== undefined && event.button !== 0) return;
    comparingOriginal = true;
    compareButton.setAttribute("aria-pressed", "true");
  });
  const releaseCompare = () => {
    comparingOriginal = false;
    compareButton.setAttribute("aria-pressed", "false");
  };
  compareButton.addEventListener("pointerup", releaseCompare);
  compareButton.addEventListener("pointercancel", releaseCompare);
  compareButton.addEventListener("pointerleave", releaseCompare);
  compareButton.addEventListener("keydown", event => {
    if (event.key === " " || event.key === "Enter") comparingOriginal = true;
  });
  compareButton.addEventListener("keyup", releaseCompare);

  ui.querySelectorAll("[data-adjust-key]").forEach(button => {
    button.addEventListener("click", () => {
      selectedKey = button.dataset.adjustKey;
      ui.querySelectorAll("[data-adjust-key]").forEach(tab => {
        const active = tab === button;
        tab.classList.toggle("is-active", active);
        tab.setAttribute("aria-selected", String(active));
      });
      ui.querySelectorAll("[data-adjust-row]").forEach(row => {
        row.hidden = row.dataset.adjustRow !== selectedKey;
      });
    });
  });
  ui.querySelectorAll("[data-adjust-slider]").forEach(input => {
    input.addEventListener("input", () => {
      const value = Number(input.value);
      renderer.setState({ [input.dataset.adjustSlider]: value });
      const output = ui.querySelector(`[data-adjust-value="${input.dataset.adjustSlider}"]`);
      if (output) output.value = String(value);
    });
  });

  return {
    getState: () => ({ ...renderer.state }),
    isActive: () => hasImageAdjustments(renderer.state),
    capturePhotoCanvas(width, height) {
      const output = document.createElement("canvas");
      setCanvasSize(output, width || videoEl.videoWidth, height || videoEl.videoHeight);
      renderer.renderFrame(output, videoEl, { mirror: Boolean(isMirrored()), state: renderer.state });
      return output;
    },
    captureStream(frameRate = 30) {
      return canvas.captureStream?.(frameRate) || null;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(frameId);
      ui.remove();
    },
  };
}

let activePhotoStudio = null;

export function closePhotoFixStudio() {
  activePhotoStudio?.close();
  activePhotoStudio = null;
}

export function openPhotoFixStudio({
  imageUrl = "",
  confirmLabel = "Use Photo",
  onApply = () => {},
  toast = () => {},
} = {}) {
  closePhotoFixStudio();

  const renderer = new BasicImageAdjustmentRenderer();
  const root = document.createElement("div");
  root.className = "ot-photo-adjust-studio";
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-modal", "true");
  root.setAttribute("aria-label", "Photo adjustments");
  root.innerHTML = `
    <header class="ot-photo-adjust-header">
      <button type="button" class="ot-photo-adjust-icon" data-photo-close aria-label="Close">${ICONS.close}</button>
      <div><strong>Photo Adjustments</strong><small data-photo-status>Choose a photo to begin</small></div>
      <button type="button" class="ot-photo-adjust-icon" data-photo-download aria-label="Download adjusted photo" disabled>${ICONS.download}</button>
    </header>
    <main class="ot-photo-adjust-main">
      <div class="ot-photo-adjust-preview" data-photo-preview>
        <canvas data-photo-canvas></canvas>
        <div class="ot-photo-adjust-empty" data-photo-empty>
          <span>${ICONS.upload}</span>
          <strong>Adjust a photo</strong>
          <small>Use brightness, contrast, saturation, and warmth.</small>
          <button type="button" data-photo-pick>Choose Photo</button>
        </div>
        <span class="ot-photo-adjust-original" data-photo-original hidden>Original</span>
        <div class="ot-photo-adjust-split" data-photo-split hidden></div>
      </div>
      <input type="file" data-photo-file accept="image/*" hidden />
      <div class="ot-photo-compare" data-photo-compare hidden>
        <span>Before</span>
        <input type="range" min="0" max="100" value="50" data-photo-split-range aria-label="Before and after split" />
        <span>After</span>
      </div>
    </main>
    <footer class="ot-photo-adjust-footer">
      <div class="ot-photo-adjust-tools">
        ${adjustmentMarkup(renderer.state, "brightness", "photo")}
      </div>
      <div class="ot-photo-adjust-actions">
        <button type="button" class="ot-photo-adjust-secondary" data-photo-pick>${ICONS.upload}<span>Choose Photo</span></button>
        <button type="button" class="ot-photo-adjust-secondary" data-photo-compare aria-pressed="false">${ICONS.compare}<span>Compare</span></button>
        <button type="button" class="ot-photo-adjust-secondary" data-photo-reset>${ICONS.reset}<span>Reset</span></button>
        <button type="button" class="ot-photo-adjust-primary" data-photo-apply disabled>${esc(confirmLabel)}</button>
      </div>
    </footer>
  `;
  document.body.append(root);

  const canvas = root.querySelector("[data-photo-canvas]");
  const image = new Image();
  const fileInput = root.querySelector("[data-photo-file]");
  const status = root.querySelector("[data-photo-status]");
  const empty = root.querySelector("[data-photo-empty]");
  const compare = root.querySelector("[data-photo-compare]");
  const split = root.querySelector("[data-photo-split]");
  const originalLabel = root.querySelector("[data-photo-original]");
  const applyButton = root.querySelector("[data-photo-apply]");
  const downloadButton = root.querySelector("[data-photo-download]");
  let sourceUrl = "";
  let compareActive = false;
  let splitRatio = 0.5;
  let selectedKey = "brightness";
  let closed = false;

  const render = () => {
    if (!image.complete || !image.naturalWidth) return;
    setCanvasSize(canvas, image.naturalWidth, image.naturalHeight, 6000);
    renderer.renderFrame(canvas, image, {
      splitRatio: compareActive ? splitRatio : null,
      state: renderer.state,
    });
    if (split) split.style.left = `${splitRatio * 100}%`;
  };

  const setImage = url => {
    if (sourceUrl.startsWith("blob:")) URL.revokeObjectURL(sourceUrl);
    sourceUrl = url;
    image.onload = () => {
      empty.hidden = true;
      canvas.hidden = false;
      status.textContent = `${image.naturalWidth} × ${image.naturalHeight}`;
      applyButton.disabled = false;
      downloadButton.disabled = false;
      compare.hidden = false;
      render();
    };
    image.onerror = () => {
      status.textContent = "Could not open that image";
      toast("Could not open that image. Choose another file.");
    };
    image.src = url;
  };

  const setCompare = enabled => {
    compareActive = enabled;
    root.querySelector("[data-photo-compare]").setAttribute("aria-pressed", String(enabled));
    originalLabel.hidden = !enabled;
    split.hidden = !enabled;
    render();
  };

  root.querySelectorAll("[data-photo-pick]").forEach(button => {
    button.addEventListener("click", () => fileInput.click());
  });
  fileInput.addEventListener("change", () => {
    const file = fileInput.files?.[0];
    if (file) setImage(URL.createObjectURL(file));
    fileInput.value = "";
  });
  root.querySelector("[data-photo-close]").addEventListener("click", closePhotoFixStudio);
  root.querySelector("[data-photo-compare]").addEventListener("click", () => setCompare(!compareActive));
  root.querySelector("[data-photo-split-range]").addEventListener("input", event => {
    splitRatio = Number(event.target.value) / 100;
    render();
  });
  root.querySelector("[data-photo-reset]").addEventListener("click", () => {
    renderer.reset();
    for (const input of root.querySelectorAll("[data-adjust-slider]")) {
      input.value = "0";
      const output = root.querySelector(`[data-adjust-value="${input.dataset.adjustSlider}"]`);
      if (output) output.value = "0";
    }
    render();
  });
  root.querySelectorAll("[data-adjust-key]").forEach(button => {
    button.addEventListener("click", () => {
      selectedKey = button.dataset.adjustKey;
      root.querySelectorAll("[data-adjust-key]").forEach(tab => {
        const active = tab === button;
        tab.classList.toggle("is-active", active);
        tab.setAttribute("aria-selected", String(active));
      });
      root.querySelectorAll("[data-adjust-row]").forEach(row => {
        row.hidden = row.dataset.adjustRow !== selectedKey;
      });
    });
  });
  root.querySelectorAll("[data-adjust-slider]").forEach(input => {
    input.addEventListener("input", () => {
      const value = Number(input.value);
      renderer.setState({ [input.dataset.adjustSlider]: value });
      const output = root.querySelector(`[data-adjust-value="${input.dataset.adjustSlider}"]`);
      if (output) output.value = String(value);
      render();
    });
  });
  const exportBlob = () => new Promise((resolve, reject) => {
    if (!image.naturalWidth) return reject(new Error("Choose a photo first."));
    render();
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("Could not export this photo.")), "image/png");
  });
  downloadButton.addEventListener("click", async () => {
    try {
      const blob = await exportBlob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "oldtime-adjusted-photo.png";
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      toast(error.message || "Could not download this photo.");
    }
  });
  applyButton.addEventListener("click", async () => {
    try {
      const blob = await exportBlob();
      await onApply({ blob, canvas, adjustments: { ...renderer.state } });
      closePhotoFixStudio();
    } catch (error) {
      toast(error.message || "Could not use this photo.");
    }
  });
  const onKeydown = event => {
    if (event.key === "Escape" && !closed) closePhotoFixStudio();
  };
  document.addEventListener("keydown", onKeydown);

  activePhotoStudio = {
    close() {
      if (closed) return;
      closed = true;
      document.removeEventListener("keydown", onKeydown);
      if (sourceUrl.startsWith("blob:")) URL.revokeObjectURL(sourceUrl);
      root.remove();
      if (activePhotoStudio === this) activePhotoStudio = null;
    },
  };

  canvas.hidden = true;
  if (imageUrl) setImage(imageUrl);
  return activePhotoStudio;
}
