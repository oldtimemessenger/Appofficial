// Oldtime Portrait Beauty & Viral Looks Engine (18 Curated Filters for Women & Men + Auto Fix)
// 100% Free, Zero-AI, Open-Source Real-Time Face-Aware Canvas Compositor.
// Designed for believable editorial perfection across ALL skin tones (Fitzpatrick I-VI).

export const PORTRAIT_FILTER_CATEGORIES = [
  { id: "all", label: "All" },
  { id: "women", label: "Women" },
  { id: "men", label: "Men" },
];

export const RETOUCH_SLIDERS = [
  { key: "intensity", label: "Look Strength", min: 0, max: 100, def: 85, unit: "%" },
  { key: "smooth", label: "Skin Smooth", min: 0, max: 100, def: 0, unit: "" },
  { key: "faceLight", label: "Face Light", min: 0, max: 100, def: 0, unit: "" },
  { key: "matte", label: "De-Shine", min: 0, max: 100, def: 0, unit: "" },
  { key: "eyePop", label: "Eye Bright", min: 0, max: 100, def: 0, unit: "" },
  { key: "teethWhite", label: "Teeth White", min: 0, max: 100, def: 0, unit: "" },
  { key: "sculpt", label: "Sculpt / Jaw", min: 0, max: 100, def: 0, unit: "" },
  { key: "exposure", label: "Exposure", min: -50, max: 50, def: 0, unit: "" },
  { key: "contrast", label: "Contrast", min: -40, max: 40, def: 0, unit: "" },
  { key: "warmth", label: "Warmth", min: -40, max: 40, def: 0, unit: "" },
  { key: "saturation", label: "Vibrance", min: -50, max: 50, def: 0, unit: "" },
];

export function defaultRetouchState() {
  return {
    filterId: "none",
    autoFix: false,
    intensity: 85,
    smooth: 0,
    faceLight: 0,
    matte: 0,
    eyePop: 0,
    teethWhite: 0,
    sculpt: 0,
    exposure: 0,
    contrast: 0,
    warmth: 0,
    saturation: 0,
  };
}

