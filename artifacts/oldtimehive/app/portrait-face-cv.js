// Oldtime Open-Source Classical Face & Portrait Analyzer (Zero-AI, Zero-ML, Zero-Network)
// Combines optional W3C Shape Detection FaceDetector API with a pure classical computer vision
// pipeline: illumination-compensated YCbCr inclusive skin segmentation (Fitzpatrick I-VI,
// low-light adaptive) + Viola-Jones summed-area table (integral image) Haar-like facial
// invariants + bilateral symmetry scoring + gradient anatomical zone refinement + EMA tracking.

const WORK_W = 96;
const WORK_H = 128;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;

function rectSum(sat, stride, x0, y0, x1, y1) {
  const ax = clamp(Math.floor(x0), 0, WORK_W);
  const ay = clamp(Math.floor(y0), 0, WORK_H);
  const bx = clamp(Math.floor(x1), ax, WORK_W);
  const by = clamp(Math.floor(y1), ay, WORK_H);
  return sat[by * stride + bx] - sat[ay * stride + bx] - sat[by * stride + ax] + sat[ay * stride + ax];
}

function rectMean(sat, stride, x0, y0, x1, y1) {
  const ax = clamp(Math.floor(x0), 0, WORK_W);
  const ay = clamp(Math.floor(y0), 0, WORK_H);
  const bx = clamp(Math.floor(x1), ax, WORK_W);
  const by = clamp(Math.floor(y1), ay, WORK_H);
  const area = Math.max(1, (bx - ax) * (by - ay));
  return (sat[by * stride + bx] - sat[ay * stride + bx] - sat[by * stride + ax] + sat[ay * stride + ax]) / area;
}

// Derive anatomical facial zones from a normalized face box (0..1) + optional local luminance refinement.
export function buildFaceLandmarks(box, lumBuf = null, w = WORK_W, h = WORK_H) {
  const { x, y, width, height } = box;
  const cx = x + width * 0.5;
  const cy = y + height * 0.5;

  // Baseline anatomical proportions (classic anthropometric ratios)
  let leftEyeX = x + width * 0.32;
  let rightEyeX = x + width * 0.68;
  let eyeY = y + height * 0.37;

  // Refine eye centers using local dark minima inside left & right upper-mid eye search boxes
  if (lumBuf && w > 0 && h > 0) {
    const refineEye = (rx0, rx1, ry0, ry1, defX, defY) => {
      const ix0 = clamp(Math.floor(rx0 * w), 1, w - 2);
      const ix1 = clamp(Math.ceil(rx1 * w), ix0 + 1, w - 1);
      const iy0 = clamp(Math.floor(ry0 * h), 1, h - 2);
      const iy1 = clamp(Math.ceil(ry1 * h), iy0 + 1, h - 1);
      let bestScore = Infinity;
      let bestX = defX;
      let bestY = defY;
      for (let py = iy0; py < iy1; py++) {
        for (let px = ix0; px < ix1; px++) {
          const idx = py * w + px;
          // Local 3x3 mean (eye socket / pupil is locally darker than surrounding lid & cheek)
          const local = (
            lumBuf[idx] * 2 +
            lumBuf[idx - 1] + lumBuf[idx + 1] +
            lumBuf[idx - w] + lumBuf[idx + w]
          ) / 6;
          // Gentle distance prior toward expected anatomical position
          const nx = (px + 0.5) / w;
          const ny = (py + 0.5) / h;
          const distPenalty = Math.hypot((nx - defX) / Math.max(0.05, width), (ny - defY) / Math.max(0.05, height)) * 18;
          const score = local + distPenalty;
          if (score < bestScore) {
            bestScore = score;
            bestX = nx;
            bestY = ny;
          }
        }
      }
      return { x: lerp(defX, bestX, 0.55), y: lerp(defY, bestY, 0.55) };
    };

    const le = refineEye(x + width * 0.19, x + width * 0.45, y + height * 0.28, y + height * 0.46, leftEyeX, eyeY);
    const re = refineEye(x + width * 0.55, x + width * 0.81, y + height * 0.28, y + height * 0.46, rightEyeX, eyeY);
    leftEyeX = le.x;
    rightEyeX = re.x;
    eyeY = (le.y + re.y) * 0.5;
  }

  return {
    box: { x, y, width, height },
    center: { x: cx, y: cy },
    oval: { cx, cy: y + height * 0.49, rx: width * 0.49, ry: height * 0.56 },
    forehead: { x: cx, y: y + height * 0.21, rx: width * 0.34, ry: height * 0.14 },
    leftEye: { x: leftEyeX, y: eyeY, rx: width * 0.115, ry: height * 0.058 },
    rightEye: { x: rightEyeX, y: eyeY, rx: width * 0.115, ry: height * 0.058 },
    noseBridge: { x: cx, y: y + height * 0.47, rx: width * 0.075, ry: height * 0.16 },
    leftCheek: { x: x + width * 0.27, y: y + height * 0.56, rx: width * 0.16, ry: height * 0.115 },
    rightCheek: { x: x + width * 0.73, y: y + height * 0.56, rx: width * 0.16, ry: height * 0.115 },
    mouth: { x: cx, y: y + height * 0.75, rx: width * 0.19, ry: height * 0.068 },
    jawline: { x: cx, y: y + height * 0.84, rx: width * 0.42, ry: height * 0.18 },
    confidence: box.confidence ?? 0.8,
  };
}

