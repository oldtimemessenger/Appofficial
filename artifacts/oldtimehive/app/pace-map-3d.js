// New Heights — Immersive Full-Screen 3D Map & Client-Side Cinematic Flyover Engine.
// 100% FREE stack: MapLibre GL JS + OpenFreeMap (OpenStreetMap / OpenMapTiles).
// Static worker served from /maplibre-gl-worker.mjs so Vite dev & prod NEVER fail.
// Features: 3D Buildings hidden by default with instant toggle, Daylight / Sunset /
// Midnight / Terrain modes, Hide Street Names privacy, dual live runner trails,
// avatar live beacons, cinematic 3D flyovers, and Fit-Both camera framing.

import { haversineMiles } from "./pace-store.js";

const FREE_STYLE_URLS = [
  "https://tiles.openfreemap.org/styles/bright",
  "https://tiles.openfreemap.org/styles/liberty",
];

const MAP_MODES = {
  daylight: {
    label: "Daylight",
    desc: "Bright sunlit map view",
    background: "#e4ead6",
    land: "#edf1e4",
    park: "#7ae382",
    forest: "#5fd16b",
    water: "#54c2ff",
    waterLine: "#31abf4",
    road: "#ffffff",
    roadEdge: "#bcc9d8",
    majorRoad: "#fff7dd",
    motorway: "#ffb020",
    motorwayCasing: "#c9790a",
    label: "#15202e",
    labelHalo: "#ffffff",
    boundary: "#8b7be8",
    buildingBase: "#e8dfd1",
    buildingMid: "#d3dee9",
    buildingTall: "#9bc1e6",
    buildingPeak: "#f2bd84",
    routeCasing: "#1e120a",
    routeGlow: "#fc4c02",
    light: { anchor: "viewport", color: "#fff6e6", intensity: 0.48, position: [1.35, 195, 38] },
  },
  sunset: {
    label: "Sunset",
    desc: "Warm golden-hour skyline",
    background: "#1c1218",
    land: "#261820",
    park: "#26433a",
    forest: "#1e3730",
    water: "#163e59",
    waterLine: "#236b96",
    road: "#47303c",
    roadEdge: "#180f14",
    majorRoad: "#6e4652",
    motorway: "#ff7a29",
    motorwayCasing: "#54220a",
    label: "#fff3ea",
    labelHalo: "#1a1015",
    boundary: "#8a5a68",
    buildingBase: "#3a2430",
    buildingMid: "#5b3844",
    buildingTall: "#8f514f",
    buildingPeak: "#ffb06e",
    routeCasing: "#1a0b05",
    routeGlow: "#ff6b1a",
    light: { anchor: "viewport", color: "#ffae80", intensity: 0.62, position: [1.5, 250, 26] },
  },
  night: {
    label: "Midnight",
    desc: "High-contrast dark map",
    background: "#0c1017",
    land: "#121722",
    park: "#122c24",
    forest: "#0e241d",
    water: "#081c30",
    waterLine: "#16486e",
    road: "#243044",
    roadEdge: "#0b0f17",
    majorRoad: "#384863",
    motorway: "#fc6e26",
    motorwayCasing: "#4a1c08",
    label: "#e6edf5",
    labelHalo: "#0a0e16",
    boundary: "#43536e",
    buildingBase: "#1b2434",
    buildingMid: "#293852",
    buildingTall: "#3f5780",
    buildingPeak: "#7d98c9",
    routeCasing: "#140904",
    routeGlow: "#fc4c02",
    light: { anchor: "viewport", color: "#c8dcff", intensity: 0.56, position: [1.4, 210, 34] },
  },
  terrain: {
    label: "Terrain",
    desc: "Elevation contours & trails",
    background: "#d7decb",
    land: "#dfe5d2",
    park: "#9bd492",
    forest: "#79b977",
    water: "#6ab8db",
    waterLine: "#479cc4",
    road: "#f7f5ee",
    roadEdge: "#b8bfac",
    majorRoad: "#efe4c2",
    motorway: "#e59a38",
    motorwayCasing: "#a36718",
    label: "#233024",
    labelHalo: "#f5f7ef",
    boundary: "#7b8c74",
    buildingBase: "#d5ccb8",
    buildingMid: "#c2b9a5",
    buildingTall: "#9fb0a4",
    buildingPeak: "#7d9689",
    routeCasing: "#1f1208",
    routeGlow: "#fc4c02",
    light: { anchor: "viewport", color: "#fff8e8", intensity: 0.54, position: [1.5, 225, 32] },
  },
};

export const PACE_MAP_THEMES = Object.entries(MAP_MODES).map(([id, m]) => ({
  id,
  label: m.label,
  desc: m.desc,
}));

let mapLibreRuntimePromise = null;
let cachedBaseStylePromise = null;

async function loadMapLibreRuntime() {
  if (!mapLibreRuntimePromise) {
    mapLibreRuntimePromise = Promise.all([
      import("maplibre-gl"),
      import("maplibre-gl/dist/maplibre-gl.css"),
    ])
      .then(([module]) => {
        const ml = module.default || module;
        const workerUrl = new URL("/maplibre-gl-worker.mjs", window.location.origin).href;
        if (typeof ml.setWorkerUrl === "function") {
          ml.setWorkerUrl(workerUrl);
        }
        return ml;
      })
      .catch((err) => {
        mapLibreRuntimePromise = null;
        throw err;
      });
  }
  return mapLibreRuntimePromise;
}

