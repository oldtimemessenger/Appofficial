// Oldtime Call Face Filters Studio — 100% Free, Zero-AI, Real-Time Multi-Effect Engine
// Composes simultaneous layers over live WebRTC video:
//   1) Background Blur & Studio Backdrops (face + shoulders soft-feathered foreground mask)
//   2) Live Call Beautifier + 18 Curated Portrait Filters + Auto Fix (reuses PortraitBeautyRenderer)
//   3) Original Non-Copyrighted Cartoon Mascots OR Custom User Avatar (blinking eyes + voice-reactive mouth)
//   4) Hairstyles with color picker (tracked to forehead/head tilt)
//   5) Animated Glasses (tracked across leftEye -> rightEye angle & distance)
//   6) Stackable Funny Accessories (multi-select toggleable props)

import { OpenSourceFaceTracker } from "../portrait-face-cv.js";
import {
  PortraitBeautyRenderer,
  PORTRAIT_FILTERS,
  PORTRAIT_FILTER_CATEGORIES,
  defaultRetouchState,
  isPortraitEnhancementActive,
} from "../portrait-beauty-filters.js";

export { PORTRAIT_FILTERS, PORTRAIT_FILTER_CATEGORIES };

const AVATAR_STORAGE_KEY = "oldtime-call-custom-avatar-v1";
const STUDIO_FPS = 24;
const CANVAS_W = 540;
const CANVAS_H = 720;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export const CALL_BEAUTY_SLIDERS = [
  { key: "intensity", label: "Strength", min: 0, max: 100, def: 85 },
  { key: "smooth", label: "Smooth", min: 0, max: 100, def: 0 },
  { key: "faceLight", label: "Light", min: 0, max: 100, def: 0 },
  { key: "matte", label: "Matte", min: 0, max: 100, def: 0 },
  { key: "eyePop", label: "Eyes", min: 0, max: 100, def: 0 },
  { key: "teethWhite", label: "Teeth", min: 0, max: 100, def: 0 },
  { key: "sculpt", label: "Sculpt", min: 0, max: 100, def: 0 },
  { key: "warmth", label: "Warmth", min: -40, max: 40, def: 0 },
];

const SVG_OFF = `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="16" cy="16" r="10.5" opacity="0.45"/><path d="M9.5 22.5L22.5 9.5"/></svg>`;

export const BEAUTY_TOOL_ICONS = {
  smooth: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M7 19c3-5 15-5 18 0"/><circle cx="16" cy="12" r="3.2"/><path d="M23 8l1 2 2 1-2 1-1 2-1-2-2-1 2-1 1-2z" fill="currentColor" stroke="none"/></svg>`,
  faceLight: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="16" cy="16" r="5.2"/><path d="M16 5.5v3M16 23.5v3M5.5 16h3M23.5 16h3M8.6 8.6l2.1 2.1M21.3 21.3l2.1 2.1M23.4 8.6l-2.1 2.1M10.7 21.3l-2.1 2.1"/></svg>`,
  matte: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M16 6.5c4.6 6 7 9.6 7 13a7 7 0 1 1-14 0c0-3.4 2.4-7 7-13z"/><path d="M12.5 20.5a3.5 3.5 0 0 0 3.5 3" opacity="0.6"/></svg>`,
  eyePop: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 16s4.2-6.5 11-6.5S27 16 27 16s-4.2 6.5-11 6.5S5 16 5 16z"/><circle cx="16" cy="16" r="3.4"/><circle cx="15" cy="15" r="1" fill="currentColor" stroke="none"/></svg>`,
  teethWhite: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 14c2.4 5.5 13.6 5.5 16 0"/><path d="M9.5 16.5c2 6 11 6 13 0"/><path d="M16 16.5v4.2" opacity="0.55"/></svg>`,
  sculpt: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 5.5l8 5v9.2c0 3.6-3.4 6.2-8 7.3-4.6-1.1-8-3.7-8-7.3v-9.2l8-5z"/><path d="M11 16.5l5 3 5-3" opacity="0.65"/></svg>`,
  warmth: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M16 6v12.2a4.5 4.5 0 1 0 3.5 4.3A4.5 4.5 0 0 0 16 18.2"/><circle cx="16" cy="22.5" r="2.2" fill="currentColor" stroke="none"/><path d="M21 10h3M21 14h2" opacity="0.7"/></svg>`,
};