function smoothFace(prev, next, alpha = 0.28) {
  if (!prev) return next;
  const lerpPt = (a, b) => ({
    x: lerp(a.x, b.x, alpha),
    y: lerp(a.y, b.y, alpha),
    ...(a.rx !== undefined ? { rx: lerp(a.rx, b.rx, alpha), ry: lerp(a.ry, b.ry, alpha) } : {}),
  });
  return {
    box: {
      x: lerp(prev.box.x, next.box.x, alpha),
      y: lerp(prev.box.y, next.box.y, alpha),
      width: lerp(prev.box.width, next.box.width, alpha),
      height: lerp(prev.box.height, next.box.height, alpha),
    },
    center: lerpPt(prev.center, next.center),
    oval: {
      cx: lerp(prev.oval.cx, next.oval.cx, alpha),
      cy: lerp(prev.oval.cy, next.oval.cy, alpha),
      rx: lerp(prev.oval.rx, next.oval.rx, alpha),
      ry: lerp(prev.oval.ry, next.oval.ry, alpha),
    },
    forehead: lerpPt(prev.forehead, next.forehead),
    leftEye: lerpPt(prev.leftEye, next.leftEye),
    rightEye: lerpPt(prev.rightEye, next.rightEye),
    noseBridge: lerpPt(prev.noseBridge, next.noseBridge),
    leftCheek: lerpPt(prev.leftCheek, next.leftCheek),
    rightCheek: lerpPt(prev.rightCheek, next.rightCheek),
    mouth: lerpPt(prev.mouth, next.mouth),
    jawline: lerpPt(prev.jawline, next.jawline),
    confidence: lerp(prev.confidence, next.confidence, alpha),
  };
}