async function fetchFreeBaseStyle() {
  if (cachedBaseStylePromise) return cachedBaseStylePromise;
  cachedBaseStylePromise = (async () => {
    let lastError = null;
    for (const url of FREE_STYLE_URLS) {
      try {
        const res = await fetch(url, { credentials: "omit", cache: "default" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        if (json && json.version === 8 && json.sources && Array.isArray(json.layers)) {
          return json;
        }
      } catch (err) {
        lastError = err;
      }
    }
    cachedBaseStylePromise = null;
    throw lastError || new Error("Unable to load map styles.");
  })();
  return cachedBaseStylePromise;
}

function findVectorSourceName(style) {
  for (const [name, src] of Object.entries(style.sources || {})) {
    if (src?.type === "vector") return name;
  }
  return "openmaptiles";
}

function isStreetOrPlaceSymbol(layer) {
  if (layer.type !== "symbol") return false;
  const sl = String(layer["source-layer"] || "").toLowerCase();
  const id = String(layer.id || "").toLowerCase();
  return (
    sl.includes("transportation_name") ||
    sl.includes("poi") ||
    sl.includes("housenumber") ||
    sl.includes("place") ||
    id.includes("road") ||
    id.includes("street") ||
    id.includes("label") ||
    id.includes("poi") ||
    id.includes("place")
  );
}

function isBuildingLayer(layer) {
  const sl = String(layer["source-layer"] || "").toLowerCase();
  const id = String(layer.id || "").toLowerCase();
  return (
    id === "nh-3d-buildings" ||
    sl === "building" ||
    id.includes("building")
  );
}

function buildNewHeights3DStyle(
  baseStyle,
  modeId = "daylight",
  { hideStreetNames = false, showBuildings = false } = {}
) {
  const palette = MAP_MODES[modeId] || MAP_MODES.daylight;
  const style = JSON.parse(JSON.stringify(baseStyle));
  const vectorSource = findVectorSourceName(style);

  const rasterSources = new Set(
    Object.entries(style.sources || {})
      .filter(([, src]) => ["raster", "raster-dem", "image", "video"].includes(src?.type))
      .map(([id]) => id)
  );
  for (const id of rasterSources) delete style.sources[id];

  style.layers = (style.layers || []).filter((layer) => {
    if (layer.type === "raster" || layer.type === "hillshade" || rasterSources.has(layer.source)) {
      return false;
    }
    if (layer.type === "fill-extrusion" && String(layer["source-layer"] || "").includes("building")) {
      return false;
    }
    return true;
  });

  for (const layer of style.layers) {
    const id = String(layer.id || "").toLowerCase();
    const sl = String(layer["source-layer"] || "").toLowerCase();
    layer.paint ||= {};
    layer.layout ||= {};

    if (layer.type === "background") {
      layer.paint["background-color"] = palette.background;
    } else if (layer.type === "fill") {
      if (sl === "water" || id.includes("water")) {
        layer.paint["fill-color"] = palette.water;
      } else if (sl === "park" || /wood|forest|mountain/.test(id)) {
        layer.paint["fill-color"] = palette.forest;
        layer.paint["fill-opacity"] = modeId === "terrain" ? 0.92 : 0.88;
      } else if (/park|grass|green|pitch|garden|golf|meadow/.test(id)) {
        layer.paint["fill-color"] = palette.park;
        layer.paint["fill-opacity"] = 0.88;
      } else if (sl === "building" || id.includes("building")) {
        layer.paint["fill-color"] = palette.buildingBase;
        layer.paint["fill-opacity"] = 0.9;
        // Buildings hidden by default unless user toggles them ON
        layer.layout.visibility = showBuildings ? "visible" : "none";
      } else if (sl === "landuse" || sl === "landcover") {
        layer.paint["fill-color"] = palette.land;
      } else if (sl === "transportation") {
        layer.paint["fill-color"] = palette.roadEdge;
      }
    } else if (layer.type === "line") {
      if (sl === "waterway" || id.includes("waterway")) {
        layer.paint["line-color"] = palette.waterLine;
      } else if (sl === "transportation") {
        const isCasing = id.includes("casing");
        const isMotorway = /motorway|trunk/.test(id);
        const isPrimary = /primary|secondary/.test(id);
        if (isMotorway) {
          layer.paint["line-color"] = isCasing ? palette.motorwayCasing : palette.motorway;
        } else if (isPrimary) {
          layer.paint["line-color"] = isCasing ? palette.roadEdge : palette.majorRoad;
        } else {
          layer.paint["line-color"] = isCasing ? palette.roadEdge : palette.road;
        }
      } else if (sl === "boundary") {
        layer.paint["line-color"] = palette.boundary;
        layer.paint["line-opacity"] = modeId === "terrain" ? 0.65 : 0.45;
      } else if (sl === "building" || id.includes("building")) {
        layer.layout.visibility = showBuildings ? "visible" : "none";
      }
    } else if (layer.type === "symbol") {
      if (layer.layout["text-field"]) {
        layer.paint["text-color"] = palette.label;
        layer.paint["text-halo-color"] = palette.labelHalo;
        layer.paint["text-halo-width"] = 1.5;
      }
      if (hideStreetNames && isStreetOrPlaceSymbol(layer)) {
        layer.layout.visibility = "none";
      }
    }
  }

  // Real 3D extruded buildings (HIDDEN by default; instant 1-tap toggle to show!)
  const buildingFill = style.layers.find((l) => l.type === "fill" && l["source-layer"] === "building");
  const buildingSource = buildingFill?.source || vectorSource;
  const firstLabelIdx = style.layers.findIndex(
    (l) => l.type === "symbol" && l.layout && l.layout["text-field"]
  );

  const heightExpr = [
    "coalesce",
    ["to-number", ["get", "render_height"]],
    ["to-number", ["get", "height"]],
    14,
  ];
  const baseExpr = [
    "coalesce",
    ["to-number", ["get", "render_min_height"]],
    ["to-number", ["get", "min_height"]],
    0,
  ];

  const extrusionLayer = {
    id: "nh-3d-buildings",
    source: buildingSource,
    "source-layer": "building",
    type: "fill-extrusion",
    minzoom: 12.8,
    filter: ["!=", ["get", "hide_3d"], true],
    layout: {
      visibility: showBuildings ? "visible" : "none",
    },
    paint: {
      "fill-extrusion-color": [
        "interpolate",
        ["linear"],
        heightExpr,
        0, palette.buildingBase,
        22, palette.buildingMid,
        68, palette.buildingTall,
        150, palette.buildingPeak,
      ],
      "fill-extrusion-height": [
        "interpolate",
        ["linear"],
        ["zoom"],
        12.8, 0,
        14.1, ["*", heightExpr, modeId === "terrain" ? 0.95 : 1.18],
      ],
      "fill-extrusion-base": [
        "interpolate",
        ["linear"],
        ["zoom"],
        12.8, 0,
        14.1, baseExpr,
      ],
      "fill-extrusion-opacity": modeId === "terrain" ? 0.88 : 0.94,
      "fill-extrusion-vertical-gradient": true,
    },
  };

  if (firstLabelIdx >= 0) style.layers.splice(firstLabelIdx, 0, extrusionLayer);
  else style.layers.push(extrusionLayer);

  if (modeId === "terrain") {
    style.sources["nh-terrain-dem"] = {
      type: "raster-dem",
      tiles: ["https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"],
      encoding: "terrarium",
      tileSize: 256,
      maxzoom: 14,
    };
    const waterIdx = style.layers.findIndex((l) => l["source-layer"] === "water");
    const hillshadeLayer = {
      id: "nh-terrain-hillshade",
      type: "hillshade",
      source: "nh-terrain-dem",
      paint: {
        "hillshade-exaggeration": 0.48,
        "hillshade-shadow-color": "#3d4d3a",
        "hillshade-highlight-color": "#fffdf5",
        "hillshade-accent-color": "#6a8066",
      },
    };
    if (waterIdx > 0) style.layers.splice(waterIdx, 0, hillshadeLayer);
    else style.layers.splice(1, 0, hillshadeLayer);
    style.terrain = { source: "nh-terrain-dem", exaggeration: 1.35 };
  }

  style.light = palette.light;
  delete style.sky;
  return style;
}

function emptyFeatureCollection() {
  return { type: "FeatureCollection", features: [] };
}

function routeGeoJson(coords) {
  if (!Array.isArray(coords) || coords.length < 2) return emptyFeatureCollection();
  return {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        geometry: {
          type: "LineString",
          coordinates: coords.map((pt) => [pt[0], pt[1]]),
        },
        properties: {},
      },
    ],
  };
}

