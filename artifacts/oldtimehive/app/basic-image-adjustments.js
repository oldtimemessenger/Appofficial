export const IMAGE_ADJUSTMENT_CONTROLS = [
  { key: "brightness", label: "Brightness", min: -40, max: 40, defaultValue: 0 },
  { key: "contrast", label: "Contrast", min: -40, max: 40, defaultValue: 0 },
  { key: "saturation", label: "Saturation", min: -50, max: 50, defaultValue: 0 },
  { key: "warmth", label: "Warmth", min: -40, max: 40, defaultValue: 0 },
];

export function defaultImageAdjustments() {
  return Object.fromEntries(IMAGE_ADJUSTMENT_CONTROLS.map(control => [control.key, control.defaultValue]));
}

export function normalizeImageAdjustments(value = {}) {
  if (!value || typeof value !== "object") value = {};
  const state = defaultImageAdjustments();
  for (const control of IMAGE_ADJUSTMENT_CONTROLS) {
    const next = Number(value[control.key]);
    if (Number.isFinite(next)) {
      state[control.key] = Math.min(control.max, Math.max(control.min, next));
    }
  }
  return state;
}

export function hasImageAdjustments(value = {}) {
  const state = normalizeImageAdjustments(value);
  return IMAGE_ADJUSTMENT_CONTROLS.some(control => state[control.key] !== control.defaultValue);
}

function drawCover(ctx, source, width, height, mirror) {
  const sourceWidth = source?.videoWidth || source?.naturalWidth || source?.width || 0;
  const sourceHeight = source?.videoHeight || source?.naturalHeight || source?.height || 0;
  if (!sourceWidth || !sourceHeight) return false;
  const scale = Math.max(width / sourceWidth, height / sourceHeight);
  const drawWidth = sourceWidth * scale;
  const drawHeight = sourceHeight * scale;
  const left = (width - drawWidth) / 2;
  const top = (height - drawHeight) / 2;
  ctx.save();
  if (mirror) {
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(source, left, top, drawWidth, drawHeight);
  ctx.restore();
  return true;
}

export class BasicImageAdjustmentRenderer {
  constructor(state = defaultImageAdjustments()) {
    this.state = normalizeImageAdjustments(state);
  }

  setState(patch = {}) {
    this.state = normalizeImageAdjustments({ ...this.state, ...patch });
    return { ...this.state };
  }

  reset() {
    this.state = defaultImageAdjustments();
    return { ...this.state };
  }

  renderFrame(canvas, source, {
    mirror = false,
    showOriginal = false,
    splitRatio = null,
    state = this.state,
  } = {}) {
    if (!canvas || !source) return false;
    const width = Math.max(1, Math.round(canvas.width || source.videoWidth || source.naturalWidth || 1));
    const height = Math.max(1, Math.round(canvas.height || source.videoHeight || source.naturalHeight || 1));
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return false;
    ctx.clearRect(0, 0, width, height);

    const drawAdjusted = () => {
      const adjusted = normalizeImageAdjustments(state);
      const brightness = Math.max(0.6, Math.min(1.4, 1 + adjusted.brightness / 100));
      const contrast = Math.max(0.6, Math.min(1.4, 1 + adjusted.contrast / 100));
      const saturation = Math.max(0, Math.min(1.6, 1 + adjusted.saturation / 100));
      ctx.save();
      ctx.filter = `brightness(${brightness}) contrast(${contrast}) saturate(${saturation})`;
      drawCover(ctx, source, width, height, mirror);
      ctx.filter = "none";
      if (adjusted.warmth) {
        const strength = Math.min(0.18, Math.abs(adjusted.warmth) / 250);
        ctx.globalCompositeOperation = "soft-light";
        ctx.fillStyle = adjusted.warmth > 0
          ? `rgba(255, 142, 68, ${strength})`
          : `rgba(80, 156, 255, ${strength})`;
        ctx.fillRect(0, 0, width, height);
      }
      ctx.restore();
    };

    if (showOriginal || !hasImageAdjustments(state)) {
      return drawCover(ctx, source, width, height, mirror);
    }
    if (Number.isFinite(splitRatio)) {
      drawCover(ctx, source, width, height, mirror);
      ctx.save();
      ctx.beginPath();
      ctx.rect(Math.max(0, Math.min(width, width * splitRatio)), 0, width, height);
      ctx.clip();
      drawAdjusted();
      ctx.restore();
      return true;
    }
    drawAdjusted();
    return true;
  }
}

export class BasicCallImageAdjustmentEngine {
  constructor() {
    this.renderer = new BasicImageAdjustmentRenderer();
    this.sourceVideo = null;
    this.rawStream = null;
    this.outputStream = null;
    this.canvas = null;
    this.frameId = 0;
    this.mirror = true;
  }

  getState() {
    return { ...this.renderer.state };
  }

  updateState(patch = {}) {
    return this.renderer.setState(patch);
  }

  reset() {
    return this.renderer.reset();
  }

  isActive() {
    return hasImageAdjustments(this.renderer.state);
  }

  attachSource(stream, { mirror = true } = {}) {
    if (!stream) return null;
    if (this.rawStream === stream && this.canvas) {
      this.mirror = mirror;
      return this.outputStream;
    }
    this.stop();
    this.rawStream = stream;
    this.mirror = mirror;
    this.sourceVideo = document.createElement("video");
    this.sourceVideo.muted = true;
    this.sourceVideo.playsInline = true;
    this.sourceVideo.autoplay = true;
    this.sourceVideo.srcObject = stream;
    this.canvas = document.createElement("canvas");
    this.canvas.width = 640;
    this.canvas.height = 480;
    this.outputStream = this.canvas.captureStream?.(24) || null;
    void this.sourceVideo.play().catch(() => {});

    const render = () => {
      if (!this.sourceVideo || !this.canvas) return;
      const width = this.sourceVideo.videoWidth || 640;
      const height = this.sourceVideo.videoHeight || 480;
      if (this.canvas.width !== width) this.canvas.width = width;
      if (this.canvas.height !== height) this.canvas.height = height;
      this.renderer.renderFrame(this.canvas, this.sourceVideo, { mirror: this.mirror });
      this.frameId = requestAnimationFrame(render);
    };
    this.frameId = requestAnimationFrame(render);
    return this.outputStream;
  }

  stop() {
    if (this.frameId) cancelAnimationFrame(this.frameId);
    this.frameId = 0;
    this.sourceVideo?.pause();
    if (this.sourceVideo) this.sourceVideo.srcObject = null;
    this.sourceVideo = null;
    this.canvas = null;
    this.rawStream = null;
    this.outputStream?.getTracks?.().forEach(track => track.stop());
    this.outputStream = null;
  }
}