// Compute pure classical skin + integral image Haar portrait face detection from ImageData (WORK_W x WORK_H).
function detectFaceClassical(imageData) {
  const { data, width: W, height: H } = imageData;
  const total = W * H;
  const lum = new Float32Array(total);
  const skin = new Float32Array(total);

  // Pass 1: measure mean luminance so low-light frames (night/car selfies) receive adaptive gamma lift
  let lumSum = 0;
  for (let i = 0, p = 0; i < total; i++, p += 4) {
    const y = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
    lum[i] = y;
    lumSum += y;
  }
  const meanLum = lumSum / total;
  const darkBoost = meanLum < 82 ? clamp(82 / Math.max(18, meanLum), 1.0, 2.8) : 1.0;

  // Pass 2: illumination-compensated inclusive YCbCr + warm-chroma skin probability map
  // Works reliably across Fitzpatrick I-VI including deep brown skin in dim lighting.
  let skinPixelTotal = 0;
  for (let i = 0, p = 0; i < total; i++, p += 4) {
    const r = Math.min(255, data[p] * darkBoost);
    const g = Math.min(255, data[p + 1] * darkBoost);
    const b = Math.min(255, data[p + 2] * darkBoost);
    const y = 0.299 * r + 0.587 * g + 0.114 * b;
    const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
    const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
    lum[i] = y;

    // Soft Gaussian-like skin likelihood in YCbCr chroma space (inclusive of deep & olive tones)
    const inChroma = cb >= 72 && cb <= 136 && cr >= 131 && cr <= 186;
    const warmDom = r >= g * 0.88 && r >= b * 0.96 && (r - b) >= 6;
    const validY = y >= 18 && y <= 248;
    if (inChroma && warmDom && validY) {
      // Score closer to ideal skin chroma manifold higher
      const cbDist = Math.abs(cb - 106) / 30;
      const crDist = Math.abs(cr - 152) / 28;
      const weight = clamp(1.15 - 0.45 * (cbDist + crDist), 0.2, 1.0);
      skin[i] = weight;
      skinPixelTotal += weight;
    } else {
      skin[i] = 0;
    }
  }

  // Build Summed-Area Tables (Integral Images) in O(W*H)
  const stride = W + 1;
  const satLum = new Float64Array((H + 1) * stride);
  const satSkin = new Float64Array((H + 1) * stride);
  for (let y = 0; y < H; y++) {
    let rowL = 0;
    let rowS = 0;
    const rowOff = (y + 1) * stride;
    const prevOff = y * stride;
    for (let x = 0; x < W; x++) {
      const idx = y * W + x;
      rowL += lum[idx];
      rowS += skin[idx];
      satLum[rowOff + x + 1] = satLum[prevOff + x + 1] + rowL;
      satSkin[rowOff + x + 1] = satSkin[prevOff + x + 1] + rowS;
    }
  }

  // Multi-scale Viola-Jones inspired sliding window with facial Haar contrast + symmetry + skin density
  const scales = [0.26, 0.34, 0.44, 0.56, 0.70];
  let best = null;
  let bestScore = 0.26; // Minimum confidence threshold

  for (const scale of scales) {
    const bw = Math.round(W * scale);
    const bh = Math.round(bw * 1.24);
    if (bh > H - 4 || bw < 16) continue;
    const stepX = Math.max(3, Math.round(bw * 0.14));
    const stepY = Math.max(3, Math.round(bh * 0.14));

    for (let y = 2; y <= H - bh - 2; y += stepY) {
      for (let x = 2; x <= W - bw - 2; x += stepX) {
        const innerSkin = rectMean(satSkin, stride, x + bw * 0.14, y + bh * 0.12, x + bw * 0.86, y + bh * 0.86);
        if (skinPixelTotal > total * 0.03 && innerSkin < 0.18) continue;

        // Hair/background ring outside top & sides should generally have lower skin density than face core
        const outerLeft = rectMean(satSkin, stride, Math.max(0, x - bw * 0.22), y + bh * 0.1, x, y + bh * 0.85);
        const outerRight = rectMean(satSkin, stride, x + bw, y + bh * 0.1, Math.min(W, x + bw * 1.22), y + bh * 0.85);
        const outerTop = rectMean(satSkin, stride, x + bw * 0.15, Math.max(0, y - bh * 0.18), x + bw * 0.85, y + bh * 0.05);
        const borderSkin = (outerLeft + outerRight + outerTop) / 3;
        const figureGround = clamp((innerSkin - borderSkin * 0.65) * 1.2, 0, 1);

        // Haar feature 1: Eye band (0.28..0.44) is darker than forehead (0.10..0.26) & upper cheeks (0.46..0.62)
        const foreheadL = rectMean(satLum, stride, x + bw * 0.22, y + bh * 0.10, x + bw * 0.78, y + bh * 0.26);
        const eyeBandL = rectMean(satLum, stride, x + bw * 0.16, y + bh * 0.29, x + bw * 0.84, y + bh * 0.44);
        const cheekBandL = rectMean(satLum, stride, x + bw * 0.18, y + bh * 0.46, x + bw * 0.82, y + bh * 0.63);
        const mouthBandL = rectMean(satLum, stride, x + bw * 0.26, y + bh * 0.69, x + bw * 0.74, y + bh * 0.84);
        const chinBandL = rectMean(satLum, stride, x + bw * 0.28, y + bh * 0.84, x + bw * 0.72, y + bh * 0.95);

        const eyeContrast = clamp(((foreheadL + cheekBandL) * 0.5 - eyeBandL) / 36, -0.25, 1.0);
        const mouthContrast = clamp(((cheekBandL + chinBandL) * 0.5 - mouthBandL) / 38, -0.2, 0.75);

        // Haar feature 2: Nose bridge brightness vs eye sockets
        const leftSocketL = rectMean(satLum, stride, x + bw * 0.18, y + bh * 0.30, x + bw * 0.42, y + bh * 0.44);
        const rightSocketL = rectMean(satLum, stride, x + bw * 0.58, y + bh * 0.30, x + bw * 0.82, y + bh * 0.44);
        const bridgeL = rectMean(satLum, stride, x + bw * 0.43, y + bh * 0.30, x + bw * 0.57, y + bh * 0.56);
        const bridgeScore = clamp((bridgeL - (leftSocketL + rightSocketL) * 0.5) / 30, -0.15, 0.75);

        // Bilateral horizontal symmetry across left & right face halves
        const leftHalfL = rectMean(satLum, stride, x + bw * 0.14, y + bh * 0.18, x + bw * 0.50, y + bh * 0.82);
        const rightHalfL = rectMean(satLum, stride, x + bw * 0.50, y + bh * 0.18, x + bw * 0.86, y + bh * 0.82);
        const symmetry = 1 - clamp(Math.abs(leftHalfL - rightHalfL) / 58, 0, 1);

        // Mild center-portrait framing prior
        const cxNorm = (x + bw * 0.5) / W;
        const cyNorm = (y + bh * 0.5) / H;
        const centerPrior = 1 - clamp(Math.hypot((cxNorm - 0.5) * 1.1, (cyNorm - 0.46) * 0.95), 0, 1);

        const score =
          innerSkin * 0.34 +
          figureGround * 0.22 +
          Math.max(0, eyeContrast) * 0.18 +
          Math.max(0, bridgeScore) * 0.08 +
          Math.max(0, mouthContrast) * 0.05 +
          symmetry * 0.07 +
          centerPrior * 0.06;

        if (score > bestScore) {
          bestScore = score;
          best = {
            x: x / W,
            y: y / H,
            width: bw / W,
            height: bh / H,
            confidence: clamp(score, 0, 0.98),
          };
        }
      }
    }
  }

  if (!best) return null;
  return buildFaceLandmarks(best, lum, W, H);
}

