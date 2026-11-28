// Draws modern, Adobe/Instagram-inspired interactive Story feature cards ("Ask me anything",
// "Add your own", and "Answer") directly into the live canvas preview and every exported frame.
import { STICKER_CTA, ART_SIZE, displayStickerLabel, displayStickerPrompt } from "./status-sticker-editor.js";

const graphemeSegmenter = typeof Intl.Segmenter === "function"
  ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
  : null;

// Preserved export for legacy test/import compatibility (all cards are now crisp native vector art).
export const STICKER_ART = {};

// Normalized text & interactive hitbox regions matching our modern vector card geometry.
export const ART_HOLES = {
  questions: { main: [.08, .22, .92, .48], sub: [.10, .58, .78, .76], hint: [.10, .82, .90, .93] },
  trendsetters: { main: [.09, .24, .91, .60], join: [.44, .68, .92, .88] },
  "hey-world": { main: [.09, .24, .91, .60], join: [.44, .68, .92, .88] },
};

const THEME_PALETTES = {
  sunset: {
    headerStops: ["#ff5f6d", "#e1306c", "#7c3aed"],
    cardBg: "#ffffff",
    cardBorder: "rgba(255,255,255,0.28)",
    headerInk: "#ffffff",
    bodyInk: "#111318",
    mutedInk: "#6b7280",
    fieldBg: "#f3f4f6",
    fieldBorder: "#e5e7eb",
    ctaStops: ["#ff5f6d", "#e1306c", "#7c3aed"],
    ctaInk: "#ffffff",
    badgeStops: ["#ff7a2f", "#ec4899"],
    stackBg: "rgba(255,255,255,0.42)",
    isDark: false,
  },
  obsidian: {
    headerStops: ["#1c2130", "#12151f", "#0d0f17"],
    cardBg: "rgba(17, 20, 29, 0.94)",
    cardBorder: "rgba(255,255,255,0.18)",
    headerInk: "#ffffff",
    bodyInk: "#ffffff",
    mutedInk: "rgba(255,255,255,0.62)",
    fieldBg: "rgba(255,255,255,0.10)",
    fieldBorder: "rgba(255,255,255,0.14)",
    ctaStops: ["#ffffff", "#f1f5f9"],
    ctaInk: "#0f1117",
    badgeStops: ["#3b82f6", "#8b5cf6"],
    stackBg: "rgba(255,255,255,0.14)",
    isDark: true,
  },
  studio: {
    headerStops: ["#ffffff", "#f8fafc"],
    cardBg: "#ffffff",
    cardBorder: "rgba(15,23,42,0.10)",
    headerInk: "#0f1117",
    bodyInk: "#0f1117",
    mutedInk: "#64748b",
    fieldBg: "#f1f5f9",
    fieldBorder: "#e2e8f0",
    ctaStops: ["#111318", "#27272a"],
    ctaInk: "#ffffff",
    badgeStops: ["#111318", "#3f3f46"],
    stackBg: "rgba(255,255,255,0.52)",
    isDark: false,
  },
  cobalt: {
    headerStops: ["#06b6d4", "#2563eb", "#4f46e5"],
    cardBg: "#ffffff",
    cardBorder: "rgba(255,255,255,0.3)",
    headerInk: "#ffffff",
    bodyInk: "#0f172a",
    mutedInk: "#64748b",
    fieldBg: "#eff6ff",
    fieldBorder: "#dbeafe",
    ctaStops: ["#06b6d4", "#2563eb"],
    ctaInk: "#ffffff",
    badgeStops: ["#22d3ee", "#2563eb"],
    stackBg: "rgba(191,219,254,0.45)",
    isDark: false,
  },
  emerald: {
    headerStops: ["#22c55e", "#10b981", "#0f766e"],
    cardBg: "#ffffff",
    cardBorder: "rgba(255,255,255,0.3)",
    headerInk: "#ffffff",
    bodyInk: "#0f172a",
    mutedInk: "#64748b",
    fieldBg: "#ecfdf5",
    fieldBorder: "#d1fae5",
    ctaStops: ["#22c55e", "#0d9488"],
    ctaInk: "#ffffff",
    badgeStops: ["#4ade80", "#0d9488"],
    stackBg: "rgba(167,243,208,0.45)",
    isDark: false,
  },
};