export const BACKDROP_PRESETS = [
  { id: "none", name: "Off", swatch: ["#252730", "#14161c"], svg: SVG_OFF },
  {
    id: "soft-blur", name: "Soft Blur", swatch: ["#64748b", "#1e293b"],
    svg: `<svg viewBox="0 0 32 32" fill="none"><circle cx="16" cy="12" r="4.5" fill="#fff"/><path d="M8.5 25c.8-4.5 4-7 7.5-7s6.7 2.5 7.5 7" fill="#fff"/><circle cx="7" cy="9" r="2.2" fill="#93c5fd" opacity="0.55"/><circle cx="25" cy="10" r="2.6" fill="#c4b5fd" opacity="0.55"/></svg>`,
  },
  {
    id: "deep-bokeh", name: "Bokeh", swatch: ["#7c3aed", "#1e1b4b"],
    svg: `<svg viewBox="0 0 32 32" fill="none"><circle cx="10" cy="11" r="4" fill="#fde68a" opacity="0.55"/><circle cx="22" cy="10" r="3" fill="#f9a8d4" opacity="0.65"/><circle cx="21" cy="21" r="4.5" fill="#93c5fd" opacity="0.5"/><circle cx="11" cy="21" r="2.8" fill="#ffffff" opacity="0.75"/></svg>`,
  },
  {
    id: "warm-loft", name: "Warm Room", swatch: ["#d97706", "#451a03"],
    svg: `<svg viewBox="0 0 32 32" fill="none"><rect x="6" y="7" width="20" height="18" rx="3.5" stroke="#fef3c7" stroke-width="2"/><circle cx="20.5" cy="12" r="2.6" fill="#fde68a"/><path d="M7 22l5.5-5 4 3.5 3.5-3 5 4.5" stroke="#fde68a" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  },
  {
    id: "midnight-aurora", name: "Aurora", swatch: ["#0d9488", "#1e1b4b"],
    svg: `<svg viewBox="0 0 32 32" fill="none"><path d="M4 20c4-8 8-8 12-2s8 4 12-6" stroke="#5eead4" stroke-width="2.6" stroke-linecap="round"/><path d="M4 25c5-6 9-6 13-1s7 2 11-5" stroke="#a78bfa" stroke-width="2.2" stroke-linecap="round" opacity="0.85"/></svg>`,
  },
  {
    id: "studio-clean", name: "Studio", swatch: ["#475569", "#0f172a"],
    svg: `<svg viewBox="0 0 32 32" fill="none"><circle cx="16" cy="16" r="9.5" stroke="#e2e8f0" stroke-width="2"/><circle cx="16" cy="16" r="4.2" fill="#f8fafc" opacity="0.85"/></svg>`,
  },
  {
    id: "sunset-glow", name: "Sunset", swatch: ["#f97316", "#7e22ce"],
    svg: `<svg viewBox="0 0 32 32" fill="none"><path d="M6 21h20" stroke="#fde68a" stroke-width="2" stroke-linecap="round"/><path d="M10 21a6 6 0 0 1 12 0" fill="#fed7aa"/><path d="M9 24.5h14" stroke="#fbcfe8" stroke-width="1.8" stroke-linecap="round" opacity="0.8"/></svg>`,
  },
];

export const ANIMATED_GLASSES = [
  { id: "none", name: "Off", bg: ["#252730", "#14161c"], svg: SVG_OFF },
  {
    id: "neon-visor", name: "Neon", bg: ["#06b6d4", "#7c3aed"],
    svg: `<svg viewBox="0 0 32 32" fill="none"><path d="M4 12.5h24l-2 7.5-8-1.8-2-1.4-2 1.4-8 1.8-2-7.5z" fill="#67e8f9" fill-opacity="0.35" stroke="#ffffff" stroke-width="2" stroke-linejoin="round"/><path d="M11 13.5l-2.5 5" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" opacity="0.8"/></svg>`,
  },
  {
    id: "heart-glow", name: "Hearts", bg: ["#f43f5e", "#9d174d"],
    svg: `<svg viewBox="0 0 32 32" fill="none"><path d="M9.5 21C6 18.6 4.8 15 6.4 13c1.2-1.4 3-1 3.1.5.1-1.5 1.9-1.9 3.1-.5 1.6 2 .4 5.6-3.1 8z" fill="#fda4af" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/><path d="M22.5 21c-3.5-2.4-4.7-6-3.1-8 1.2-1.4 3-1 3.1.5.1-1.5 1.9-1.9 3.1-.5 1.6 2 .4 5.6-3.1 8z" fill="#fda4af" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/><path d="M14.2 14.5h3.6" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  },
  {
    id: "cyber-matrix", name: "Matrix", bg: ["#16a34a", "#052e16"],
    svg: `<svg viewBox="0 0 32 32" fill="none"><rect x="4" y="12" width="10.5" height="7.5" rx="2" fill="#052e16" stroke="#4ade80" stroke-width="2"/><rect x="17.5" y="12" width="10.5" height="7.5" rx="2" fill="#052e16" stroke="#4ade80" stroke-width="2"/><path d="M14.5 15h3" stroke="#4ade80" stroke-width="2"/><path d="M8 14.2v3M21.5 14.2v3" stroke="#86efac" stroke-width="1.6" stroke-linecap="round"/></svg>`,
  },
  {
    id: "starlight", name: "Aviators", bg: ["#d97706", "#451a03"],
    svg: `<svg viewBox="0 0 32 32" fill="none"><path d="M4.5 12h10c.3 6.2-2.2 9-5.5 9S4 18.2 4.5 12z" fill="#fbbf24" fill-opacity="0.35" stroke="#fde68a" stroke-width="1.9"/><path d="M17.5 12h10c.5 6.2-1.2 9-4.5 9s-5.8-2.8-5.5-9z" fill="#fbbf24" fill-opacity="0.35" stroke="#fde68a" stroke-width="1.9"/><path d="M14 12.6h4" stroke="#fde68a" stroke-width="2"/></svg>`,
  },
  {
    id: "pixel-deal", name: "8-Bit", bg: ["#334155", "#09090b"],
    svg: `<svg viewBox="0 0 32 32" fill="none"><path d="M3 12h26v2h-2v4h-2v2h-6v-2h-2v-3h-2v3h-2v2H7v-2H5v-4H3v-2z" fill="#09090b" stroke="#e2e8f0" stroke-width="1.3"/><rect x="7" y="14" width="2.4" height="2" fill="#fff"/><rect x="19" y="14" width="2.4" height="2" fill="#fff"/></svg>`,
  },
  {
    id: "prism-round", name: "Round", bg: ["#a855f7", "#2563eb"],
    svg: `<svg viewBox="0 0 32 32" fill="none"><circle cx="10" cy="16" r="5.2" fill="#e9d5ff" fill-opacity="0.25" stroke="#f5d0fe" stroke-width="2"/><circle cx="22" cy="16" r="5.2" fill="#bfdbfe" fill-opacity="0.25" stroke="#f5d0fe" stroke-width="2"/><path d="M15.2 15.5c.6-.6 1-.6 1.6 0" stroke="#f5d0fe" stroke-width="2" stroke-linecap="round"/></svg>`,
  },
];

export const HAIRSTYLE_CATALOG = [
  { id: "none", name: "Off", svg: SVG_OFF },
  {
    id: "sleek-bob", name: "Bob Cut",
    svg: `<svg viewBox="0 0 32 32" fill="none"><path d="M7.5 23.5C6.5 13 10.5 7 16 7s9.5 6 8.5 16.5c-1.8.3-2.5-.5-2.6-6.2-.5-4.4-3-6.3-5.9-5.6-2.9-.7-5.4 1.2-5.9 5.6-.1 5.7-.8 6.5-2.6 6.2z" fill="currentColor"/><path d="M11 11.5c2.2-1.8 7.8-1.8 10 0" stroke="#fff" stroke-opacity="0.4" stroke-width="1.5" stroke-linecap="round"/></svg>`,
  },
  {
    id: "afro-cloud", name: "Afro",
    svg: `<svg viewBox="0 0 32 32" fill="none"><circle cx="10" cy="15" r="5" fill="currentColor"/><circle cx="16" cy="11.5" r="6" fill="currentColor"/><circle cx="22" cy="15" r="5" fill="currentColor"/><circle cx="11.5" cy="19.5" r="3.6" fill="currentColor"/><circle cx="20.5" cy="19.5" r="3.6" fill="currentColor"/><ellipse cx="16" cy="21" rx="4.6" ry="5" fill="#181920"/></svg>`,
  },
  {
    id: "cyber-spikes", name: "Spiky",
    svg: `<svg viewBox="0 0 32 32" fill="none"><path d="M7 20l-2-6.5 5 1 2-7.5 4 5 2-6 2.8 6.2 4.7-4.5-1.2 6.8 3.7-.5-2.2 6c-4-3.8-14.8-3.8-18.8 0z" fill="currentColor"/></svg>`,
  },
  {
    id: "wave-crown", name: "Waves",
    svg: `<svg viewBox="0 0 32 32" fill="none"><path d="M7 25.5c-2-7-1-17.5 9-18 10 .5 11 11 9 18-2.2-.8-2.4-3-2.2-8.2-.4-4.2-3.2-6-6.8-5.3-3.6-.7-6.4 1.1-6.8 5.3.2 5.2 0 7.4-2.2 8.2z" fill="currentColor"/></svg>`,
  },
  {
    id: "space-buns", name: "Buns",
    svg: `<svg viewBox="0 0 32 32" fill="none"><circle cx="9.5" cy="10.5" r="4.3" fill="currentColor"/><circle cx="22.5" cy="10.5" r="4.3" fill="currentColor"/><path d="M8 20c0-5 3.6-8 8-8s8 3 8 8c-2.5-2.8-5.2-3.2-8-2.5-2.8-.7-5.5-.3-8 2.5z" fill="currentColor"/></svg>`,
  },
  {
    id: "braid-crown", name: "Braids",
    svg: `<svg viewBox="0 0 32 32" fill="none"><path d="M8.5 16a7.5 7.5 0 0 1 15 0" stroke="currentColor" stroke-width="4.2" stroke-linecap="round"/><circle cx="8.5" cy="19" r="2.1" fill="currentColor"/><circle cx="8.5" cy="23.2" r="2" fill="currentColor"/><circle cx="23.5" cy="19" r="2.1" fill="currentColor"/><circle cx="23.5" cy="23.2" r="2" fill="currentColor"/></svg>`,
  },
  {
    id: "pompadour", name: "Pomp",
    svg: `<svg viewBox="0 0 32 32" fill="none"><path d="M7.5 19.5C6.8 11 16 7.5 23.5 11.5c2 1.2 1.8 5.8.5 7.2-3-2.8-9.5-3.4-16.5.8z" fill="currentColor"/></svg>`,
  },
  {
    id: "flame-fade", name: "Sweep",
    svg: `<svg viewBox="0 0 32 32" fill="none"><path d="M7 19.5c1-8 9.5-11.8 18.5-7.2-4.2 2.4-7.8 2.4-11.5 1.5-3.4 1.6-5.2 3.5-7 5.7z" fill="currentColor"/></svg>`,
  },
];

export const HAIR_COLORS = [
  { id: "jet", name: "Black", hex: "#17181d", hi: "#474c5c" },
  { id: "espresso", name: "Brown", hex: "#4a2c1c", hi: "#7c4f35" },
  { id: "honey", name: "Blonde", hex: "#e0b363", hi: "#fae0a8" },
  { id: "copper", name: "Auburn", hex: "#c84f2b", hi: "#f3885c" },
  { id: "rose", name: "Pink", hex: "#f06ca1", hi: "#ffb4d2" },
  { id: "electric", name: "Blue", hex: "#2589f5", hi: "#7cc8ff" },
  { id: "emerald", name: "Green", hex: "#16a370", hi: "#62e6b0" },
  { id: "lilac", name: "Purple", hex: "#9567f0", hi: "#d2b8ff" },
  { id: "silver", name: "Silver", hex: "#cfd7e3", hi: "#ffffff" },
  { id: "sunset", name: "Gold", hex: "#f59e0b", hi: "#fde68a" },
];

export const FUNNY_ACCESSORIES = [
  {
    id: "propeller-cap", name: "Spin Cap", bg: ["#2563eb", "#dc2626"],
    svg: `<svg viewBox="0 0 32 32" fill="none"><path d="M7 22a9 9 0 0 1 18 0H7z" fill="#ef4444"/><path d="M12 22a9 9 0 0 1 8 0h-8z" fill="#3b82f6"/><ellipse cx="16" cy="22.5" rx="11" ry="2.2" fill="#22c55e"/><path d="M16 13V9.5" stroke="#fff" stroke-width="2"/><ellipse cx="16" cy="9.5" rx="7.5" ry="1.8" fill="#facc15"/><circle cx="16" cy="9.5" r="1.7" fill="#ef4444"/></svg>`,
  },
  {
    id: "halo-glow", name: "Halo", bg: ["#eab308", "#713f12"],
    svg: `<svg viewBox="0 0 32 32" fill="none"><ellipse cx="16" cy="17" rx="10" ry="3.8" stroke="#fef08a" stroke-width="3.2"/><path d="M24 9l.8 1.8 1.8.8-1.8.8-.8 1.8-.8-1.8-1.8-.8 1.8-.8.8-1.8z" fill="#fff"/></svg>`,
  },
  {
    id: "gold-crown", name: "Crown", bg: ["#f59e0b", "#92400e"],
    svg: `<svg viewBox="0 0 32 32" fill="none"><path d="M6 22.5L4.5 11l6.5 4.5L16 8.5l5 7 6.5-4.5L26 22.5H6z" fill="#facc15" stroke="#fef9c3" stroke-width="1.5" stroke-linejoin="round"/><circle cx="16" cy="18.2" r="1.8" fill="#ef4444"/><circle cx="10.5" cy="18.8" r="1.4" fill="#38bdf8"/><circle cx="21.5" cy="18.8" r="1.4" fill="#38bdf8"/></svg>`,
  },
  {
    id: "party-cone", name: "Party Hat", bg: ["#ec4899", "#6366f1"],
    svg: `<svg viewBox="0 0 32 32" fill="none"><path d="M9 24.5L16 7.5l7 17H9z" fill="#ec4899" stroke="#fbcfe8" stroke-width="1.5" stroke-linejoin="round"/><path d="M11.6 18.5h8.8M13.3 14h5.4" stroke="#fde047" stroke-width="1.8" stroke-linecap="round"/><circle cx="16" cy="7.5" r="2.6" fill="#fde047"/></svg>`,
  },
  {
    id: "mustache", name: "Mustache", bg: ["#57534e", "#1c1917"],
    svg: `<svg viewBox="0 0 32 32" fill="none"><path d="M16 15.5c-2.6-3-6.5-1.5-8.5 1-1.2 1.4-2.8.8-3-.8 1 4.2 5.4 5 8.5 3 1.4-.9 2.3-1.2 3-1.2s1.6.3 3 1.2c3.1 2 7.5 1.2 8.5-3-.2 1.6-1.8 2.2-3 .8-2-2.5-5.9-4-8.5-1z" fill="#ffffff"/></svg>`,
  },
  {
    id: "headphones", name: "Headphones", bg: ["#0ea5e9", "#1e293b"],
    svg: `<svg viewBox="0 0 32 32" fill="none"><path d="M7.5 17a8.5 8.5 0 0 1 17 0" stroke="#e2e8f0" stroke-width="2.6" stroke-linecap="round"/><rect x="5" y="16" width="4.8" height="8.5" rx="2.4" fill="#38bdf8"/><rect x="22.2" y="16" width="4.8" height="8.5" rx="2.4" fill="#38bdf8"/></svg>`,
  },
  {
    id: "devil-horns", name: "Horns", bg: ["#e11d48", "#4c0519"],
    svg: `<svg viewBox="0 0 32 32" fill="none"><path d="M11 22c-3.8-1-5.6-6-4-11.5 1.8 3.2 4.5 4.5 6.8 6.5L11 22z" fill="#fb7185" stroke="#fff1f2" stroke-width="1.4" stroke-linejoin="round"/><path d="M21 22c3.8-1 5.6-6 4-11.5-1.8 3.2-4.5 4.5-6.8 6.5L21 22z" fill="#fb7185" stroke="#fff1f2" stroke-width="1.4" stroke-linejoin="round"/></svg>`,
  },
  {
    id: "star-orbit", name: "Stars", bg: ["#8b5cf6", "#312e81"],
    svg: `<svg viewBox="0 0 32 32" fill="none"><path d="M16 6l2.2 5.4L24 12l-4.4 3.8 1.4 5.7L16 18.5 11 21.5l1.4-5.7L8 12l5.8-.6L16 6z" fill="#fde047"/><circle cx="7.5" cy="9" r="1.5" fill="#67e8f9"/><circle cx="24.5" cy="21" r="1.5" fill="#f9a8d4"/></svg>`,
  },
];

// 100% Original Non-Copyrighted Cartoon Face Swaps with crisp custom SVG face icons
export const CARTOON_MASCOTS = [
  { id: "none", name: "Off", bg: ["#252730", "#14161c"], svg: SVG_OFF },
  {
    id: "puppy", name: "Puppy", bg: ["#f59e0b", "#b45309"],
    svg: `<svg viewBox="0 0 32 32" fill="none"><ellipse cx="7.5" cy="15.5" rx="3.5" ry="6.5" fill="#92400e"/><ellipse cx="24.5" cy="15.5" rx="3.5" ry="6.5" fill="#92400e"/><circle cx="16" cy="16" r="8.8" fill="#fcd34d"/><ellipse cx="16" cy="19.5" rx="5.2" ry="3.8" fill="#fffbeb"/><circle cx="12.6" cy="14.5" r="1.6" fill="#29160a"/><circle cx="19.4" cy="14.5" r="1.6" fill="#29160a"/><ellipse cx="16" cy="18" rx="2.1" ry="1.4" fill="#29160a"/><ellipse cx="16" cy="22.4" rx="1.9" ry="2.2" fill="#f472b6"/></svg>`,
  },
  {
    id: "kitty", name: "Kitty", bg: ["#fb923c", "#be185d"],
    svg: `<svg viewBox="0 0 32 32" fill="none"><path d="M7.5 15L8.5 7l6.2 4.4z" fill="#fed7aa"/><path d="M24.5 15l-1-8-6.2 4.4z" fill="#fed7aa"/><circle cx="16" cy="17" r="8.6" fill="#ffedd5"/><circle cx="12.5" cy="16" r="1.6" fill="#059669"/><circle cx="19.5" cy="16" r="1.6" fill="#059669"/><path d="M14.6 18.8h2.8L16 20.5z" fill="#fb7185"/><path d="M5 18.5h4.5M22.5 18.5H27" stroke="#fff" stroke-width="1.3" stroke-linecap="round"/></svg>`,
  },
  {
    id: "fox", name: "Fox", bg: ["#ea580c", "#7c2d12"],
    svg: `<svg viewBox="0 0 32 32" fill="none"><path d="M7.5 14.5L9 6.5l5.5 5z" fill="#f97316"/><path d="M24.5 14.5L23 6.5l-5.5 5z" fill="#f97316"/><path d="M16 9c6.5 0 9.5 4.2 9 8.5-.6 4-4.5 7-9 8-4.5-1-8.4-4-9-8-.5-4.3 2.5-8.5 9-8.5z" fill="#ea580c"/><path d="M7.5 17.5c3.5-.5 6 .5 8.5 3 2.5-2.5 5-3.5 8.5-3-.8 4-4.5 7-8.5 8-4-1-7.7-4-8.5-8z" fill="#fff7ed"/><circle cx="12.6" cy="15.5" r="1.5" fill="#1c1917"/><circle cx="19.4" cy="15.5" r="1.5" fill="#1c1917"/><circle cx="16" cy="20.4" r="1.6" fill="#1c1917"/></svg>`,
  },
  {
    id: "panda", name: "Panda", bg: ["#64748b", "#0f172a"],
    svg: `<svg viewBox="0 0 32 32" fill="none"><circle cx="9.2" cy="9.5" r="3.4" fill="#18181b"/><circle cx="22.8" cy="9.5" r="3.4" fill="#18181b"/><circle cx="16" cy="17" r="8.8" fill="#ffffff"/><ellipse cx="12.2" cy="16" rx="2.7" ry="2.2" transform="rotate(-18 12.2 16)" fill="#18181b"/><ellipse cx="19.8" cy="16" rx="2.7" ry="2.2" transform="rotate(18 19.8 16)" fill="#18181b"/><circle cx="12.4" cy="15.8" r="0.9" fill="#fff"/><circle cx="19.6" cy="15.8" r="0.9" fill="#fff"/><ellipse cx="16" cy="19.5" rx="1.8" ry="1.2" fill="#18181b"/></svg>`,
  },
  {
    id: "lion", name: "Lion", bg: ["#f59e0b", "#9a3412"],
    svg: `<svg viewBox="0 0 32 32" fill="none"><circle cx="16" cy="16" r="11.2" fill="#b45309"/><circle cx="16" cy="16.5" r="7.8" fill="#fde68a"/><circle cx="13" cy="15.2" r="1.4" fill="#451a03"/><circle cx="19" cy="15.2" r="1.4" fill="#451a03"/><path d="M14.3 18h3.4L16 20z" fill="#78350f"/></svg>`,
  },
  {
    id: "cosmic-hero", name: "Star Hero", bg: ["#2563eb", "#312e81"],
    svg: `<svg viewBox="0 0 32 32" fill="none"><circle cx="16" cy="16" r="9.2" fill="#3b82f6"/><path d="M10.5 20.5a6.2 5 0 0 0 11 0z" fill="#fde68a"/><path d="M16 9l1.2 2.6 2.8.5-2.1 1.8.5 2.7L16 15.2l-2.4 1.4.5-2.7L12 12.1l2.8-.5L16 9z" fill="#fde047"/><path d="M9.5 16l4.8 1-4 1.5zM22.5 16l-4.8 1 4 1.5z" fill="#e0f2fe"/></svg>`,
  },
  {
    id: "cyber-knight", name: "Cyber Hero", bg: ["#06b6d4", "#172554"],
    svg: `<svg viewBox="0 0 32 32" fill="none"><path d="M16 6l8.5 5v9.5L16 26l-8.5-5.5V11L16 6z" fill="#64748b" stroke="#e2e8f0" stroke-width="1.4"/><rect x="9.5" y="13.5" width="13" height="4.2" rx="2.1" fill="#0f172a"/><rect x="11" y="14.7" width="10" height="1.8" rx="0.9" fill="#22d3ee"/></svg>`,
  },
  {
    id: "star-alien", name: "Alien", bg: ["#10b981", "#064e3b"],
    svg: `<svg viewBox="0 0 32 32" fill="none"><path d="M12.5 10L10.5 6M19.5 10l2-4" stroke="#6ee7b7" stroke-width="1.8" stroke-linecap="round"/><circle cx="10.2" cy="5.5" r="1.5" fill="#fde047"/><circle cx="21.8" cy="5.5" r="1.5" fill="#fde047"/><path d="M16 8.5c6 0 9 3.8 8 8.8-.8 4.4-4.2 7.5-8 8.7-3.8-1.2-7.2-4.3-8-8.7-1-5 2-8.8 8-8.8z" fill="#34d399"/><ellipse cx="12.5" cy="16.2" rx="2.3" ry="3" transform="rotate(-14 12.5 16.2)" fill="#0f172a"/><ellipse cx="19.5" cy="16.2" rx="2.3" ry="3" transform="rotate(14 19.5 16.2)" fill="#0f172a"/></svg>`,
  },
  {
    id: "retro-bot", name: "Robot", bg: ["#64748b", "#1e293b"],
    svg: `<svg viewBox="0 0 32 32" fill="none"><path d="M16 9V5.8" stroke="#cbd5e1" stroke-width="2"/><circle cx="16" cy="5.2" r="1.8" fill="#fb7185"/><rect x="7" y="9" width="18" height="16" rx="4.5" fill="#cbd5e1"/><rect x="9.5" y="11.5" width="13" height="11" rx="2.5" fill="#0f172a"/><rect x="11.6" y="14" width="3" height="2.8" rx="1" fill="#38bdf8"/><rect x="17.4" y="14" width="3" height="2.8" rx="1" fill="#38bdf8"/><path d="M12 19.8h8" stroke="#34d399" stroke-width="2" stroke-linecap="round"/></svg>`,
  },
  {
    id: "wise-owl", name: "Owl", bg: ["#7c3aed", "#2e1065"],
    svg: `<svg viewBox="0 0 32 32" fill="none"><path d="M8.5 11.5L7 6.5l5.5 3zM23.5 11.5l1.5-5-5.5 3z" fill="#5b21b6"/><circle cx="16" cy="17" r="8.8" fill="#8b5cf6"/><circle cx="12.6" cy="16" r="3.4" fill="#f5f3ff"/><circle cx="19.4" cy="16" r="3.4" fill="#f5f3ff"/><circle cx="12.6" cy="16" r="1.6" fill="#d97706"/><circle cx="19.4" cy="16" r="1.6" fill="#d97706"/><path d="M14.5 19.2h3L16 22z" fill="#fbbf24"/></svg>`,
  },
];

export const AVATAR_OPTIONS = {
  skinTones: [
    { id: "porcelain", hex: "#fde2cf", shade: "#e7b99d" },
    { id: "warm-peach", hex: "#f4c7a4", shade: "#d49970" },
    { id: "golden-tan", hex: "#d99d6e", shade: "#b37345" },
    { id: "caramel", hex: "#b47348", shade: "#8a502c" },
    { id: "chestnut", hex: "#874e2d", shade: "#603319" },
    { id: "espresso", hex: "#542e1b", shade: "#361b0e" },
  ],
  faceShapes: [
    { id: "round", label: "Round" },
    { id: "oval", label: "Classic" },
    { id: "sculpted", label: "Sculpted" },
  ],
  hairStyles: [
    { id: "none", label: "Buzz" },
    { id: "sleek-bob", label: "Bob" },
    { id: "afro-cloud", label: "Afro" },
    { id: "wave-crown", label: "Waves" },
    { id: "space-buns", label: "Buns" },
    { id: "cyber-spikes", label: "Spikes" },
    { id: "pompadour", label: "Pomp" },
    { id: "braid-crown", label: "Braids" },
  ],
  eyeStyles: [
    { id: "bright", label: "Bright" },
    { id: "sparkle", label: "Sparkle" },
    { id: "chill", label: "Chill" },
    { id: "wink", label: "Wink" },
  ],
  eyeColors: [
    { id: "brown", hex: "#4a2e1f" },
    { id: "blue", hex: "#2563eb" },
    { id: "green", hex: "#16a34a" },
    { id: "hazel", hex: "#a16207" },
    { id: "violet", hex: "#7c3aed" },
    { id: "obsidian", hex: "#18181b" },
  ],
  moods: [
    { id: "smile", label: "Happy" },
    { id: "grin", label: "Big Grin" },
    { id: "cool", label: "Smirk" },
    { id: "surprised", label: "Whoa" },
  ],
  blushes: [
    { id: "rosy", label: "Rosy" },
    { id: "peach", label: "Peach" },
    { id: "freckles", label: "Freckles" },
    { id: "none", label: "None" },
  ],
  outfitColors: [
    "#0a84ff", "#ff375f", "#30d158", "#bf5af2", "#ff9f0a", "#1f2937",
  ],
};

export function defaultCustomAvatar() {
  return {
    skinTone: "golden-tan",
    faceShape: "oval",
    hairStyle: "wave-crown",
    hairColor: "jet",
    eyeStyle: "sparkle",
    eyeColor: "brown",
    mood: "smile",
    blush: "rosy",
    outfitColor: "#0a84ff",
  };
}

export function loadSavedAvatar() {
  try {
    const raw = localStorage.getItem(AVATAR_STORAGE_KEY);
    if (!raw) return defaultCustomAvatar();
    const parsed = JSON.parse(raw);
    return { ...defaultCustomAvatar(), ...(parsed && typeof parsed === "object" ? parsed : {}) };
  } catch {
    return defaultCustomAvatar();
  }
}

export function saveCustomAvatar(avatar) {
  try {
    localStorage.setItem(AVATAR_STORAGE_KEY, JSON.stringify(avatar));
  } catch {}
}

export function defaultStudioState() {
  return {
    backdrop: "none",
    retouch: defaultRetouchState(),
    cartoonId: "none",
    useCustomAvatar: false,
    customAvatar: loadSavedAvatar(),
    hairId: "none",
    hairColor: "jet",
    glassesId: "none",
    accessories: [],
  };
}

export function countActiveStudioEffects(state) {
  if (!state) return 0;
  let count = 0;
  if (state.backdrop && state.backdrop !== "none") count += 1;
  if (isPortraitEnhancementActive(state.retouch)) count += 1;
  if (state.useCustomAvatar) count += 1;
  else if (state.cartoonId && state.cartoonId !== "none") count += 1;
  if (state.hairId && state.hairId !== "none") count += 1;
  if (state.glassesId && state.glassesId !== "none") count += 1;
  if (Array.isArray(state.accessories)) count += state.accessories.length;
  return count;
}

function getHairColorEntry(id) {
  return HAIR_COLORS.find(c => c.id === id) || HAIR_COLORS[0];
}

function fallbackFaceGeometry() {
  return {
    isFallback: true,
    box: { x: 0.28, y: 0.2, width: 0.44, height: 0.44 },
    oval: { cx: 0.5, cy: 0.42, rx: 0.21, ry: 0.24 },
    forehead: { x: 0.5, y: 0.26, rx: 0.16, ry: 0.08 },
    leftEye: { x: 0.41, y: 0.39, rx: 0.045, ry: 0.028 },
    rightEye: { x: 0.59, y: 0.39, rx: 0.045, ry: 0.028 },
    noseBridge: { x: 0.5, y: 0.44, rx: 0.032, ry: 0.06 },
    leftCheek: { x: 0.38, y: 0.47, rx: 0.065, ry: 0.05 },
    rightCheek: { x: 0.62, y: 0.47, rx: 0.065, ry: 0.05 },
    mouth: { x: 0.5, y: 0.54, rx: 0.075, ry: 0.032 },
    jawline: { x: 0.5, y: 0.58, rx: 0.17, ry: 0.08 },
  };
}

function getFaceMetrics(face, w, h) {
  const f = face || fallbackFaceGeometry();
  const le = { x: f.leftEye.x * w, y: f.leftEye.y * h };
  const re = { x: f.rightEye.x * w, y: f.rightEye.y * h };
  const eyeMid = { x: (le.x + re.x) * 0.5, y: (le.y + re.y) * 0.5 };
  const eyeDist = Math.max(24, Math.hypot(re.x - le.x, re.y - le.y));
  const roll = clamp(Math.atan2(re.y - le.y, re.x - le.x), -0.42, 0.42);
  const cx = f.oval.cx * w;
  const cy = f.oval.cy * h;
  const rx = Math.max(eyeDist * 1.15, f.oval.rx * w);
  const ry = Math.max(rx * 1.12, f.oval.ry * h);
  const mouth = { x: f.mouth.x * w, y: f.mouth.y * h, rx: f.mouth.rx * w, ry: f.mouth.ry * h };
  return { f, le, re, eyeMid, eyeDist, roll, cx, cy, rx, ry, mouth };
}

function drawRoundedRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width * 0.5, height * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function drawStar(ctx, cx, cy, outerR, innerR, points = 5) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

// ======================= LAYER 1: BACKDROP & BLUR =======================
function renderBackdropComposite(ctx, fgCanvas, maskCanvas, backdropId, face, t) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  if (!backdropId || backdropId === "none") {
    ctx.drawImage(fgCanvas, 0, 0);
    return;
  }

  // Paint background layer first
  ctx.save();
  if (backdropId === "soft-blur" || backdropId === "deep-bokeh") {
    ctx.filter = backdropId === "deep-bokeh" ? "blur(22px) brightness(0.88) saturate(1.12)" : "blur(11px) brightness(0.95)";
    ctx.drawImage(fgCanvas, -14, -14, w + 28, h + 28);
    ctx.filter = "none";
    if (backdropId === "deep-bokeh") {
      // Soft ambient bokeh orbs
      for (let i = 0; i < 9; i++) {
        const bx = ((Math.sin(i * 2.1 + t * 0.22) * 0.5 + 0.5) * w);
        const by = ((Math.cos(i * 1.7 + t * 0.17) * 0.5 + 0.5) * h * 0.72);
        const br = 24 + (i % 3) * 18;
        const g = ctx.createRadialGradient(bx, by, 0, bx, by, br);
        g.addColorStop(0, i % 2 === 0 ? "rgba(255,232,196,0.18)" : "rgba(182,216,255,0.15)");
        g.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (backdropId === "warm-loft") {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, "#472c1d");
    bg.addColorStop(0.5, "#875332");
    bg.addColorStop(1, "#261710");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    const sun = ctx.createRadialGradient(w * 0.76, h * 0.2, 10, w * 0.76, h * 0.2, w * 0.65);
    sun.addColorStop(0, "rgba(255,214,153,0.48)");
    sun.addColorStop(1, "rgba(255,214,153,0)");
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, w, h);
  } else if (backdropId === "midnight-aurora") {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#0b1229");
    bg.addColorStop(0.55, "#15214a");
    bg.addColorStop(1, "#080d1d");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 3; i++) {
      const waveX = w * (0.25 + i * 0.28) + Math.sin(t * 0.7 + i * 1.9) * 42;
      const g = ctx.createRadialGradient(waveX, h * (0.22 + i * 0.14), 16, waveX, h * (0.26 + i * 0.14), w * 0.56);
      g.addColorStop(0, i === 1 ? "rgba(139,92,246,0.34)" : "rgba(20,214,188,0.32)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
  } else if (backdropId === "studio-clean") {
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.34, 30, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
    bg.addColorStop(0, "#4b5563");
    bg.addColorStop(0.58, "#1f2937");
    bg.addColorStop(1, "#0f172a");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
  } else if (backdropId === "sunset-glow") {
    const bg = ctx.createLinearGradient(0, 0, w * 0.4, h);
    bg.addColorStop(0, "#f97316");
    bg.addColorStop(0.45, "#db2777");
    bg.addColorStop(1, "#2e1065");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();

  // Build soft-feathered head + shoulders foreground mask around tracked face
  const m = getFaceMetrics(face, w, h);
  const mctx = maskCanvas.getContext("2d");
  if (!mctx) return;
  mctx.clearRect(0, 0, w, h);
  mctx.save();
  mctx.drawImage(fgCanvas, 0, 0);
  mctx.globalCompositeOperation = "destination-in";
  mctx.filter = "blur(18px)";
  mctx.fillStyle = "#ffffff";
  // Head & hair silhouette
  mctx.beginPath();
  mctx.ellipse(m.cx, m.cy - m.ry * 0.04, m.rx * 1.42, m.ry * 1.48, m.roll * 0.4, 0, Math.PI * 2);
  mctx.fill();
  // Neck & shoulders silhouette
  mctx.beginPath();
  mctx.ellipse(m.cx, m.cy + m.ry * 2.15, m.rx * 2.7, m.ry * 1.85, 0, 0, Math.PI * 2);
  mctx.fill();
  mctx.restore();

  ctx.drawImage(maskCanvas, 0, 0);
}

// ======================= LAYER 3: CARTOON MASCOTS & CUSTOM AVATAR =======================
function drawAvatarEyes(ctx, leX, reX, ey, eyeR, blink, eyeColor, style = "bright") {
  const drawOne = (x, isRight) => {
    ctx.save();
    if (style === "wink" && isRight) {
      ctx.strokeStyle = "#18181b";
      ctx.lineWidth = Math.max(3, eyeR * 0.24);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(x, ey + eyeR * 0.1, eyeR * 0.72, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.restore();
      return;
    }
    const openScale = blink ? 0.12 : (style === "chill" ? 0.68 : 1);
    ctx.translate(x, ey);
    ctx.scale(1, openScale);
    // Sclera
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.ellipse(0, 0, eyeR, eyeR * 1.04, 0, 0, Math.PI * 2);
    ctx.fill();
    // Iris
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.arc(0, eyeR * 0.04, eyeR * 0.64, 0, Math.PI * 2);
    ctx.fill();
    // Pupil
    ctx.fillStyle = "#0e1015";
    ctx.beginPath();
    ctx.arc(0, eyeR * 0.04, eyeR * 0.34, 0, Math.PI * 2);
    ctx.fill();
    // Specular catchlights
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(-eyeR * 0.22, -eyeR * 0.24, eyeR * 0.24, 0, Math.PI * 2);
    ctx.fill();
    if (style === "sparkle") {
      ctx.beginPath();
      ctx.arc(eyeR * 0.22, eyeR * 0.22, eyeR * 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };
  drawOne(leX, false);
  drawOne(reX, true);
}

function drawVoiceMouth(ctx, mx, my, mw, mh, talkAmt, mood = "smile") {
  ctx.save();
  const open = clamp(talkAmt * 1.15, 0, 1);
  if (mood === "surprised" || open > 0.28) {
    const h = mh * (0.55 + open * 1.15);
    ctx.fillStyle = "#691926";
    ctx.beginPath();
    ctx.ellipse(mx, my + h * 0.1, mw * (0.68 + open * 0.16), h, 0, 0, Math.PI * 2);
    ctx.fill();
    // Tongue
    ctx.fillStyle = "#f472b6";
    ctx.beginPath();
    ctx.ellipse(mx, my + h * 0.52, mw * 0.42, h * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    // Top teeth hint
    ctx.fillStyle = "#ffffff";
    drawRoundedRect(ctx, mx - mw * 0.44, my - h * 0.72, mw * 0.88, h * 0.36, 4);
    ctx.fill();
  } else if (mood === "grin") {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(mx, my - mh * 0.1, mw * 0.85, 0.08 * Math.PI, 0.92 * Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#451a24";
    ctx.lineWidth = Math.max(2.5, mw * 0.09);
    ctx.stroke();
  } else if (mood === "cool") {
    ctx.strokeStyle = "#3f1d24";
    ctx.lineWidth = Math.max(3, mw * 0.12);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(mx - mw * 0.65, my + mh * 0.1);
    ctx.quadraticCurveTo(mx + mw * 0.15, my + mh * 0.25, mx + mw * 0.72, my - mh * 0.35);
    ctx.stroke();
  } else {
    ctx.strokeStyle = "#451a24";
    ctx.lineWidth = Math.max(3, mw * 0.12);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(mx, my - mh * 0.35, mw * 0.7, 0.18 * Math.PI, 0.82 * Math.PI);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCustomAvatarLayer(ctx, face, avatar, t, talkAmt, skipHair = false) {
  const m = getFaceMetrics(face, ctx.canvas.width, ctx.canvas.height);
  const skin = AVATAR_OPTIONS.skinTones.find(s => s.id === avatar.skinTone) || AVATAR_OPTIONS.skinTones[2];
  const eyeCol = (AVATAR_OPTIONS.eyeColors.find(e => e.id === avatar.eyeColor) || AVATAR_OPTIONS.eyeColors[0]).hex;
  const blink = (t % 3.8) > 3.66;
  const bob = Math.sin(t * 2.4) * (m.ry * 0.015);

  ctx.save();
  ctx.translate(m.cx, m.cy + bob);
  ctx.rotate(m.roll);

  const rx = m.rx * 1.12;
  const ry = m.ry * (avatar.faceShape === "round" ? 1.04 : avatar.faceShape === "sculpted" ? 1.2 : 1.12);

  // Shoulders & cozy collar
  ctx.fillStyle = avatar.outfitColor || "#0a84ff";
  ctx.beginPath();
  ctx.ellipse(0, ry * 1.56, rx * 1.48, ry * 0.9, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  // Neck
  ctx.fillStyle = skin.shade;
  drawRoundedRect(ctx, -rx * 0.28, ry * 0.72, rx * 0.56, ry * 0.5, rx * 0.16);
  ctx.fill();

  // Ears
  ctx.fillStyle = skin.hex;
  ctx.beginPath();
  ctx.ellipse(-rx * 0.98, 0, rx * 0.2, ry * 0.24, -0.1, 0, Math.PI * 2);
  ctx.ellipse(rx * 0.98, 0, rx * 0.2, ry * 0.24, 0.1, 0, Math.PI * 2);
  ctx.fill();

  // Head base with soft 3D gradient
  const headGrad = ctx.createRadialGradient(-rx * 0.25, -ry * 0.3, rx * 0.12, 0, 0, ry * 1.2);
  headGrad.addColorStop(0, skin.hex);
  headGrad.addColorStop(1, skin.shade);
  ctx.fillStyle = headGrad;
  ctx.beginPath();
  if (avatar.faceShape === "sculpted") {
    ctx.moveTo(0, -ry);
    ctx.bezierCurveTo(rx * 1.06, -ry * 0.9, rx * 1.06, ry * 0.35, 0, ry * 1.05);
    ctx.bezierCurveTo(-rx * 1.06, ry * 0.35, -rx * 1.06, -ry * 0.9, 0, -ry);
  } else {
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  }
  ctx.fill();

  // Cheeks / Blush / Freckles
  if (avatar.blush === "rosy" || avatar.blush === "peach") {
    ctx.fillStyle = avatar.blush === "rosy" ? "rgba(244, 114, 152, 0.34)" : "rgba(251, 146, 102, 0.34)";
    ctx.beginPath();
    ctx.ellipse(-rx * 0.52, ry * 0.18, rx * 0.22, ry * 0.12, 0, 0, Math.PI * 2);
    ctx.ellipse(rx * 0.52, ry * 0.18, rx * 0.22, ry * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (avatar.blush === "freckles") {
    ctx.fillStyle = "rgba(120, 62, 34, 0.45)";
    for (const sx of [-1, 1]) {
      for (const [dx, dy] of [[0.38, 0.14], [0.48, 0.18], [0.58, 0.13], [0.43, 0.24], [0.54, 0.23]]) {
        ctx.beginPath();
        ctx.arc(sx * rx * dx, ry * dy, Math.max(1.8, rx * 0.025), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Eyebrows
  const hCol = getHairColorEntry(avatar.hairColor);
  ctx.strokeStyle = hCol.hex;
  ctx.lineWidth = Math.max(4, rx * 0.08);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-rx * 0.62, -ry * 0.26);
  ctx.quadraticCurveTo(-rx * 0.38, -ry * 0.34, -rx * 0.16, -ry * 0.25);
  ctx.moveTo(rx * 0.16, -ry * 0.25);
  ctx.quadraticCurveTo(rx * 0.38, -ry * 0.34, rx * 0.62, -ry * 0.26);
  ctx.stroke();

  // Eyes
  drawAvatarEyes(ctx, -rx * 0.38, rx * 0.38, -ry * 0.06, rx * 0.18, blink, eyeCol, avatar.eyeStyle);

  // Cute Nose
  ctx.strokeStyle = skin.shade;
  ctx.lineWidth = Math.max(2.5, rx * 0.045);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(0, ry * 0.14, rx * 0.09, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  // Voice-reactive Mouth
  drawVoiceMouth(ctx, 0, ry * 0.46, rx * 0.36, ry * 0.16, talkAmt, avatar.mood);

  ctx.restore();

  // Render the avatar's chosen hair on top unless user picked an explicit Hair tab override
  if (!skipHair && avatar.hairStyle && avatar.hairStyle !== "none") {
    drawHairstyleLayer(ctx, face, avatar.hairStyle, avatar.hairColor, t);
  }
}

function drawCartoonMascotLayer(ctx, face, mascotId, t, talkAmt) {
  if (!mascotId || mascotId === "none") return;
  const m = getFaceMetrics(face, ctx.canvas.width, ctx.canvas.height);
  const blink = (t % 3.6) > 3.46;
  const rx = m.rx * 1.18;
  const ry = m.ry * 1.14;
  const bounce = Math.sin(t * 2.8) * (ry * 0.018);

  ctx.save();
  ctx.translate(m.cx, m.cy + bounce);
  ctx.rotate(m.roll);

  if (mascotId === "puppy") {
    // Floppy ears with gentle wag
    const wag = Math.sin(t * 4.2) * 0.08;
    ctx.fillStyle = "#b46b28";
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.translate(s * rx * 0.82, -ry * 0.36);
      ctx.rotate(s * (0.28 + wag));
      ctx.beginPath();
      ctx.ellipse(0, ry * 0.48, rx * 0.34, ry * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Golden head
    const g = ctx.createRadialGradient(-rx * 0.2, -ry * 0.3, rx * 0.1, 0, 0, ry * 1.25);
    g.addColorStop(0, "#f9d48b");
    g.addColorStop(1, "#d58d3c");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    // Cute eye patch
    ctx.fillStyle = "rgba(161, 88, 28, 0.32)";
    ctx.beginPath();
    ctx.ellipse(-rx * 0.42, -ry * 0.08, rx * 0.32, ry * 0.28, -0.2, 0, Math.PI * 2);
    ctx.fill();
    // Cream muzzle
    ctx.fillStyle = "#fff3dc";
    ctx.beginPath();
    ctx.ellipse(0, ry * 0.26, rx * 0.56, ry * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();
    // Eyes
    drawAvatarEyes(ctx, -rx * 0.38, rx * 0.38, -ry * 0.12, rx * 0.17, blink, "#3b2314", "sparkle");
    // Glossy nose
    ctx.fillStyle = "#261710";
    ctx.beginPath();
    ctx.ellipse(0, ry * 0.12, rx * 0.2, ry * 0.13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.beginPath();
    ctx.ellipse(-rx * 0.05, ry * 0.08, rx * 0.06, ry * 0.03, 0, 0, Math.PI * 2);
    ctx.fill();
    // Happy talking tongue
    const open = 0.25 + talkAmt * 0.9;
    ctx.fillStyle = "#f472b6";
    ctx.beginPath();
    ctx.ellipse(0, ry * (0.46 + open * 0.14), rx * 0.18, ry * (0.14 + open * 0.16), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#3a2012";
    ctx.lineWidth = Math.max(3, rx * 0.045);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, ry * 0.24);
    ctx.lineTo(0, ry * 0.36);
    ctx.moveTo(-rx * 0.24, ry * 0.34);
    ctx.quadraticCurveTo(-rx * 0.1, ry * 0.44, 0, ry * 0.36);
    ctx.quadraticCurveTo(rx * 0.1, ry * 0.44, rx * 0.24, ry * 0.34);
    ctx.stroke();
  } else if (mascotId === "kitty") {
    // Pointed twitching ears
    const twitch = Math.sin(t * 5) > 0.92 ? 0.12 : 0;
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.translate(s * rx * 0.62, -ry * 0.68);
      ctx.rotate(s * (0.24 + (s > 0 ? twitch : 0)));
      ctx.fillStyle = "#f5b89a";
      ctx.beginPath();
      ctx.moveTo(-rx * 0.32, ry * 0.22);
      ctx.lineTo(0, -ry * 0.44);
      ctx.lineTo(rx * 0.32, ry * 0.22);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#fda4af";
      ctx.beginPath();
      ctx.moveTo(-rx * 0.17, ry * 0.14);
      ctx.lineTo(0, -ry * 0.26);
      ctx.lineTo(rx * 0.17, ry * 0.14);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    const g = ctx.createRadialGradient(-rx * 0.2, -ry * 0.25, rx * 0.1, 0, 0, ry * 1.2);
    g.addColorStop(0, "#ffe4d4");
    g.addColorStop(1, "#e89c7c");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * 1.04, ry * 0.94, 0, 0, Math.PI * 2);
    ctx.fill();
    // Forehead stripes
    ctx.strokeStyle = "rgba(180, 92, 60, 0.4)";
    ctx.lineWidth = Math.max(4, rx * 0.06);
    ctx.lineCap = "round";
    for (const dx of [-0.16, 0, 0.16]) {
      ctx.beginPath();
      ctx.moveTo(rx * dx, -ry * 0.82);
      ctx.lineTo(rx * dx, -ry * 0.56);
      ctx.stroke();
    }
    drawAvatarEyes(ctx, -rx * 0.4, rx * 0.4, -ry * 0.08, rx * 0.19, blink, "#10b981", "sparkle");
    // Pink triangle nose
    ctx.fillStyle = "#fb7185";
    ctx.beginPath();
    ctx.moveTo(-rx * 0.11, ry * 0.1);
    ctx.lineTo(rx * 0.11, ry * 0.1);
    ctx.lineTo(0, ry * 0.22);
    ctx.closePath();
    ctx.fill();
    // Whiskers
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.lineWidth = Math.max(2, rx * 0.024);
    for (const s of [-1, 1]) {
      for (const dy of [-0.04, 0.05, 0.14]) {
        ctx.beginPath();
        ctx.moveTo(s * rx * 0.42, ry * (0.18 + dy));
        ctx.lineTo(s * rx * 1.06, ry * (0.14 + dy * 1.3));
        ctx.stroke();
      }
    }
    drawVoiceMouth(ctx, 0, ry * 0.42, rx * 0.28, ry * 0.14, talkAmt, "smile");
  } else if (mascotId === "fox") {
    // Tall dark-tipped ears
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.translate(s * rx * 0.64, -ry * 0.7);
      ctx.rotate(s * 0.2);
      ctx.fillStyle = "#ea580c";
      ctx.beginPath();
      ctx.moveTo(-rx * 0.34, ry * 0.24);
      ctx.lineTo(0, -ry * 0.58);
      ctx.lineTo(rx * 0.34, ry * 0.24);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#1c1917";
      ctx.beginPath();
      ctx.moveTo(-rx * 0.14, -ry * 0.22);
      ctx.lineTo(0, -ry * 0.58);
      ctx.lineTo(rx * 0.14, -ry * 0.22);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = "#ea580c";
    ctx.beginPath();
    ctx.moveTo(0, -ry * 0.96);
    ctx.bezierCurveTo(rx * 1.25, -ry * 0.6, rx * 1.15, ry * 0.35, 0, ry * 1.02);
    ctx.bezierCurveTo(-rx * 1.15, ry * 0.35, -rx * 1.25, -ry * 0.6, 0, -ry * 0.96);
    ctx.fill();
    // Cream fox cheeks
    ctx.fillStyle = "#fff7ed";
    ctx.beginPath();
    ctx.moveTo(-rx * 0.96, ry * 0.08);
    ctx.quadraticCurveTo(-rx * 0.3, -ry * 0.04, 0, ry * 0.36);
    ctx.quadraticCurveTo(rx * 0.3, -ry * 0.04, rx * 0.96, ry * 0.08);
    ctx.quadraticCurveTo(rx * 0.72, ry * 0.78, 0, ry * 1.02);
    ctx.quadraticCurveTo(-rx * 0.72, ry * 0.78, -rx * 0.96, ry * 0.08);
    ctx.fill();
    drawAvatarEyes(ctx, -rx * 0.38, rx * 0.38, -ry * 0.12, rx * 0.17, blink, "#d97706", "sparkle");
    ctx.fillStyle = "#1c1917";
    ctx.beginPath();
    ctx.ellipse(0, ry * 0.32, rx * 0.16, ry * 0.11, 0, 0, Math.PI * 2);
    ctx.fill();
    drawVoiceMouth(ctx, 0, ry * 0.56, rx * 0.26, ry * 0.13, talkAmt, "cool");
  } else if (mascotId === "panda") {
    // Round dark ears
    ctx.fillStyle = "#18181b";
    ctx.beginPath();
    ctx.arc(-rx * 0.76, -ry * 0.74, rx * 0.34, 0, Math.PI * 2);
    ctx.arc(rx * 0.76, -ry * 0.74, rx * 0.34, 0, Math.PI * 2);
    ctx.fill();
    // Soft white face
    const g = ctx.createRadialGradient(-rx * 0.2, -ry * 0.3, rx * 0.1, 0, 0, ry * 1.2);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(1, "#e2e8f0");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * 1.06, ry * 0.96, 0, 0, Math.PI * 2);
    ctx.fill();
    // Classic panda eye patches
    ctx.fillStyle = "#18181b";
    ctx.beginPath();
    ctx.ellipse(-rx * 0.42, -ry * 0.06, rx * 0.31, ry * 0.26, -0.28, 0, Math.PI * 2);
    ctx.ellipse(rx * 0.42, -ry * 0.06, rx * 0.31, ry * 0.26, 0.28, 0, Math.PI * 2);
    ctx.fill();
    drawAvatarEyes(ctx, -rx * 0.4, rx * 0.4, -ry * 0.08, rx * 0.15, blink, "#18181b", "sparkle");
    // Rosy cheeks
    ctx.fillStyle = "rgba(251, 113, 133, 0.38)";
    ctx.beginPath();
    ctx.ellipse(-rx * 0.62, ry * 0.24, rx * 0.18, ry * 0.1, 0, 0, Math.PI * 2);
    ctx.ellipse(rx * 0.62, ry * 0.24, rx * 0.18, ry * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#18181b";
    ctx.beginPath();
    ctx.ellipse(0, ry * 0.16, rx * 0.16, ry * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();
    drawVoiceMouth(ctx, 0, ry * 0.44, rx * 0.3, ry * 0.14, talkAmt, "smile");
  } else if (mascotId === "lion") {
    // Lush sunlit mane petals
    const petals = 14;
    ctx.fillStyle = "#c25914";
    for (let i = 0; i < petals; i++) {
      const a = (i / petals) * Math.PI * 2 + Math.sin(t * 1.6) * 0.04;
      const px = Math.cos(a) * rx * 1.02;
      const py = Math.sin(a) * ry * 0.98;
      ctx.beginPath();
      ctx.arc(px, py, rx * 0.44, 0, Math.PI * 2);
      ctx.fill();
    }
    // Round cub ears
    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    ctx.arc(-rx * 0.68, -ry * 0.68, rx * 0.26, 0, Math.PI * 2);
    ctx.arc(rx * 0.68, -ry * 0.68, rx * 0.26, 0, Math.PI * 2);
    ctx.fill();
    // Face
    const g = ctx.createRadialGradient(-rx * 0.15, -ry * 0.2, rx * 0.1, 0, 0, ry * 1.1);
    g.addColorStop(0, "#fde68a");
    g.addColorStop(1, "#f59e0b");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * 0.94, ry * 0.9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fef3c7";
    ctx.beginPath();
    ctx.ellipse(0, ry * 0.26, rx * 0.48, ry * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();
    drawAvatarEyes(ctx, -rx * 0.36, rx * 0.36, -ry * 0.1, rx * 0.16, blink, "#92400e", "sparkle");
    ctx.fillStyle = "#78350f";
    ctx.beginPath();
    ctx.moveTo(-rx * 0.16, ry * 0.12);
    ctx.lineTo(rx * 0.16, ry * 0.12);
    ctx.lineTo(0, ry * 0.26);
    ctx.closePath();
    ctx.fill();
    drawVoiceMouth(ctx, 0, ry * 0.44, rx * 0.3, ry * 0.15, talkAmt, "grin");
  } else if (mascotId === "cosmic-hero") {
    // 100% Original "Star Guardian" Masked Hero
    const aura = ctx.createRadialGradient(0, 0, rx * 0.6, 0, 0, rx * 1.5);
    aura.addColorStop(0, "rgba(56, 189, 248, 0.35)");
    aura.addColorStop(1, "rgba(56, 189, 248, 0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, rx * 1.5, 0, Math.PI * 2);
    ctx.fill();
    // Hero cowl
    const cowl = ctx.createLinearGradient(-rx, -ry, rx, ry);
    cowl.addColorStop(0, "#2563eb");
    cowl.addColorStop(0.5, "#4f46e5");
    cowl.addColorStop(1, "#1e1b4b");
    ctx.fillStyle = cowl;
    ctx.beginPath();
    ctx.ellipse(0, -ry * 0.04, rx * 1.04, ry * 1.08, 0, 0, Math.PI * 2);
    ctx.fill();
    // Lower jaw skin cutout
    ctx.fillStyle = "#f1c29b";
    ctx.beginPath();
    ctx.ellipse(0, ry * 0.44, rx * 0.68, ry * 0.56, 0, 0, Math.PI);
    ctx.fill();
    // Swept gold hero wings on temples
    ctx.fillStyle = "#fbbf24";
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * rx * 0.94, -ry * 0.08);
      ctx.lineTo(s * rx * 1.36, -ry * 0.52);
      ctx.lineTo(s * rx * 1.02, -ry * 0.44);
      ctx.lineTo(s * rx * 1.26, -ry * 0.16);
      ctx.closePath();
      ctx.fill();
    }
    // Starburst crest on forehead
    ctx.fillStyle = "#fde047";
    drawStar(ctx, 0, -ry * 0.62, rx * 0.24, rx * 0.1, 4);
    ctx.fill();
    // Glowing white hero lenses
    ctx.save();
    ctx.shadowColor = "#38bdf8";
    ctx.shadowBlur = 14;
    ctx.fillStyle = "#e0f2fe";
    const eyeH = blink ? 0.03 : 0.16;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * rx * 0.14, -ry * 0.06);
      ctx.lineTo(s * rx * 0.68, -ry * 0.22);
      ctx.lineTo(s * rx * 0.58, -ry * (0.04 - eyeH));
      ctx.lineTo(s * rx * 0.16, ry * 0.04);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    drawVoiceMouth(ctx, 0, ry * 0.56, rx * 0.32, ry * 0.14, talkAmt, "cool");
  } else if (mascotId === "cyber-knight") {
    // 100% Original "Nova Knight" Armored Visor Helmet
    const helm = ctx.createLinearGradient(-rx, -ry, rx, ry);
    helm.addColorStop(0, "#e2e8f0");
    helm.addColorStop(0.45, "#475569");
    helm.addColorStop(1, "#0f172a");
    ctx.fillStyle = helm;
    ctx.beginPath();
    ctx.moveTo(0, -ry * 1.12);
    ctx.lineTo(rx * 0.92, -ry * 0.52);
    ctx.lineTo(rx * 0.88, ry * 0.46);
    ctx.lineTo(0, ry * 1.08);
    ctx.lineTo(-rx * 0.88, ry * 0.46);
    ctx.lineTo(-rx * 0.92, -ry * 0.52);
    ctx.closePath();
    ctx.fill();
    // Center crest ridge
    ctx.fillStyle = "#38bdf8";
    drawRoundedRect(ctx, -rx * 0.08, -ry * 1.14, rx * 0.16, ry * 0.56, 8);
    ctx.fill();
    // Animated glowing cyber visor
    ctx.fillStyle = "#090d16";
    drawRoundedRect(ctx, -rx * 0.78, -ry * 0.26, rx * 1.56, ry * 0.36, ry * 0.16);
    ctx.fill();
    ctx.save();
    ctx.shadowColor = "#22d3ee";
    ctx.shadowBlur = 18;
    const scanX = Math.sin(t * 3.2) * rx * 0.32;
    const vg = ctx.createLinearGradient(-rx * 0.65, 0, rx * 0.65, 0);
    vg.addColorStop(0, "#0891b2");
    vg.addColorStop(0.5, "#67e8f9");
    vg.addColorStop(1, "#0891b2");
    ctx.fillStyle = vg;
    drawRoundedRect(ctx, -rx * 0.66, -ry * 0.14, rx * 1.32, blink ? 3 : ry * 0.14, 8);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(scanX, -ry * 0.07, ry * 0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Voice-reactive chin equalizer bars
    const bars = 5;
    for (let i = 0; i < bars; i++) {
      const bx = (i - 2) * rx * 0.22;
      const bh = ry * (0.06 + (0.04 + talkAmt * 0.22) * (1 - Math.abs(i - 2) * 0.22));
      ctx.fillStyle = "#38bdf8";
      drawRoundedRect(ctx, bx - rx * 0.06, ry * 0.54 - bh * 0.5, rx * 0.12, bh, 4);
      ctx.fill();
    }
  } else if (mascotId === "star-alien") {
    // Bouncing glowing antennae
    const sway = Math.sin(t * 4.2) * rx * 0.09;
    ctx.strokeStyle = "#10b981";
    ctx.lineWidth = Math.max(5, rx * 0.08);
    ctx.lineCap = "round";
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * rx * 0.34, -ry * 0.84);
      ctx.quadraticCurveTo(s * rx * 0.55 + sway, -ry * 1.24, s * rx * 0.68 + sway, -ry * 1.36);
      ctx.stroke();
      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      ctx.arc(s * rx * 0.68 + sway, -ry * 1.38, rx * 0.14, 0, Math.PI * 2);
      ctx.fill();
    }
    const g = ctx.createRadialGradient(-rx * 0.2, -ry * 0.3, rx * 0.1, 0, 0, ry * 1.2);
    g.addColorStop(0, "#6ee7b7");
    g.addColorStop(1, "#059669");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, -ry * 1.0);
    ctx.bezierCurveTo(rx * 1.22, -ry * 0.95, rx * 1.08, ry * 0.36, 0, ry * 1.02);
    ctx.bezierCurveTo(-rx * 1.08, ry * 0.36, -rx * 1.22, -ry * 0.95, 0, -ry * 1.0);
    ctx.fill();
    // Big starry cosmic eyes
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.translate(s * rx * 0.42, -ry * 0.08);
      ctx.rotate(s * -0.22);
      ctx.scale(1, blink ? 0.1 : 1);
      ctx.fillStyle = "#090d16";
      ctx.beginPath();
      ctx.ellipse(0, 0, rx * 0.26, ry * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#a5f3fc";
      drawStar(ctx, -rx * 0.06, -ry * 0.08, rx * 0.1, rx * 0.04, 4);
      ctx.fill();
      ctx.restore();
    }
    drawVoiceMouth(ctx, 0, ry * 0.48, rx * 0.3, ry * 0.15, talkAmt, "smile");
  } else if (mascotId === "retro-bot") {
    // Antenna
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = Math.max(4, rx * 0.07);
    ctx.beginPath();
    ctx.moveTo(0, -ry * 0.92);
    ctx.lineTo(0, -ry * 1.26);
    ctx.stroke();
    ctx.fillStyle = Math.sin(t * 6) > 0 ? "#f43f5e" : "#fb7185";
    ctx.beginPath();
    ctx.arc(0, -ry * 1.3, rx * 0.14, 0, Math.PI * 2);
    ctx.fill();
    // Chassis
    const metal = ctx.createLinearGradient(-rx, -ry, rx, ry);
    metal.addColorStop(0, "#f1f5f9");
    metal.addColorStop(0.55, "#94a3b8");
    metal.addColorStop(1, "#475569");
    ctx.fillStyle = metal;
    drawRoundedRect(ctx, -rx * 0.98, -ry * 0.92, rx * 1.96, ry * 1.84, rx * 0.36);
    ctx.fill();
    // Screen faceplate
    ctx.fillStyle = "#0f172a";
    drawRoundedRect(ctx, -rx * 0.78, -ry * 0.62, rx * 1.56, ry * 1.26, rx * 0.22);
    ctx.fill();
    // Glowing cyan pixel eyes
    ctx.fillStyle = "#38bdf8";
    const eh = blink ? 4 : ry * 0.28;
    drawRoundedRect(ctx, -rx * 0.54, -ry * 0.26 - eh * 0.5, rx * 0.34, eh, 8);
    ctx.fill();
    drawRoundedRect(ctx, rx * 0.2, -ry * 0.26 - eh * 0.5, rx * 0.34, eh, 8);
    ctx.fill();
    // Equalizer voice bar mouth
    ctx.fillStyle = "#34d399";
    for (let i = 0; i < 6; i++) {
      const bx = -rx * 0.52 + i * rx * 0.2;
      const bh = ry * (0.08 + talkAmt * 0.26 * (0.5 + 0.5 * Math.sin(t * 14 + i)));
      drawRoundedRect(ctx, bx, ry * 0.3 - bh * 0.5, rx * 0.13, bh, 4);
      ctx.fill();
    }
  } else if (mascotId === "wise-owl") {
    // Feathered ear tufts
    ctx.fillStyle = "#4c1d95";
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * rx * 0.45, -ry * 0.72);
      ctx.lineTo(s * rx * 1.02, -ry * 1.12);
      ctx.lineTo(s * rx * 0.88, -ry * 0.42);
      ctx.closePath();
      ctx.fill();
    }
    const g = ctx.createRadialGradient(0, -ry * 0.2, rx * 0.1, 0, 0, ry * 1.2);
    g.addColorStop(0, "#8b5cf6");
    g.addColorStop(1, "#3b0764");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * 1.04, ry * 0.98, 0, 0, Math.PI * 2);
    ctx.fill();
    // Pale eye discs
    ctx.fillStyle = "#ede9fe";
    ctx.beginPath();
    ctx.arc(-rx * 0.38, -ry * 0.08, rx * 0.36, 0, Math.PI * 2);
    ctx.arc(rx * 0.38, -ry * 0.08, rx * 0.36, 0, Math.PI * 2);
    ctx.fill();
    drawAvatarEyes(ctx, -rx * 0.38, rx * 0.38, -ry * 0.08, rx * 0.22, blink, "#f59e0b", "sparkle");
    // Beak (opens slightly when speaking!)
    ctx.fillStyle = "#fbbf24";
    ctx.beginPath();
    ctx.moveTo(-rx * 0.16, ry * 0.14);
    ctx.lineTo(rx * 0.16, ry * 0.14);
    ctx.lineTo(0, ry * (0.42 + talkAmt * 0.14));
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

// ======================= LAYER 4: HAIRSTYLES =======================
function drawHairstyleLayer(ctx, face, hairId, hairColorId, t) {
  if (!hairId || hairId === "none") return;
  const m = getFaceMetrics(face, ctx.canvas.width, ctx.canvas.height);
  const col = getHairColorEntry(hairColorId);
  const rx = m.rx * 1.15;
  const ry = m.ry * 1.08;

  ctx.save();
  ctx.translate(m.cx, m.cy);
  ctx.rotate(m.roll);

  const grad = ctx.createLinearGradient(0, -ry * 1.4, 0, ry * 0.6);
  grad.addColorStop(0, col.hi);
  grad.addColorStop(0.55, col.hex);
  grad.addColorStop(1, col.hex);
  ctx.fillStyle = grad;

  if (hairId === "sleek-bob") {
    ctx.beginPath();
    ctx.moveTo(-rx * 1.16, ry * 0.56);
    ctx.bezierCurveTo(-rx * 1.24, -ry * 0.86, -rx * 0.72, -ry * 1.28, 0, -ry * 1.26);
    ctx.bezierCurveTo(rx * 0.72, -ry * 1.28, rx * 1.24, -ry * 0.86, rx * 1.16, ry * 0.56);
    ctx.quadraticCurveTo(rx * 0.94, ry * 0.64, rx * 0.92, -ry * 0.25);
    ctx.quadraticCurveTo(rx * 0.58, -ry * 0.86, 0, -ry * 0.72);
    ctx.quadraticCurveTo(-rx * 0.58, -ry * 0.86, -rx * 0.92, -ry * 0.25);
    ctx.quadraticCurveTo(-rx * 0.94, ry * 0.64, -rx * 1.16, ry * 0.56);
    ctx.fill();
    // Gloss highlight arc
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = Math.max(4, rx * 0.08);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(0, -ry * 0.52, rx * 0.76, Math.PI * 1.18, Math.PI * 1.82);
    ctx.stroke();
  } else if (hairId === "afro-cloud") {
    const puffs = [
      [-0.86, -0.45, 0.52], [-0.56, -0.92, 0.58], [0, -1.08, 0.64],
      [0.56, -0.92, 0.58], [0.86, -0.45, 0.52], [-0.98, 0.02, 0.42], [0.98, 0.02, 0.42],
    ];
    for (const [px, py, pr] of puffs) {
      ctx.beginPath();
      ctx.arc(rx * px, ry * py, rx * pr, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (hairId === "cyber-spikes") {
    const sway = Math.sin(t * 3) * rx * 0.03;
    ctx.beginPath();
    ctx.moveTo(-rx * 1.02, -ry * 0.32);
    ctx.lineTo(-rx * 1.24 + sway, -ry * 0.96);
    ctx.lineTo(-rx * 0.66, -ry * 0.86);
    ctx.lineTo(-rx * 0.54 + sway, -ry * 1.56);
    ctx.lineTo(-rx * 0.14, -ry * 0.98);
    ctx.lineTo(rx * 0.08 + sway, -ry * 1.66);
    ctx.lineTo(rx * 0.36, -ry * 0.96);
    ctx.lineTo(rx * 0.78 + sway, -ry * 1.44);
    ctx.lineTo(rx * 0.74, -ry * 0.84);
    ctx.lineTo(rx * 1.24 + sway, -ry * 0.92);
    ctx.lineTo(rx * 1.02, -ry * 0.32);
    ctx.quadraticCurveTo(0, -ry * 0.82, -rx * 1.02, -ry * 0.32);
    ctx.closePath();
    ctx.fill();
  } else if (hairId === "wave-crown") {
    ctx.beginPath();
    ctx.moveTo(-rx * 1.18, ry * 0.92);
    ctx.bezierCurveTo(-rx * 1.38, ry * 0.15, -rx * 1.18, -ry * 1.18, 0, -ry * 1.24);
    ctx.bezierCurveTo(rx * 1.18, -ry * 1.18, rx * 1.38, ry * 0.15, rx * 1.18, ry * 0.92);
    ctx.quadraticCurveTo(rx * 0.86, ry * 0.82, rx * 0.94, -ry * 0.2);
    ctx.quadraticCurveTo(rx * 0.45, -ry * 0.82, 0, -ry * 0.68);
    ctx.quadraticCurveTo(-rx * 0.45, -ry * 0.82, -rx * 0.94, -ry * 0.2);
    ctx.quadraticCurveTo(-rx * 0.86, ry * 0.82, -rx * 1.18, ry * 0.92);
    ctx.fill();
  } else if (hairId === "space-buns") {
    // Twin high buns
    ctx.beginPath();
    ctx.arc(-rx * 0.76, -ry * 1.12, rx * 0.42, 0, Math.PI * 2);
    ctx.arc(rx * 0.76, -ry * 1.12, rx * 0.42, 0, Math.PI * 2);
    ctx.fill();
    // Hair ties
    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = Math.max(4, rx * 0.06);
    ctx.beginPath();
    ctx.arc(-rx * 0.72, -ry * 1.06, rx * 0.38, 0.2 * Math.PI, 0.75 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(rx * 0.72, -ry * 1.06, rx * 0.38, 0.25 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();
    // Bangs crown
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, -ry * 0.84, rx * 0.98, ry * 0.38, 0, Math.PI, Math.PI * 2);
    ctx.quadraticCurveTo(rx * 0.5, -ry * 0.6, 0, -ry * 0.72);
    ctx.quadraticCurveTo(-rx * 0.5, -ry * 0.6, -rx * 0.98, -ry * 0.84);
    ctx.fill();
  } else if (hairId === "braid-crown") {
    // Braided halo crown + side braids
    for (let i = -4; i <= 4; i++) {
      const a = (i / 4) * 1.15 - Math.PI / 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * rx * 0.96, Math.sin(a) * ry * 0.96 - ry * 0.06, rx * 0.24, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const s of [-1, 1]) {
      for (let j = 0; j < 5; j++) {
        ctx.beginPath();
        ctx.ellipse(s * rx * (1.02 + j * 0.02), ry * (-0.1 + j * 0.24), rx * 0.16, ry * 0.14, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (hairId === "pompadour") {
    ctx.beginPath();
    ctx.moveTo(-rx * 0.96, -ry * 0.42);
    ctx.bezierCurveTo(-rx * 1.08, -ry * 1.38, rx * 0.35, -ry * 1.54, rx * 0.98, -ry * 0.96);
    ctx.bezierCurveTo(rx * 1.14, -ry * 0.66, rx * 1.02, -ry * 0.36, rx * 0.92, -ry * 0.46);
    ctx.quadraticCurveTo(rx * 0.35, -ry * 0.86, -rx * 0.96, -ry * 0.42);
    ctx.fill();
  } else if (hairId === "flame-fade") {
    const shimmer = 0.5 + 0.5 * Math.sin(t * 4);
    const fg = ctx.createLinearGradient(-rx, -ry * 1.3, rx, -ry * 0.4);
    fg.addColorStop(0, col.hex);
    fg.addColorStop(0.5 + shimmer * 0.25, col.hi);
    fg.addColorStop(1, col.hex);
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-rx * 1.04, -ry * 0.35);
    ctx.bezierCurveTo(-rx * 0.9, -ry * 1.42, rx * 0.55, -ry * 1.48, rx * 1.24, -ry * 0.72);
    ctx.quadraticCurveTo(rx * 0.54, -ry * 0.6, rx * 0.15, -ry * 0.78);
    ctx.quadraticCurveTo(-rx * 0.48, -ry * 0.64, -rx * 1.04, -ry * 0.35);
    ctx.fill();
  }

  ctx.restore();
}

// ======================= LAYER 5: ANIMATED GLASSES =======================
function drawAnimatedGlassesLayer(ctx, face, glassesId, t) {
  if (!glassesId || glassesId === "none") return;
  const m = getFaceMetrics(face, ctx.canvas.width, ctx.canvas.height);
  const span = m.eyeDist;
  const lensW = span * 0.84;
  const lensH = span * 0.54;

  ctx.save();
  ctx.translate(m.eyeMid.x, m.eyeMid.y);
  ctx.rotate(m.roll);

  if (glassesId === "neon-visor") {
    const glowHue = (t * 75) % 360;
    const vg = ctx.createLinearGradient(-span * 1.25, 0, span * 1.25, 0);
    vg.addColorStop(0, `hsla(${glowHue}, 98%, 58%, 0.76)`);
    vg.addColorStop(0.5, `hsla(${(glowHue + 120) % 360}, 98%, 62%, 0.72)`);
    vg.addColorStop(1, `hsla(${(glowHue + 220) % 360}, 98%, 58%, 0.76)`);
    ctx.shadowColor = `hsl(${glowHue}, 95%, 60%)`;
    ctx.shadowBlur = 18;
    ctx.fillStyle = vg;
    ctx.beginPath();
    ctx.moveTo(-span * 1.24, -lensH * 0.46);
    ctx.lineTo(span * 1.24, -lensH * 0.46);
    ctx.lineTo(span * 1.12, lensH * 0.5);
    ctx.lineTo(span * 0.18, lensH * 0.28);
    ctx.lineTo(0, lensH * 0.08);
    ctx.lineTo(-span * 0.18, lensH * 0.28);
    ctx.lineTo(-span * 1.12, lensH * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = Math.max(2.5, span * 0.04);
    ctx.stroke();
    // Animated light sweep bar
    const sweepX = ((t * 1.5) % 2 - 1) * span * 1.1;
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.fillRect(sweepX - span * 0.08, -lensH * 0.44, span * 0.16, lensH * 0.86);
  } else if (glassesId === "heart-glow") {
    const pulse = 1 + Math.sin(t * 4.5) * 0.04;
    const drawHeartLens = cx => {
      ctx.save();
      ctx.translate(cx, 0);
      ctx.scale(pulse, pulse);
      const r = lensW * 0.56;
      ctx.beginPath();
      ctx.moveTo(0, r * 0.86);
      ctx.bezierCurveTo(-r * 1.2, r * 0.2, -r * 1.15, -r * 0.88, 0, -r * 0.34);
      ctx.bezierCurveTo(r * 1.15, -r * 0.88, r * 1.2, r * 0.2, 0, r * 0.86);
      ctx.closePath();
      const hg = ctx.createLinearGradient(0, -r, 0, r);
      hg.addColorStop(0, "rgba(255, 77, 141, 0.82)");
      hg.addColorStop(1, "rgba(190, 24, 93, 0.82)");
      ctx.fillStyle = hg;
      ctx.fill();
      ctx.strokeStyle = "#fff1f2";
      ctx.lineWidth = Math.max(3, span * 0.055);
      ctx.stroke();
      // Twinkling glint
      const sparkle = 0.45 + 0.55 * Math.sin(t * 6 + cx);
      ctx.fillStyle = `rgba(255,255,255,${sparkle.toFixed(2)})`;
      drawStar(ctx, -r * 0.36, -r * 0.24, r * 0.22, r * 0.08, 4);
      ctx.fill();
      ctx.restore();
    };
    ctx.strokeStyle = "#fda4af";
    ctx.lineWidth = Math.max(3, span * 0.05);
    ctx.beginPath();
    ctx.moveTo(-span * 0.16, -lensH * 0.12);
    ctx.lineTo(span * 0.16, -lensH * 0.12);
    ctx.stroke();
    drawHeartLens(-span * 0.54);
    drawHeartLens(span * 0.54);
  } else if (glassesId === "cyber-matrix") {
    ctx.strokeStyle = "#22c55e";
    ctx.lineWidth = Math.max(3, span * 0.05);
    ctx.shadowColor = "#22c55e";
    ctx.shadowBlur = 12;
    for (const s of [-1, 1]) {
      const cx = s * span * 0.54;
      ctx.fillStyle = "rgba(5, 28, 16, 0.82)";
      drawRoundedRect(ctx, cx - lensW * 0.52, -lensH * 0.44, lensW * 1.04, lensH * 0.88, 10);
      ctx.fill();
      ctx.stroke();
      // Falling emerald matrix glints
      ctx.fillStyle = "#4ade80";
      for (let i = 0; i < 4; i++) {
        const gx = cx - lensW * 0.34 + i * lensW * 0.22;
        const gy = -lensH * 0.34 + (((t * 1.9 + i * 0.35 + (s > 0 ? 0.2 : 0)) % 1) * lensH * 0.62);
        ctx.fillRect(gx, gy, Math.max(2, span * 0.03), Math.max(5, lensH * 0.22));
      }
    }
    ctx.beginPath();
    ctx.moveTo(-span * 0.06, -lensH * 0.1);
    ctx.lineTo(span * 0.06, -lensH * 0.1);
    ctx.stroke();
  } else if (glassesId === "starlight") {
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = Math.max(3, span * 0.055);
    for (const s of [-1, 1]) {
      const cx = s * span * 0.54;
      const ag = ctx.createLinearGradient(0, -lensH * 0.5, 0, lensH * 0.6);
      ag.addColorStop(0, "rgba(30, 41, 59, 0.82)");
      ag.addColorStop(1, "rgba(245, 158, 11, 0.48)");
      ctx.fillStyle = ag;
      ctx.beginPath();
      ctx.moveTo(cx - lensW * 0.5, -lensH * 0.42);
      ctx.lineTo(cx + lensW * 0.5, -lensH * 0.42);
      ctx.bezierCurveTo(cx + lensW * 0.58, lensH * 0.66, cx - lensW * 0.58, lensH * 0.66, cx - lensW * 0.5, -lensH * 0.42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Animated star reflection
      const sr = lensW * (0.14 + 0.05 * Math.sin(t * 5 + s));
      ctx.fillStyle = "rgba(254, 240, 138, 0.9)";
      drawStar(ctx, cx - lensW * 0.18, -lensH * 0.08, sr, sr * 0.4, 5);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(-span * 0.18, -lensH * 0.36);
    ctx.lineTo(span * 0.18, -lensH * 0.36);
    ctx.stroke();
  } else if (glassesId === "pixel-deal") {
    const px = Math.max(4, Math.round(span * 0.095));
    const drawPx = (gx, gy, w, h, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(gx * px, gy * px, w * px, h * px);
    };
    // Top bar
    drawPx(-12, -3, 24, 1, "#09090b");
    // Left & right pixel lenses
    drawPx(-10, -2, 8, 4, "#09090b");
    drawPx(-9, 2, 6, 1, "#09090b");
    drawPx(2, -2, 8, 4, "#09090b");
    drawPx(3, 2, 6, 1, "#09090b");
    // Animated sliding white glare pixels
    const shift = Math.floor((t * 4) % 5);
    drawPx(-9 + shift * 0.8, -1, 2, 1, "#ffffff");
    drawPx(-8 + shift * 0.8, 0, 2, 1, "#ffffff");
    drawPx(3 + shift * 0.8, -1, 2, 1, "#ffffff");
    drawPx(4 + shift * 0.8, 0, 2, 1, "#ffffff");
  } else if (glassesId === "prism-round") {
    const hue = (t * 90) % 360;
    ctx.strokeStyle = `hsl(${hue}, 92%, 68%)`;
    ctx.lineWidth = Math.max(3.5, span * 0.055);
    ctx.shadowColor = `hsl(${hue}, 95%, 65%)`;
    ctx.shadowBlur = 14;
    const r = lensW * 0.48;
    for (const s of [-1, 1]) {
      const cx = s * span * 0.54;
      ctx.fillStyle = `hsla(${(hue + s * 45 + 360) % 360}, 85%, 65%, 0.28)`;
      ctx.beginPath();
      ctx.arc(cx, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, -r * 0.08, span * 0.14, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  }

  ctx.restore();
}

// ======================= LAYER 6: FUNNY ACCESSORIES (MULTI-SELECT!) =======================
function drawAccessoryItem(ctx, face, accId, t) {
  const m = getFaceMetrics(face, ctx.canvas.width, ctx.canvas.height);
  const rx = m.rx;
  const ry = m.ry;

  ctx.save();
  ctx.translate(m.cx, m.cy);
  ctx.rotate(m.roll);

  if (accId === "propeller-cap") {
    // Colorful cap dome
    ctx.beginPath();
    ctx.arc(0, -ry * 0.82, rx * 0.96, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fillStyle = "#ef4444";
    ctx.fill();
    // Blue & yellow center slices
    ctx.beginPath();
    ctx.moveTo(0, -ry * 0.82);
    ctx.arc(0, -ry * 0.82, rx * 0.96, Math.PI * 1.25, Math.PI * 1.75);
    ctx.closePath();
    ctx.fillStyle = "#3b82f6";
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -ry * 0.82);
    ctx.arc(0, -ry * 0.82, rx * 0.96, Math.PI * 1.42, Math.PI * 1.58);
    ctx.closePath();
    ctx.fillStyle = "#facc15";
    ctx.fill();
    // Brim
    ctx.fillStyle = "#16a34a";
    ctx.beginPath();
    ctx.ellipse(0, -ry * 0.8, rx * 1.12, ry * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    // Spinning propeller!
    const stemTop = -ry * 1.76;
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = Math.max(4, rx * 0.06);
    ctx.beginPath();
    ctx.moveTo(0, -ry * 1.56);
    ctx.lineTo(0, stemTop);
    ctx.stroke();
    const bladeLen = rx * 0.72 * Math.cos(t * 18);
    ctx.fillStyle = "#facc15";
    ctx.beginPath();
    ctx.ellipse(bladeLen * 0.5, stemTop, Math.abs(bladeLen * 0.55) + 4, ry * 0.08, 0, 0, Math.PI * 2);
    ctx.ellipse(-bladeLen * 0.5, stemTop, Math.abs(bladeLen * 0.55) + 4, ry * 0.08, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ef4444";
    ctx.beginPath();
    ctx.arc(0, stemTop, rx * 0.11, 0, Math.PI * 2);
    ctx.fill();
  } else if (accId === "halo-glow") {
    const floatY = -ry * 1.55 + Math.sin(t * 3.4) * (ry * 0.07);
    ctx.save();
    ctx.shadowColor = "#fde047";
    ctx.shadowBlur = 22;
    ctx.strokeStyle = "#fef08a";
    ctx.lineWidth = Math.max(7, rx * 0.12);
    ctx.beginPath();
    ctx.ellipse(0, floatY, rx * 0.86, ry * 0.22, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Sparkles
    ctx.fillStyle = "#ffffff";
    for (let i = 0; i < 4; i++) {
      const a = t * 1.8 + i * 1.57;
      const sx = Math.cos(a) * rx * 0.96;
      const sy = floatY + Math.sin(a) * ry * 0.28;
      drawStar(ctx, sx, sy, rx * 0.1, rx * 0.04, 4);
      ctx.fill();
    }
    ctx.restore();
  } else if (accId === "gold-crown") {
    const yBase = -ry * 0.94;
    const cg = ctx.createLinearGradient(-rx, yBase - ry * 0.7, rx, yBase);
    cg.addColorStop(0, "#fef08a");
    cg.addColorStop(0.5, "#f59e0b");
    cg.addColorStop(1, "#b45309");
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.84, yBase);
    ctx.lineTo(-rx * 0.94, yBase - ry * 0.66);
    ctx.lineTo(-rx * 0.42, yBase - ry * 0.34);
    ctx.lineTo(0, yBase - ry * 0.82);
    ctx.lineTo(rx * 0.42, yBase - ry * 0.34);
    ctx.lineTo(rx * 0.94, yBase - ry * 0.66);
    ctx.lineTo(rx * 0.84, yBase);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#fef9c3";
    ctx.lineWidth = Math.max(2, rx * 0.03);
    ctx.stroke();
    // Jewels with twinkling star glint
    ctx.fillStyle = "#ef4444";
    ctx.beginPath();
    ctx.arc(0, yBase - ry * 0.24, rx * 0.11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.arc(-rx * 0.48, yBase - ry * 0.2, rx * 0.08, 0, Math.PI * 2);
    ctx.arc(rx * 0.48, yBase - ry * 0.2, rx * 0.08, 0, Math.PI * 2);
    ctx.fill();
    const glint = 0.5 + 0.5 * Math.sin(t * 6.2);
    ctx.fillStyle = `rgba(255,255,255,${glint.toFixed(2)})`;
    drawStar(ctx, 0, yBase - ry * 0.82, rx * (0.1 + glint * 0.06), rx * 0.04, 4);
    ctx.fill();
  } else if (accId === "party-cone") {
    const yBase = -ry * 0.86;
    ctx.save();
    ctx.rotate(0.14);
    const pg = ctx.createLinearGradient(-rx * 0.5, yBase - ry * 1.1, rx * 0.5, yBase);
    pg.addColorStop(0, "#ec4899");
    pg.addColorStop(0.5, "#8b5cf6");
    pg.addColorStop(1, "#06b6d4");
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.56, yBase);
    ctx.lineTo(0, yBase - ry * 1.18);
    ctx.lineTo(rx * 0.56, yBase);
    ctx.closePath();
    ctx.fill();
    // Pom-pom
    ctx.fillStyle = "#fde047";
    ctx.beginPath();
    ctx.arc(0, yBase - ry * 1.22, rx * 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Floating confetti specks
    const colors = ["#f43f5e", "#facc15", "#38bdf8", "#4ade80", "#c084fc"];
    for (let i = 0; i < 8; i++) {
      const cx = Math.sin(i * 1.9 + t * 1.3) * rx * 1.35;
      const cy = -ry * 1.65 + (((t * 0.55 + i * 0.19) % 1) * ry * 1.25);
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(cx, cy, 6, 6);
    }
  } else if (accId === "mustache") {
    const my = ry * 0.34;
    const wiggle = Math.sin(t * 4.6) * 0.05;
    ctx.save();
    ctx.translate(0, my);
    ctx.rotate(wiggle);
    ctx.fillStyle = "#231914";
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, -ry * 0.06);
      ctx.bezierCurveTo(s * rx * 0.26, -ry * 0.18, s * rx * 0.62, ry * 0.18, s * rx * 0.78, -ry * 0.08);
      ctx.bezierCurveTo(s * rx * 0.72, ry * 0.28, s * rx * 0.24, ry * 0.18, 0, ry * 0.06);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  } else if (accId === "headphones") {
    // Top headband
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = Math.max(10, rx * 0.16);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(0, -ry * 0.12, rx * 1.18, Math.PI * 1.06, Math.PI * 1.94);
    ctx.stroke();
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = Math.max(3, rx * 0.045);
    ctx.beginPath();
    ctx.arc(0, -ry * 0.12, rx * 1.18, Math.PI * 1.2, Math.PI * 1.8);
    ctx.stroke();
    // Ear cups with pulsing LED rings
    const ledAlpha = 0.55 + 0.45 * Math.sin(t * 5);
    for (const s of [-1, 1]) {
      ctx.fillStyle = "#0f172a";
      drawRoundedRect(ctx, s * rx * 1.04 - rx * 0.2, -ry * 0.32, rx * 0.4, ry * 0.66, rx * 0.18);
      ctx.fill();
      ctx.strokeStyle = `rgba(56, 189, 248, ${ledAlpha.toFixed(2)})`;
      ctx.lineWidth = Math.max(3, rx * 0.045);
      ctx.stroke();
    }
  } else if (accId === "devil-horns") {
    const ember = 8 + Math.sin(t * 5) * 6;
    ctx.save();
    ctx.shadowColor = "#ff2d55";
    ctx.shadowBlur = ember;
    for (const s of [-1, 1]) {
      const hg = ctx.createLinearGradient(0, -ry * 1.5, 0, -ry * 0.7);
      hg.addColorStop(0, "#ff2d55");
      hg.addColorStop(1, "#7f1d1d");
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.moveTo(s * rx * 0.38, -ry * 0.84);
      ctx.quadraticCurveTo(s * rx * 0.96, -ry * 1.12, s * rx * 0.84, -ry * 1.62);
      ctx.quadraticCurveTo(s * rx * 0.56, -ry * 1.24, s * rx * 0.72, -ry * 0.78);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  } else if (accId === "star-orbit") {
    for (let i = 0; i < 4; i++) {
      const angle = t * 2.2 + (i * Math.PI) / 2;
      const sx = Math.cos(angle) * rx * 1.22;
      const sy = -ry * 1.18 + Math.sin(angle) * ry * 0.26;
      const scale = 0.75 + 0.35 * (Math.sin(angle) * 0.5 + 0.5);
      ctx.save();
      ctx.shadowColor = "#fbbf24";
      ctx.shadowBlur = 14;
      ctx.fillStyle = i % 2 === 0 ? "#fde047" : "#67e8f9";
      drawStar(ctx, sx, sy, rx * 0.17 * scale, rx * 0.075 * scale, 5);
      ctx.fill();
      ctx.restore();
    }
  }

  ctx.restore();
}

// ======================= REAL-TIME WEBRTC STUDIO CONTROLLER =======================
export class CallFaceStudioEngine {
  constructor() {
    this.state = defaultStudioState();
    this.tracker = new OpenSourceFaceTracker();
    this.beauty = new PortraitBeautyRenderer();

    this.outCanvas = document.createElement("canvas");
    this.outCanvas.width = CANVAS_W;
    this.outCanvas.height = CANVAS_H;
    this.outCtx = this.outCanvas.getContext("2d");

    this.fgCanvas = document.createElement("canvas");
    this.fgCanvas.width = CANVAS_W;
    this.fgCanvas.height = CANVAS_H;

    this.maskCanvas = document.createElement("canvas");
    this.maskCanvas.width = CANVAS_W;
    this.maskCanvas.height = CANVAS_H;

    this.sourceVideo = document.createElement("video");
    this.sourceVideo.muted = true;
    this.sourceVideo.playsInline = true;
    this.sourceVideo.autoplay = true;

    this.rawStream = null;
    this.outputStream = null;
    this.rafId = 0;
    this.lastFrameTs = 0;
    this.running = false;
    this.mirror = true;

    // Optional mic analyser for voice-reactive cartoon/avatar mouth animation
    this.audioCtx = null;
    this.analyser = null;
    this.audioData = null;
    this.talkLevel = 0;
  }

  getState() {
    return this.state;
  }

  isActive() {
    return countActiveStudioEffects(this.state) > 0;
  }

  activeCount() {
    return countActiveStudioEffects(this.state);
  }

  updateState(patch) {
    if (!patch || typeof patch !== "object") return this.state;
    if (patch.retouch) {
      this.state.retouch = { ...this.state.retouch, ...patch.retouch };
    }
    if (patch.customAvatar) {
      this.state.customAvatar = { ...this.state.customAvatar, ...patch.customAvatar };
      saveCustomAvatar(this.state.customAvatar);
    }
    for (const key of ["backdrop", "cartoonId", "useCustomAvatar", "hairId", "hairColor", "glassesId", "accessories"]) {
      if (key in patch) this.state[key] = patch[key];
    }
    // Selecting a cartoon mascot turns off custom avatar mode (and vice versa)
    if (patch.cartoonId && patch.cartoonId !== "none") {
      this.state.useCustomAvatar = false;
    }
    if (patch.useCustomAvatar === true) {
      this.state.cartoonId = "none";
    }
    this.syncLoop();
    return this.state;
  }

  toggleAccessory(accId) {
    const set = new Set(this.state.accessories || []);
    if (set.has(accId)) set.delete(accId);
    else set.add(accId);
    this.state.accessories = Array.from(set);
    this.syncLoop();
    return this.state;
  }

  randomizeAvatar() {
    const pick = arr => arr[Math.floor(Math.random() * arr.length)];
    const next = {
      skinTone: pick(AVATAR_OPTIONS.skinTones).id,
      faceShape: pick(AVATAR_OPTIONS.faceShapes).id,
      hairStyle: pick(AVATAR_OPTIONS.hairStyles).id,
      hairColor: pick(HAIR_COLORS).id,
      eyeStyle: pick(AVATAR_OPTIONS.eyeStyles).id,
      eyeColor: pick(AVATAR_OPTIONS.eyeColors).id,
      mood: pick(AVATAR_OPTIONS.moods).id,
      blush: pick(AVATAR_OPTIONS.blushes).id,
      outfitColor: pick(AVATAR_OPTIONS.outfitColors),
    };
    return this.updateState({ customAvatar: next, useCustomAvatar: true });
  }

  resetAll() {
    const savedAvatar = this.state.customAvatar;
    this.state = defaultStudioState();
    this.state.customAvatar = savedAvatar;
    this.syncLoop();
    return this.state;
  }

  attachSource(rawStream, { mirror = true } = {}) {
    this.mirror = !!mirror;
    if (this.rawStream === rawStream) {
      this.syncLoop();
      return this.getOutputStream();
    }
    this.rawStream = rawStream || null;
    this.teardownAudioAnalyser();
    if (rawStream && rawStream.getVideoTracks().some(t => t.readyState === "live")) {
      const videoOnly = new MediaStream(rawStream.getVideoTracks());
      this.sourceVideo.srcObject = videoOnly;
      this.sourceVideo.play().catch(() => {});
      this.setupAudioAnalyser(rawStream);
    } else {
      this.sourceVideo.srcObject = null;
    }
    this.syncLoop();
    return this.getOutputStream();
  }

  setupAudioAnalyser(stream) {
    try {
      const audioTracks = stream?.getAudioTracks?.().filter(t => t.readyState === "live") || [];
      if (!audioTracks.length) return;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.audioCtx = new AudioCtx();
      const src = this.audioCtx.createMediaStreamSource(new MediaStream(audioTracks));
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 256;
      src.connect(this.analyser);
      this.audioData = new Uint8Array(this.analyser.frequencyBinCount);
    } catch {
      this.analyser = null;
    }
  }

  teardownAudioAnalyser() {
    try { this.audioCtx?.close?.(); } catch {}
    this.audioCtx = null;
    this.analyser = null;
    this.audioData = null;
    this.talkLevel = 0;
  }

  readTalkLevel() {
    if (!this.analyser || !this.audioData) return 0;
    try {
      this.analyser.getByteFrequencyData(this.audioData);
      let sum = 0;
      const len = Math.min(32, this.audioData.length);
      for (let i = 1; i < len; i++) sum += this.audioData[i];
      const avg = sum / Math.max(1, len - 1);
      const target = clamp((avg - 18) / 72, 0, 1);
      this.talkLevel = this.talkLevel * 0.62 + target * 0.38;
      return this.talkLevel;
    } catch {
      return 0;
    }
  }

  getOutputStream() {
    if (!this.isActive() || !this.rawStream) return null;
    if (!this.outputStream && typeof this.outCanvas.captureStream === "function") {
      this.outputStream = this.outCanvas.captureStream(STUDIO_FPS);
    }
    return this.outputStream;
  }

  syncLoop() {
    const shouldRun = this.isActive() && Boolean(this.rawStream?.getVideoTracks().some(t => t.readyState === "live"));
    if (shouldRun && !this.running) {
      this.running = true;
      this.lastFrameTs = 0;
      this.loop(performance.now());
    } else if (!shouldRun && this.running) {
      this.running = false;
      if (this.rafId) cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  loop(now) {
    if (!this.running) return;
    this.rafId = requestAnimationFrame(ts => this.loop(ts));
    if (now - this.lastFrameTs < (1000 / STUDIO_FPS) - 2) return;
    this.lastFrameTs = now;
    this.renderOnce(now * 0.001);
  }

  renderOnce(tSec) {
    const vid = this.sourceVideo;
    if (!vid || vid.readyState < 2 || !vid.videoWidth || !vid.videoHeight) return;

    const st = this.state;
    const { face, autoFix } = this.tracker.updateLive(vid, {
      mirror: this.mirror,
      computeAutoFix: !!st.retouch?.autoFix,
    });

    // Step 1 + 2: Render beauty/portrait filters onto fgCanvas
    this.beauty.renderFrame(this.fgCanvas, vid, {
      mirror: this.mirror,
      state: st.retouch,
      autoFix,
      face,
    });

    // Step 3: Backdrop blur / virtual studio backdrop composite into outCanvas
    this.outCtx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    renderBackdropComposite(this.outCtx, this.fgCanvas, this.maskCanvas, st.backdrop, face, tSec);

    // Step 4: Cartoon Mascot OR Custom Avatar
    const talkAmt = (st.useCustomAvatar || (st.cartoonId && st.cartoonId !== "none")) ? this.readTalkLevel() : 0;
    const hasHairOverride = Boolean(st.hairId && st.hairId !== "none");
    if (st.useCustomAvatar) {
      drawCustomAvatarLayer(this.outCtx, face, st.customAvatar, tSec, talkAmt, hasHairOverride);
    } else if (st.cartoonId && st.cartoonId !== "none") {
      drawCartoonMascotLayer(this.outCtx, face, st.cartoonId, tSec, talkAmt);
    }

    // Step 5: Hairstyle layer (stacks over camera, cartoon, or custom avatar!)
    if (st.hairId && st.hairId !== "none") {
      drawHairstyleLayer(this.outCtx, face, st.hairId, st.hairColor, tSec);
    }

    // Step 6: Animated Glasses (stacks simultaneously!)
    if (st.glassesId && st.glassesId !== "none") {
      drawAnimatedGlassesLayer(this.outCtx, face, st.glassesId, tSec);
    }

    // Step 7: Funny Accessories (multi-select simultaneous stack!)
    if (Array.isArray(st.accessories) && st.accessories.length) {
      for (const accId of st.accessories) {
        drawAccessoryItem(this.outCtx, face, accId, tSec);
      }
    }
  }

  stop() {
    this.running = false;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.rafId = 0;
    this.teardownAudioAnalyser();
    this.sourceVideo.srcObject = null;
    this.rawStream = null;
    if (this.outputStream) {
      this.outputStream.getTracks().forEach(t => { try { t.stop(); } catch {} });
      this.outputStream = null;
    }
    this.tracker.reset();
  }
}