// Compute smart histogram + face-aware Auto-Adjustment parameters (pure mathematical CV, zero AI).
export function analyzePortraitAutoFix(imageData, face = null) {
  const { data, width: W, height: H } = imageData;
  const total = W * H;
  const hist = new Uint32Array(256);
  let rSum = 0, gSum = 0, bSum = 0;

  let faceLumSum = 0, faceCount = 0, faceGlareCount = 0;
  const fx0 = face ? Math.floor(face.box.x * W) : Math.floor(W * 0.25);
  const fy0 = face ? Math.floor(face.box.y * H) : Math.floor(H * 0.2);
  const fx1 = face ? Math.ceil((face.box.x + face.box.width) * W) : Math.ceil(W * 0.75);
  const fy1 = face ? Math.ceil((face.box.y + face.box.height) * H) : Math.ceil(H * 0.75);

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const p = (y * W + x) * 4;
      const r = data[p], g = data[p + 1], b = data[p + 2];
      const l = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
      hist[clamp(l, 0, 255)]++;
      rSum += r; gSum += g; bSum += b;

      if (x >= fx0 && x < fx1 && y >= fy0 && y < fy1) {
        faceLumSum += l;
        faceCount++;
        // Detect specular shine/glare hotspots on skin (bright + low chroma saturation)
        const maxC = Math.max(r, g, b);
        const minC = Math.min(r, g, b);
        const sat = maxC > 0 ? (maxC - minC) / maxC : 0;
        if (l > 168 && sat < 0.26) faceGlareCount++;
      }
    }
  }

  const pct = target => {
    const goal = total * target;
    let acc = 0;
    for (let i = 0; i < 256; i++) {
      acc += hist[i];
      if (acc >= goal) return i;
    }
    return 255;
  };

  const p05 = pct(0.05);
  const p50 = pct(0.50);
  const p95 = pct(0.95);
  const faceMean = faceCount ? faceLumSum / faceCount : p50;
  const glareRatio = faceCount ? faceGlareCount / faceCount : 0;

  // Exposure & shadow recovery (tailored so dark night/car selfies recover cleanly without washing out)
  const targetFaceLum = 128;
  const lumGap = targetFaceLum - faceMean;
  const exposure = clamp(Math.round(lumGap * 0.34), -18, 38);
  const shadows = faceMean < 105 ? clamp(Math.round((105 - faceMean) * 0.45), 6, 44) : (p05 < 16 ? 12 : 0);
  const highlights = p95 > 234 ? clamp(-Math.round((p95 - 230) * 1.1), -28, -4) : 0;

  // Grey-World White Balance correction (clamped conservatively so skin tones stay natural)
  const rMean = rSum / total;
  const gMean = gSum / total;
  const bMean = bSum / total;
  const avgRGB = (rMean + gMean + bMean) / 3 || 1;
  const warmth = clamp(Math.round(((bMean - rMean) / avgRGB) * 28), -16, 16);
  const tint = clamp(Math.round(((gMean - avgRGB) / avgRGB) * 26), -12, 12);

  // Contrast & micro-clarity when dynamic range is flat/hazy
  const dynRange = Math.max(1, p95 - p05);
  const contrast = dynRange < 145 ? clamp(Math.round((145 - dynRange) * 0.18), 4, 18) : 6;

  // Face-centered studio fill light & automatic shine/oil matte control
  const faceLight = faceMean < 120 ? clamp(Math.round((122 - faceMean) * 0.52), 10, 48) : 12;
  const matte = glareRatio > 0.04 ? clamp(Math.round(glareRatio * 240), 18, 52) : 14;
  const smooth = 22;
  const eyePop = 20;
  const clarity = 16;

  const summaryParts = [];
  if (exposure >= 12 || faceLight >= 24) summaryParts.push("Low-light lift");
  if (matte >= 22) summaryParts.push("De-shine");
  if (Math.abs(warmth) >= 6) summaryParts.push("Color balance");
  if (contrast >= 8) summaryParts.push("Portrait pop");
  if (!summaryParts.length) summaryParts.push("Balanced tone");

  return {
    exposure,
    shadows,
    highlights,
    warmth,
    tint,
    contrast,
    saturation: 6,
    faceLight,
    matte,
    smooth,
    eyePop,
    teethWhite: 12,
    sculpt: 12,
    clarity,
    summary: summaryParts.join(" · "),
    metrics: { p05, p50, p95, faceMean: Math.round(faceMean), glareRatio },
  };
}