function paletteFor(sticker) {
  const fallback = sticker?.kind === "questions" ? "sunset" : "obsidian";
  return THEME_PALETTES[sticker?.theme] || THEME_PALETTES[fallback];
}

/** No external PNGs required anymore — resolves immediately so previews & exports never stall. */
export function loadStickerArt() {
  return Promise.resolve();
}

function roundRect(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function topRoundRect(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function makeGrad(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  stops.forEach((c, idx) => g.addColorStop(idx / Math.max(1, stops.length - 1), c));
  return g;
}

/** Word-wraps into at most maxLines; shrinks font down to minSize first, then ellipsizes. */
function fitText(ctx, value, maxWidth, maxLines, size, minSize, weight = 800) {
  const words = String(value || "").split(/\s+/).filter(Boolean);
  for (let s = size; s >= minSize; s -= 1) {
    ctx.font = `${weight} ${s}px Manrope, system-ui, sans-serif`;
    const lines = [];
    let line = "";
    for (const word of words) {
      const next = line ? `${line} ${word}` : word;
      if (ctx.measureText(next).width <= maxWidth) line = next;
      else {
        if (line) { lines.push(line); line = ""; }
        if (ctx.measureText(word).width <= maxWidth) { line = word; continue; }
        const parts = graphemeSegmenter
          ? [...graphemeSegmenter.segment(word)].map(item => item.segment)
          : [...word];
        for (const part of parts) {
          if (line && ctx.measureText(line + part).width > maxWidth) { lines.push(line); line = ""; }
          line += part;
        }
      }
    }
    if (line) lines.push(line);
    if (lines.length <= maxLines && lines.every(l => ctx.measureText(l).width <= maxWidth)) return { lines, size: s, truncated: false };
    if (s === minSize) {
      const kept = lines.slice(0, maxLines);
      let last = kept[kept.length - 1] || "";
      while (last && ctx.measureText(`${last}…`).width > maxWidth) last = last.slice(0, -1);
      if (lines.length > maxLines || last !== kept[kept.length - 1]) kept[kept.length - 1] = `${last.trimEnd()}…`;
      return { lines: kept, size: s, truncated: true };
    }
  }
  return { lines: [], size: minSize };
}

function fitHole(ctx, value, hw, hh, size, min, weight) {
  for (let s0 = size; s0 >= min; s0 -= 1) {
    const lines = Math.max(1, Math.floor(hh / (s0 * 1.18)));
    const f = fitText(ctx, value, hw, lines, s0, s0, weight);
    if (!f.truncated || s0 === min) return f;
  }
  return fitText(ctx, value, hw, 1, min, min, weight);
}

function drawFittedBlock(ctx, value, x, y, w, h, color, weight, maxSize, minSize = 14, align = "center") {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  const f = fitHole(ctx, value, w * .94, h * .92, maxSize, minSize, weight);
  const lineH = f.size * 1.18;
  const totalH = f.lines.length * lineH;
  const startY = y + (h - totalH) / 2 + f.size * .06;
  ctx.font = `${weight} ${f.size}px Manrope, system-ui, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "top";
  const tx = align === "left" ? x + w * .03 : align === "right" ? x + w * .97 : x + w / 2;
  f.lines.forEach((l, i) => ctx.fillText(l, tx, startY + i * lineH));
  ctx.restore();
}

/** Aspect-fit the normalized template canvas into the sticker box. */
export function artBox(kind, w, h) {
  const [aw, ah] = ART_SIZE[kind] || [640, 480], k = Math.min(w / aw, h / ah);
  const iw = aw * k, ih = ah * k;
  return { left: -iw / 2, top: -ih / 2, iw, ih };
}

export function stickerWording(s) {
  const prompt = displayStickerPrompt(s.prompt, s.kind);
  if (s.kind === "questions") {
    return { main: prompt, sub: "Type something…", hint: "Private replies · Tap to ask" };
  }
  return { main: prompt, join: STICKER_CTA };
}

function drawCameraGlyph(ctx, cx, cy, size, color) {
  const w = size, h = size * 0.72, r = size * 0.16;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(2.2, size * 0.11);
  ctx.lineJoin = "round";
  roundRect(ctx, cx - w / 2, cy - h / 2 + size * 0.06, w, h, r);
  ctx.stroke();
  // Camera top bump
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.22, cy - h / 2 + size * 0.06);
  ctx.lineTo(cx - w * 0.13, cy - h / 2 - size * 0.10);
  ctx.lineTo(cx + w * 0.13, cy - h / 2 - size * 0.10);
  ctx.lineTo(cx + w * 0.22, cy - h / 2 + size * 0.06);
  ctx.stroke();
  // Lens circle
  ctx.beginPath();
  ctx.arc(cx, cy + size * 0.06, size * 0.17, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawQuestionsCard(ctx, s, aw, ah) {
  const pal = paletteFor(s);
  const wording = stickerWording(s);
  const topOffset = 52;
  const cardH = ah - topOffset;
  const radius = 40;
  const headerH = cardH * 0.48;

  // Main elevated card body
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.34)";
  ctx.shadowBlur = 34;
  ctx.shadowOffsetY = 14;
  roundRect(ctx, 12, topOffset, aw - 24, cardH - 12, radius);
  ctx.fillStyle = pal.cardBg;
  ctx.fill();
  ctx.restore();

  // Header band (Adobe/Instagram studio gradient)
  ctx.save();
  topRoundRect(ctx, 12, topOffset, aw - 24, headerH, radius);
  ctx.fillStyle = makeGrad(ctx, 12, topOffset, aw - 12, topOffset + headerH, pal.headerStops);
  ctx.fill();
  // Subtle top glass highlight sheen
  const sheen = ctx.createLinearGradient(0, topOffset, 0, topOffset + headerH * 0.55);
  sheen.addColorStop(0, "rgba(255,255,255,0.22)");
  sheen.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = sheen;
  ctx.fill();
  ctx.restore();

  // Outer crisp hairline rim
  ctx.save();
  roundRect(ctx, 12, topOffset, aw - 24, cardH - 12, radius);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = pal.cardBorder;
  ctx.stroke();
  ctx.restore();

  // Floating crowned Q&A medallion centered on the top edge (iconic, elevated)
  const medR = 46;
  const medX = aw / 2, medY = topOffset;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.26)";
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 6;
  ctx.beginPath();
  ctx.arc(medX, medY, medR, 0, Math.PI * 2);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(medX, medY, medR - 6, 0, Math.PI * 2);
  ctx.fillStyle = makeGrad(ctx, medX - medR, medY - medR, medX + medR, medY + medR, pal.badgeStops);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 40px Manrope, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("?", medX, medY + 2);
  ctx.restore();

  // Prompt title inside gradient header
  drawFittedBlock(ctx, wording.main, 46, topOffset + 48, aw - 92, headerH - 60, pal.headerInk, 800, 38, 18, "center");

  // Interactive recessed reply box inside card body
  const fieldX = 44, fieldY = topOffset + headerH + 26, fieldW = aw - 88, fieldH = 92;
  ctx.save();
  roundRect(ctx, fieldX, fieldY, fieldW, fieldH, 26);
  ctx.fillStyle = pal.fieldBg;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = pal.fieldBorder;
  ctx.stroke();
  ctx.restore();

  // Placeholder prompt text inside field
  drawFittedBlock(ctx, wording.sub, fieldX + 24, fieldY + 8, fieldW - 116, fieldH - 16, pal.mutedInk, 600, 27, 16, "left");

  // Mini circular send affordance on right of reply slot
  const btnR = 27, btnX = fieldX + fieldW - 44, btnY = fieldY + fieldH / 2;
  ctx.save();
  ctx.beginPath();
  ctx.arc(btnX, btnY, btnR, 0, Math.PI * 2);
  ctx.fillStyle = makeGrad(ctx, btnX - btnR, btnY - btnR, btnX + btnR, btnY + btnR, pal.ctaStops);
  ctx.fill();
  ctx.strokeStyle = pal.ctaInk;
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(btnX, btnY + 10);
  ctx.lineTo(btnX, btnY - 10);
  ctx.moveTo(btnX - 9, btnY - 2);
  ctx.lineTo(btnX, btnY - 11);
  ctx.lineTo(btnX + 9, btnY - 2);
  ctx.stroke();
  ctx.restore();

  // Quiet bottom privacy caption
  drawFittedBlock(ctx, wording.hint, 44, fieldY + fieldH + 14, aw - 88, 38, pal.mutedInk, 600, 21, 13, "center");
}

function drawAddYourOwnCard(ctx, s, aw, ah) {
  const pal = paletteFor(s);
  const wording = stickerWording(s);
  const radius = 38;

  // Back stacked card 1 (subtle tilted chain preview behind main card)
  ctx.save();
  ctx.translate(aw / 2, ah / 2 - 14);
  ctx.rotate(-2.4 * Math.PI / 180);
  roundRect(ctx, -(aw - 78) / 2, -(ah - 58) / 2, aw - 78, ah - 58, radius);
  ctx.fillStyle = pal.stackBg;
  ctx.fill();
  ctx.restore();

  // Main elevated card
  const cardX = 16, cardY = 26, cardW = aw - 32, cardH = ah - 40;
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.34)";
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 14;
  roundRect(ctx, cardX, cardY, cardW, cardH, radius);
  ctx.fillStyle = pal.cardBg;
  ctx.fill();
  ctx.restore();

  // Subtle top accent gradient wash inside card
  ctx.save();
  roundRect(ctx, cardX, cardY, cardW, cardH, radius);
  ctx.clip();
  if (pal.isDark) {
    const wash = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + cardH);
    wash.addColorStop(0, "rgba(99, 102, 241, 0.22)");
    wash.addColorStop(0.55, "rgba(236, 72, 153, 0.14)");
    wash.addColorStop(1, "rgba(15, 23, 42, 0)");
    ctx.fillStyle = wash;
    ctx.fillRect(cardX, cardY, cardW, cardH);
  }
  ctx.restore();

  // Hairline border
  ctx.save();
  roundRect(ctx, cardX, cardY, cardW, cardH, radius);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = pal.cardBorder;
  ctx.stroke();
  ctx.restore();

  // Editorial kicker row at top left (unboxed clean typography + mini ring glyph)
  ctx.save();
  ctx.fillStyle = makeGrad(ctx, cardX + 36, cardY + 28, cardX + 260, cardY + 62, pal.badgeStops);
  ctx.beginPath();
  ctx.arc(cardX + 46, cardY + 46, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cardX + 61, cardY + 46, 11, 0, Math.PI * 2);
  ctx.strokeStyle = pal.isDark ? "rgba(255,255,255,0.78)" : pal.bodyInk;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.font = "800 20px Manrope, system-ui, sans-serif";
  ctx.fillStyle = pal.mutedInk;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("STORY CHAIN", cardX + 86, cardY + 47);
  ctx.restore();

  // Bold prompt headline
  drawFittedBlock(ctx, wording.main, cardX + 36, cardY + 80, cardW - 72, 160, pal.bodyInk, 800, 42, 20, "left");

  // Divider hairline
  const footY = cardY + cardH - 122;
  ctx.save();
  ctx.strokeStyle = pal.fieldBorder;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cardX + 36, footY);
  ctx.lineTo(cardX + cardW - 36, footY);
  ctx.stroke();
  ctx.restore();

  // Left: overlapping contributor avatar rings
  const ringColors = [["#ff5f6d", "#f59e0b"], ["#3b82f6", "#8b5cf6"], ["#10b981", "#06b6d4"]];
  const baseAvX = cardX + 58, avY = footY + 62, avR = 23;
  ringColors.forEach((pair, idx) => {
    const cx = baseAvX + idx * 30;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, avY, avR + 3, 0, Math.PI * 2);
    ctx.fillStyle = pal.isDark ? "#141824" : "#ffffff";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, avY, avR, 0, Math.PI * 2);
    ctx.fillStyle = makeGrad(ctx, cx - avR, avY - avR, cx + avR, avY + avR, pair);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 18px Manrope, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(idx === 2 ? "+" : "•", cx, avY + 1);
    ctx.restore();
  });

  // Right: crisp "Add your own" CTA button (aligned with ART_HOLES.trendsetters.join)
  const [jx0, jy0, jx1, jy1] = ART_HOLES.trendsetters.join;
  const btnX = aw * jx0, btnY = ah * jy0, btnW = aw * (jx1 - jx0), btnH = ah * (jy1 - jy0);
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.18)";
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;
  roundRect(ctx, btnX, btnY, btnW, btnH, btnH / 2);
  ctx.fillStyle = makeGrad(ctx, btnX, btnY, btnX + btnW, btnY + btnH, pal.ctaStops);
  ctx.fill();
  ctx.restore();

  drawCameraGlyph(ctx, btnX + 42, btnY + btnH / 2, 26, pal.ctaInk);
  drawFittedBlock(ctx, wording.join, btnX + 64, btnY + 6, btnW - 82, btnH - 12, pal.ctaInk, 800, 28, 16, "center");
}

function drawAnswer(ctx, s, w, h) {
  const pal = paletteFor(s);
  const nw = 640;
  const answered = Boolean(String(s.answer || "").trim());
  const targetHeight = Math.max(answered ? 520 : 340, nw * h / w);
  const scale = Math.min(w / nw, h / targetHeight);
  const cardW = nw - 24;
  const cardH = targetHeight - 24;
  const radius = 38;
  const headerH = answered ? Math.min(cardH * 0.48, 250) : cardH;

  ctx.save();
  ctx.translate(-nw * scale / 2, -targetHeight * scale / 2);
  ctx.scale(scale, scale);

  // Elevated card shadow
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.36)";
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 14;
  roundRect(ctx, 12, 12, cardW, cardH, radius);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.restore();

  // Top question tier
  ctx.save();
  if (answered) topRoundRect(ctx, 12, 12, cardW, headerH, radius);
  else roundRect(ctx, 12, 12, cardW, cardH, radius);
  ctx.fillStyle = makeGrad(ctx, 12, 12, 12 + cardW, 12 + headerH, pal.headerStops);
  ctx.fill();
  ctx.restore();

  // Kicker + question text
  ctx.save();
  ctx.font = "800 19px Manrope, system-ui, sans-serif";
  ctx.fillStyle = pal.isDark || pal.headerInk === "#ffffff" ? "rgba(255,255,255,0.74)" : "#64748b";
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillText("ASK ME ANYTHING", nw / 2, 42);
  ctx.restore();

  drawFittedBlock(ctx, s.prompt || "Question", 44, 76, nw - 88, headerH - 96, pal.headerInk, 800, 36, 17, "center");

  // Bottom answer tier
  if (answered) {
    drawFittedBlock(ctx, s.answer, 44, 12 + headerH + 22, nw - 88, cardH - headerH - 44, "#111318", 700, 36, 17, "center");
  }

  // Hairline outline
  ctx.save();
  roundRect(ctx, 12, 12, cardW, cardH, radius);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = "rgba(255,255,255,0.28)";
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

function drawArt(ctx, s, w, h) {
  const [aw, ah] = ART_SIZE[s.kind] || [640, 480];
  const box = artBox(s.kind, w, h), scale = box.iw / aw;
  ctx.save();
  ctx.translate(box.left, box.top);
  ctx.scale(scale, scale);
  if (s.kind === "questions") drawQuestionsCard(ctx, s, aw, ah);
  else drawAddYourOwnCard(ctx, s, aw, ah);
  ctx.restore();
}

/**
 * drawStatusStickers(canvasOrCtx, stickers, width, height, { selectedId })
 * Draws in canvas pixel space (identity transform). selectedId adds a crisp studio focus frame (preview only).
 */
export function drawStatusStickers(target, stickers = [], width, height, { selectedId = null } = {}) {
  const ctx = target?.getContext ? target.getContext("2d") : target;
  if (!ctx || !stickers?.length) return;
  const W = width ?? ctx.canvas?.width, H = height ?? ctx.canvas?.height;
  const u = W / 540;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.filter = "none";
  for (const s of stickers) {
    const w = s.width * W, h = s.height * H;
    ctx.save();
    ctx.translate(s.x * W, s.y * H);
    ctx.rotate(s.rotation * Math.PI / 180);
    if (s.kind === "answer") {
      drawAnswer(ctx, s, w, h);
    } else {
      drawArt(ctx, s, w, h);
    }
    if (selectedId && s.id === selectedId) {
      ctx.setLineDash([8 * u, 6 * u]);
      ctx.lineWidth = 2.2 * u;
      ctx.strokeStyle = "rgba(255,255,255,0.92)";
      roundRect(ctx, -w / 2 - 6 * u, -h / 2 - 6 * u, w + 12 * u, h + 12 * u, 28 * u);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}