// 18 Curated Viral Portrait Filters (9 Women + 9 Men) + Original (none)
// Every filter combines global color science + face-region beauty ops (smooth, key light,
// de-shine matte, eye sparkle, cheek blush/contour, jawline crispness, film grain).
export const PORTRAIT_FILTERS = [
  {
    id: "none",
    name: "Original",
    category: "all",
    tagline: "Natural camera",
    swatch: ["#252730", "#111318"],
    accent: "#ffffff",
    glyph: "original",
    params: {},
  },

  // ===================== 9 VIRAL LOOKS FOR WOMEN =====================
  {
    id: "glass-skin",
    name: "Glass Skin",
    category: "women",
    tagline: "Dewy Korean radiance",
    swatch: ["#fde8ee", "#e8c5d8", "#907aa9"],
    accent: "#f7d6e6",
    glyph: "dew",
    params: {
      exposure: 10, shadows: 18, highlights: -6, contrast: 4, saturation: 4, warmth: 4, tint: 6,
      smooth: 54, faceLight: 34, matte: 8, eyePop: 34, teethWhite: 22, sculpt: 10,
      dewyGlow: 36, blushColor: "rgba(255,152,168,0.16)", lipTint: "rgba(218,86,112,0.14)",
      clarity: 12, vignette: 6, grain: 0,
    },
  },
  {
    id: "clean-girl",
    name: "Clean Girl",
    category: "women",
    tagline: "Effortless peach glow",
    swatch: ["#fbe4d2", "#f0b494", "#c97b63"],
    accent: "#f8c8a4",
    glyph: "peach",
    params: {
      exposure: 8, shadows: 16, highlights: -8, contrast: 5, saturation: 10, warmth: 12, tint: 4,
      smooth: 42, faceLight: 26, matte: 18, eyePop: 28, teethWhite: 18, sculpt: 12,
      dewyGlow: 20, blushColor: "rgba(246,136,112,0.20)", lipTint: "rgba(198,84,78,0.16)",
      clarity: 14, vignette: 8, grain: 4,
    },
  },
  {
    id: "golden-hour",
    name: "Golden Hour",
    category: "women",
    tagline: "Warm sunset honey",
    swatch: ["#ffd27d", "#f59342", "#9e4120"],
    accent: "#ffbe5c",
    glyph: "sun",
    params: {
      exposure: 10, shadows: 22, highlights: -10, contrast: 10, saturation: 14, warmth: 26, tint: 4,
      smooth: 36, faceLight: 30, matte: 14, eyePop: 26, teethWhite: 16, sculpt: 14,
      dewyGlow: 24, blushColor: "rgba(240,124,72,0.18)", lipTint: "rgba(196,78,60,0.14)",
      splitHighlight: "rgba(255,198,108,0.16)", splitShadow: "rgba(74,34,20,0.12)",
      clarity: 10, vignette: 14, grain: 6,
    },
  },
  {
    id: "soft-glam",
    name: "Soft Glam",
    category: "women",
    tagline: "Studio velvet beauty",
    swatch: ["#f4c7d0", "#c96f86", "#4f2234"],
    accent: "#f29fb3",
    glyph: "glam",
    params: {
      exposure: 8, shadows: 14, highlights: -10, contrast: 12, saturation: 8, warmth: 6, tint: 8,
      smooth: 56, faceLight: 30, matte: 34, eyePop: 42, teethWhite: 28, sculpt: 32,
      dewyGlow: 14, blushColor: "rgba(226,112,138,0.20)", lipTint: "rgba(188,58,86,0.22)",
      clarity: 20, vignette: 14, grain: 0,
    },
  },
  {
    id: "rose-velvet",
    name: "Rose Velvet",
    category: "women",
    tagline: "Silky rose-quartz tint",
    swatch: ["#f6d8e0", "#d491a6", "#6b3c52"],
    accent: "#e8a5ba",
    glyph: "rose",
    params: {
      exposure: 6, shadows: 18, highlights: -12, contrast: 4, saturation: 4, warmth: 4, tint: 16,
      smooth: 48, faceLight: 26, matte: 24, eyePop: 30, teethWhite: 18, sculpt: 16,
      dewyGlow: 16, blushColor: "rgba(232,126,158,0.22)", lipTint: "rgba(192,72,108,0.18)",
      splitHighlight: "rgba(255,214,228,0.14)", splitShadow: "rgba(68,36,56,0.12)",
      clarity: 8, vignette: 16, grain: 8,
    },
  },
  {
    id: "sunkissed",
    name: "Sunkissed",
    category: "women",
    tagline: "Terracotta sunlit flush",
    swatch: ["#f9c698", "#df7f54", "#843624"],
    accent: "#f29d6b",
    glyph: "bronze",
    params: {
      exposure: 6, shadows: 16, highlights: -8, contrast: 12, saturation: 18, warmth: 22, tint: 6,
      smooth: 34, faceLight: 24, matte: 18, eyePop: 32, teethWhite: 20, sculpt: 20,
      dewyGlow: 18, blushColor: "rgba(228,108,74,0.24)", lipTint: "rgba(194,74,64,0.16)",
      noseFlush: "rgba(228,112,78,0.16)",
      clarity: 16, vignette: 12, grain: 6,
    },
  },
  {
    id: "porcelain-dew",
    name: "Porcelain Dew",
    category: "women",
    tagline: "Airy editorial ivory",
    swatch: ["#f7f5f2", "#d8d7e0", "#8a92a8"],
    accent: "#e7e8f0",
    glyph: "pearl",
    params: {
      exposure: 14, shadows: 24, highlights: -6, contrast: -2, saturation: -8, warmth: -6, tint: 6,
      smooth: 52, faceLight: 36, matte: 12, eyePop: 34, teethWhite: 26, sculpt: 12,
      dewyGlow: 28, blushColor: "rgba(244,160,174,0.15)", lipTint: "rgba(204,96,118,0.14)",
      splitHighlight: "rgba(244,246,255,0.12)",
      clarity: 10, vignette: 6, grain: 0,
    },
  },
  {
    id: "supermodel-90s",
    name: "90s Model",
    category: "women",
    tagline: "Champagne flash contour",
    swatch: ["#ebd2b5", "#a87754", "#3b2419"],
    accent: "#dfc09b",
    glyph: "crown",
    params: {
      exposure: 8, shadows: 10, highlights: -6, contrast: 18, saturation: -4, warmth: 16, tint: 6,
      smooth: 44, faceLight: 32, matte: 26, eyePop: 38, teethWhite: 24, sculpt: 38,
      dewyGlow: 18, blushColor: "rgba(196,108,82,0.18)", lipTint: "rgba(154,66,64,0.22)",
      splitHighlight: "rgba(255,228,190,0.14)", splitShadow: "rgba(42,24,18,0.16)",
      clarity: 22, vignette: 20, grain: 14,
    },
  },
  {
    id: "y2k-digicam",
    name: "Y2K Cam",
    category: "women",
    tagline: "2000s Cybershot flash",
    swatch: ["#c8e8ff", "#7fa8d8", "#232c45"],
    accent: "#a8d8ff",
    glyph: "flash",
    params: {
      exposure: 14, shadows: 8, highlights: 10, contrast: 18, saturation: 12, warmth: -10, tint: 4,
      smooth: 30, faceLight: 42, matte: 10, eyePop: 30, teethWhite: 20, sculpt: 14,
      dewyGlow: 14, blushColor: "rgba(248,144,164,0.14)",
      splitHighlight: "rgba(225,244,255,0.16)", splitShadow: "rgba(22,38,62,0.16)",
      clarity: 18, vignette: 24, grain: 22,
    },
  },

  // ===================== 9 VIRAL LOOKS FOR MEN =====================
  {
    id: "gq-sharp",
    name: "GQ Sharp",
    category: "men",
    tagline: "Jawline & beard crisp",
    swatch: ["#d8dce6", "#586882", "#171c26"],
    accent: "#b8c7de",
    glyph: "sharp",
    params: {
      exposure: 8, shadows: 16, highlights: -10, contrast: 18, saturation: -4, warmth: 4, tint: 0,
      smooth: 24, faceLight: 28, matte: 42, eyePop: 36, teethWhite: 24, sculpt: 44,
      beardCrisp: 42, clarity: 34, vignette: 14, grain: 4,
    },
  },
  {
    id: "fresh-cut",
    name: "Fresh Cut",
    category: "men",
    tagline: "Barbershop clean matte",
    swatch: ["#e6d4bf", "#8a6d52", "#261d16"],
    accent: "#e2c5a4",
    glyph: "clean",
    params: {
      exposure: 10, shadows: 20, highlights: -12, contrast: 14, saturation: 6, warmth: 8, tint: 2,
      smooth: 28, faceLight: 30, matte: 48, eyePop: 30, teethWhite: 22, sculpt: 34,
      beardCrisp: 48, clarity: 32, vignette: 10, grain: 0,
    },
  },
  {
    id: "executive",
    name: "Executive",
    category: "men",
    tagline: "Studio portrait key light",
    swatch: ["#e6edf7", "#6f86a6", "#1d2738"],
    accent: "#c4d7f2",
    glyph: "studio",
    params: {
      exposure: 12, shadows: 22, highlights: -8, contrast: 12, saturation: 2, warmth: 2, tint: 0,
      smooth: 26, faceLight: 38, matte: 36, eyePop: 34, teethWhite: 24, sculpt: 26,
      beardCrisp: 30, clarity: 26, vignette: 12, grain: 0,
    },
  },
  {
    id: "rugged-cinema",
    name: "Rugged",
    category: "men",
    tagline: "Moody film definition",
    swatch: ["#73929c", "#354b54", "#121a1e"],
    accent: "#88b2be",
    glyph: "cinema",
    params: {
      exposure: 2, shadows: 12, highlights: -14, contrast: 26, saturation: -14, warmth: -6, tint: -4,
      smooth: 10, faceLight: 20, matte: 40, eyePop: 32, teethWhite: 12, sculpt: 46,
      beardCrisp: 52, splitHighlight: "rgba(232,208,176,0.12)", splitShadow: "rgba(18,52,66,0.22)",
      clarity: 42, vignette: 26, grain: 14,
    },
  },
  {
    id: "bronze-glow",
    name: "Bronze",
    category: "men",
    tagline: "Warm athletic tone",
    swatch: ["#e8b780", "#9e6234", "#361e0f"],
    accent: "#e8af6e",
    glyph: "sun",
    params: {
      exposure: 6, shadows: 16, highlights: -10, contrast: 16, saturation: 14, warmth: 20, tint: 2,
      smooth: 22, faceLight: 24, matte: 34, eyePop: 30, teethWhite: 20, sculpt: 32,
      beardCrisp: 32, splitHighlight: "rgba(255,204,138,0.12)",
      clarity: 26, vignette: 14, grain: 4,
    },
  },
  {
    id: "midnight-club",
    name: "Midnight",
    category: "men",
    tagline: "Low-light & night savior",
    swatch: ["#6074a8", "#2d345c", "#0f111c"],
    accent: "#8aa4e8",
    glyph: "night",
    params: {
      exposure: 22, shadows: 38, highlights: -12, contrast: 14, saturation: 6, warmth: 6, tint: 2,
      smooth: 30, faceLight: 48, matte: 38, eyePop: 36, teethWhite: 18, sculpt: 30,
      beardCrisp: 34, splitHighlight: "rgba(255,202,138,0.12)", splitShadow: "rgba(22,30,58,0.18)",
      clarity: 24, vignette: 18, grain: 6,
    },
  },
  {
    id: "old-money",
    name: "Old Money",
    category: "men",
    tagline: "Quiet luxury neutral",
    swatch: ["#dfd5c5", "#948470", "#2f2820"],
    accent: "#d6c7b2",
    glyph: "classic",
    params: {
      exposure: 8, shadows: 16, highlights: -14, contrast: 8, saturation: -18, warmth: 12, tint: 2,
      smooth: 24, faceLight: 26, matte: 32, eyePop: 26, teethWhite: 18, sculpt: 26,
      beardCrisp: 28, splitHighlight: "rgba(244,230,206,0.14)", splitShadow: "rgba(44,36,28,0.16)",
      clarity: 20, vignette: 18, grain: 12,
    },
  },
  {
    id: "portra-400",
    name: "Portra 400",
    category: "men",
    tagline: "Iconic analog film skin",
    swatch: ["#f0d8b8", "#c29468", "#4f3726"],
    accent: "#ecc89b",
    glyph: "film",
    params: {
      exposure: 10, shadows: 22, highlights: -12, contrast: 8, saturation: 6, warmth: 16, tint: 4,
      smooth: 20, faceLight: 24, matte: 22, eyePop: 24, teethWhite: 14, sculpt: 18,
      beardCrisp: 22, splitHighlight: "rgba(255,232,196,0.14)", splitShadow: "rgba(40,48,44,0.14)",
      clarity: 16, vignette: 14, grain: 18,
    },
  },
  {
    id: "noir-sculpt",
    name: "Noir Sculpt",
    category: "men",
    tagline: "Leica B&W contrast",
    swatch: ["#e2e4e8", "#656970", "#0e0f12"],
    accent: "#d8dce3",
    glyph: "noir",
    params: {
      exposure: 6, shadows: 10, highlights: -6, contrast: 30, saturation: -100, warmth: 0, tint: 0,
      smooth: 18, faceLight: 36, matte: 36, eyePop: 42, teethWhite: 22, sculpt: 48,
      beardCrisp: 48, monochrome: 1, clarity: 38, vignette: 28, grain: 20,
    },
  },
];