// Stateful real-time tracker for live camera & still photo analysis
export class OpenSourceFaceTracker {
  constructor() {
    this.workCanvas = document.createElement("canvas");
    this.workCanvas.width = WORK_W;
    this.workCanvas.height = WORK_H;
    this.workCtx = this.workCanvas.getContext("2d", { willReadFrequently: true });
    this.nativeDetector = null;
    this.nativeBusy = false;
    this.nativeBox = null;
    this.nativeTs = 0;
    this.smoothedFace = null;
    this.lastSeenTs = 0;
    this.lastDetectTs = 0;
    this.lastAutoFix = null;

    if (typeof globalThis.FaceDetector === "function") {
      try {
        this.nativeDetector = new globalThis.FaceDetector({ fastMode: true, maxDetectedFaces: 1 });
      } catch {
        this.nativeDetector = null;
      }
    }
  }

  sampleSource(source, mirror = false) {
    const sw = source.videoWidth || source.naturalWidth || source.width || 0;
    const sh = source.videoHeight || source.naturalHeight || source.height || 0;
    if (!sw || !sh) return null;
    const ctx = this.workCtx;
    ctx.save();
    ctx.clearRect(0, 0, WORK_W, WORK_H);
    if (mirror) {
      ctx.translate(WORK_W, 0);
      ctx.scale(-1, 1);
    }
    // Cover-crop into WORK_W x WORK_H matching stage aspect
    const scale = Math.max(WORK_W / sw, WORK_H / sh);
    const dw = sw * scale;
    const dh = sh * scale;
    ctx.drawImage(source, (WORK_W - dw) * 0.5, (WORK_H - dh) * 0.5, dw, dh);
    ctx.restore();
    return ctx.getImageData(0, 0, WORK_W, WORK_H);
  }