function multiRoutesGeoJson(participants = []) {
  const features = [];
  for (const p of participants) {
    if (Array.isArray(p.trail) && p.trail.length >= 2) {
      features.push({
        type: "Feature",
        geometry: {
          type: "LineString",
          coordinates: p.trail.map((pt) => [pt[0], pt[1]]),
        },
        properties: { color: p.color || "#a855f7" },
      });
    }
  }
  return { type: "FeatureCollection", features };
}

function pointGeoJson(coord) {
  if (!coord) return emptyFeatureCollection();
  return {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        geometry: { type: "Point", coordinates: [coord[0], coord[1]] },
        properties: {},
      },
    ],
  };
}

function computeBearing(from, to) {
  const toRad = (d) => (d * Math.PI) / 180;
  const toDeg = (r) => (r * 180) / Math.PI;
  const lat1 = toRad(from[1]);
  const lat2 = toRad(to[1]);
  const dLng = toRad(to[0] - from[0]);
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

function shortestAngleLerp(a, b, t) {
  const diff = ((b - a + 540) % 360) - 180;
  return (a + diff * t + 360) % 360;
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function computeBounds(coords) {
  let minLng = Infinity, maxLng = -Infinity, minLat = Infinity, maxLat = -Infinity;
  for (const pt of coords) {
    if (pt[0] < minLng) minLng = pt[0];
    if (pt[0] > maxLng) maxLng = pt[0];
    if (pt[1] < minLat) minLat = pt[1];
    if (pt[1] > maxLat) maxLat = pt[1];
  }
  return {
    sw: [minLng, minLat],
    ne: [maxLng, maxLat],
    center: [(minLng + maxLng) / 2, (minLat + maxLat) / 2],
  };
}

function sampleRouteAlong(coords, progress) {
  if (!coords.length) return null;
  if (coords.length === 1) return { point: coords[0], trail: [coords[0]], index: 0, distMi: 0, bearing: 0 };

  const cumDist = [0];
  for (let i = 1; i < coords.length; i++) {
    cumDist.push(cumDist[i - 1] + haversineMiles(coords[i - 1][0], coords[i - 1][1], coords[i][0], coords[i][1]));
  }
  const totalDist = cumDist[cumDist.length - 1] || 0.0001;
  const target = Math.max(0, Math.min(1, progress)) * totalDist;

  let idx = 1;
  while (idx < cumDist.length - 1 && cumDist[idx] < target) idx++;
  const segStart = cumDist[idx - 1];
  const segLen = Math.max(0.000001, cumDist[idx] - segStart);
  const segT = Math.max(0, Math.min(1, (target - segStart) / segLen));

  const a = coords[idx - 1];
  const b = coords[idx];
  const point = [
    a[0] + (b[0] - a[0]) * segT,
    a[1] + (b[1] - a[1]) * segT,
    (a[2] || 4) + ((b[2] || 4) - (a[2] || 4)) * segT,
  ];
  const trail = coords.slice(0, idx).concat([point]);
  const lookIdx = Math.min(coords.length - 1, idx + 2);
  const bearing = computeBearing(point, coords[lookIdx]);

  return { point, trail, index: idx, distMi: target, totalDistMi: totalDist, bearing };
}

function createJetFireElement({ color = "#fc4c02", coreColor = "#fff2cc", label = "" } = {}) {
  const wrap = document.createElement("div");
  wrap.className = "nh-jet-marker";
  wrap.style.setProperty("--jet-color", color);
  wrap.style.setProperty("--jet-core", coreColor);
  wrap.innerHTML = `
    <div class="nh-jet-rotator">
      <span class="nh-jet-aura" aria-hidden="true"></span>
      <span class="nh-jet-plume-outer" aria-hidden="true"></span>
      <span class="nh-jet-plume-inner" aria-hidden="true"></span>
      <span class="nh-jet-nose" aria-hidden="true"></span>
    </div>
    ${label ? `<span class="nh-jet-tag">${label}</span>` : ""}
  `;
  return wrap;
}

function escapeAttr(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function createPartnerBeaconElement({ name = "Runner", avatar = "", color = "#0ea5e9", sublabel = "" } = {}) {
  const wrap = document.createElement("div");
  wrap.className = "nh-partner-marker";
  wrap.style.setProperty("--partner-color", color);
  const initial = String(name || "R").trim().slice(0, 1).toUpperCase();
  const hasPhoto = avatar && !avatar.startsWith("oldtime-media:");
  wrap.innerHTML = `
    <span class="nh-partner-pulse" aria-hidden="true"></span>
    <span class="nh-partner-disc">
      ${hasPhoto ? `<img src="${escapeAttr(avatar)}" alt="" />` : `<span>${escapeAttr(initial)}</span>`}
    </span>
    <span class="nh-partner-pill">
      <strong class="nh-partner-name">${escapeAttr(String(name).split(" ")[0].slice(0, 12))}</strong>
      ${sublabel ? `<small class="nh-partner-sub">${escapeAttr(sublabel)}</small>` : ""}
    </span>
  `;
  return wrap;
}

function createFallbackCanvasMap(container, { theme = "daylight", accentColor = "#fc4c02" } = {}) {
  const canvas = document.createElement("canvas");
  canvas.className = "ot-pace-fallback-canvas";
  container.innerHTML = "";
  container.appendChild(canvas);

  let currentCoords = [];
  let currentTheme = theme;
  let currentShowBuildings = false;
  let rafId = null;

  const draw = (trail = currentCoords) => {
    const rect = container.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(300, Math.round(rect.width || 360));
    const h = Math.max(240, Math.round(rect.height || 320));
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }
    const ctx = canvas.getContext("2d");
    ctx.save();
    ctx.scale(dpr, dpr);
    const pal = MAP_MODES[currentTheme] || MAP_MODES.night;
    ctx.fillStyle = pal.land;
    ctx.fillRect(0, 0, w, h);

    if (trail.length >= 2) {
      const b = computeBounds(currentCoords.length >= 2 ? currentCoords : trail);
      const pad = 48;
      const spanLng = Math.max(0.002, b.ne[0] - b.sw[0]);
      const spanLat = Math.max(0.002, b.ne[1] - b.sw[1]);
      const proj = (pt) => [
        pad + ((pt[0] - b.sw[0]) / spanLng) * (w - pad * 2),
        h - pad - ((pt[1] - b.sw[1]) / spanLat) * (h - pad * 2),
      ];
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 6;
      ctx.beginPath();
      trail.forEach((pt, i) => {
        const [px, py] = proj(pt);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
    }
    ctx.restore();
  };

  draw();
  return {
    isFallback: true,
    ready: Promise.resolve(),
    setTheme(nextTheme) { currentTheme = nextTheme; draw(); },
    setHideStreetNames() {},
    setShowBuildings(v) { currentShowBuildings = Boolean(v); },
    getShowBuildings() { return currentShowBuildings; },
    setAccent(color) { accentColor = color; draw(); },
    updateLiveRoute(coords) { currentCoords = coords || []; draw(currentCoords); },
    updateGroupMarkers() {},
    fitAllRunners() {},
    recenter() {},
    stopFlyover() { if (rafId) cancelAnimationFrame(rafId); rafId = null; },
    startFlyover(coords, { durationMs = 11500, totalDurationSec = 0, onProgress, onComplete } = {}) {
      this.stopFlyover();
      currentCoords = coords || [];
      const start = performance.now();
      const step = (now) => {
        const t = Math.min(1, (now - start) / durationMs);
        const sampled = sampleRouteAlong(currentCoords, Math.min(1, t / 0.82));
        if (sampled) {
          draw(sampled.trail);
          onProgress?.({ phase: "follow", progress: t, distanceMi: sampled.distMi, elapsedSec: Math.round(Math.min(1, t / 0.82) * totalDurationSec) });
        }
        if (t < 1) rafId = requestAnimationFrame(step);
        else { rafId = null; onComplete?.(); }
      };
      rafId = requestAnimationFrame(step);
    },
    getCanvas() { return canvas; },
    captureSnapshot() { try { return canvas.toDataURL("image/png"); } catch { return null; } },
    resize() { draw(); },
    destroy() { this.stopFlyover(); canvas.remove(); },
  };
}

export function buildScenicLoopAround(center, radiusMiles = 0.65, count = 72) {
  const lng0 = Array.isArray(center) && Number.isFinite(center[0]) ? center[0] : -80.1918;
  const lat0 = Array.isArray(center) && Number.isFinite(center[1]) ? center[1] : 25.7617;
  const latDeg = radiusMiles / 69.0;
  const lngDeg = radiusMiles / (69.0 * Math.max(0.25, Math.cos((lat0 * Math.PI) / 180)));
  const pts = [];
  for (let i = 0; i <= count; i++) {
    const a = (i / count) * Math.PI * 2;
    const wave = 1 + 0.16 * Math.sin(a * 3) + 0.08 * Math.cos(a * 2);
    pts.push([
      Number((lng0 + Math.cos(a) * lngDeg * wave).toFixed(6)),
      Number((lat0 + Math.sin(a) * latDeg * wave).toFixed(6)),
      6 + Math.round(Math.sin(a * 2) * 4),
    ]);
  }
  return pts;
}

export function createPace3DMap(
  container,
  {
    center = [-98.5795, 39.8283],
    zoom = 3.2,
    pitch = 0,
    bearing = 0,
    theme = "daylight",
    accentColor = "#fc4c02",
    hideStreetNames = false,
    showBuildings = false,
    interactive = true,
  } = {}
) {
  let mlRef = null;
  let map = null;
  let currentTheme = MAP_MODES[theme] ? theme : "daylight";
  let currentHideStreets = Boolean(hideStreetNames);
  let currentShowBuildings = Boolean(showBuildings);
  let currentAccent = accentColor;
  let fullCoords = [];
  let activeTrail = [];
  let activeHead = null;
  let activeHeading = 0;
  let activePartners = [];
  let followLiveUser = true;
  let flyoverRaf = null;
  let destroyed = false;
  let fallbackCtrl = null;
  let baseStyleCache = null;

  let jetMarker = null;
  let jetEl = null;
  const groupMarkers = new Map();

  const getRouteLineColor = () => currentAccent || MAP_MODES[currentTheme]?.routeGlow || "#fc4c02";

  const syncJetMarker = (coord, headingDeg) => {
    if (!map || !mlRef || destroyed) return;
    if (!coord) {
      jetMarker?.remove();
      jetMarker = null;
      return;
    }
    if (!jetMarker) {
      jetEl = createJetFireElement({ color: getRouteLineColor() });
      jetMarker = new mlRef.Marker({
        element: jetEl,
        anchor: "center",
        rotationAlignment: "map",
        pitchAlignment: "map",
      })
        .setLngLat([coord[0], coord[1]])
        .addTo(map);
    } else {
      jetMarker.setLngLat([coord[0], coord[1]]);
    }
    if (jetEl) {
      jetEl.style.setProperty("--jet-color", getRouteLineColor());
      const rot = jetEl.querySelector(".nh-jet-rotator");
      if (rot && Number.isFinite(headingDeg)) {
        rot.style.transform = `rotate(${Math.round(headingDeg)}deg)`;
      }
    }
  };

  const installRouteLayers = () => {
    if (!map || destroyed) return;
    const palette = MAP_MODES[currentTheme] || MAP_MODES.night;
    const lineColor = getRouteLineColor();

    if (!map.getSource("nh-route-ghost")) {
      map.addSource("nh-route-ghost", { type: "geojson", data: routeGeoJson(fullCoords) });
    }
    if (!map.getSource("nh-route-active")) {
      map.addSource("nh-route-active", { type: "geojson", lineMetrics: true, data: routeGeoJson(activeTrail) });
    }
    if (!map.getSource("nh-partner-routes")) {
      map.addSource("nh-partner-routes", { type: "geojson", data: multiRoutesGeoJson(activePartners) });
    }
    if (!map.getSource("nh-start-pin")) {
      map.addSource("nh-start-pin", { type: "geojson", data: pointGeoJson(fullCoords[0]) });
    }

    if (!map.getLayer("nh-partner-route-halo")) {
      map.addLayer({
        id: "nh-partner-route-halo",
        type: "line",
        source: "nh-partner-routes",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": ["coalesce", ["get", "color"], "#a855f7"],
          "line-width": 16,
          "line-opacity": 0.28,
          "line-blur": 8,
        },
      });
    }

    if (!map.getLayer("nh-partner-route-line")) {
      map.addLayer({
        id: "nh-partner-route-line",
        type: "line",
        source: "nh-partner-routes",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": ["coalesce", ["get", "color"], "#a855f7"],
          "line-width": 5.5,
          "line-opacity": 0.94,
        },
      });
    }

    if (!map.getLayer("nh-route-ghost-line")) {
      map.addLayer({
        id: "nh-route-ghost-line",
        type: "line",
        source: "nh-route-ghost",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": lineColor,
          "line-width": 4,
          "line-opacity": 0.24,
          "line-dasharray": [1.5, 1.5],
        },
      });
    }

    if (!map.getLayer("nh-route-casing")) {
      map.addLayer({
        id: "nh-route-casing",
        type: "line",
        source: "nh-route-active",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": palette.routeCasing,
          "line-width": 11,
          "line-opacity": currentTheme === "daylight" || currentTheme === "terrain" ? 0.52 : 0.72,
        },
      });
    }

    if (!map.getLayer("nh-route-halo")) {
      map.addLayer({
        id: "nh-route-halo",
        type: "line",
        source: "nh-route-active",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": lineColor,
          "line-width": 18,
          "line-opacity": 0.36,
          "line-blur": 9,
        },
      });
    }

    if (!map.getLayer("nh-route-line")) {
      map.addLayer({
        id: "nh-route-line",
        type: "line",
        source: "nh-route-active",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-width": 6.5,
          "line-gradient": [
            "interpolate",
            ["linear"],
            ["line-progress"],
            0, lineColor,
            0.78, lineColor,
            0.94, "#ffb423",
            1, "#ffffff",
          ],
        },
      });
    }

    if (!map.getLayer("nh-start-dot")) {
      map.addLayer({
        id: "nh-start-dot",
        type: "circle",
        source: "nh-start-pin",
        paint: {
          "circle-radius": 6,
          "circle-color": "#ffffff",
          "circle-stroke-color": lineColor,
          "circle-stroke-width": 3,
        },
      });
    }
  };

  const syncGeoJson = () => {
    if (!map || destroyed) return;
    map.getSource("nh-route-ghost")?.setData(routeGeoJson(fullCoords));
    map.getSource("nh-route-active")?.setData(routeGeoJson(activeTrail));
    map.getSource("nh-partner-routes")?.setData(multiRoutesGeoJson(activePartners));
    map.getSource("nh-start-pin")?.setData(pointGeoJson(fullCoords[0] || activeTrail[0]));
    syncJetMarker(activeHead, activeHeading);
  };

  const applyStreetNameVisibility = () => {
    if (!map || destroyed || !map.isStyleLoaded()) return;
    const layers = map.getStyle()?.layers || [];
    for (const layer of layers) {
      if (isStreetOrPlaceSymbol(layer)) {
        try {
          map.setLayoutProperty(layer.id, "visibility", currentHideStreets ? "none" : "visible");
        } catch {}
      }
    }
  };

  const applyBuildingsVisibility = () => {
    if (!map || destroyed || !map.isStyleLoaded()) return;
    const layers = map.getStyle()?.layers || [];
    const vis = currentShowBuildings ? "visible" : "none";
    for (const layer of layers) {
      if (isBuildingLayer(layer)) {
        try {
          map.setLayoutProperty(layer.id, "visibility", vis);
        } catch {}
      }
    }
  };

  const ready = (async () => {
    try {
      const [ml, base] = await Promise.all([loadMapLibreRuntime(), fetchFreeBaseStyle()]);
      if (destroyed) return;
      mlRef = ml;
      baseStyleCache = base;
      const styled = buildNewHeights3DStyle(base, currentTheme, {
        hideStreetNames: currentHideStreets,
        showBuildings: currentShowBuildings,
      });

      container.innerHTML = "";
      map = new ml.Map({
        container,
        style: styled,
        center,
        zoom,
        pitch,
        bearing,
        interactive,
        attributionControl: false,
        maxPitch: 76,
        canvasContextAttributes: { preserveDrawingBuffer: true, antialias: true },
      });

      map.addControl(new ml.AttributionControl({ compact: true }), "bottom-left");
      map.on("dragstart", () => {
        followLiveUser = false;
      });

      await new Promise((resolve, reject) => {
        const timer = setTimeout(() => resolve(), 12000);
        map.once("load", () => {
          clearTimeout(timer);
          resolve();
        });
        map.on("error", (e) => {
          const msg = String(e?.error?.message || "");
          if (msg.includes("Worker failed") || msg.includes("WebGL")) {
            clearTimeout(timer);
            reject(e.error);
          }
        });
      });

      if (destroyed) {
        map.remove();
        map = null;
        return;
      }

      installRouteLayers();
      syncGeoJson();
      applyStreetNameVisibility();
      applyBuildingsVisibility();
    } catch (err) {
      console.warn("[New Heights] 3D map fallback activated:", err);
      if (!destroyed) {
        fallbackCtrl = createFallbackCanvasMap(container, { theme: currentTheme, accentColor: getRouteLineColor() });
      }
    }
  })();

  const controller = {
    ready,

    async setTheme(nextTheme) {
      if (!MAP_MODES[nextTheme] || nextTheme === currentTheme) return;
      currentTheme = nextTheme;
      if (fallbackCtrl) {
        fallbackCtrl.setTheme(nextTheme);
        return;
      }
      await ready;
      if (!map || !baseStyleCache || destroyed) return;
      const styled = buildNewHeights3DStyle(baseStyleCache, nextTheme, {
        hideStreetNames: currentHideStreets,
        showBuildings: currentShowBuildings,
      });
      map.once("style.load", () => {
        if (destroyed) return;
        installRouteLayers();
        syncGeoJson();
        applyStreetNameVisibility();
        applyBuildingsVisibility();
      });
      map.setStyle(styled);
    },

    async setHideStreetNames(hidden) {
      currentHideStreets = Boolean(hidden);
      if (fallbackCtrl) return;
      await ready;
      applyStreetNameVisibility();
    },

    async setShowBuildings(visible) {
      currentShowBuildings = Boolean(visible);
      if (fallbackCtrl) {
        fallbackCtrl.setShowBuildings(currentShowBuildings);
        return;
      }
      await ready;
      applyBuildingsVisibility();
      // Gently tilt into 3D skyline when turning buildings ON
      if (map && !destroyed && currentShowBuildings && map.getPitch() < 42 && map.getZoom() > 11) {
        map.easeTo({ pitch: 58, duration: 550 });
      }
    },

    getShowBuildings() {
      return currentShowBuildings;
    },

    setAccent(color) {
      currentAccent = color || "#fc4c02";
      const lineColor = getRouteLineColor();
      if (fallbackCtrl) {
        fallbackCtrl.setAccent(lineColor);
        return;
      }
      if (!map || !map.isStyleLoaded()) return;
      ["nh-route-ghost-line", "nh-route-halo"].forEach((id) => {
        if (map.getLayer(id)) map.setPaintProperty(id, "line-color", lineColor);
      });
      if (map.getLayer("nh-route-line")) {
        map.setPaintProperty("nh-route-line", "line-gradient", [
          "interpolate",
          ["linear"],
          ["line-progress"],
          0, lineColor,
          0.78, lineColor,
          0.94, "#ffb423",
          1, "#ffffff",
        ]);
      }
      if (map.getLayer("nh-start-dot")) map.setPaintProperty("nh-start-dot", "circle-stroke-color", lineColor);
      syncJetMarker(activeHead, activeHeading);
    },

    async updateLiveRoute(coords, { autoFollow = true, heading = null, forceFollow = false } = {}) {
      fullCoords = coords || [];
      activeTrail = coords || [];
      activeHead = coords?.length ? coords[coords.length - 1] : null;
      if (Number.isFinite(heading) && heading >= 0) {
        activeHeading = heading;
      } else if (coords?.length >= 2) {
        const prev = coords[coords.length - 2];
        if (haversineMiles(prev[0], prev[1], activeHead[0], activeHead[1]) > 0.001) {
          activeHeading = computeBearing(prev, activeHead);
        }
      }
      if (fallbackCtrl) {
        fallbackCtrl.updateLiveRoute(coords);
        return;
      }
      await ready;
      if (!map || destroyed) return;
      if (!map.getSource("nh-route-active")) installRouteLayers();
      syncGeoJson();

      if (forceFollow) followLiveUser = true;
      if (autoFollow && followLiveUser && activeHead) {
        let nextBearing = map.getBearing();
        if (Number.isFinite(heading) && heading >= 0) {
          nextBearing = shortestAngleLerp(nextBearing, heading, 0.25);
        } else if (coords.length >= 2) {
          nextBearing = shortestAngleLerp(nextBearing, activeHeading, 0.22);
        }
        map.easeTo({
          center: [activeHead[0], activeHead[1]],
          zoom: Math.max(15.8, map.getZoom()),
          pitch: currentShowBuildings ? 60 : 48,
          bearing: nextBearing,
          duration: 750,
          essential: true,
        });
      }
    },

    async updateGroupMarkers(participants = []) {
      activePartners = Array.isArray(participants) ? participants : [];
      await ready;
      if (!map || !mlRef || destroyed) return;
      if (!map.getSource("nh-partner-routes")) installRouteLayers();
      map.getSource("nh-partner-routes")?.setData(multiRoutesGeoJson(activePartners));

      const keepIds = new Set();
      for (const p of activePartners) {
        if (!p.coord) continue;
        keepIds.add(p.id);
        let entry = groupMarkers.get(p.id);
        const sublabel = p.sublabel || (p.distance > 0 ? `${Number(p.distance).toFixed(2)} mi` : "Live");
        if (!entry) {
          const el = createPartnerBeaconElement({
            name: p.name || "Runner",
            avatar: p.avatar || "",
            color: p.color || "#a855f7",
            sublabel,
          });
          const marker = new mlRef.Marker({
            element: el,
            anchor: "center",
          })
            .setLngLat([p.coord[0], p.coord[1]])
            .addTo(map);
          entry = { marker, el };
          groupMarkers.set(p.id, entry);
        } else {
          entry.marker.setLngLat([p.coord[0], p.coord[1]]);
          const subEl = entry.el.querySelector(".nh-partner-sub");
          if (subEl) subEl.textContent = sublabel;
        }
      }
      for (const [id, entry] of groupMarkers.entries()) {
        if (!keepIds.has(id)) {
          entry.marker.remove();
          groupMarkers.delete(id);
        }
      }
    },

    async fitAllRunners(myCoords = [], participants = activePartners) {
      await ready;
      if (!map || destroyed) return;
      const pts = [];
      if (myCoords?.length) pts.push(myCoords[myCoords.length - 1]);
      else if (activeHead) pts.push(activeHead);
      for (const p of participants || []) {
        if (p.coord) pts.push(p.coord);
      }
      if (pts.length === 0) return;
      if (pts.length === 1) {
        map.easeTo({ center: [pts[0][0], pts[0][1]], zoom: 16.0, pitch: currentShowBuildings ? 58 : 44, duration: 700 });
        return;
      }
      followLiveUser = false;
      const b = computeBounds(pts);
      map.fitBounds([b.sw, b.ne], {
        padding: { top: 110, right: 56, bottom: 240, left: 56 },
        maxZoom: 16.5,
        pitch: currentShowBuildings ? 54 : 38,
        duration: 850,
      });
    },

    recenter(coords) {
      followLiveUser = true;
      const head = coords?.length ? coords[coords.length - 1] : activeHead;
      if (!head || !map || destroyed) return;
      map.easeTo({ center: [head[0], head[1]], zoom: 16.2, pitch: currentShowBuildings ? 60 : 48, duration: 700 });
    },

    stopFlyover() {
      if (flyoverRaf) {
        cancelAnimationFrame(flyoverRaf);
        flyoverRaf = null;
      }
      fallbackCtrl?.stopFlyover?.();
    },

    async startFlyover(
      coords,
      {
        durationMs = 13200,
        totalDurationSec = 0,
        totalDistanceMi = 0,
        onProgress,
        onComplete,
      } = {}
    ) {
      this.stopFlyover();
      if (!Array.isArray(coords) || coords.length < 2) {
        onComplete?.();
        return;
      }
      fullCoords = coords;
      if (fallbackCtrl) {
        fallbackCtrl.startFlyover(coords, { durationMs, totalDurationSec, onProgress, onComplete });
        return;
      }
      await ready;
      if (!map || destroyed) return;
      if (!map.getSource("nh-route-active")) installRouteLayers();

      const bounds = computeBounds(coords);
      const startPt = coords[0];
      const initBearing = computeBearing(coords[0], coords[Math.min(3, coords.length - 1)]);
      const span = Math.max(0.002, bounds.ne[0] - bounds.sw[0], bounds.ne[1] - bounds.sw[1]);
      const overviewZoom = Math.max(13.2, Math.min(15.6, 15.8 - Math.log2(span / 0.008)));

      activeTrail = [startPt];
      activeHead = startPt;
      activeHeading = initBearing;
      syncGeoJson();

      let smoothedBearing = initBearing;
      let lastCenter = [startPt[0], startPt[1]];
      const startTime = performance.now();

      const animate = (now) => {
        if (destroyed || !map) return;
        const t = Math.min(1, (now - startTime) / durationMs);

        if (t < 0.2) {
          const p = easeInOutCubic(t / 0.2);
          smoothedBearing = initBearing - 26 * (1 - p);
          lastCenter = [startPt[0], startPt[1]];
          map.jumpTo({
            center: lastCenter,
            zoom: 14.1 + (17.0 - 14.1) * p,
            pitch: 24 + (62 - 24) * p,
            bearing: smoothedBearing,
          });
          onProgress?.({ phase: "descend", phaseLabel: "Entering route replay", progress: t, distanceMi: 0, elapsedSec: 0 });
        } else if (t < 0.78) {
          const followP = (t - 0.2) / 0.58;
          const sampled = sampleRouteAlong(coords, followP);
          if (sampled) {
            activeTrail = sampled.trail;
            activeHead = sampled.point;
            activeHeading = sampled.bearing;
            syncGeoJson();

            smoothedBearing = shortestAngleLerp(smoothedBearing, sampled.bearing, 0.075);
            lastCenter = [
              lastCenter[0] + (sampled.point[0] - lastCenter[0]) * 0.24,
              lastCenter[1] + (sampled.point[1] - lastCenter[1]) * 0.24,
            ];
            map.jumpTo({
              center: lastCenter,
              zoom: 16.95 + Math.sin(followP * Math.PI * 2) * 0.2,
              pitch: 62,
              bearing: smoothedBearing,
            });
            onProgress?.({
              phase: "follow",
              phaseLabel: "Route Replay",
              progress: t,
              distanceMi: totalDistanceMi > 0 ? totalDistanceMi * followP : sampled.distMi,
              elapsedSec: Math.round(totalDurationSec * followP),
            });
          }
        } else {
          const revealP = (t - 0.78) / 0.22;
          const eased = easeInOutCubic(Math.min(1, revealP / 0.65));
          activeTrail = coords;
          activeHead = coords[coords.length - 1];
          syncGeoJson();

          const curCenter = [
            lastCenter[0] + (bounds.center[0] - lastCenter[0]) * eased,
            lastCenter[1] + (bounds.center[1] - lastCenter[1]) * eased,
          ];
          map.jumpTo({
            center: curCenter,
            zoom: 16.95 + (overviewZoom - 16.95) * eased,
            pitch: 62 + (46 - 62) * eased,
            bearing: smoothedBearing + revealP * 36,
          });
          onProgress?.({
            phase: "reveal",
            phaseLabel: "Full Route Reveal",
            progress: t,
            distanceMi: totalDistanceMi || 0,
            elapsedSec: totalDurationSec,
          });
        }

        if (t < 1) flyoverRaf = requestAnimationFrame(animate);
        else { flyoverRaf = null; onComplete?.(); }
      };

      flyoverRaf = requestAnimationFrame(animate);
    },

    getCanvas() {
      if (fallbackCtrl) return fallbackCtrl.getCanvas?.() || null;
      return map?.getCanvas?.() || null;
    },

    captureSnapshot() {
      if (fallbackCtrl) return fallbackCtrl.captureSnapshot();
      try {
        const canvas = map?.getCanvas?.();
        return canvas ? canvas.toDataURL("image/png") : null;
      } catch {
        return null;
      }
    },

    resize() {
      if (fallbackCtrl) fallbackCtrl.resize();
      else map?.resize?.();
    },

    destroy() {
      destroyed = true;
      this.stopFlyover();
      jetMarker?.remove();
      jetMarker = null;
      for (const entry of groupMarkers.values()) entry.marker.remove();
      groupMarkers.clear();
      if (fallbackCtrl) {
        fallbackCtrl.destroy();
        fallbackCtrl = null;
      }
      if (map) {
        try { map.remove(); } catch {}
        map = null;
      }
    },
  };

  return controller;
}
