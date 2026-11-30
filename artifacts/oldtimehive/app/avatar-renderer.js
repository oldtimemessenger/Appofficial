// ============================================================================
// Oldtime Avatar Studio — Comic / Graphic-Novel Cel-Shaded SVG Renderer
// Inspired by the bold inked & richly shaded OldTime character sticker aesthetic
// Supports: full body, headshot, avatar-circle, sticker (12 moods), & item previews
// ============================================================================

import {
  DEFAULT_AVATAR_CONFIG,
  findSkinTone,
  AVATAR_STICKER_MOODS,
  STUDIO_BACKDROPS,
} from "./avatar-catalog.js";

const INK = "#16131c";
let uidCounter = 0;
function nextUid(prefix = "av") {
  uidCounter = (uidCounter + 1) % 999999;
  return `${prefix}${uidCounter}`;
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, Number.isFinite(Number(v)) ? Number(v) : (lo + hi) / 2));
}

function hexToRgb(hex) {
  const clean = String(hex || "#333333").replace("#", "");
  const full = clean.length === 3 ? clean.split("").map(c => c + c).join("") : clean.padEnd(6, "0").slice(0, 6);
  const n = parseInt(full, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function shiftColor(hex, amount) {
  const { r, g, b } = hexToRgb(hex);
  const f = c => Math.max(0, Math.min(255, Math.round(c + amount)));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}

function normalizeConfig(raw = {}) {
  return { ...DEFAULT_AVATAR_CONFIG, ...(raw && typeof raw === "object" ? raw : {}) };
}

// --- Back Hair Layer (rendered behind head & shoulders) ---
function renderBackHair(cfg, hc, hcDark, hcHi) {
  const s = cfg.hairstyle;
  if (
    s === "bald" || s === "buzz" || s === "low-taper" || s === "waves" ||
    s === "high-top" || s === "taper-curls" || s === "side-part" ||
    s === "pompadour" || s === "slick-back" || s === "quiff"
  ) {
    return "";
  }
  if (s === "burst-fade") {
    return `<g stroke="${INK}" stroke-width="2.4" stroke-linejoin="round">
      <path d="M126 30 C138 18, 162 18, 174 30 L176 114 C166 130, 134 130, 124 114 Z" fill="${hc}"/>
      <circle cx="150" cy="24" r="14" fill="${hc}" stroke="none"/>
    </g>`;
  }
  if (s === "man-bun") {
    return `<g stroke="${INK}" stroke-width="2.4">
      <circle cx="150" cy="24" r="17" fill="${hc}"/>
      <path d="M137 32 Q150 38 163 32" fill="none" stroke="${hcDark}" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M140 20 Q150 13 160 20" fill="none" stroke="${hcHi}" stroke-width="2.2" opacity="0.5" stroke-linecap="round"/>
    </g>`;
  }
  if (s === "twists") {
    const strands = [104, 114, 186, 196].map((x, idx) => {
      const dx = x < 150 ? -6 : 6;
      const yEnd = 114 + (idx % 2) * 10;
      return `<path d="M${x} 64 Q${x + dx * 0.5} 88, ${x + dx} ${yEnd}" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>
              <path d="M${x} 64 Q${x + dx * 0.5} 88, ${x + dx} ${yEnd}" fill="none" stroke="${hc}" stroke-width="6.4" stroke-linecap="round"/>
              <path d="M${x} 68 Q${x + dx * 0.5} 88, ${x + dx} ${yEnd - 3}" fill="none" stroke="${hcHi}" stroke-width="1.8" stroke-dasharray="3 5" opacity="0.5"/>`;
    }).join("");
    return `<g>${strands}</g>`;
  }
  if (s === "cornrows") {
    const tails = [106, 118, 132, 168, 182, 194].map((x, i) => {
      const yEnd = 138 + (i % 2) * 10;
      return `<path d="M${x} 76 L${x + (x < 150 ? -3 : 3)} ${yEnd}" stroke="${INK}" stroke-width="8.5" stroke-linecap="round"/>
              <path d="M${x} 76 L${x + (x < 150 ? -3 : 3)} ${yEnd}" stroke="${hc}" stroke-width="5.2" stroke-linecap="round"/>`;
    }).join("");
    return `<g>${tails}</g>`;
  }
  if (s === "big-afro") {
    return `<g stroke="${INK}" stroke-width="2.6" stroke-linejoin="round">
      <circle cx="150" cy="82" r="64" fill="${hc}"/>
      <circle cx="102" cy="70" r="24" fill="${hc}" stroke="none"/>
      <circle cx="198" cy="70" r="24" fill="${hc}" stroke="none"/>
      <circle cx="116" cy="40" r="25" fill="${hc}" stroke="none"/>
      <circle cx="184" cy="40" r="25" fill="${hc}" stroke="none"/>
      <circle cx="150" cy="30" r="28" fill="${hc}" stroke="none"/>
      <path d="M88 92 C78 66, 94 34, 124 24 C140 16, 162 16, 178 24 C208 34, 222 66, 212 92 C216 112, 206 128, 192 132 L108 132 C94 128, 84 112, 88 92 Z" fill="${hc}"/>
      <path d="M104 46 C126 30, 166 28, 194 46" fill="none" stroke="${hcHi}" stroke-width="3.5" opacity="0.45" stroke-linecap="round"/>
    </g>`;
  }
  if (s === "short-afro") {
    return `<path d="M98 86 C94 50, 114 30, 150 28 C186 30, 206 50, 202 86 C201 100, 196 106, 191 108 L109 108 C104 106, 99 100, 98 86 Z" fill="${hc}" stroke="${INK}" stroke-width="2.5"/>`;
  }
  if (s === "silk-press") {
    return `<g stroke="${INK}" stroke-width="2.4" stroke-linejoin="round">
      <path d="M97 86 C90 124, 86 172, 92 214 C106 218, 120 214, 126 206 L174 206 C180 214, 194 218, 208 214 C214 172, 210 124, 203 86 C198 46, 176 34, 150 34 C124 34, 102 46, 97 86 Z" fill="${hc}"/>
      <path d="M104 122 C100 156, 99 184, 103 206" fill="none" stroke="${hcHi}" stroke-width="3.2" opacity="0.5" stroke-linecap="round"/>
      <path d="M196 122 C200 156, 201 184, 197 206" fill="none" stroke="${hcHi}" stroke-width="3.2" opacity="0.5" stroke-linecap="round"/>
    </g>`;
  }
  if (s === "long-waves") {
    return `<g stroke="${INK}" stroke-width="2.4" stroke-linejoin="round">
      <path d="M96 86 C86 112, 96 132, 86 158 C78 182, 88 206, 104 216 L196 216 C212 206, 222 182, 214 158 C204 132, 214 112, 204 86 C198 44, 176 32, 150 32 C124 32, 102 44, 96 86 Z" fill="${hc}"/>
      <path d="M98 112 C90 132, 104 150, 96 174 C92 188, 100 202, 108 208" fill="none" stroke="${hcHi}" stroke-width="3" opacity="0.45" stroke-linecap="round"/>
      <path d="M202 112 C210 132, 196 150, 204 174 C208 188, 200 202, 192 208" fill="none" stroke="${hcHi}" stroke-width="3" opacity="0.45" stroke-linecap="round"/>
    </g>`;
  }
  if (s === "french-bob") {
    return `<path d="M98 86 C92 116, 94 146, 106 156 L194 156 C206 146, 208 116, 202 86 C196 46, 176 34, 150 34 C124 34, 104 46, 98 86 Z" fill="${hc}" stroke="${INK}" stroke-width="2.4"/>`;
  }
  if (s === "wolf-cut" || s === "curtain-flow" || s === "curly-shag") {
    const hemY = s === "curly-shag" ? 132 : 160;
    return `<path d="M96 86 C88 106, 92 ${hemY - 20}, 100 ${hemY - 4} L112 ${hemY - 12} L118 ${hemY} L182 ${hemY} L188 ${hemY - 12} L200 ${hemY - 4} C208 ${hemY - 20}, 212 106, 204 86 C198 46, 176 34, 150 34 C124 34, 102 46, 96 86 Z" fill="${hc}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>`;
  }
  if (s === "box-braids") {
    const strands = [96, 106, 116, 184, 194, 204].map((x, idx) => {
      const len = 208 + (idx % 2) * 10;
      return `<g>
        <path d="M${x} 78 L${x + (x < 150 ? -6 : 6)} ${len}" stroke="${INK}" stroke-width="11" stroke-linecap="round"/>
        <path d="M${x} 78 L${x + (x < 150 ? -6 : 6)} ${len}" stroke="${hc}" stroke-width="7.2" stroke-linecap="round"/>
        <path d="M${x} 86 L${x + (x < 150 ? -5.5 : 5.5)} ${len - 4}" stroke="${hcHi}" stroke-width="2" stroke-dasharray="4 6" stroke-linecap="round" opacity="0.55"/>
        <circle cx="${x + (x < 150 ? -6 : 6)}" cy="${len - 3}" r="3.4" fill="#f59e0b" stroke="${INK}" stroke-width="1.2"/>
      </g>`;
    }).join("");
    return `<g><path d="M98 84 C98 46, 120 34, 150 34 C180 34, 202 46, 202 84 Z" fill="${hc}" stroke="${INK}" stroke-width="2.4"/>${strands}</g>`;
  }
  if (s === "dreadlocks-long") {
    const locs = [96, 107, 118, 182, 193, 204].map((x, i) => {
      const bend = x < 150 ? -8 : 8;
      const yEnd = 176 + (i % 3) * 10;
      return `<path d="M${x} 78 Q${x + bend * 0.5} 126, ${x + bend} ${yEnd}" fill="none" stroke="${INK}" stroke-width="12" stroke-linecap="round"/>
              <path d="M${x} 78 Q${x + bend * 0.5} 126, ${x + bend} ${yEnd}" fill="none" stroke="${hc}" stroke-width="8" stroke-linecap="round"/>
              <path d="M${x} 84 Q${x + bend * 0.5} 126, ${x + bend} ${yEnd - 4}" fill="none" stroke="${hcHi}" stroke-width="2.2" stroke-dasharray="3 7" stroke-linecap="round" opacity="0.45"/>`;
    }).join("");
    return `<g>${locs}</g>`;
  }
  if (s === "dreadlocks-short") {
    const locs = [96, 108, 192, 204].map((x, i) => {
      const dx = x < 150 ? -9 : 9;
      return `<path d="M${x} 74 Q${x + dx} 96, ${x + dx * 0.8} ${118 + (i % 2) * 8}" fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round"/>
              <path d="M${x} 74 Q${x + dx} 96, ${x + dx * 0.8} ${118 + (i % 2) * 8}" fill="none" stroke="${hc}" stroke-width="7.2" stroke-linecap="round"/>`;
    }).join("");
    return `<g>${locs}</g>`;
  }
  if (s === "high-puff") {
    return `<g stroke="${INK}" stroke-width="2.5">
      <circle cx="150" cy="34" r="34" fill="${hc}"/>
      <circle cx="128" cy="32" r="18" fill="${hc}" stroke="none"/>
      <circle cx="172" cy="32" r="18" fill="${hc}" stroke="none"/>
      <circle cx="150" cy="18" r="20" fill="${hc}" stroke="none"/>
      <path d="M124 54 C138 60, 162 60, 176 54" fill="none" stroke="#f59e0b" stroke-width="4" stroke-linecap="round"/>
    </g>`;
  }
  if (s === "knotless-bun") {
    return `<g stroke="${INK}" stroke-width="2.4">
      <ellipse cx="150" cy="30" rx="28" ry="22" fill="${hc}"/>
      <path d="M126 30 Q150 18 174 30" fill="none" stroke="${hcHi}" stroke-width="2.4" opacity="0.5"/>
      <path d="M128 38 Q150 28 172 38" fill="none" stroke="${hcDark}" stroke-width="2.2" opacity="0.6"/>
      <path d="M128 48 Q150 54 172 48" fill="none" stroke="#eab308" stroke-width="3.5" stroke-linecap="round"/>
    </g>`;
  }
  if (s === "space-buns") {
    return `<g stroke="${INK}" stroke-width="2.4">
      <circle cx="102" cy="48" r="22" fill="${hc}"/>
      <circle cx="198" cy="48" r="22" fill="${hc}"/>
      <path d="M92 42 Q102 34 112 42" fill="none" stroke="${hcHi}" stroke-width="2.4" opacity="0.5"/>
      <path d="M188 42 Q198 34 208 42" fill="none" stroke="${hcHi}" stroke-width="2.4" opacity="0.5"/>
    </g>`;
  }
  if (s === "twin-puffs") {
    return `<g stroke="${INK}" stroke-width="2.5">
      <circle cx="96" cy="50" r="26" fill="${hc}"/>
      <circle cx="204" cy="50" r="26" fill="${hc}"/>
      <circle cx="88" cy="42" r="10" fill="${hcHi}" stroke="none" opacity="0.22"/>
      <circle cx="210" cy="42" r="10" fill="${hcHi}" stroke="none" opacity="0.22"/>
    </g>`;
  }
  if (s === "ponytail-sleek") {
    return `<g stroke="${INK}" stroke-width="2.4" stroke-linejoin="round">
      <path d="M158 38 C196 34, 214 78, 206 144 C202 174, 190 194, 178 202 C182 164, 186 122, 174 88 C168 70, 158 58, 150 52 Z" fill="${hc}"/>
      <path d="M186 78 C196 112, 196 148, 188 182" fill="none" stroke="${hcHi}" stroke-width="3" opacity="0.45" stroke-linecap="round"/>
    </g>`;
  }
  return "";
}

// --- Hair Texture Overlay (Straight / Wavy / Curly / Coily 4C / Braided) ---
function renderHairTextureOverlay(cfg, hcHi, hcDark) {
  if (cfg.hairstyle === "bald") return "";
  const t = cfg.hairTexture || "coily";
  if (t === "straight") {
    return `<g opacity="0.42" stroke="${hcHi}" stroke-linecap="round" fill="none">
      <path d="M116 54 Q150 42 184 54" stroke-width="3.6"/>
      <path d="M126 62 Q150 52 174 62" stroke-width="2.2"/>
    </g>`;
  }
  if (t === "wavy") {
    return `<g opacity="0.46" stroke="${hcHi}" stroke-linecap="round" fill="none" stroke-width="2.2">
      <path d="M114 54 Q126 46 138 54 T162 54 T186 54"/>
      <path d="M118 64 Q130 56 142 64 T166 64 T182 64"/>
    </g>`;
  }
  if (t === "curly") {
    return `<g opacity="0.48" stroke="${hcHi}" fill="none" stroke-width="2" stroke-linecap="round">
      <path d="M118 52 a6 6 0 1 1 8 6"/>
      <path d="M138 46 a6 6 0 1 1 8 6"/>
      <path d="M158 46 a6 6 0 1 1 8 6"/>
      <path d="M174 54 a6 6 0 1 1 7 6"/>
      <path d="M128 60 a5 5 0 1 1 7 5"/>
      <path d="M152 58 a5 5 0 1 1 7 5"/>
    </g>`;
  }
  if (t === "coily") {
    return `<g opacity="0.44" fill="${hcHi}">
      <circle cx="118" cy="52" r="2.2"/><circle cx="128" cy="46" r="2.4"/><circle cx="140" cy="44" r="2.2"/>
      <circle cx="152" cy="43" r="2.5"/><circle cx="164" cy="45" r="2.2"/><circle cx="176" cy="50" r="2.3"/>
      <circle cx="124" cy="58" r="2"/><circle cx="136" cy="54" r="2"/><circle cx="148" cy="52" r="2.2"/>
      <circle cx="160" cy="54" r="2"/><circle cx="170" cy="58" r="2"/>
    </g>`;
  }
  if (t === "braided") {
    return `<g opacity="0.5" stroke="${hcDark}" fill="none" stroke-width="1.8" stroke-linecap="round">
      <path d="M122 44 L126 66"/><path d="M136 40 L138 64"/><path d="M150 38 L150 64"/>
      <path d="M164 40 L162 64"/><path d="M178 44 L174 66"/>
      <path d="M122 44 L126 66" stroke="${hcHi}" stroke-dasharray="2 5" stroke-width="1.6"/>
      <path d="M150 38 L150 64" stroke="${hcHi}" stroke-dasharray="2 5" stroke-width="1.6"/>
      <path d="M178 44 L174 66" stroke="${hcHi}" stroke-dasharray="2 5" stroke-width="1.6"/>
    </g>`;
  }
  return "";
}

// --- Front Hair Layer (rendered over forehead/temples — every cut matches description) ---
function renderFrontHair(cfg, hc, hcDark, hcHi) {
  const s = cfg.hairstyle;
  if (s === "bald") return "";
  const tex = renderHairTextureOverlay(cfg, hcHi, hcDark);

  if (s === "buzz") {
    return `<g>
      <path d="M108 76 C106 50, 124 40, 150 40 C176 40, 194 50, 192 76 L188 76 L186 64 L114 64 L112 76 Z" fill="${hc}" stroke="${INK}" stroke-width="2"/>
      <path d="M107 76 L112 76 L112 88 L107 84 Z M193 76 L188 76 L188 88 L193 84 Z" fill="${hc}" opacity="0.35"/>
      ${tex}
    </g>`;
  }
  if (s === "low-taper") {
    return `<g>
      <path d="M106 84 C104 48, 122 34, 150 34 C178 34, 196 48, 194 84 L189 84 L187 63 L113 63 L111 84 Z" fill="${hc}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M106 76 L112 76 L112 90 L106 86 Z M194 76 L188 76 L188 90 L194 86 Z" fill="${hc}" opacity="0.45"/>
      ${tex}
    </g>`;
  }
  if (s === "waves") {
    return `<g>
      <path d="M106 82 C104 52, 122 39, 150 39 C178 39, 196 52, 194 82 L189 82 L187 62 L113 62 L111 82 Z" fill="${hc}" stroke="${INK}" stroke-width="2.2"/>
      <g stroke="${hcHi}" stroke-width="2" fill="none" opacity="0.62" stroke-linecap="round">
        <path d="M114 58 Q132 52 150 58 T186 58"/>
        <path d="M117 51 Q134 45 150 51 T183 51"/>
        <path d="M123 45 Q137 40 150 45 T177 45"/>
      </g>
    </g>`;
  }
  if (s === "high-top") {
    return `<g>
      <path d="M112 74 L110 26 Q150 21 190 26 L188 74 L185 62 L115 62 Z" fill="${hc}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M110 68 L116 68 L115 84 L109 80 Z M190 68 L184 68 L185 84 L191 80 Z" fill="${hc}" opacity="0.34"/>
      <g fill="${hcHi}" opacity="0.38">
        <circle cx="126" cy="36" r="2.6"/><circle cx="142" cy="32" r="2.8"/><circle cx="158" cy="32" r="2.8"/><circle cx="174" cy="36" r="2.6"/>
        <circle cx="134" cy="46" r="2.4"/><circle cx="150" cy="44" r="2.6"/><circle cx="166" cy="46" r="2.4"/>
      </g>
    </g>`;
  }
  if (s === "taper-curls") {
    return `<g>
      <path d="M108 78 C105 56, 114 35, 130 32 C140 24, 160 24, 170 32 C186 35, 195 56, 192 78 L188 78 L186 62 L114 62 L112 78 Z" fill="${hc}" stroke="${INK}" stroke-width="2.3"/>
      <g fill="${hc}" stroke="${INK}" stroke-width="1.6">
        <circle cx="120" cy="42" r="8"/><circle cx="135" cy="33" r="9"/><circle cx="150" cy="30" r="9.5"/>
        <circle cx="165" cy="33" r="9"/><circle cx="180" cy="42" r="8"/>
        <circle cx="128" cy="48" r="7"/><circle cx="150" cy="45" r="7.5"/><circle cx="172" cy="48" r="7"/>
      </g>
      ${tex}
    </g>`;
  }
  if (s === "burst-fade") {
    return `<g>
      <path d="M124 64 C122 36, 134 22, 150 22 C166 22, 178 36, 176 64 L170 62 L130 62 Z" fill="${hc}" stroke="${INK}" stroke-width="2.4"/>
      <g fill="${hc}" stroke="${INK}" stroke-width="1.6">
        <circle cx="132" cy="36" r="8.5"/><circle cx="150" cy="28" r="9.5"/><circle cx="168" cy="36" r="8.5"/>
        <circle cx="140" cy="48" r="7.5"/><circle cx="160" cy="48" r="7.5"/>
      </g>
      <path d="M108 78 C110 66, 118 62, 128 62 L126 70 C118 70, 113 74, 111 82 Z" fill="${hc}" opacity="0.35"/>
      <path d="M192 78 C190 66, 182 62, 172 62 L174 70 C182 70, 187 74, 189 82 Z" fill="${hc}" opacity="0.35"/>
    </g>`;
  }
  if (s === "twists") {
    const frontTwists = [118, 132, 146, 160, 174, 184].map((x, idx) => {
      const dx = x < 150 ? -5 : 5;
      const yEnd = 68 + (idx % 2) * 10;
      return `<path d="M${x} 38 Q${x + dx * 0.5} 54, ${x + dx} ${yEnd}" fill="none" stroke="${INK}" stroke-width="8.5" stroke-linecap="round"/>
              <path d="M${x} 38 Q${x + dx * 0.5} 54, ${x + dx} ${yEnd}" fill="none" stroke="${hc}" stroke-width="5.2" stroke-linecap="round"/>
              <path d="M${x} 42 Q${x + dx * 0.5} 54, ${x + dx} ${yEnd - 2}" fill="none" stroke="${hcHi}" stroke-width="1.6" stroke-dasharray="2 4" opacity="0.55"/>`;
    }).join("");
    return `<g>
      <path d="M108 78 C108 46, 124 34, 150 34 C176 34, 192 46, 192 78 L188 78 C186 64, 174 58, 150 58 C126 58, 114 64, 112 78 Z" fill="${hc}" stroke="${INK}" stroke-width="2.1"/>
      ${frontTwists}
    </g>`;
  }
  if (s === "man-bun") {
    return `<g>
      <path d="M108 74 C108 46, 124 36, 150 36 C176 36, 192 46, 192 74 L188 74 C184 62, 172 58, 150 58 C128 58, 116 62, 112 74 Z" fill="${hc}" stroke="${INK}" stroke-width="2.2"/>
      <path d="M124 56 L146 38 M150 56 L150 36 M176 56 L154 38" stroke="${hcHi}" stroke-width="2" opacity="0.5" stroke-linecap="round"/>
      <path d="M107 74 L112 74 L112 88 L107 84 Z M193 74 L188 74 L188 88 L193 84 Z" fill="${hc}" opacity="0.32"/>
    </g>`;
  }
  if (s === "short-afro" || s === "big-afro") {
    return `<g>
      <path d="M105 82 C104 64, 118 56, 150 56 C182 56, 196 64, 195 82 L189 82 L187 64 L113 64 L111 82 Z" fill="${hc}" stroke="${INK}" stroke-width="2"/>
      ${tex}
    </g>`;
  }
  if (s === "cornrows") {
    return `<g>
      <path d="M106 82 C104 52, 122 38, 150 38 C178 38, 196 52, 194 82 L189 82 C187 66, 176 60, 150 60 C124 60, 113 66, 111 82 Z" fill="${hc}" stroke="${INK}" stroke-width="2.2"/>
      <g stroke="${hcDark}" stroke-width="2" opacity="0.75">
        <path d="M122 44 L118 64"/><path d="M136 40 L134 60"/><path d="M150 38 L150 60"/><path d="M164 40 L166 60"/><path d="M178 44 L182 64"/>
      </g>
      <g stroke="${hcHi}" stroke-width="2.6" stroke-dasharray="3 4" stroke-linecap="round" opacity="0.7">
        <path d="M120 45 L116 65"/><path d="M134 41 L132 61"/><path d="M150 39 L150 61"/>
        <path d="M166 41 L168 61"/><path d="M180 45 L184 65"/>
      </g>
    </g>`;
  }
  if (s === "side-part") {
    return `<g>
      <path d="M106 84 C102 52, 120 33, 154 33 C182 33, 198 52, 194 84 L189 82 C187 66, 180 56, 168 54 C148 64, 124 66, 111 76 Z" fill="${hc}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M171 39 L164 58" stroke="#f5e6d8" stroke-width="2.3" stroke-linecap="round" opacity="0.88"/>
      <path d="M122 54 Q142 46 164 52" fill="none" stroke="${hcHi}" stroke-width="2.4" opacity="0.55" stroke-linecap="round"/>
      ${tex}
    </g>`;
  }
  if (s === "pompadour") {
    return `<g>
      <path d="M108 82 C104 54, 114 16, 152 16 C188 16, 198 44, 192 82 L188 78 C185 62, 176 54, 150 54 C124 54, 115 62, 112 78 Z" fill="${hc}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M120 34 C136 22, 166 22, 180 38" fill="none" stroke="${hcHi}" stroke-width="3.4" opacity="0.6" stroke-linecap="round"/>
      <path d="M126 46 C144 38, 166 40, 178 48" fill="none" stroke="${hcDark}" stroke-width="2.2" opacity="0.5" stroke-linecap="round"/>
    </g>`;
  }
  if (s === "slick-back") {
    return `<g>
      <path d="M106 84 C102 52, 120 34, 150 34 C180 34, 198 52, 194 84 L189 82 C186 64, 174 58, 150 58 C126 58, 114 64, 111 82 Z" fill="${hc}" stroke="${INK}" stroke-width="2.4"/>
      <path d="M124 54 C128 42, 134 38, 138 36 M150 56 L150 35 M176 54 C172 42, 166 38, 162 36" fill="none" stroke="${hcHi}" stroke-width="2.4" opacity="0.62" stroke-linecap="round"/>
    </g>`;
  }
  if (s === "quiff") {
    return `<g>
      <path d="M107 82 C103 52, 116 26, 148 25 C172 24, 188 34, 194 54 L192 82 L188 78 C184 62, 174 56, 154 56 C136 60, 120 62, 112 78 Z" fill="${hc}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M122 52 L134 32 L148 44 L164 29 L176 48" fill="none" stroke="${hcHi}" stroke-width="2.4" opacity="0.52" stroke-linecap="round" stroke-linejoin="round"/>
    </g>`;
  }
  if (s === "pixie") {
    return `<g>
      <path d="M104 88 C100 52, 120 34, 150 34 C180 34, 200 52, 196 88 L190 82 C182 62, 168 58, 152 60 C138 68, 122 72, 110 82 Z" fill="${hc}" stroke="${INK}" stroke-width="2.4"/>
      <path d="M122 66 L132 54 L144 64 L160 52 L176 62" fill="none" stroke="${hcHi}" stroke-width="2.2" opacity="0.45" stroke-linecap="round"/>
    </g>`;
  }
  if (s === "curtain-flow" || s === "wolf-cut") {
    return `<g>
      <path d="M100 94 C96 52, 118 32, 150 32 C182 32, 204 52, 200 94 C192 78, 184 64, 164 56 L152 46 L142 56 C122 64, 112 78, 100 94 Z" fill="${hc}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M148 44 C134 56, 124 72, 116 86" fill="none" stroke="${hcHi}" stroke-width="2.6" opacity="0.5" stroke-linecap="round"/>
      <path d="M154 44 C168 56, 178 72, 186 86" fill="none" stroke="${hcHi}" stroke-width="2.6" opacity="0.5" stroke-linecap="round"/>
      ${tex}
    </g>`;
  }
  if (s === "curly-shag") {
    return `<g>
      <path d="M102 84 C98 48, 118 30, 150 30 C182 30, 202 48, 198 84 C190 70, 182 68, 172 74 C164 66, 156 76, 148 68 C138 76, 130 66, 120 74 C112 68, 106 74, 102 84 Z" fill="${hc}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
      ${tex}
    </g>`;
  }
  if (s === "dreadlocks-short" || s === "dreadlocks-long") {
    return `<g>
      <path d="M104 82 C102 46, 122 33, 150 33 C178 33, 198 46, 196 82 C188 64, 172 58, 150 58 C128 58, 112 64, 104 82 Z" fill="${hc}" stroke="${INK}" stroke-width="2.3"/>
      <path d="M126 42 Q118 66 112 80" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>
      <path d="M126 42 Q118 66 112 80" fill="none" stroke="${hc}" stroke-width="5.5" stroke-linecap="round"/>
      <path d="M174 42 Q182 66 188 80" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>
      <path d="M174 42 Q182 66 188 80" fill="none" stroke="${hc}" stroke-width="5.5" stroke-linecap="round"/>
      <path d="M150 38 Q148 56 144 72" fill="none" stroke="${INK}" stroke-width="8.5" stroke-linecap="round"/>
      <path d="M150 38 Q148 56 144 72" fill="none" stroke="${hc}" stroke-width="5" stroke-linecap="round"/>
    </g>`;
  }
  // Sleek front hairline for silk-press, long-waves, french-bob, box-braids, buns, puffs, ponytail
  return `<g>
    <path d="M104 88 C102 52, 122 36, 150 36 C178 36, 198 52, 196 88 C190 70, 176 58, 150 54 C124 58, 110 70, 104 88 Z" fill="${hc}" stroke="${INK}" stroke-width="2.3"/>
    <path d="M149 38 L150 54" stroke="${INK}" stroke-width="1.6" opacity="0.65"/>
    ${tex}
  </g>`;
}

// --- Face Features (Eyes, Brows, Nose, Mouth, Facial Hair, Makeup) ---
function renderFaceFeatures(cfg, skin, hairColor, moodOverride = null) {
  const eyeStyle = moodOverride?.eyes || cfg.eyeStyle || "classic";
  const mouthStyle = moodOverride?.mouth || cfg.mouthStyle || "smile";
  const eyeColor = cfg.eyeColor || "#382214";
  const browColor = cfg.hairstyle === "bald" ? "#261c18" : hairColor;

  // Blush
  const blushOp = (clamp(cfg.blush, 0, 100) / 100) * 0.42;
  const blush = blushOp > 0.03
    ? `<g opacity="${blushOp.toFixed(2)}">
        <ellipse cx="122" cy="113" rx="11" ry="6.5" fill="#e86f7c"/>
        <ellipse cx="178" cy="113" rx="11" ry="6.5" fill="#e86f7c"/>
      </g>`
    : "";

  // Freckles
  const freckles = cfg.freckles
    ? `<g fill="${skin.shadow}" opacity="0.55">
        <circle cx="123" cy="110" r="1.1"/><circle cx="128" cy="113" r="1"/><circle cx="133" cy="110" r="1.1"/>
        <circle cx="167" cy="110" r="1.1"/><circle cx="172" cy="113" r="1"/><circle cx="177" cy="110" r="1.1"/>
      </g>`
    : "";

  // Eye Makeup
  let eyeMakeupSvg = "";
  if (cfg.eyeMakeup && cfg.eyeMakeup !== "none") {
    const map = {
      liner: { fill: "none", wing: true, shadow: "" },
      smoky: { fill: "#2d2438", wing: true, shadow: "0.38" },
      gold: { fill: "#d99b26", wing: true, shadow: "0.42" },
      rose: { fill: "#d9468f", wing: true, shadow: "0.38" },
      graphic: { fill: "#06b6d4", wing: true, shadow: "0.45" },
    }[cfg.eyeMakeup] || {};
    if (map.shadow) {
      eyeMakeupSvg += `<ellipse cx="130" cy="95" rx="13" ry="6" fill="${map.fill}" opacity="${map.shadow}"/>
                       <ellipse cx="170" cy="95" rx="13" ry="6" fill="${map.fill}" opacity="${map.shadow}"/>`;
    }
    if (map.wing) {
      eyeMakeupSvg += `<path d="M119 95 L112 91" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>
                       <path d="M181 95 L188 91" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>`;
    }
  }

  // Eyes
  const drawSingleEye = (cx, isRight) => {
    const dir = isRight ? 1 : -1;
    if (eyeStyle === "hearts") {
      return `<path d="M${cx} ${104} C${cx - 10} 96, ${cx - 11} 88, ${cx - 5} 88 C${cx - 2} 88, ${cx} 91, ${cx} 93 C${cx} 91, ${cx + 2} 88, ${cx + 5} 88 C${cx + 11} 88, ${cx + 10} 96, ${cx} 104 Z" fill="#f43f5e" stroke="${INK}" stroke-width="1.8"/>`;
    }
    if (eyeStyle === "closed") {
      return `<path d="M${cx - 10} 98 Q${cx} 104 ${cx + 10} 98" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>`;
    }
    if (eyeStyle === "smiling" || (eyeStyle === "wink" && isRight)) {
      return `<path d="M${cx - 10} 99 Q${cx} 90 ${cx + 10} 99" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
    }
    const ry = eyeStyle === "wide" ? 8.2 : eyeStyle === "lidded" || eyeStyle === "focused" ? 5.2 : 6.6;
    const rx = eyeStyle === "almond" || eyeStyle === "cat" ? 11 : 10;
    const lidCurve = eyeStyle === "lidded" ? `<path d="M${cx - rx} 95 L${cx + rx} 95" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>` : "";
    const catWing = eyeStyle === "cat" ? `<path d="M${cx + dir * rx} 96 L${cx + dir * (rx + 5)} 92" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>` : "";
    return `<g>
      <ellipse cx="${cx}" cy="97" rx="${rx}" ry="${ry}" fill="#ffffff" stroke="${INK}" stroke-width="2"/>
      <circle cx="${cx + dir * 0.4}" cy="97.2" r="${Math.min(5.2, ry - 0.8)}" fill="${eyeColor}"/>
      <circle cx="${cx + dir * 0.4}" cy="97.2" r="2.6" fill="#0e0c12"/>
      <circle cx="${cx - 1.8}" cy="95" r="1.7" fill="#ffffff"/>
      <path d="M${cx - rx - 0.5} 96 Q${cx} ${97 - ry - 2.5} ${cx + rx + 0.5} 96" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>
      ${lidCurve}${catWing}
    </g>`;
  };
  const eyes = eyeStyle === "shades"
    ? ""
    : `<g>${eyeMakeupSvg}${drawSingleEye(131, false)}${drawSingleEye(169, true)}</g>`;

  // Eyebrows
  const bStyle = cfg.eyebrowStyle || "natural";
  const bWeight = bStyle === "bold" ? 4.4 : bStyle === "soft" ? 2.6 : 3.5;
  const bArch = bStyle === "arched" || bStyle === "raised" ? 79 : bStyle === "straight" ? 84 : 81;
  const brows = `<g stroke="${browColor}" stroke-width="${bWeight}" stroke-linecap="round" fill="none">
    <path d="M119 85 Q131 ${bArch} 143 85"/>
    <path d="M157 85 Q169 ${bStyle === "raised" ? 76 : bArch} 181 85"/>
    ${bStyle === "slit" ? `<path d="M174 79 L171 88" stroke="${skin.base}" stroke-width="2.8"/>` : ""}
  </g>`;

  // Nose
  const nStyle = cfg.noseStyle || "classic";
  const noseWidth = nStyle === "broad" ? 9 : nStyle === "slim" || nStyle === "button" ? 5 : 6.8;
  const nose = `<g>
    <path d="M148 97 C146 105, 145 109, ${150 - noseWidth} 113 C${150 - noseWidth + 3} 117, ${150 + noseWidth - 3} 117, ${150 + noseWidth} 113" fill="none" stroke="${skin.shadow}" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M${150 - noseWidth + 1.5} 114 Q150 118.5 ${150 + noseWidth - 1.5} 114" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round" opacity="0.72"/>
    <ellipse cx="150" cy="111" rx="2.6" ry="1.8" fill="${skin.hi}" opacity="0.52"/>
  </g>`;

  // Facial Hair
  const fh = cfg.facialHair || "none";
  let facialHair = "";
  if (fh === "stubble") {
    facialHair = `<path d="M116 116 C116 138, 132 148, 150 148 C168 148, 184 138, 184 116 C178 130, 166 136, 150 136 C134 136, 122 130, 116 116 Z" fill="${browColor}" opacity="0.26"/>`;
  } else if (fh === "mustache") {
    facialHair = `<path d="M134 123 Q142 117 150 120 Q158 117 166 123 Q158 125 150 123 Q142 125 134 123 Z" fill="${browColor}" stroke="${INK}" stroke-width="1.4"/>`;
  } else if (fh === "goatee") {
    facialHair = `<g fill="${browColor}" stroke="${INK}" stroke-width="1.4">
      <path d="M137 122 Q150 117 163 122 Q166 138 150 146 Q134 138 137 122 Z"/>
    </g>`;
  } else if (fh === "chin-strap") {
    facialHair = `<path d="M114 110 C115 134, 131 148, 150 148 C169 148, 185 134, 186 110 L182 114 C180 133, 166 142, 150 142 C134 142, 120 133, 118 114 Z" fill="${browColor}" stroke="${INK}" stroke-width="1.3"/>`;
  } else if (fh === "van-dyke") {
    facialHair = `<g fill="${browColor}" stroke="${INK}" stroke-width="1.3">
      <path d="M135 123 Q142 118 150 121 Q158 118 165 123 Q158 125 150 123 Q142 125 135 123 Z"/>
      <path d="M141 136 Q150 148 159 136 Q150 141 141 136 Z"/>
    </g>`;
  } else if (fh === "beard-trim" || fh === "beard-full") {
    const drop = fh === "beard-full" ? 156 : 149;
    facialHair = `<path d="M113 108 C111 138, 128 ${drop}, 150 ${drop} C172 ${drop}, 189 138, 187 108 L182 110 C179 124, 170 126, 163 122 Q150 117 137 122 C130 126, 121 124, 118 110 Z" fill="${browColor}" stroke="${INK}" stroke-width="1.9"/>`;
  }

  // Mouth & Lips
  const lipColor = cfg.lipMakeup && cfg.lipMakeup !== "none" && cfg.lipMakeup !== "gloss"
    ? cfg.lipMakeup
    : skin.lip;
  const lipGloss = cfg.lipMakeup === "gloss" || (cfg.lipMakeup && cfg.lipMakeup !== "none");
  let mouth = "";
  if (mouthStyle === "grin") {
    mouth = `<g>
      <path d="M134 125 Q150 139 166 125 Q150 127 134 125 Z" fill="#ffffff" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M134 125 Q150 122 166 125" fill="none" stroke="${lipColor}" stroke-width="2.2" stroke-linecap="round"/>
    </g>`;
  } else if (mouthStyle === "laugh") {
    mouth = `<g>
      <path d="M132 124 Q150 144 168 124 Q150 126 132 124 Z" fill="#7c1d28" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M135 125 Q150 128 165 125 L163 130 Q150 132 137 130 Z" fill="#ffffff"/>
      <ellipse cx="150" cy="136" rx="7" ry="3.5" fill="#e15b6d"/>
    </g>`;
  } else if (mouthStyle === "shock") {
    mouth = `<ellipse cx="150" cy="129" rx="7.5" ry="9" fill="#5b1822" stroke="${INK}" stroke-width="2.1"/>`;
  } else if (mouthStyle === "kiss") {
    mouth = `<path d="M143 127 C146 124, 150 125, 150 127 C150 125, 154 124, 157 127 C155 130, 152 131, 150 130 C148 131, 145 130, 143 127 Z" fill="${lipColor}" stroke="${INK}" stroke-width="1.8"/>`;
  } else if (mouthStyle === "smirk") {
    mouth = `<path d="M139 128 Q152 130 164 123" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>`;
  } else if (mouthStyle === "relaxed") {
    mouth = `<path d="M139 128 Q150 130 161 128" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>`;
  } else if (mouthStyle === "pout") {
    mouth = `<g>
      <path d="M138 127 Q144 122 150 125 Q156 122 162 127 Q150 136 138 127 Z" fill="${lipColor}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
      ${lipGloss ? `<ellipse cx="150" cy="130" rx="4.5" ry="1.3" fill="#ffffff" opacity="0.65"/>` : ""}
    </g>`;
  } else if (mouthStyle === "tongue") {
    mouth = `<g>
      <path d="M135 125 Q150 136 165 125" fill="none" stroke="${INK}" stroke-width="2.3" stroke-linecap="round"/>
      <path d="M144 129 C144 138, 156 138, 156 129 Z" fill="#f472b6" stroke="${INK}" stroke-width="1.8"/>
    </g>`;
  } else {
    // Classic warm smile with full sculpted lip highlight
    mouth = `<g>
      <path d="M136 125 Q143 122 150 124 Q157 122 164 125 Q150 135 136 125 Z" fill="${lipColor}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M137 126 Q150 131 163 126" fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/>
      ${lipGloss ? `<ellipse cx="150" cy="129.5" rx="5" ry="1.4" fill="#ffffff" opacity="0.6"/>` : ""}
    </g>`;
  }

  return `${blush}${freckles}${facialHair}${eyes}${brows}${nose}${mouth}`;
}

// --- Eyewear ---
function renderEyewear(cfg, moodOverride = null) {
  const ew = moodOverride?.eyes === "shades" ? "wayfarer" : (cfg.eyewear || "none");
  if (ew === "none") return "";
  if (ew === "wayfarer") {
    return `<g stroke="${INK}" stroke-width="2.2" stroke-linejoin="round">
      <rect x="114" y="88" width="32" height="19" rx="6" fill="#14141a"/>
      <rect x="154" y="88" width="32" height="19" rx="6" fill="#14141a"/>
      <path d="M146 95 L154 95" stroke-width="3"/>
      <path d="M119 92 L127 102" stroke="#ffffff" stroke-width="2.4" opacity="0.28" stroke-linecap="round"/>
      <path d="M159 92 L167 102" stroke="#ffffff" stroke-width="2.4" opacity="0.28" stroke-linecap="round"/>
    </g>`;
  }
  if (ew === "round-wire") {
    return `<g stroke="#eab308" stroke-width="2.4" fill="rgba(255,255,255,0.16)">
      <circle cx="131" cy="97" r="14"/>
      <circle cx="169" cy="97" r="14"/>
      <path d="M145 96 Q150 93 155 96" fill="none"/>
    </g>`;
  }
  if (ew === "clear-rect") {
    return `<g stroke="#27272a" stroke-width="2.6" fill="rgba(255,255,255,0.18)">
      <rect x="115" y="88" width="31" height="18" rx="4"/>
      <rect x="154" y="88" width="31" height="18" rx="4"/>
      <path d="M146 95 L154 95" fill="none"/>
    </g>`;
  }
  if (ew === "cat-eye") {
    return `<g stroke="${INK}" stroke-width="2.2" fill="#18181f">
      <path d="M112 90 L144 92 L142 106 Q128 110 116 102 Z"/>
      <path d="M188 90 L156 92 L158 106 Q172 110 184 102 Z"/>
      <path d="M144 94 L156 94" stroke-width="2.4"/>
    </g>`;
  }
  if (ew === "aviator") {
    return `<g stroke="#d97706" stroke-width="2.2" fill="rgba(28,25,23,0.72)">
      <path d="M115 90 Q131 87 146 92 C146 104, 138 110, 128 110 C118 110, 114 102, 115 90 Z"/>
      <path d="M185 90 Q169 87 154 92 C154 104, 162 110, 172 110 C182 110, 186 102, 185 90 Z"/>
      <path d="M145 92 L155 92 M143 89 L157 89" fill="none"/>
    </g>`;
  }
  if (ew === "y2k-shield") {
    return `<g stroke="${INK}" stroke-width="2">
      <path d="M111 89 Q150 83 189 89 L186 106 Q168 110 150 103 Q132 110 114 106 Z" fill="rgba(56,189,248,0.74)"/>
      <path d="M118 93 L140 101 M158 91 L176 99" stroke="#ffffff" stroke-width="2.4" opacity="0.55" stroke-linecap="round"/>
    </g>`;
  }
  if (ew === "heart-shades") {
    return `<g stroke="${INK}" stroke-width="2" fill="#f472b6">
      <path d="M131 108 C117 100, 115 88, 123 87 C127 87, 130 90, 131 92 C132 90, 135 87, 139 87 C147 88, 145 100, 131 108 Z"/>
      <path d="M169 108 C155 100, 153 88, 161 87 C165 87, 168 90, 169 92 C170 90, 173 87, 177 87 C185 88, 183 100, 169 108 Z"/>
      <path d="M144 93 L156 93" fill="none" stroke-width="2.2"/>
    </g>`;
  }
  if (ew === "head-shades") {
    return `<g stroke="${INK}" stroke-width="2" fill="#18181f" transform="translate(0,-34)">
      <rect x="118" y="82" width="28" height="14" rx="5"/>
      <rect x="154" y="82" width="28" height="14" rx="5"/>
      <path d="M146 88 L154 88" stroke-width="2.6"/>
    </g>`;
  }
  if (ew === "tinted-amber") {
    return `<g stroke="#92400e" stroke-width="2.2" fill="rgba(245,158,11,0.44)">
      <rect x="115" y="89" width="30" height="17" rx="5"/>
      <rect x="155" y="89" width="30" height="17" rx="5"/>
      <path d="M145 95 L155 95" fill="none"/>
    </g>`;
  }
  return "";
}

// --- Headwear ---
function renderHeadwear(cfg, moodOverride = null) {
  const hw = moodOverride?.accent === "crown" ? "crown" : (cfg.headwear || "none");
  if (hw === "none") return "";
  if (hw === "beanie" || hw === "star-beanie") {
    const fill = hw === "star-beanie" ? "#f8fafc" : "#1c1917";
    const cuff = hw === "star-beanie" ? "#ede9fe" : "#27272a";
    return `<g stroke="${INK}" stroke-width="2.4" stroke-linejoin="round">
      <path d="M100 68 C100 30, 124 20, 150 20 C176 20, 200 30, 200 68 Z" fill="${fill}"/>
      <rect x="97" y="54" width="106" height="20" rx="10" fill="${cuff}"/>
      ${hw === "star-beanie" ? `<polygon points="150,57 152.6,62 158,62.8 154,66.6 155,72 150,69.4 145,72 146,66.6 142,62.8 147.4,62" fill="#a855f7" stroke="${INK}" stroke-width="1.3"/>` : ""}
    </g>`;
  }
  if (hw === "cap") {
    return `<g stroke="${INK}" stroke-width="2.4" stroke-linejoin="round">
      <path d="M101 66 C102 32, 124 24, 150 24 C176 24, 198 32, 199 66 Z" fill="#18181f"/>
      <path d="M98 64 Q150 52 214 66 Q184 74 148 70 Q116 70 98 64 Z" fill="#27272a"/>
      <text x="150" y="52" text-anchor="middle" font-size="13" font-weight="900" fill="#ffffff" stroke="none" font-family="system-ui,sans-serif">OT</text>
    </g>`;
  }
  if (hw === "cap-back") {
    return `<g stroke="${INK}" stroke-width="2.4" stroke-linejoin="round">
      <path d="M101 66 C102 32, 124 24, 150 24 C176 24, 198 32, 199 66 Z" fill="#27272a"/>
      <path d="M196 58 L216 64 L214 71 L194 67 Z" fill="#18181f"/>
      <rect x="134" y="52" width="32" height="12" rx="6" fill="#18181f"/>
    </g>`;
  }
  if (hw === "bucket") {
    return `<g stroke="${INK}" stroke-width="2.3" stroke-linejoin="round">
      <path d="M108 58 L116 28 Q150 22 184 28 L192 58 Z" fill="#334155"/>
      <path d="M88 66 Q150 48 212 66 Q150 78 88 66 Z" fill="#475569"/>
    </g>`;
  }
  if (hw === "headphones") {
    return `<g stroke="${INK}" stroke-width="2.4">
      <path d="M98 92 C94 36, 122 20, 150 20 C178 20, 206 36, 202 92" fill="none" stroke="#e2e8f0" stroke-width="7" stroke-linecap="round"/>
      <path d="M98 92 C94 36, 122 20, 150 20 C178 20, 206 36, 202 92" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>
      <rect x="86" y="84" width="16" height="32" rx="8" fill="#f8fafc"/>
      <rect x="198" y="84" width="16" height="32" rx="8" fill="#f8fafc"/>
    </g>`;
  }
  if (hw === "headband") {
    return `<path d="M103 70 Q150 56 197 70 L195 79 Q150 66 105 79 Z" fill="#f8fafc" stroke="${INK}" stroke-width="2"/>`;
  }
  if (hw === "beret") {
    return `<path d="M96 64 C96 34, 132 22, 174 28 C202 32, 210 50, 198 64 Q148 54 96 64 Z" fill="#9f1239" stroke="${INK}" stroke-width="2.4"/>`;
  }
  if (hw === "crown") {
    return `<g stroke="${INK}" stroke-width="2.2" stroke-linejoin="round">
      <path d="M118 46 L112 20 L134 34 L150 14 L166 34 L188 20 L182 46 Z" fill="#fbbf24"/>
      <circle cx="150" cy="34" r="3.5" fill="#ef4444"/>
      <circle cx="132" cy="37" r="2.6" fill="#38bdf8"/>
      <circle cx="168" cy="37" r="2.6" fill="#38bdf8"/>
    </g>`;
  }
  if (hw === "durag") {
    return `<g stroke="${INK}" stroke-width="2.2">
      <path d="M102 72 C102 38, 124 28, 150 28 C176 28, 198 38, 198 72 Q150 58 102 72 Z" fill="#1e1b4b"/>
      <path d="M192 66 Q208 92 202 126" fill="none" stroke="#1e1b4b" stroke-width="10" stroke-linecap="round"/>
    </g>`;
  }
  if (hw === "bow") {
    return `<g stroke="${INK}" stroke-width="2" fill="#f472b6">
      <path d="M150 40 C134 26, 118 32, 124 44 C128 52, 144 48, 150 42 Z"/>
      <path d="M150 40 C166 26, 182 32, 176 44 C172 52, 156 48, 150 42 Z"/>
      <circle cx="150" cy="41" r="5"/>
    </g>`;
  }
  return "";
}

// --- Full Body + Garments Renderer ---
function renderBodyAndOutfit(cfg, skin, bodyMetrics) {
  const { shW, waistW, hipW, armW } = bodyMetrics;
  const tc = cfg.topColor || "#6d28d9";
  const tcDark = shiftColor(tc, -28);
  const tcHi = shiftColor(tc, 26);
  const ta = cfg.topAccent || "#f8fafc";
  const bc = cfg.bottomColor || "#18181b";
  const bcDark = shiftColor(bc, -24);
  const sc = cfg.shoeColor || "#f8fafc";
  const scDark = shiftColor(sc, -28);

  const lSh = 150 - shW;
  const rSh = 150 + shW;
  const lWaist = 150 - waistW;
  const rWaist = 150 + waistW;
  const lHip = 150 - hipW;
  const rHip = 150 + hipW;

  // Arms & Hands (rendered behind/alongside top)
  const longSleeve = !["tee", "oversized-tee", "tank", "crop-top", "corset", "jersey", "polo"].includes(cfg.top);
  const sleeveless = ["tank", "corset", "jersey"].includes(cfg.top);

  const armsSvg = `<g stroke="${INK}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">
    <!-- Left Arm -->
    <path d="M${lSh + 4} 174 C${lSh - 14} 198, ${lSh - 18} 248, ${lSh - 12} 298 L${lSh - 12 + armW} 298 C${lSh - 6 + armW} 252, ${lSh - 2 + armW} 206, ${lSh + 14} 186 Z" fill="${longSleeve ? tc : skin.base}"/>
    <!-- Left Hand -->
    <ellipse cx="${lSh - 12 + armW * 0.5}" cy="306" rx="${armW * 0.45}" ry="11" fill="${skin.base}"/>
    <!-- Right Arm -->
    <path d="M${rSh - 4} 174 C${rSh + 14} 198, ${rSh + 18} 248, ${rSh + 12} 298 L${rSh + 12 - armW} 298 C${rSh + 6 - armW} 252, ${rSh + 2 - armW} 206, ${rSh - 14} 186 Z" fill="${longSleeve ? tc : skin.base}"/>
    <!-- Right Hand -->
    <ellipse cx="${rSh + 12 - armW * 0.5}" cy="306" rx="${armW * 0.45}" ry="11" fill="${skin.base}"/>
    ${!longSleeve && !sleeveless ? `
      <path d="M${lSh + 4} 172 C${lSh - 10} 186, ${lSh - 16} 212, ${lSh - 16} 226 L${lSh - 14 + armW + 4} 230 C${lSh - 4 + armW} 212, ${lSh + 8} 196, ${lSh + 16} 188 Z" fill="${tc}"/>
      <path d="M${rSh - 4} 172 C${rSh + 10} 186, ${rSh + 16} 212, ${rSh + 16} 226 L${rSh + 14 - armW - 4} 230 C${rSh + 4 - armW} 212, ${rSh - 8} 196, ${rSh - 16} 188 Z" fill="${tc}"/>
    ` : ""}
    ${cfg.top === "varsity" ? `
      <path d="M${lSh + 4} 174 C${lSh - 14} 198, ${lSh - 18} 248, ${lSh - 12} 296 L${lSh - 12 + armW} 296 C${lSh - 6 + armW} 252, ${lSh - 2 + armW} 206, ${lSh + 14} 186 Z" fill="${ta}"/>
      <path d="M${rSh - 4} 174 C${rSh + 14} 198, ${rSh + 18} 248, ${rSh + 12} 296 L${rSh + 12 - armW} 296 C${rSh + 6 - armW} 252, ${rSh + 2 - armW} 206, ${rSh - 14} 186 Z" fill="${ta}"/>
    ` : ""}
  </g>`;

  // Legs & Bottoms
  const isSkirt = ["pleated-skirt", "denim-skirt", "midi-skirt"].includes(cfg.bottom);
  const isShorts = ["shorts", "leather-shorts", "biker-shorts"].includes(cfg.bottom);
  const isBaggy = ["baggy-jeans", "cargo", "parachute", "wide-leg", "flared"].includes(cfg.bottom);
  const legOuter = isBaggy ? 5 : 0;

  let legsSvg = "";
  if (isSkirt || isShorts) {
    const hemY = cfg.bottom === "midi-skirt" ? 392 : 344;
    legsSvg = `<g stroke="${INK}" stroke-width="2.4" stroke-linejoin="round">
      <!-- Bare Legs -->
      <path d="M${lHip + 6} 316 L${lHip + 10} 446 L${145} 446 L${146} 322 Z" fill="${skin.base}"/>
      <path d="M${rHip - 6} 316 L${rHip - 10} 446 L${155} 446 L${154} 322 Z" fill="${skin.base}"/>
      ${isSkirt
        ? `<path d="M${lWaist - 2} 274 L${rWaist + 2} 274 L${rHip + 12} ${hemY} Q150 ${hemY + 8} ${lHip - 12} ${hemY} Z" fill="${bc}"/>
           ${cfg.bottom === "pleated-skirt" ? `<path d="M130 282 L124 ${hemY} M150 280 L150 ${hemY + 3} M170 282 L176 ${hemY}" stroke="${bcDark}" stroke-width="2"/>` : ""}`
        : `<path d="M${lHip} 274 L${rHip} 274 L${rHip + 5} ${hemY} L154 ${hemY} L150 318 L146 ${hemY} L${lHip - 5} ${hemY} Z" fill="${bc}"/>`
      }
    </g>`;
  } else {
    legsSvg = `<g stroke="${INK}" stroke-width="2.4" stroke-linejoin="round">
      <path d="M${lHip - 1} 274 L${rHip + 1} 274 L${rHip + 4 + legOuter} 446 L${155 - legOuter * 0.4} 446 L150 326 L${145 + legOuter * 0.4} 446 L${lHip - 4 - legOuter} 446 Z" fill="${bc}"/>
      <path d="M150 278 L150 324" stroke="${bcDark}" stroke-width="2"/>
      ${cfg.bottom === "cargo" || cfg.bottom === "parachute" ? `
        <rect x="${lHip - 3}" y="346" width="16" height="24" rx="3" fill="${bcDark}"/>
        <rect x="${rHip - 13}" y="346" width="16" height="24" rx="3" fill="${bcDark}"/>
      ` : ""}
      ${cfg.bottom === "ripped-jeans" ? `
        <path d="M${lHip + 8} 352 L${lHip + 24} 352 M${lHip + 9} 360 L${lHip + 22} 360" stroke="${skin.base}" stroke-width="4" stroke-linecap="round"/>
        <path d="M${rHip - 24} 364 L${rHip - 8} 364" stroke="${skin.base}" stroke-width="4" stroke-linecap="round"/>
      ` : ""}
      ${cfg.bottom === "track-pants" ? `
        <path d="M${lHip + 2} 282 L${lHip} 442" stroke="${ta}" stroke-width="3.2"/>
        <path d="M${rHip - 2} 282 L${rHip} 442" stroke="${ta}" stroke-width="3.2"/>
      ` : ""}
      ${cfg.bottom === "plaid-pants" ? `
        <path d="M${lHip + 12} 280 L${lHip + 10} 444 M${rHip - 12} 280 L${rHip - 10} 444 M${lHip} 330 L${rHip} 330 M${lHip} 382 L${rHip} 382" stroke="${INK}" stroke-width="1.6" opacity="0.4"/>
      ` : ""}
    </g>`;
  }

  // Shoes
  const isBoot = ["boots", "chelsea", "heels"].includes(cfg.shoes);
  const bootTop = isBoot ? 416 : 438;
  const shoesSvg = `<g stroke="${INK}" stroke-width="2.4" stroke-linejoin="round">
    <!-- Left Shoe -->
    <path d="M${lHip + 2} ${bootTop} L144 ${bootTop} L145 456 C145 466, ${lHip - 14} 468, ${lHip - 12} 456 Z" fill="${sc}"/>
    <path d="M${lHip - 12} 456 Q128 466 145 458" fill="none" stroke="${scDark}" stroke-width="3.5"/>
    <!-- Right Shoe -->
    <path d="M156 ${bootTop} L${rHip - 2} ${bootTop} L${rHip + 12} 456 C${rHip + 14} 468, 155 466, 155 456 Z" fill="${sc}"/>
    <path d="M155 458 Q172 466 ${rHip + 12} 456" fill="none" stroke="${scDark}" stroke-width="3.5"/>
  </g>`;

  // Torso / Top Silhouette
  const isCrop = ["crop-top", "crop-hoodie", "corset"].includes(cfg.top);
  const torsoBottom = isCrop ? 248 : cfg.top === "trench" ? 356 : 284;
  const midriffSvg = isCrop
    ? `<path d="M${lWaist + 2} 244 L${rWaist - 2} 244 L${rHip - 1} 276 L${lHip + 1} 276 Z" fill="${skin.base}" stroke="${INK}" stroke-width="2.2"/>`
    : "";

  let topDetails = "";
  if (cfg.top === "hoodie" || cfg.top === "crop-hoodie" || cfg.top === "zip-hoodie") {
    topDetails = `<path d="M126 164 Q150 182 174 164" fill="none" stroke="${tcDark}" stroke-width="4" stroke-linecap="round"/>
      <path d="M141 175 L140 206 M159 175 L160 206" stroke="${ta}" stroke-width="2.4" stroke-linecap="round"/>
      ${cfg.top === "zip-hoodie" ? `<path d="M150 174 L150 ${torsoBottom}" stroke="${ta}" stroke-width="2.4"/>` : `<path d="M126 ${torsoBottom - 26} L174 ${torsoBottom - 26} L178 ${torsoBottom - 4} L122 ${torsoBottom - 4} Z" fill="${tcDark}" opacity="0.45" stroke="${INK}" stroke-width="1.6"/>`}`;
  } else if (cfg.top === "moto-jacket") {
    topDetails = `<path d="M132 166 L150 202 L168 166" fill="${ta}" stroke="${INK}" stroke-width="2"/>
      <path d="M156 178 L156 ${torsoBottom}" stroke="#a1a1aa" stroke-width="2.2"/>
      <path d="M124 176 L142 204 M176 176 L158 204" stroke="${tcHi}" stroke-width="2.2"/>`;
  } else if (cfg.top === "blazer" || cfg.top === "trench") {
    topDetails = `<path d="M134 166 L150 220 L166 166 Z" fill="${ta}" stroke="${INK}" stroke-width="2"/>
      <path d="M130 168 L146 218 M170 168 L154 218" stroke="${tcDark}" stroke-width="2.6"/>
      <circle cx="150" cy="236" r="3" fill="${INK}"/><circle cx="150" cy="256" r="3" fill="${INK}"/>`;
  } else if (cfg.top === "denim-jacket") {
    topDetails = `<path d="M136 166 L164 166 L160 ${torsoBottom} L140 ${torsoBottom} Z" fill="${ta}" stroke="${INK}" stroke-width="1.8"/>
      <rect x="116" y="198" width="18" height="18" rx="2" fill="${tcDark}" stroke="${INK}" stroke-width="1.6"/>
      <rect x="166" y="198" width="18" height="18" rx="2" fill="${tcDark}" stroke="${INK}" stroke-width="1.6"/>`;
  } else if (cfg.top === "puffer") {
    topDetails = `<path d="M${lSh + 10} 196 L${rSh - 10} 196 M${lSh + 12} 224 L${rSh - 12} 224 M${lSh + 12} 252 L${rSh - 12} 252" stroke="${tcDark}" stroke-width="2.4" opacity="0.65"/>
      <path d="M150 172 L150 ${torsoBottom}" stroke="${INK}" stroke-width="2.2"/>`;
  } else if (cfg.top === "jersey") {
    topDetails = `<text x="150" y="232" text-anchor="middle" font-size="30" font-weight="900" fill="${ta}" stroke="${INK}" stroke-width="1.2" font-family="system-ui,sans-serif">23</text>`;
  } else if (cfg.top === "varsity") {
    topDetails = `<path d="M150 172 L150 ${torsoBottom}" stroke="${ta}" stroke-width="2.2" stroke-dasharray="6 6"/>
      <text x="166" y="216" text-anchor="middle" font-size="18" font-weight="900" fill="${ta}" font-family="system-ui,sans-serif">O</text>`;
  } else if (cfg.top === "flannel") {
    topDetails = `<path d="M138 168 L162 168 L160 ${torsoBottom} L140 ${torsoBottom} Z" fill="${ta}" stroke="${INK}" stroke-width="1.6"/>
      <path d="M114 202 L138 202 M162 202 L186 202 M116 234 L138 234 M162 234 L184 234" stroke="${INK}" stroke-width="2" opacity="0.35"/>`;
  } else if (cfg.top === "turtleneck") {
    topDetails = `<rect x="132" y="150" width="36" height="22" rx="6" fill="${tc}" stroke="${INK}" stroke-width="2.2"/>`;
  } else if (cfg.top === "windbreaker") {
    topDetails = `<path d="M${lSh + 10} 204 L150 222 L${rSh - 10} 204 L${rSh - 10} 220 L150 238 L${lSh + 10} 220 Z" fill="${ta}" stroke="${INK}" stroke-width="1.6"/>`;
  }

  // Pattern overlay on top
  let patternOverlay = "";
  if (cfg.pattern === "heart") {
    patternOverlay = `<path d="M150 228 C138 218, 136 206, 144 205 C148 205, 149 208, 150 210 C151 208, 152 205, 156 205 C164 206, 162 218, 150 228 Z" fill="${ta}" stroke="${INK}" stroke-width="1.6"/>`;
  } else if (cfg.pattern === "crown") {
    patternOverlay = `<path d="M137 224 L135 210 L144 217 L150 207 L156 217 L165 210 L163 224 Z" fill="${ta}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>`;
  } else if (cfg.pattern === "star") {
    patternOverlay = `<polygon points="150,204 154,214 165,215 157,222 159,233 150,227 141,233 143,222 135,215 146,214" fill="${ta}" stroke="${INK}" stroke-width="1.5"/>`;
  } else if (cfg.pattern === "stripe") {
    patternOverlay = `<path d="M${lWaist + 3} 214 L${rWaist - 3} 214 M${lWaist + 3} 228 L${rWaist - 3} 228" stroke="${ta}" stroke-width="4" opacity="0.85"/>`;
  } else if (cfg.pattern === "patch") {
    patternOverlay = `<rect x="118" y="218" width="14" height="12" rx="2" fill="${ta}" stroke="${INK}" stroke-width="1.3"/><rect x="166" y="232" width="15" height="11" rx="2" fill="#f472b6" stroke="${INK}" stroke-width="1.3"/>`;
  }

  const topSvg = `<g stroke="${INK}" stroke-width="2.4" stroke-linejoin="round">
    ${midriffSvg}
    <path d="M${lSh + 6} 170 Q150 156 ${rSh - 6} 170 L${rWaist + 4} ${torsoBottom} Q150 ${torsoBottom + 6} ${lWaist - 4} ${torsoBottom} Z" fill="${tc}"/>
    ${topDetails}
    ${patternOverlay}
    ${cfg.bottom === "overalls" ? `
      <rect x="128" y="170" width="10" height="58" fill="${bc}" stroke="${INK}" stroke-width="1.8"/>
      <rect x="162" y="170" width="10" height="58" fill="${bc}" stroke="${INK}" stroke-width="1.8"/>
      <rect x="122" y="216" width="56" height="62" rx="4" fill="${bc}" stroke="${INK}" stroke-width="2"/>
    ` : ""}
  </g>`;

  // Accessories (Necklaces, Hoops, Crossbody, Scarf, Tie)
  const acc = cfg.accessory || "none";
  let accSvg = "";
  if (acc === "gold-chain" || acc === "hoops-chain") {
    accSvg += `<path d="M132 164 Q150 188 168 164" fill="none" stroke="#f59e0b" stroke-width="3.2" stroke-linecap="round"/>`;
  }
  if (acc === "cuban") {
    accSvg += `<path d="M129 164 Q150 190 171 164" fill="none" stroke="#eab308" stroke-width="5.6" stroke-dasharray="5 2.5" stroke-linecap="round"/>`;
  }
  if (acc === "pearls") {
    accSvg += `<path d="M132 164 Q150 184 168 164" fill="none" stroke="#ffffff" stroke-width="4.5" stroke-dasharray="1 6" stroke-linecap="round"/>`;
  }
  if (acc === "pendant") {
    accSvg += `<path d="M134 164 Q150 186 166 164" fill="none" stroke="#eab308" stroke-width="2.2"/><polygon points="150,181 152,186 157,187 153,190 154,195 150,192 146,195 147,190 143,187 148,186" fill="#fde047" stroke="${INK}" stroke-width="1.2"/>`;
  }
  if (acc === "crossbody") {
    accSvg += `<path d="M${lSh + 14} 166 L${rHip - 6} 274" stroke="#18181b" stroke-width="8" stroke-linecap="round"/>
      <rect x="${rHip - 18}" y="254" width="22" height="24" rx="5" fill="#27272a" stroke="${INK}" stroke-width="2"/>`;
  }
  if (acc === "scarf") {
    accSvg += `<path d="M126 158 Q150 176 174 158 L178 176 Q150 190 122 176 Z" fill="#e2e8f0" stroke="${INK}" stroke-width="2.2"/>`;
  }
  if (acc === "tie") {
    accSvg += `<path d="M146 168 L154 168 L156 226 L150 236 L144 226 Z" fill="#18181b" stroke="${INK}" stroke-width="1.6"/>`;
  }

  return `${armsSvg}${legsSvg}${shoesSvg}${topSvg}${accSvg}`;
}

// --- Expressive Sticker Accents (for Personal Avatar Stickers!) ---
function renderStickerAccent(mood) {
  if (!mood) return "";
  const a = mood.accent;
  if (a === "100") {
    return `<g transform="translate(184, 34) rotate(8)">
      <text x="0" y="24" font-size="30" font-weight="950" fill="#ef4444" stroke="#ffffff" stroke-width="5" paint-order="stroke" font-family="system-ui,sans-serif">100</text>
      <text x="0" y="24" font-size="30" font-weight="950" fill="#ef4444" stroke="${INK}" stroke-width="1.6" paint-order="stroke" font-family="system-ui,sans-serif">100</text>
    </g>`;
  }
  if (a === "tears") {
    return `<g fill="#38bdf8" stroke="${INK}" stroke-width="1.6">
      <path d="M114 102 C104 108, 102 118, 108 120 C114 122, 118 112, 114 102 Z"/>
      <path d="M186 102 C196 108, 198 118, 192 120 C186 122, 182 112, 186 102 Z"/>
    </g>`;
  }
  if (a === "hearts") {
    return `<g fill="#f43f5e" stroke="#ffffff" stroke-width="2.5" paint-order="stroke">
      <path d="M214 70 C204 62, 204 52, 210 51 C212 51, 213 53, 214 55 C215 53, 216 51, 218 51 C224 52, 224 62, 214 70 Z"/>
      <path d="M90 66 C82 60, 82 52, 87 51 C89 51, 90 53, 90 54 C91 53, 92 51, 94 51 C99 52, 99 60, 90 66 Z"/>
    </g>`;
  }
  if (a === "exclaim") {
    return `<text x="206" y="72" font-size="38" font-weight="950" fill="#ec4899" stroke="#ffffff" stroke-width="6" paint-order="stroke" font-family="system-ui,sans-serif">!!</text>`;
  }
  if (a === "question") {
    return `<text x="208" y="74" font-size="38" font-weight="950" fill="#8b5cf6" stroke="#ffffff" stroke-width="6" paint-order="stroke" font-family="system-ui,sans-serif">?</text>`;
  }
  if (a === "zzz") {
    return `<g font-family="system-ui,sans-serif" font-weight="950" fill="#818cf8" stroke="#ffffff" stroke-width="5" paint-order="stroke">
      <text x="196" y="64" font-size="24">Z</text>
      <text x="212" y="48" font-size="20">z</text>
      <text x="224" y="36" font-size="16">z</text>
    </g>`;
  }
  if (a === "kiss-heart") {
    return `<path d="M204 134 C192 124, 191 112, 199 111 C202 111, 203 113, 204 115 C205 113, 206 111, 209 111 C217 112, 216 124, 204 134 Z" fill="#f43f5e" stroke="#ffffff" stroke-width="3" paint-order="stroke"/>`;
  }
  if (a === "wave") {
    return `<text x="196" y="62" font-size="24" font-weight="950" fill="#7c3aed" stroke="#ffffff" stroke-width="5" paint-order="stroke" font-family="system-ui,sans-serif">HI!</text>`;
  }
  if (a === "sparkles") {
    return `<g fill="#fbbf24" stroke="#ffffff" stroke-width="2" paint-order="stroke">
      <path d="M214 48 L218 58 L228 62 L218 66 L214 76 L210 66 L200 62 L210 58 Z"/>
      <path d="M88 52 L90 58 L96 60 L90 62 L88 68 L86 62 L80 60 L86 58 Z"/>
    </g>`;
  }
  if (a === "music") {
    return `<text x="202" y="68" font-size="32" font-weight="900" fill="#10b981" stroke="#ffffff" stroke-width="5" paint-order="stroke">♫</text>`;
  }
  if (a === "fire") {
    return `<path d="M212 78 C200 72, 198 56, 210 44 C210 52, 216 54, 216 40 C228 52, 228 72, 212 78 Z" fill="#f97316" stroke="#ffffff" stroke-width="3.5" paint-order="stroke"/>`;
  }
  return "";
}

// ============================================================================
// MAIN RENDERER: renderAvatarSvg(config, options)
// mode: "full" | "headshot" | "avatar-circle" | "sticker"
// ============================================================================
export function renderAvatarSvg(rawConfig = {}, {
  mode = "full",
  moodId = "",
  withBackdrop = false,
  className = "",
} = {}) {
  const cfg = normalizeConfig(rawConfig);
  const skin = findSkinTone(cfg.skinTone);
  const hc = cfg.hairColor || "#16161b";
  const hcDark = shiftColor(hc, -24);
  const hcHi = shiftColor(hc, 44);
  const uid = nextUid();

  // Compute live face geometry from morph sliders
  const fw = (clamp(cfg.faceWidth, 0, 100) - 50) * 0.22;
  const cheek = (clamp(cfg.cheekFullness, 0, 100) - 50) * 0.2;
  const jaw = (clamp(cfg.jawSize, 0, 100) - 50) * 0.24;
  const chin = (clamp(cfg.chinSize, 0, 100) - 50) * 0.16;

  // Compute live body geometry from sliders
  const buildDelta = (clamp(cfg.build, 0, 100) - 50) * 0.28;
  const muscleDelta = (clamp(cfg.muscles, 0, 100) - 50) * 0.22;
  const hipDelta = (clamp(cfg.hips, 0, 100) - 50) * 0.24;
  const shW = Math.round(44 + buildDelta * 0.65 + muscleDelta * 0.55);
  const waistW = Math.round(32 + buildDelta * 0.65 - muscleDelta * 0.12);
  const hipW = Math.round(35 + buildDelta * 0.45 + hipDelta * 0.55);
  const armW = Math.round(16 + buildDelta * 0.12 + muscleDelta * 0.16);

  const moodOverride = moodId ? AVATAR_STICKER_MOODS.find(m => m.id === moodId) || null : null;

  // Dynamic Head Path
  const headPath = `M${106 - fw} 92
    C${105 - fw} 54, ${122 - fw * 0.4} 40, 150 40
    C${178 + fw * 0.4} 40, ${195 + fw} 54, ${194 + fw} 92
    C${194 + fw + cheek * 0.5} 112, ${186 + jaw} 134, ${168 + jaw * 0.5} 145
    C${159 + chin * 0.4} ${151 + chin * 0.2}, ${141 - chin * 0.4} ${151 + chin * 0.2}, ${132 - jaw * 0.5} 145
    C${114 - jaw} 134, ${106 - fw - cheek * 0.5} 112, ${106 - fw} 92 Z`;

  const hoops = cfg.accessory === "hoops" || cfg.accessory === "hoops-chain"
    ? `<g fill="none" stroke="#eab308" stroke-width="3">
        <circle cx="${102 - fw}" cy="116" r="8.5"/>
        <circle cx="${198 + fw}" cy="116" r="8.5"/>
      </g>`
    : "";

  // Camera framing
  const viewBox = mode === "full"
    ? "28 6 244 474"
    : mode === "sticker"
      ? "58 4 184 210"
      : mode === "avatar-circle"
        ? "68 12 164 186"
        : "66 10 168 198";

  const backdropSpec = STUDIO_BACKDROPS.find(b => b.id === cfg.backdrop) || STUDIO_BACKDROPS[0];
  const circleBg = withBackdrop
    ? `<rect x="0" y="0" width="300" height="480" fill="url(#${uid}-bg)"/>`
    : "";

  const stickerFilter = mode === "sticker"
    ? `<filter id="${uid}-stk" x="-16%" y="-16%" width="132%" height="132%">
        <feMorphology in="SourceAlpha" result="DILATED" operator="dilate" radius="4.2"/>
        <feFlood flood-color="#ffffff" flood-opacity="1" result="WHITE"/>
        <feComposite in="WHITE" in2="DILATED" operator="in" result="OUTLINE"/>
        <feMerge>
          <feMergeNode in="OUTLINE"/>
          <feMergeNode in="SourceGraphic"/>
        </feMerge>
      </filter>`
    : "";

  const floorShadow = mode === "full"
    ? `<ellipse cx="150" cy="462" rx="52" ry="9" fill="rgba(15,23,42,0.14)"/>`
    : "";

  return `<svg class="ot-av-svg${className ? ` ${className}` : ""}" viewBox="${viewBox}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Oldtime avatar">
    <defs>
      <radialGradient id="${uid}-skin" cx="38%" cy="28%" r="74%" fx="34%" fy="22%">
        <stop offset="0%" stop-color="${skin.hi}"/>
        <stop offset="48%" stop-color="${skin.base}"/>
        <stop offset="100%" stop-color="${skin.shadow}"/>
      </radialGradient>
      <linearGradient id="${uid}-neck-ao" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="${skin.shadow}" stop-opacity="0.62"/>
        <stop offset="100%" stop-color="${skin.shadow}" stop-opacity="0"/>
      </linearGradient>
      <radialGradient id="${uid}-bg" cx="50%" cy="32%" r="72%">
        <stop offset="0%" stop-color="${backdropSpec.bgMid || "#1d8cf8"}"/>
        <stop offset="100%" stop-color="${backdropSpec.bgBottom || "#041236"}"/>
      </radialGradient>
      ${stickerFilter}
    </defs>
    ${circleBg}
    ${floorShadow}
    <g ${mode === "sticker" ? `filter="url(#${uid}-stk)"` : ""}>
      ${renderBackHair(cfg, hc, hcDark, hcHi)}
      ${renderBodyAndOutfit(cfg, skin, { shW, waistW, hipW, armW })}
      <!-- Neck with Soft 3D Chin Occlusion -->
      <path d="M135 138 L165 138 L167 170 Q150 180 133 170 Z" fill="url(#${uid}-skin)" stroke="${INK}" stroke-width="2.1"/>
      <path d="M135 142 Q150 160 165 142 L166 164 Q150 172 134 164 Z" fill="url(#${uid}-neck-ao)"/>
      <!-- Ears -->
      <ellipse cx="${105 - fw}" cy="103" rx="9" ry="13" fill="url(#${uid}-skin)" stroke="${INK}" stroke-width="2.1"/>
      <ellipse cx="${195 + fw}" cy="103" rx="9" ry="13" fill="url(#${uid}-skin)" stroke="${INK}" stroke-width="2.1"/>
      ${hoops}
      <!-- Head with 3D Studio Key-Light Shading -->
      <path d="${headPath}" fill="url(#${uid}-skin)" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
      <!-- Soft 3D Studio Specular Highlights (Forehead, Cheekbones, Nose Bridge) -->
      <ellipse cx="142" cy="68" rx="18" ry="8" fill="${skin.hi}" opacity="0.36"/>
      <ellipse cx="122" cy="106" rx="9" ry="5" fill="${skin.hi}" opacity="0.22"/>
      <ellipse cx="178" cy="106" rx="9" ry="5" fill="${skin.hi}" opacity="0.18"/>
      <ellipse cx="150" cy="101" rx="3.2" ry="7" fill="${skin.hi}" opacity="0.24"/>
      ${renderFaceFeatures(cfg, skin, hc, moodOverride)}
      ${renderFrontHair(cfg, hc, hcDark, hcHi)}
      ${renderEyewear(cfg, moodOverride)}
      ${renderHeadwear(cfg, moodOverride)}
      ${renderStickerAccent(moodOverride)}
    </g>
  </svg>`;
}

export function avatarSvgToDataUrl(rawConfig, options = { mode: "avatar-circle", withBackdrop: true }) {
  const svg = renderAvatarSvg(rawConfig, options);
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

// --- Clean Visual Thumbnail Renderers (for Studio Picker Cards — zero blank boxes!) ---
export function renderHairPreviewSvg(hairstyleId, hairColor = "#1f1d24", hairTexture = "coily") {
  return renderAvatarSvg(
    {
      ...DEFAULT_AVATAR_CONFIG,
      skinTone: "s19",
      hairstyle: hairstyleId,
      hairColor,
      hairTexture,
      eyewear: "none",
      headwear: "none",
      accessory: "none",
      top: "tee",
      topColor: "#d4d7de",
      pattern: "none",
      facialHair: "none",
      blush: 0,
    },
    { mode: "headshot" }
  );
}

export function renderOutfitPreviewSvg(outfit) {
  return renderAvatarSvg(
    {
      ...DEFAULT_AVATAR_CONFIG,
      skinTone: "s19",
      hairstyle: "bald",
      eyeStyle: "closed",
      mouthStyle: "relaxed",
      blush: 0,
      top: outfit.top,
      topColor: outfit.topColor,
      topAccent: outfit.topAccent,
      bottom: outfit.bottom,
      bottomColor: outfit.bottomColor,
      shoes: outfit.shoes,
      shoeColor: outfit.shoeColor,
      headwear: outfit.headwear || "none",
      eyewear: outfit.eyewear || "none",
      accessory: outfit.accessory || "none",
      pattern: outfit.pattern || "none",
    },
    { mode: "full" }
  );
}

export function renderBodyPreviewSvg(preset) {
  return renderAvatarSvg(
    {
      ...DEFAULT_AVATAR_CONFIG,
      skinTone: "s19",
      hairstyle: "bald",
      eyeStyle: "closed",
      mouthStyle: "relaxed",
      blush: 0,
      build: preset.build,
      muscles: preset.muscles,
      bust: preset.bust,
      hips: preset.hips,
      top: "tank",
      topColor: "#8b909a",
      topAccent: "#ffffff",
      bottom: "biker-shorts",
      bottomColor: "#6e737d",
      shoes: "sneakers",
      shoeColor: "#e2e5eb",
      headwear: "none",
      eyewear: "none",
      accessory: "none",
      pattern: "none",
    },
    { mode: "full" }
  );
}

export function renderFacePreviewSvg(shape) {
  return renderAvatarSvg(
    {
      ...DEFAULT_AVATAR_CONFIG,
      skinTone: "s19",
      hairstyle: "bald",
      eyeStyle: "closed",
      mouthStyle: "relaxed",
      blush: 0,
      faceWidth: shape.faceWidth,
      cheekFullness: shape.cheekFullness,
      jawSize: shape.jawSize,
      chinSize: shape.chinSize,
      eyewear: "none",
      headwear: "none",
      accessory: "none",
      top: "tee",
      topColor: "#d4d7de",
      pattern: "none",
    },
    { mode: "headshot" }
  );
}

// --- Clean 3-Column Fashion Drawer Item Thumbnails (Sandals, Slippers, Socks, Tops, Bags, Hats) ---
export function renderFashionItemPreviewSvg(category, itemId, cfg = DEFAULT_AVATAR_CONFIG) {
  const skin = findSkinTone(cfg.skinTone || "s11");
  const legSkin = skin.base;
  const legHi = skin.hi;
  const col = category === "tops"
    ? (cfg.topColor || "#1f2937")
    : category === "bottoms"
    ? (cfg.bottomColor || "#18181b")
    : category === "shoes"
    ? (cfg.shoeColor || "#1f2937")
    : "#1f2937";
  const accent = cfg.topAccent || "#f8fafc";
  const stroke = "#1e293b";

  if (itemId === "none") {
    return `<svg class="ot-av-svg ot-av-item-svg" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <circle cx="60" cy="60" r="24" fill="none" stroke="#94a3b8" stroke-width="3.2"/>
      <line x1="43" y1="43" x2="77" y2="77" stroke="#94a3b8" stroke-width="3.2" stroke-linecap="round"/>
    </svg>`;
  }

  // Footwear: cropped lower legs + detailed pair of sandals, plush slippers, clogs, sneakers, or boots
  if (category === "shoes") {
    const legPair = `
      <rect x="29" y="6" width="18" height="58" rx="8" fill="${legSkin}"/>
      <rect x="33" y="8" width="5" height="50" rx="3" fill="${legHi}" opacity="0.45"/>
      <rect x="73" y="6" width="18" height="58" rx="8" fill="${legSkin}"/>
      <rect x="77" y="8" width="5" height="50" rx="3" fill="${legHi}" opacity="0.45"/>
    `;

    const drawShoeAt = (cx, flip = 1) => {
      const tx = `translate(${cx}, 0) scale(${flip}, 1)`;
      if (itemId === "piggy-slippers") {
        return `<g transform="${tx}">
          <ellipse cx="0" cy="86" rx="18" ry="15" fill="#f9a8d4" stroke="#db2777" stroke-width="1.8"/>
          <ellipse cx="-10" cy="70" rx="5" ry="7" transform="rotate(-18 -10 70)" fill="#f472b6" stroke="#db2777" stroke-width="1.4"/>
          <ellipse cx="10" cy="70" rx="5" ry="7" transform="rotate(18 10 70)" fill="#f472b6" stroke="#db2777" stroke-width="1.4"/>
          <circle cx="-6" cy="81" r="2.2" fill="#18181b"/>
          <circle cx="6" cy="81" r="2.2" fill="#18181b"/>
          <ellipse cx="0" cy="91" rx="8" ry="5.5" fill="#f472b6" stroke="#db2777" stroke-width="1.3"/>
          <circle cx="-2.6" cy="91" r="1.4" fill="#9d174d"/>
          <circle cx="2.6" cy="91" r="1.4" fill="#9d174d"/>
        </g>`;
      }
      if (itemId === "bear-slippers") {
        return `<g transform="${tx}">
          <ellipse cx="0" cy="86" rx="18" ry="15" fill="#92623a" stroke="#5c3a21" stroke-width="1.8"/>
          <circle cx="-11" cy="71" r="5.8" fill="#92623a" stroke="#5c3a21" stroke-width="1.4"/>
          <circle cx="11" cy="71" r="5.8" fill="#92623a" stroke="#5c3a21" stroke-width="1.4"/>
          <circle cx="-6" cy="81" r="2.2" fill="#18181b"/>
          <circle cx="6" cy="81" r="2.2" fill="#18181b"/>
          <ellipse cx="0" cy="90" rx="7.5" ry="5.2" fill="#e2c3a1"/>
          <ellipse cx="0" cy="88" rx="3.2" ry="2.2" fill="#3d2218"/>
        </g>`;
      }
      if (itemId === "plaid-slippers") {
        return `<g transform="${tx}">
          <ellipse cx="0" cy="88" rx="17" ry="13" fill="#be123c" stroke="#18181b" stroke-width="1.8"/>
          <path d="M-12 83 L12 83 M-13 90 L13 90 M-5 76 L-5 100 M5 76 L5 100" stroke="#18181b" stroke-width="2" opacity="0.65"/>
          <ellipse cx="0" cy="74" rx="13" ry="5.5" fill="#faf7f2" stroke="#cbd5e1" stroke-width="1.4"/>
        </g>`;
      }
      if (itemId === "shearling-clogs") {
        return `<g transform="${tx}">
          <ellipse cx="0" cy="89" rx="16.5" ry="13" fill="#c2956e" stroke="#785334" stroke-width="1.7"/>
          <ellipse cx="0" cy="75" rx="13" ry="5" fill="#faf7f2" stroke="#d6cfc4" stroke-width="1.5"/>
          <rect x="-14" y="96" width="28" height="6" rx="3" fill="#785334"/>
        </g>`;
      }
      if (itemId === "strappy-sandals" || itemId === "platform-sandals") {
        const platH = itemId === "platform-sandals" ? 10 : 4.5;
        return `<g transform="${tx}">
          <ellipse cx="0" cy="84" rx="11.5" ry="16" fill="${legSkin}"/>
          <rect x="-13" y="${96 - platH + 4}" width="26" height="${platH}" rx="3.5" fill="${itemId === "platform-sandals" ? "#b98b5b" : col}" stroke="${stroke}" stroke-width="1.4"/>
          <path d="M-11 66 Q0 70 11 66" fill="none" stroke="${col}" stroke-width="3.6" stroke-linecap="round"/>
          <path d="M-12 79 Q0 85 12 79" fill="none" stroke="${col}" stroke-width="3.6" stroke-linecap="round"/>
          <path d="M-11 89 Q0 94 11 89" fill="none" stroke="${col}" stroke-width="3.6" stroke-linecap="round"/>
        </g>`;
      }
      if (itemId === "flip-flops") {
        return `<g transform="${tx}">
          <ellipse cx="0" cy="86" rx="13" ry="17" fill="${col}" stroke="${stroke}" stroke-width="1.4"/>
          <ellipse cx="0" cy="84" rx="10" ry="14" fill="${legSkin}"/>
          <path d="M-10 80 L0 94 L10 80" fill="none" stroke="${col}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>
        </g>`;
      }
      if (itemId === "sport-slides" || itemId === "slides") {
        return `<g transform="${tx}">
          <rect x="-13" y="70" width="26" height="32" rx="10" fill="${col}" stroke="${stroke}" stroke-width="1.4"/>
          <ellipse cx="0" cy="85" rx="9.5" ry="13" fill="${legSkin}"/>
          <rect x="-13.5" y="79" width="27" height="12" rx="4" fill="${col}" stroke="${stroke}" stroke-width="1.4"/>
          <line x1="-10" y1="85" x2="10" y2="85" stroke="#ffffff" stroke-width="2" opacity="0.8"/>
        </g>`;
      }
      if (itemId === "boots" || itemId === "chelsea" || itemId === "heels") {
        return `<g transform="${tx}">
          <rect x="-12" y="48" width="24" height="44" rx="7" fill="${col}" stroke="${stroke}" stroke-width="1.6"/>
          <ellipse cx="0" cy="91" rx="15" ry="11" fill="${col}" stroke="${stroke}" stroke-width="1.6"/>
          <rect x="-15" y="96" width="30" height="7" rx="3" fill="#18181b"/>
        </g>`;
      }
      // Sneakers / High-Tops / Chunky / Loafers / Skate
      const tall = itemId === "high-tops" ? 58 : 68;
      return `<g transform="${tx}">
        <rect x="-11.5" y="${tall}" width="23" height="${92 - tall}" rx="6" fill="${col}" stroke="${stroke}" stroke-width="1.5"/>
        <ellipse cx="0" cy="90" rx="15.5" ry="11" fill="${col}" stroke="${stroke}" stroke-width="1.5"/>
        <rect x="-15.5" y="94" width="31" height="${itemId === "chunky" ? 9 : 6}" rx="3.5" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.2"/>
        <line x1="-6" y1="81" x2="6" y2="81" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>
        <line x1="-6" y1="86" x2="6" y2="86" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>
      </g>`;
    };

    return `<svg class="ot-av-svg ot-av-item-svg" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      ${legPair}
      ${drawShoeAt(38, 1)}
      ${drawShoeAt(82, -1)}
    </svg>`;
  }

  // Socks preview
  if (category === "socks") {
    const sCol = itemId === "black-crew" ? "#18181f"
      : itemId === "pastel-ankle" ? "#fbcfe8"
      : itemId === "fuzzy-cozy" ? "#fef3c7"
      : "#ffffff";
    const sTop = itemId === "pastel-ankle" ? 64 : 36;
    const drawSock = cx => `<g transform="translate(${cx},0)">
      <rect x="-9" y="8" width="18" height="60" rx="7" fill="${legSkin}"/>
      <path d="M-10 ${sTop} L10 ${sTop} L11 82 Q13 96 2 98 L-10 98 Q-14 97 -12 84 Z" fill="${sCol}" stroke="#94a3b8" stroke-width="1.6"/>
      ${itemId === "striped-crew" ? `<line x1="-10" y1="${sTop + 8}" x2="10" y2="${sTop + 8}" stroke="#0ea5e9" stroke-width="3"/><line x1="-10" y1="${sTop + 14}" x2="10" y2="${sTop + 14}" stroke="#0ea5e9" stroke-width="3"/>` : ""}
      ${itemId === "fuzzy-cozy" ? `<ellipse cx="0" cy="${sTop}" rx="12" ry="5" fill="#fef3c7" stroke="#d97706" stroke-width="1.2"/>` : ""}
    </g>`;
    return `<svg class="ot-av-svg ot-av-item-svg" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      ${drawSock(38)}${drawSock(82)}
    </svg>`;
  }

  // Tops, Vests, Jackets & Dresses preview (clean mannequin torso)
  if (category === "tops") {
    const isDress = itemId === "sundress" || itemId === "tennis-dress";
    const isVest = ["vest-layer", "zip-vest", "fleece-vest", "puffer-vest"].includes(itemId);
    const isHoodie = itemId.includes("hoodie");
    const isCrop = itemId.includes("crop") || itemId === "corset";
    const isTank = itemId === "tank" || itemId === "corset" || isDress;
    const bodyBottom = isCrop ? 82 : isDress ? 110 : 104;
    return `<svg class="ot-av-svg ot-av-item-svg" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect x="51" y="10" width="18" height="22" rx="7" fill="${legSkin}"/>
      ${!isTank ? `<path d="M28 32 L14 68 L28 72 L35 46" fill="${isVest ? accent : col}" stroke="${stroke}" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M92 32 L106 68 L92 72 L85 46" fill="${isVest ? accent : col}" stroke="${stroke}" stroke-width="1.6" stroke-linejoin="round"/>` : `<path d="M29 36 L19 72 L29 74 L36 46" fill="${legSkin}"/><path d="M91 36 L101 72 L91 74 L84 46" fill="${legSkin}"/>`}
      <path d="M30 30 Q60 22 90 30 L${isDress ? 98 : 88} ${bodyBottom} L${isDress ? 22 : 32} ${bodyBottom} Z" fill="${col}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>
      ${isHoodie ? `<path d="M44 27 Q60 40 76 27" fill="none" stroke="${stroke}" stroke-width="2"/><line x1="54" y1="36" x2="54" y2="54" stroke="${accent}" stroke-width="2.2" stroke-linecap="round"/><line x1="66" y1="36" x2="66" y2="54" stroke="${accent}" stroke-width="2.2" stroke-linecap="round"/>` : ""}
      ${(itemId === "zip-vest" || itemId === "fleece-vest" || itemId === "zip-hoodie") ? `<line x1="60" y1="28" x2="60" y2="${bodyBottom}" stroke="#0f172a" stroke-width="2.2"/>` : ""}
      ${itemId === "zip-vest" ? `<rect x="31" y="76" width="58" height="8" rx="3" fill="#0f172a"/>` : ""}
      ${(itemId === "puffer" || itemId === "puffer-vest") ? `<line x1="33" y1="48" x2="87" y2="48" stroke="#0f172a" stroke-width="1.6" opacity="0.35"/><line x1="33" y1="68" x2="87" y2="68" stroke="#0f172a" stroke-width="1.6" opacity="0.35"/><line x1="33" y1="86" x2="87" y2="86" stroke="#0f172a" stroke-width="1.6" opacity="0.35"/>` : ""}
      ${(itemId === "blazer" || itemId === "moto-jacket" || itemId === "trench") ? `<polygon points="48,29 60,58 72,29" fill="${accent}"/>` : ""}
    </svg>`;
  }

  // Bottoms preview
  if (category === "bottoms") {
    const isSkirt = itemId.includes("skirt");
    const isShorts = itemId.includes("shorts");
    return `<svg class="ot-av-svg ot-av-item-svg" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      ${isSkirt
        ? `<path d="M36 22 L84 22 L96 76 L24 76 Z" fill="${col}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>
           <rect x="40" y="76" width="14" height="34" rx="6" fill="${legSkin}"/><rect x="66" y="76" width="14" height="34" rx="6" fill="${legSkin}"/>`
        : isShorts
        ? `<path d="M34 22 L86 22 L90 66 L64 66 L60 48 L56 66 L30 66 Z" fill="${col}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>
           <rect x="36" y="66" width="16" height="44" rx="7" fill="${legSkin}"/><rect x="68" y="66" width="16" height="44" rx="7" fill="${legSkin}"/>`
        : `<path d="M34 18 L86 18 L92 106 L66 106 L60 52 L54 106 L28 106 Z" fill="${col}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>
           ${itemId === "cargo" || itemId === "parachute" ? `<rect x="29" y="54" width="10" height="18" rx="3" fill="${col}" stroke="${stroke}" stroke-width="1.4"/><rect x="81" y="54" width="10" height="18" rx="3" fill="${col}" stroke="${stroke}" stroke-width="1.4"/>` : ""}`
      }
    </svg>`;
  }

  // Bags preview
  if (category === "bags") {
    const svgInner = itemId === "tote"
      ? `<path d="M44 46 C44 22 76 22 76 46" fill="none" stroke="#92400e" stroke-width="5" stroke-linecap="round"/><rect x="30" y="44" width="60" height="58" rx="10" fill="#f3efe6" stroke="#78350f" stroke-width="2"/>`
      : itemId === "mini-backpack"
      ? `<path d="M48 30 C48 18 72 18 72 30" fill="none" stroke="#1e293b" stroke-width="5"/><rect x="32" y="28" width="56" height="72" rx="18" fill="#1e293b" stroke="#0f172a" stroke-width="2"/><rect x="42" y="64" width="36" height="24" rx="8" fill="#38bdf8"/>`
      : itemId === "belt-bag"
      ? `<line x1="16" y1="62" x2="104" y2="62" stroke="#18181b" stroke-width="7" stroke-linecap="round"/><rect x="32" y="46" width="56" height="32" rx="15" fill="#1f2937" stroke="#0f172a" stroke-width="2"/><line x1="42" y1="58" x2="78" y2="58" stroke="#94a3b8" stroke-width="2.5" stroke-linecap="round"/>`
      : `<line x1="22" y1="22" x2="88" y2="88" stroke="#18181b" stroke-width="6" stroke-linecap="round"/><rect x="48" y="50" width="40" height="48" rx="10" fill="#18181f" stroke="#334155" stroke-width="2"/>`;
    return `<svg class="ot-av-svg ot-av-item-svg" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${svgInner}</svg>`;
  }

  // Headwear preview (includes Roast Turkey Hat, Frog Plush Hat, Bear-Ear Beanie, Caps, Crown)
  if (category === "headwear") {
    const headBase = `<circle cx="60" cy="72" r="26" fill="#d1d5db"/>`;
    let hat = `<path d="M32 62 C32 32 88 32 88 62 Z" fill="#1f2937" stroke="${stroke}" stroke-width="1.8"/><rect x="30" y="56" width="60" height="11" rx="5" fill="#111827"/>`;
    if (itemId === "turkey-hat") {
      hat = `<ellipse cx="60" cy="46" rx="28" ry="20" fill="#b45309" stroke="#78350f" stroke-width="1.8"/>
        <ellipse cx="30" cy="34" rx="9" ry="16" transform="rotate(-24 30 34)" fill="#c25e10" stroke="#78350f" stroke-width="1.6"/>
        <ellipse cx="90" cy="34" rx="9" ry="16" transform="rotate(24 90 34)" fill="#c25e10" stroke="#78350f" stroke-width="1.6"/>
        <rect x="19" y="14" width="12" height="10" rx="3" transform="rotate(-24 25 19)" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.4"/>
        <rect x="89" y="14" width="12" height="10" rx="3" transform="rotate(24 95 19)" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.4"/>`;
    } else if (itemId === "frog-hat") {
      hat = `<path d="M32 62 C32 32 88 32 88 62 Z" fill="#4ade80" stroke="#15803d" stroke-width="1.8"/>
        <circle cx="44" cy="35" r="9.5" fill="#4ade80" stroke="#15803d" stroke-width="1.6"/><circle cx="44" cy="35" r="5.5" fill="#ffffff"/><circle cx="44" cy="35" r="3" fill="#111827"/>
        <circle cx="76" cy="35" r="9.5" fill="#4ade80" stroke="#15803d" stroke-width="1.6"/><circle cx="76" cy="35" r="5.5" fill="#ffffff"/><circle cx="76" cy="35" r="3" fill="#111827"/>`;
    } else if (itemId === "bear-beanie") {
      hat = `<circle cx="38" cy="36" r="10" fill="#7c4d2b" stroke="#451a03" stroke-width="1.6"/><circle cx="82" cy="36" r="10" fill="#7c4d2b" stroke="#451a03" stroke-width="1.6"/>
        <path d="M32 62 C32 34 88 34 88 62 Z" fill="#7c4d2b" stroke="#451a03" stroke-width="1.8"/><rect x="30" y="56" width="60" height="11" rx="5" fill="#5c361c"/>`;
    } else if (itemId === "cap" || itemId === "cap-back") {
      hat = `<path d="M32 62 C32 36 88 36 88 62 Z" fill="#18181f" stroke="${stroke}" stroke-width="1.8"/>
        <path d="${itemId === "cap-back" ? "M16 61 L50 57 L50 64 L16 65 Z" : "M70 57 L104 61 L104 65 L70 64 Z"}" fill="#0f172a"/>`;
    } else if (itemId === "crown") {
      hat = `<path d="M34 56 L38 30 L50 44 L60 26 L70 44 L82 30 L86 56 Z" fill="#f59e0b" stroke="#b45309" stroke-width="1.8" stroke-linejoin="round"/>`;
    } else if (itemId === "headphones") {
      hat = `<path d="M30 70 C30 28 90 28 90 70" fill="none" stroke="#1e293b" stroke-width="6" stroke-linecap="round"/>
        <rect x="22" y="62" width="13" height="24" rx="6" fill="#0ea5e9"/><rect x="85" y="62" width="13" height="24" rx="6" fill="#0ea5e9"/>`;
    } else if (itemId === "bucket") {
      hat = `<path d="M38 34 L82 34 L86 56 L34 56 Z" fill="#334155"/><path d="M22 64 L34 54 L86 54 L98 64 Z" fill="#475569"/>`;
    } else if (itemId === "beret") {
      hat = `<ellipse cx="64" cy="48" rx="32" ry="13" transform="rotate(-12 64 48)" fill="#9f1239"/>`;
    } else if (itemId === "bow") {
      hat = `<ellipse cx="46" cy="40" rx="15" ry="9" transform="rotate(-16 46 40)" fill="#f472b6"/><ellipse cx="74" cy="40" rx="15" ry="9" transform="rotate(16 74 40)" fill="#f472b6"/><circle cx="60" cy="42" r="5" fill="#db2777"/>`;
    } else if (itemId === "headband") {
      hat = `<rect x="33" y="54" width="54" height="11" rx="5" fill="#0ea5e9"/>`;
    }
    return `<svg class="ot-av-svg ot-av-item-svg" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${headBase}${hat}</svg>`;
  }

  // Eyewear preview
  if (category === "eyewear") {
    const lensCol = itemId === "y2k-shield" ? "#38bdf8"
      : itemId === "heart-shades" ? "#f472b6"
      : itemId === "tinted-amber" ? "#f59e0b"
      : itemId === "clear-rect" || itemId === "round-wire" ? "rgba(255,255,255,0.65)"
      : "#111827";
    const fStroke = itemId === "round-wire" || itemId === "aviator" ? "#d97706" : "#111827";
    const shape = itemId === "y2k-shield"
      ? `<rect x="16" y="44" width="88" height="30" rx="14" fill="${lensCol}" stroke="#0284c7" stroke-width="2.4"/>`
      : itemId === "round-wire"
      ? `<circle cx="38" cy="60" r="17" fill="${lensCol}" stroke="${fStroke}" stroke-width="3"/><circle cx="82" cy="60" r="17" fill="${lensCol}" stroke="${fStroke}" stroke-width="3"/><line x1="55" y1="60" x2="65" y2="60" stroke="${fStroke}" stroke-width="3"/>`
      : `<rect x="18" y="45" width="36" height="28" rx="8" fill="${lensCol}" stroke="${fStroke}" stroke-width="3"/><rect x="66" y="45" width="36" height="28" rx="8" fill="${lensCol}" stroke="${fStroke}" stroke-width="3"/><line x1="54" y1="56" x2="66" y2="56" stroke="${fStroke}" stroke-width="3"/>`;
    return `<svg class="ot-av-svg ot-av-item-svg" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${shape}</svg>`;
  }

  // Accessories (jewelry, pearls, chains, scarf, tie)
  const accSvg = itemId === "pearls"
    ? `<circle cx="60" cy="60" r="24" fill="none" stroke="#f8fafc" stroke-width="7" stroke-dasharray="1 10" stroke-linecap="round"/><circle cx="60" cy="60" r="24" fill="none" stroke="#cbd5e1" stroke-width="1.4"/>`
    : itemId === "scarf"
    ? `<rect x="28" y="42" width="64" height="22" rx="11" fill="#0ea5e9"/><rect x="64" y="54" width="18" height="44" rx="7" fill="#0284c7"/>`
    : itemId === "tie"
    ? `<polygon points="54,26 66,26 63,40 70,86 60,100 50,86 57,40" fill="#18181f"/>`
    : `<circle cx="60" cy="56" r="24" fill="none" stroke="#f59e0b" stroke-width="${itemId === "cuban" ? 7 : 4}"/>${itemId === "pendant" ? `<polygon points="60,72 67,84 60,94 53,84" fill="#fbbf24" stroke="#b45309" stroke-width="1.4"/>` : ""}`;
  return `<svg class="ot-av-svg ot-av-item-svg" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${accSvg}</svg>`;
}