  // Trigger optional browser native FaceDetector asynchronously without blocking frame loop
  pollNativeDetector(now) {
    if (!this.nativeDetector || this.nativeBusy || now - this.nativeTs < 140) return;
    this.nativeBusy = true;
    this.nativeTs = now;
    this.nativeDetector.detect(this.workCanvas)
      .then(faces => {
        if (Array.isArray(faces) && faces.length > 0) {
          const b = faces[0].boundingBox;
          this.nativeBox = {
            x: clamp(b.x / WORK_W, 0, 0.9),
            y: clamp(b.y / WORK_H, 0, 0.9),
            width: clamp(b.width / WORK_W, 0.12, 0.92),
            height: clamp(b.height / WORK_H, 0.14, 0.92),
            confidence: 0.96,
            ts: performance.now(),
          };
        } else {
          this.nativeBox = null;
        }
      })
      .catch(() => {
        this.nativeDetector = null;
      })
      .finally(() => {
        this.nativeBusy = false;
      });
  }

  // Detect face on a live video frame (throttled ~10Hz) with smooth EMA tracking
  updateLive(source, { mirror = false, computeAutoFix = false } = {}) {
    const now = performance.now();
    if (now - this.lastDetectTs < 95) {
      return {
        face: now - this.lastSeenTs < 650 ? this.smoothedFace : null,
        autoFix: this.lastAutoFix,
      };
    }
    this.lastDetectTs = now;
    const imgData = this.sampleSource(source, mirror);
    if (!imgData) return { face: null, autoFix: this.lastAutoFix };

    this.pollNativeDetector(now);

    let detected = null;
    if (this.nativeBox && now - this.nativeBox.ts < 420) {
      // Refine native OS bounding box with our classical local-minima eye landmarks
      const total = WORK_W * WORK_H;
      const lum = new Float32Array(total);
      for (let i = 0, p = 0; i < total; i++, p += 4) {
        lum[i] = 0.299 * imgData.data[p] + 0.587 * imgData.data[p + 1] + 0.114 * imgData.data[p + 2];
      }
      detected = buildFaceLandmarks(this.nativeBox, lum, WORK_W, WORK_H);
    } else {
      detected = detectFaceClassical(imgData);
    }

    if (detected) {
      this.smoothedFace = smoothFace(this.smoothedFace, detected, this.smoothedFace ? 0.28 : 1.0);
      this.lastSeenTs = now;
    } else if (now - this.lastSeenTs >= 650) {
      this.smoothedFace = null;
    }

    if (computeAutoFix || !this.lastAutoFix) {
      const fresh = analyzePortraitAutoFix(imgData, this.smoothedFace);
      if (this.lastAutoFix) {
        // Gently smooth auto-fix over live video so exposure never flickers
        const s = 0.22;
        this.lastAutoFix = {
          ...fresh,
          exposure: lerp(this.lastAutoFix.exposure, fresh.exposure, s),
          shadows: lerp(this.lastAutoFix.shadows, fresh.shadows, s),
          highlights: lerp(this.lastAutoFix.highlights, fresh.highlights, s),
          warmth: lerp(this.lastAutoFix.warmth, fresh.warmth, s),
          tint: lerp(this.lastAutoFix.tint, fresh.tint, s),
          contrast: lerp(this.lastAutoFix.contrast, fresh.contrast, s),
          faceLight: lerp(this.lastAutoFix.faceLight, fresh.faceLight, s),
          matte: lerp(this.lastAutoFix.matte, fresh.matte, s),
        };
      } else {
        this.lastAutoFix = fresh;
      }
    }

    return {
      face: this.smoothedFace,
      autoFix: this.lastAutoFix,
    };
  }

  // Synchronous high-accuracy single-photo analysis (for Fix Photo studio)
  analyzeStill(source, { mirror = false } = {}) {
    const imgData = this.sampleSource(source, mirror);
    if (!imgData) return { face: null, autoFix: null };
    const face = detectFaceClassical(imgData);
    const autoFix = analyzePortraitAutoFix(imgData, face);
    this.smoothedFace = face;
    this.lastAutoFix = autoFix;
    return { face, autoFix };
  }

  reset() {
    this.smoothedFace = null;
    this.nativeBox = null;
    this.lastAutoFix = null;
    this.lastSeenTs = 0;
  }

  dispose() {
    this.reset();
    this.workCanvas.width = 0;
    this.workCanvas.height = 0;
  }
}