export const PORTRAIT_FILTER_MAP = Object.fromEntries(PORTRAIT_FILTERS.map(f => [f.id, f]));

export function getFilterBadgeSvg(filter) {
  const [c1, c2, c3 = c2] = filter.swatch || ["#2c303a", "#14161c"];
  const gId = `otg_${filter.id.replace(/[^a-z0-9]/gi, "")}`;
  let iconPath = "";
  switch (filter.glyph) {
    case "original":
      iconPath = `<circle cx="32" cy="32" r="14" fill="none" stroke="rgba(255,255,255,.85)" stroke-width="2.5"/><line x1="22" y1="42" x2="42" y2="22" stroke="rgba(255,255,255,.85)" stroke-width="2.5" stroke-linecap="round"/>`;
      break;
    case "dew":
    case "pearl":
      iconPath = `<path d="M32 16c6 9 12 14.5 12 21a12 12 0 1 1-24 0c0-6.5 6-12 12-21z" fill="rgba(255,255,255,.86)"/><circle cx="28" cy="34" r="3" fill="${c2}" opacity=".45"/>`;
      break;
    case "sun":
    case "bronze":
      iconPath = `<circle cx="32" cy="32" r="9.5" fill="rgba(255,255,255,.92)"/><g stroke="rgba(255,255,255,.88)" stroke-width="2.4" stroke-linecap="round"><line x1="32" y1="15" x2="32" y2="19"/><line x1="32" y1="45" x2="32" y2="49"/><line x1="15" y1="32" x2="19" y2="32"/><line x1="45" y1="32" x2="49" y2="32"/><line x1="20" y1="20" x2="23" y2="23"/><line x1="41" y1="41" x2="44" y2="44"/><line x1="44" y1="20" x2="41" y2="23"/><line x1="23" y1="41" x2="20" y2="44"/></g>`;
      break;
    case "glam":
    case "crown":
      iconPath = `<path d="M32 15l4.2 12.2L49 32l-12.8 4.8L32 49l-4.2-12.2L15 32l12.8-4.8z" fill="rgba(255,255,255,.92)"/>`;
      break;
    case "rose":
    case "peach":
      iconPath = `<circle cx="32" cy="32" r="13" fill="rgba(255,255,255,.28)" stroke="rgba(255,255,255,.9)" stroke-width="2.2"/><circle cx="27" cy="28" r="4.5" fill="rgba(255,255,255,.78)"/>`;
      break;
    case "flash":
      iconPath = `<path d="M34 14L20 34h11l-2 16 15-21H33l1-15z" fill="rgba(255,255,255,.94)"/>`;
      break;
    case "sharp":
    case "clean":
      iconPath = `<polygon points="32,15 47,26 41,46 23,46 17,26" fill="none" stroke="rgba(255,255,255,.92)" stroke-width="2.5" stroke-linejoin="round"/><polyline points="24,33 30,39 41,26" fill="none" stroke="rgba(255,255,255,.95)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;
      break;
    case "studio":
      iconPath = `<rect x="19" y="19" width="26" height="26" rx="7" fill="none" stroke="rgba(255,255,255,.9)" stroke-width="2.4"/><circle cx="32" cy="30" r="5" fill="rgba(255,255,255,.9)"/><path d="M23 42c2.2-4 15.8-4 18 0" fill="none" stroke="rgba(255,255,255,.9)" stroke-width="2.4" stroke-linecap="round"/>`;
      break;
    case "cinema":
    case "film":
      iconPath = `<rect x="17" y="20" width="30" height="24" rx="4" fill="none" stroke="rgba(255,255,255,.9)" stroke-width="2.3"/><circle cx="32" cy="32" r="6" fill="none" stroke="rgba(255,255,255,.9)" stroke-width="2.3"/><circle cx="41" cy="25" r="1.6" fill="rgba(255,255,255,.9)"/>`;
      break;
    case "night":
      iconPath = `<path d="M39 38.5A13 13 0 0 1 25.5 20a13.5 13.5 0 1 0 18.5 18.5 11 11 0 0 1-5 0z" fill="rgba(255,255,255,.92)"/>`;
      break;
    case "noir":
      iconPath = `<circle cx="32" cy="32" r="14" fill="none" stroke="rgba(255,255,255,.92)" stroke-width="2.4"/><path d="M32 18a14 14 0 0 1 0 28z" fill="rgba(255,255,255,.92)"/>`;
      break;
    default:
      iconPath = `<circle cx="32" cy="32" r="11" fill="none" stroke="rgba(255,255,255,.9)" stroke-width="2.4"/><circle cx="32" cy="32" r="4" fill="rgba(255,255,255,.9)"/>`;
  }
  return `<svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
    <defs><linearGradient id="${gId}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${c1}"/><stop offset="55%" stop-color="${c2}"/><stop offset="100%" stop-color="${c3}"/></linearGradient></defs>
    <rect width="64" height="64" rx="32" fill="url(#${gId})"/>
    ${iconPath}
  </svg>`;
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// Combine active filter preset (scaled by intensity), autoFix (if active), and manual retouch sliders.
export function resolveEffectivePortraitParams(state, autoFixParams = null) {
  const filter = PORTRAIT_FILTER_MAP[state?.filterId] || PORTRAIT_FILTERS[0];
  const k = clamp((state?.intensity ?? 85) / 100, 0, 1);
  const p = filter.params || {};
  const auto = state?.autoFix && autoFixParams ? autoFixParams : {};

  const add = (key, lo, hi) => {
    const fromFilter = (p[key] || 0) * k;
    const fromAuto = auto[key] || 0;
    const fromManual = state?.[key] || 0;
    // When both filter and autoFix contribute to face ops, combine softly without over-stacking
    const base = fromFilter + fromAuto * (fromFilter ? 0.65 : 1.0) + fromManual;
    return clamp(base, lo, hi);
  };

  return {
    filterId: filter.id,
    exposure: add("exposure", -60, 60),
    shadows: add("shadows", -40, 60),
    highlights: add("highlights", -45, 45),
    contrast: add("contrast", -45, 55),
    saturation: p.monochrome ? clamp(-100 * k + (state?.saturation || 0), -100, 60) : add("saturation", -100, 65),
    warmth: add("warmth", -50, 50),
    tint: add("tint", -40, 40),
    smooth: add("smooth", 0, 100),
    faceLight: add("faceLight", 0, 100),
    matte: add("matte", 0, 100),
    eyePop: add("eyePop", 0, 100),
    teethWhite: add("teethWhite", 0, 100),
    sculpt: add("sculpt", 0, 100),
    beardCrisp: add("beardCrisp", 0, 100),
    dewyGlow: (p.dewyGlow || 0) * k,
    clarity: add("clarity", 0, 100),
    vignette: (p.vignette || 0) * k,
    grain: (p.grain || 0) * k,
    monochrome: p.monochrome ? k : 0,
    blushColor: k > 0.05 ? p.blushColor || "" : "",
    lipTint: k > 0.05 ? p.lipTint || "" : "",
    noseFlush: k > 0.05 ? p.noseFlush || "" : "",
    splitHighlight: k > 0.05 ? p.splitHighlight || "" : "",
    splitShadow: k > 0.05 ? p.splitShadow || "" : "",
    intensity: k,
  };
}

export function isPortraitEnhancementActive(state) {
  if (!state) return false;
  if (state.filterId && state.filterId !== "none" && (state.intensity ?? 85) > 0) return true;
  if (state.autoFix) return true;
  for (const s of RETOUCH_SLIDERS) {
    if (s.key !== "intensity" && Math.abs(state[s.key] || 0) > 0.5) return true;
  }
  return false;
}

// Reusable cached grain pattern tile (fast, organic analog grain without per-pixel JS loop!)
let cachedGrainCanvas = null;
function getGrainTile() {
  if (cachedGrainCanvas) return cachedGrainCanvas;
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d");
  const img = ctx.createImageData(128, 128);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 128 + Math.round((Math.random() - 0.5) * 90);
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  cachedGrainCanvas = c;
  return c;
}

// High-speed, face-aware portrait compositor.
// Renders live <video> or static <img> onto target canvas with smooth skin frequency separation,
// face-centered studio key light, specular de-shine matte, eye pop, teeth white, sculpt/jawline,
// cheek blush/lip tint, and editorial color grading.
export class PortraitBeautyRenderer {
  constructor() {
    this.smoothBuf = document.createElement("canvas");
    this.smoothCtx = this.smoothBuf.getContext("2d");
    this.maskBuf = document.createElement("canvas");
    this.maskCtx = this.maskBuf.getContext("2d");
    this.baseBuf = document.createElement("canvas");
    this.baseCtx = this.baseBuf.getContext("2d");
  }

  ensureBuf(canvas, w, h) {
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
  }

  // Draw cover-fitted source (optionally mirrored for front selfie camera)
  drawSourceCover(ctx, source, w, h, mirror = false) {
    const sw = source.videoWidth || source.naturalWidth || source.width || 0;
    const sh = source.videoHeight || source.naturalHeight || source.height || 0;
    if (!sw || !sh) return false;
    const scale = Math.max(w / sw, h / sh);
    const dw = sw * scale;
    const dh = sh * scale;
    ctx.save();
    if (mirror) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(source, (w - dw) * 0.5, (h - dh) * 0.5, dw, dh);
    ctx.restore();
    return true;
  }

  // Build CSS filter string for fast GPU-accelerated global grade
  buildCssFilter(eff) {
    const bright = clamp(1 + eff.exposure * 0.0085 + eff.shadows * 0.0032, 0.55, 1.65);
    const contrast = clamp(1 + eff.contrast * 0.0085 + eff.clarity * 0.0022, 0.65, 1.65);
    const sat = clamp(1 + eff.saturation * 0.01, 0, 1.8);
    const sepia = eff.warmth > 8 ? clamp((eff.warmth - 8) * 0.0045, 0, 0.28) : 0;
    const hue = eff.tint ? clamp(-eff.tint * 0.22, -10, 10) : 0;
    const parts = [];
    if (Math.abs(bright - 1) > 0.005) parts.push(`brightness(${bright.toFixed(3)})`);
    if (Math.abs(contrast - 1) > 0.005) parts.push(`contrast(${contrast.toFixed(3)})`);
    if (Math.abs(sat - 1) > 0.005) parts.push(`saturate(${sat.toFixed(3)})`);
    if (sepia > 0.005) parts.push(`sepia(${sepia.toFixed(3)})`);
    if (Math.abs(hue) > 0.2) parts.push(`hue-rotate(${hue.toFixed(1)}deg)`);
    return parts.length ? parts.join(" ") : "none";
  }

  renderFrame(targetCanvas, source, {
    mirror = false,
    state = null,
    autoFix = null,
    face = null,
    showOriginal = false,
    splitRatio = null, // null = full enhanced, 0..1 = Before (left) / After (right) split
    drawFaceBracket = false,
    faceBracketOpacity = 0,
  } = {}) {
    const w = targetCanvas.width;
    const h = targetCanvas.height;
    if (!w || !h) return false;
    const ctx = targetCanvas.getContext("2d");
    if (!ctx) return false;

    const enhanced = !showOriginal && isPortraitEnhancementActive(state);
    if (!enhanced) {
      ctx.save();
      ctx.filter = "none";
      ctx.clearRect(0, 0, w, h);
      const ok = this.drawSourceCover(ctx, source, w, h, mirror);
      ctx.restore();
      if (ok && drawFaceBracket && face && faceBracketOpacity > 0.02) {
        this.paintFaceBracket(ctx, face, w, h, faceBracketOpacity);
      }
      return ok;
    }

    const eff = resolveEffectivePortraitParams(state, autoFix);

    // If split compare is active, render original first on the left side
    if (splitRatio !== null) {
      ctx.save();
      ctx.filter = "none";
      this.drawSourceCover(ctx, source, w, h, mirror);
      ctx.restore();
      ctx.save();
      ctx.beginPath();
      ctx.rect(Math.round(w * splitRatio), 0, w - Math.round(w * splitRatio), h);
      ctx.clip();
    }

    // 1. Base globally-graded pass (GPU accelerated)
    this.ensureBuf(this.baseBuf, w, h);
    this.baseCtx.save();
    this.baseCtx.filter = this.buildCssFilter(eff);
    this.baseCtx.clearRect(0, 0, w, h);
    const drawn = this.drawSourceCover(this.baseCtx, source, w, h, mirror);
    this.baseCtx.restore();
    if (!drawn) {
      if (splitRatio !== null) ctx.restore();
      return false;
    }

    ctx.save();
    ctx.filter = "none";
    ctx.drawImage(this.baseBuf, 0, 0);

    // 2. Shadow lift & highlight roll-off (smooth tonal recovery without harsh clipping)
    if (eff.shadows > 4) {
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = clamp(eff.shadows * 0.0042, 0, 0.24);
      ctx.drawImage(this.baseBuf, 0, 0);
      ctx.restore();
    }
    if (eff.highlights < -4) {
      ctx.save();
      ctx.globalCompositeOperation = "multiply";
      ctx.globalAlpha = clamp(-eff.highlights * 0.0045, 0, 0.20);
      ctx.fillStyle = "#e8e4df";
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    // 3. Temperature / Warmth / Cool / Split-Tone Editorial Color Science
    if (Math.abs(eff.warmth) > 2) {
      ctx.save();
      ctx.globalCompositeOperation = eff.warmth > 0 ? "soft-light" : "color";
      ctx.globalAlpha = clamp(Math.abs(eff.warmth) * 0.0075, 0, 0.26);
      ctx.fillStyle = eff.warmth > 0 ? "#ffb86c" : "#6caeff";
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
    if (eff.splitHighlight) {
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.fillStyle = eff.splitHighlight;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
    if (eff.splitShadow) {
      ctx.save();
      ctx.globalCompositeOperation = "multiply";
      ctx.fillStyle = eff.splitShadow;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    // Determine active portrait anchor (tracked face or graceful portrait fallback center)
    const f = face || {
      oval: { cx: 0.5, cy: 0.45, rx: 0.22, ry: 0.28 },
      forehead: { x: 0.5, y: 0.30, rx: 0.14, ry: 0.07 },
      leftEye: { x: 0.42, y: 0.41, rx: 0.05, ry: 0.025 },
      rightEye: { x: 0.58, y: 0.41, rx: 0.05, ry: 0.025 },
      noseBridge: { x: 0.5, y: 0.46, rx: 0.032, ry: 0.08 },
      leftCheek: { x: 0.39, y: 0.50, rx: 0.075, ry: 0.055 },
      rightCheek: { x: 0.61, y: 0.50, rx: 0.075, ry: 0.055 },
      mouth: { x: 0.5, y: 0.58, rx: 0.085, ry: 0.032 },
      jawline: { x: 0.5, y: 0.64, rx: 0.19, ry: 0.09 },
      isFallback: true,
    };
    const faceStrength = face ? 1.0 : 0.45; // Stronger precision when face is actively locked!

    // 4. Face-Oval Edge-Preserving Skin Smoothing (excludes eyes & lips so details stay razor crisp!)
    if (eff.smooth > 4) {
      const sw = Math.max(96, Math.round(w * 0.36));
      const sh = Math.max(128, Math.round(h * 0.36));
      this.ensureBuf(this.smoothBuf, sw, sh);
      this.ensureBuf(this.maskBuf, sw, sh);

      const blurPx = clamp(1.8 + eff.smooth * 0.055, 1.8, 7.5);
      this.smoothCtx.save();
      this.smoothCtx.clearRect(0, 0, sw, sh);
      this.smoothCtx.filter = `blur(${blurPx.toFixed(1)}px)`;
      this.smoothCtx.drawImage(this.baseBuf, 0, 0, sw, sh);
      this.smoothCtx.restore();

      // Build feathered face-oval alpha mask with eye & mouth cutouts!
      const mctx = this.maskCtx;
      mctx.save();
      mctx.clearRect(0, 0, sw, sh);
      const ov = f.oval;
      const g = mctx.createRadialGradient(
        ov.cx * sw, ov.cy * sh, Math.min(ov.rx * sw, ov.ry * sh) * 0.15,
        ov.cx * sw, ov.cy * sh, Math.max(ov.rx * sw, ov.ry * sh) * 1.15
      );
      g.addColorStop(0, "rgba(255,255,255,1)");
      g.addColorStop(0.72, "rgba(255,255,255,0.85)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      mctx.fillStyle = g;
      mctx.beginPath();
      mctx.ellipse(ov.cx * sw, ov.cy * sh, ov.rx * sw * 1.12, ov.ry * sh * 1.08, 0, 0, Math.PI * 2);
      mctx.fill();

      // Punch out eyes & mouth from the smooth mask so lashes, irises, brows, and lips stay sharp
      mctx.globalCompositeOperation = "destination-out";
      const punch = (pt, sx = 1.25, sy = 1.45) => {
        const pg = mctx.createRadialGradient(pt.x * sw, pt.y * sh, 0, pt.x * sw, pt.y * sh, Math.max(pt.rx * sw * sx, pt.ry * sh * sy));
        pg.addColorStop(0, "rgba(0,0,0,1)");
        pg.addColorStop(0.65, "rgba(0,0,0,0.85)");
        pg.addColorStop(1, "rgba(0,0,0,0)");
        mctx.fillStyle = pg;
        mctx.beginPath();
        mctx.ellipse(pt.x * sw, pt.y * sh, pt.rx * sw * sx, pt.ry * sh * sy, 0, 0, Math.PI * 2);
        mctx.fill();
      };
      punch(f.leftEye, 1.35, 1.75);
      punch(f.rightEye, 1.35, 1.75);
      punch(f.mouth, 1.15, 1.35);

      // Composite blurred skin into mask
      mctx.globalCompositeOperation = "source-in";
      mctx.drawImage(this.smoothBuf, 0, 0);
      mctx.restore();

      ctx.save();
      ctx.globalAlpha = clamp((eff.smooth / 100) * 0.62 * faceStrength, 0, 0.62);
      ctx.drawImage(this.maskBuf, 0, 0, w, h);
      ctx.restore();
    }

    // 5. Face-Centered Studio Key Light (transforms dark/underlit faces naturally!)
    if (eff.faceLight > 4) {
      const ov = f.oval;
      const cx = ov.cx * w, cy = ov.cy * h;
      const r = Math.max(ov.rx * w, ov.ry * h) * 1.35;
      const grad = ctx.createRadialGradient(cx, cy - r * 0.06, r * 0.06, cx, cy, r);
      const a = clamp((eff.faceLight / 100) * 0.34 * faceStrength, 0, 0.34);
      grad.addColorStop(0, `rgba(255,248,238,${a.toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(255,245,235,${(a * 0.45).toFixed(3)})`);
      grad.addColorStop(1, "rgba(255,245,235,0)");
      ctx.save();
      ctx.globalCompositeOperation = "soft-light";
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();

      // Secondary gentle lift for very dark faces (screen mode at low alpha)
      if (eff.faceLight > 22) {
        const sA = clamp(((eff.faceLight - 20) / 80) * 0.16 * faceStrength, 0, 0.16);
        const sGrad = ctx.createRadialGradient(cx, cy, r * 0.08, cx, cy, r * 1.1);
        sGrad.addColorStop(0, `rgba(255,246,236,${sA.toFixed(3)})`);
        sGrad.addColorStop(1, "rgba(255,246,236,0)");
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        ctx.fillStyle = sGrad;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }
    }

    // 6. Specular De-Shine / Matte Control (tames forehead, nose & cheek oil glare!)
    if (eff.matte > 4) {
      const zones = [f.forehead, f.noseBridge, f.leftCheek, f.rightCheek];
      const matteAlpha = clamp((eff.matte / 100) * 0.24 * faceStrength, 0, 0.24);
      ctx.save();
      ctx.globalCompositeOperation = "darken";
      for (const z of zones) {
        const zx = z.x * w, zy = z.y * h;
        const zr = Math.max(z.rx * w, z.ry * h) * 1.25;
        const g = ctx.createRadialGradient(zx, zy, 0, zx, zy, zr);
        g.addColorStop(0, `rgba(176,144,122,${matteAlpha.toFixed(3)})`);
        g.addColorStop(0.65, `rgba(176,144,122,${(matteAlpha * 0.45).toFixed(3)})`);
        g.addColorStop(1, "rgba(176,144,122,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(zx, zy, z.rx * w * 1.3, z.ry * h * 1.3, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 7. Dewy Cheekbone & Nose-Bridge Highlight (Glass Skin / Porcelain Dew / Golden Hour)
    if (eff.dewyGlow > 4) {
      const a = clamp((eff.dewyGlow / 100) * 0.28 * faceStrength, 0, 0.26);
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      for (const z of [f.leftCheek, f.rightCheek, f.noseBridge]) {
        const zx = z.x * w, zy = (z.y - z.ry * 0.32) * h;
        const zr = Math.max(z.rx * w, z.ry * h) * 0.95;
        const g = ctx.createRadialGradient(zx, zy, 0, zx, zy, zr);
        g.addColorStop(0, `rgba(255,250,245,${a.toFixed(3)})`);
        g.addColorStop(1, "rgba(255,250,245,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(zx, zy, zr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 8. Sculpt / Jawline & Cheekbone Contouring (GQ Sharp, Rugged, Soft Glam, 90s Model)
    if (eff.sculpt > 4) {
      const a = clamp((eff.sculpt / 100) * 0.26 * faceStrength, 0, 0.26);
      ctx.save();
      ctx.globalCompositeOperation = "multiply";
      const ov = f.oval;
      // Subtle hollow under left & right cheekbones + outer jaw edge
      const contours = [
        { x: ov.cx - ov.rx * 0.78, y: ov.cy + ov.ry * 0.28, rx: ov.rx * 0.34, ry: ov.ry * 0.36 },
        { x: ov.cx + ov.rx * 0.78, y: ov.cy + ov.ry * 0.28, rx: ov.rx * 0.34, ry: ov.ry * 0.36 },
        { x: ov.cx, y: ov.cy + ov.ry * 0.96, rx: ov.rx * 0.72, ry: ov.ry * 0.24 },
      ];
      for (const c of contours) {
        const cx = c.x * w, cy = c.y * h, r = Math.max(c.rx * w, c.ry * h);
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        g.addColorStop(0, `rgba(48,34,28,${a.toFixed(3)})`);
        g.addColorStop(1, "rgba(48,34,28,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(cx, cy, c.rx * w, c.ry * h, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 9. Cheek Blush, Nose Sun-Flush & Lip Tint (Women's Glam / Clean Girl / Sunkissed)
    if (eff.blushColor && !eff.monochrome) {
      ctx.save();
      ctx.globalCompositeOperation = "soft-light";
      for (const z of [f.leftCheek, f.rightCheek]) {
        const zx = z.x * w, zy = z.y * h, zr = Math.max(z.rx * w, z.ry * h) * 1.15;
        const g = ctx.createRadialGradient(zx, zy, 0, zx, zy, zr);
        g.addColorStop(0, eff.blushColor);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(zx, zy, zr, 0, Math.PI * 2);
        ctx.fill();
      }
      if (eff.noseFlush) {
        const nz = f.noseBridge;
        const nx = nz.x * w, ny = (nz.y + nz.ry * 0.22) * h, nr = nz.rx * w * 2.1;
        const g = ctx.createRadialGradient(nx, ny, 0, nx, ny, nr);
        g.addColorStop(0, eff.noseFlush);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(nx, ny, nr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    if (eff.lipTint && !eff.monochrome) {
      ctx.save();
      ctx.globalCompositeOperation = "soft-light";
      const m = f.mouth;
      const mx = m.x * w, my = m.y * h, mr = m.rx * w * 1.15;
      const g = ctx.createRadialGradient(mx, my, 0, mx, my, mr);
      g.addColorStop(0, eff.lipTint);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(mx, my, m.rx * w * 1.1, m.ry * h * 1.15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 10. Eye Brighten & Natural Catchlight Sparkle (lifts under-eyes & pops irises!)
    if (eff.eyePop > 4 && !f.isFallback) {
      const a = clamp((eff.eyePop / 100) * 0.34, 0, 0.34);
      ctx.save();
      for (const eye of [f.leftEye, f.rightEye]) {
        const ex = eye.x * w, ey = eye.y * h;
        const er = Math.max(eye.rx * w, eye.ry * h) * 1.15;
        // Soft brightness pop on eye + subtle under-eye concealer lift
        ctx.globalCompositeOperation = "soft-light";
        const g = ctx.createRadialGradient(ex, ey + er * 0.15, er * 0.1, ex, ey + er * 0.15, er * 1.35);
        g.addColorStop(0, `rgba(255,255,255,${a.toFixed(3)})`);
        g.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(ex, ey + er * 0.15, er * 1.35, 0, Math.PI * 2);
        ctx.fill();

        // Crisp subtle iris catchlight dot
        ctx.globalCompositeOperation = "screen";
        const cg = ctx.createRadialGradient(ex - er * 0.14, ey - er * 0.12, 0, ex - er * 0.14, ey - er * 0.12, er * 0.38);
        cg.addColorStop(0, `rgba(255,255,255,${(a * 0.65).toFixed(3)})`);
        cg.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(ex - er * 0.14, ey - er * 0.12, er * 0.38, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 11. Teeth Brightening (gentle cool-white lift inside mouth highlight area)
    if (eff.teethWhite > 6 && !f.isFallback) {
      const m = f.mouth;
      const mx = m.x * w, my = m.y * h;
      const mr = m.rx * w * 0.85;
      const a = clamp((eff.teethWhite / 100) * 0.22, 0, 0.22);
      const g = ctx.createRadialGradient(mx, my, 0, mx, my, mr);
      g.addColorStop(0, `rgba(238,246,255,${a.toFixed(3)})`);
      g.addColorStop(1, "rgba(238,246,255,0)");
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(mx, my, m.rx * w * 0.78, m.ry * h * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 12. Men's Beard / Brow Micro-Crispness & Portrait Clarity (overlay high-contrast pass)
    if (eff.beardCrisp > 6 && !f.isFallback) {
      const a = clamp((eff.beardCrisp / 100) * 0.16, 0, 0.16);
      const j = f.jawline;
      const jx = j.x * w, jy = j.y * h, jr = j.rx * w * 1.25;
      const g = ctx.createRadialGradient(jx, jy, jr * 0.1, jx, jy, jr);
      g.addColorStop(0, `rgba(18,18,22,${a.toFixed(3)})`);
      g.addColorStop(1, "rgba(18,18,22,0)");
      ctx.save();
      ctx.globalCompositeOperation = "overlay";
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(jx, jy, j.rx * w * 1.15, j.ry * h * 1.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 13. Vignette & Organic Film Grain
    if (eff.vignette > 2) {
      const vg = ctx.createRadialGradient(w * 0.5, h * 0.48, Math.min(w, h) * 0.34, w * 0.5, h * 0.5, Math.hypot(w, h) * 0.62);
      vg.addColorStop(0, "rgba(0,0,0,0)");
      vg.addColorStop(1, `rgba(0,0,0,${clamp(eff.vignette * 0.011, 0, 0.52).toFixed(3)})`);
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, w, h);
    }
    if (eff.grain > 2) {
      ctx.save();
      ctx.globalCompositeOperation = "overlay";
      ctx.globalAlpha = clamp(eff.grain * 0.0055, 0, 0.18);
      const pat = ctx.createPattern(getGrainTile(), "repeat");
      if (pat) {
        ctx.fillStyle = pat;
        ctx.fillRect(0, 0, w, h);
      }
      ctx.restore();
    }

    ctx.restore();
    if (splitRatio !== null) ctx.restore();

    if (drawFaceBracket && face && faceBracketOpacity > 0.02) {
      this.paintFaceBracket(ctx, face, w, h, faceBracketOpacity);
    }

    return true;
  }

  // Minimal camera viewfinder corner brackets showing active zero-AI face lock
  paintFaceBracket(ctx, face, w, h, opacity) {
    const b = face.box;
    const x = b.x * w;
    const y = b.y * h;
    const bw = b.width * w;
    const bh = b.height * h;
    const arm = Math.max(14, Math.min(28, bw * 0.16));

    ctx.save();
    ctx.strokeStyle = `rgba(255, 255, 255, ${clamp(opacity, 0, 0.88).toFixed(3)})`;
    ctx.lineWidth = Math.max(2, w * 0.0032);
    ctx.lineCap = "round";
    ctx.shadowColor = "rgba(0,0,0,0.45)";
    ctx.shadowBlur = 6;

    const corners = [
      [[x, y + arm], [x, y], [x + arm, y]],
      [[x + bw - arm, y], [x + bw, y], [x + bw, y + arm]],
      [[x, y + bh - arm], [x, y + bh], [x + arm, y + bh]],
      [[x + bw - arm, y + bh], [x + bw, y + bh], [x + bw, y + bh - arm]],
    ];
    for (const [p0, p1, p2] of corners) {
      ctx.beginPath();
      ctx.moveTo(p0[0], p0[1]);
      ctx.lineTo(p1[0], p1[1]);
      ctx.lineTo(p2[0], p2[1]);
      ctx.stroke();
    }
    ctx.restore();
  }

  dispose() {
    this.smoothBuf.width = this.smoothBuf.height = 0;
    this.maskBuf.width = this.maskBuf.height = 0;
    this.baseBuf.width = this.baseBuf.height = 0;
  }
}
