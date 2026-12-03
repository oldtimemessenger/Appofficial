export const OPENFREEMAP_STYLE_URL = "https://tiles.openfreemap.org/styles/bright";
export const OPENFREEMAP_CREDITS =
  '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a> · <a href="https://openmaptiles.org/" target="_blank" rel="noopener noreferrer">OpenMapTiles</a> · <a href="https://openfreemap.org/" target="_blank" rel="noopener noreferrer">OpenFreeMap</a>';
export const OPENFREEMAP_VIDEO_CREDIT =
  "OpenFreeMap © OpenMapTiles Data from OpenStreetMap";

const ROUTE_COLORS = { run: "#ed2339", walk: "#16864b", cycle: "#4765d5", hike: "#d96b21" };
export const sportsRouteColor = workout => ROUTE_COLORS[workout?.activityType] || "#ed2339";

const PALETTES = {
  light: {
    background: "#f8faf9", land: "#f5f6f3", park: "#dceee3", forest: "#d3e7d9",
    water: "#d8eaf5", waterLine: "#8dbbd3", built: "#eceeeb", road: "#ffffff",
    roadEdge: "#cbd3d9", majorRoad: "#fffdf7", label: "#42515b", boundary: "#b7c3c9",
    buildingBase: "#e5e7eb", buildingMid: "#d1d5db", buildingTall: "#9ca3af",
  },
  snap: {
    background: "#d9f3c7", land: "#e7f5d5", park: "#9ee585", forest: "#86dc72",
    water: "#77c7ff", waterLine: "#5ab9ff", built: "#efe4d6", road: "#ffffff",
    roadEdge: "#d4dce4", majorRoad: "#e4e8ee", label: "#1d242c", boundary: "#8e7be5",
    buildingBase: "#e8dfd1", buildingMid: "#d3dee9", buildingTall: "#9bc1e6",
  },
  daylight: {
    background: "#e4ead6", land: "#edf1e4", park: "#82e18a", forest: "#64d070",
    water: "#58c4ff", waterLine: "#31abf4", built: "#eae2d6", road: "#ffffff",
    roadEdge: "#c1cddb", majorRoad: "#fff5d6", label: "#162130", boundary: "#8b7be8",
    labelHalo: "#ffffff",
    buildingBase: "#e8dfd1", buildingMid: "#d3dee9", buildingTall: "#9bc1e6",
  },
  sunset: {
    background: "#1c1218", land: "#251720", park: "#244239", forest: "#1d352e",
    water: "#153b56", waterLine: "#236b96", built: "#36222d", road: "#4b3240",
    roadEdge: "#180f14", majorRoad: "#ff8c42", label: "#fff3ea", boundary: "#8f5d6c",
    labelHalo: "#1a1015",
    buildingBase: "#3a2430", buildingMid: "#5b3844", buildingTall: "#9d5753",
  },
  night: {
    background: "#0a1019", land: "#0f1724", park: "#102728", forest: "#0d2022",
    water: "#060c14", waterLine: "#163b59", built: "#162233", road: "#1f324a",
    roadEdge: "#09101a", majorRoad: "#2b4968", label: "#b8cde0", boundary: "#364c69",
    labelHalo: "#080e16",
    buildingBase: "#162336", buildingMid: "#213652", buildingTall: "#34547a",
  },
  terrain: {
    background: "#d7decb", land: "#dfe5d2", park: "#9bd492", forest: "#79b977",
    water: "#6ab8db", waterLine: "#479cc4", built: "#d5ccb8", road: "#f7f5ee",
    roadEdge: "#b8bfac", majorRoad: "#efe4c2", label: "#233024", boundary: "#7b8c74",
    labelHalo: "#f5f7ef",
    buildingBase: "#d5ccb8", buildingMid: "#c2b9a5", buildingTall: "#9fb0a4",
  },
  dark: {
    background: "#11171d", land: "#171e24", park: "#1e382d", forest: "#274332",
    water: "#1b3444", waterLine: "#3c6b82", built: "#242b31", road: "#303b44",
    roadEdge: "#11171d", majorRoad: "#46535e", label: "#d8e0e5", boundary: "#677780",
    buildingBase: "#1b2434", buildingMid: "#293852", buildingTall: "#3f5780",
  },
};

const clone = value => JSON.parse(JSON.stringify(value));
const isObject = value => value && typeof value === "object" && !Array.isArray(value);

export function validateSportsVectorStyle(style) {
  if (!isObject(style) || style.version !== 8 || !isObject(style.sources) || !Array.isArray(style.layers)) {
    throw new Error("The map style is not a supported vector style.");
  }
  if (!Object.values(style.sources).some(source => source?.type === "vector" &&
      (typeof source.url === "string" || Array.isArray(source.tiles)))) {
    throw new Error("The map style has no usable vector-tile source.");
  }
  return style;
}

function setPaint(layer, key, value) {
  layer.paint ||= {};
  layer.paint[key] = value;
}

function styleLayer(layer, colors) {
  const id = String(layer.id || "").toLowerCase();
  const sourceLayer = String(layer["source-layer"] || "").toLowerCase();

  if (layer.type === "background") setPaint(layer, "background-color", colors.background);

  if (layer.type === "fill") {
    if (sourceLayer === "water" || id.includes("water")) setPaint(layer, "fill-color", colors.water);
    else if (sourceLayer === "park" || /park|grass|wood|forest/.test(id)) setPaint(layer, "fill-color", colors.park);
    else if (sourceLayer === "building" || id.includes("building")) setPaint(layer, "fill-color", colors.built);
    else if (sourceLayer === "landuse" || sourceLayer === "landcover") setPaint(layer, "fill-color", colors.land);
    if (sourceLayer === "park" || /park|grass|wood|forest/.test(id)) setPaint(layer, "fill-opacity", 0.82);
  }

  if (layer.type === "line" && (sourceLayer === "waterway" || id.includes("waterway"))) {
    setPaint(layer, "line-color", colors.waterLine);
  }
  if (layer.type === "line" && sourceLayer === "transportation") {
    const casing = id.includes("casing");
    const major = /motorway|trunk|primary/.test(id);
    setPaint(layer, "line-color", casing ? colors.roadEdge : major ? colors.majorRoad : colors.road);
    if (!casing) setPaint(layer, "line-opacity", 0.98);
  }
  if (layer.type === "fill" && sourceLayer === "transportation") {
    setPaint(layer, "fill-color", colors.roadEdge);
  }
  if (layer.type === "line" && sourceLayer === "boundary") {
    setPaint(layer, "line-color", colors.boundary);
    setPaint(layer, "line-opacity", 0.68);
  }
  if (layer.type === "symbol") {
    if (sourceLayer === "place" || sourceLayer === "poi" || sourceLayer === "transportation_name" ||
        sourceLayer === "water_name" || sourceLayer === "waterway") {
      setPaint(layer, "text-color", colors.label);
      setPaint(layer, "text-halo-color", colors.labelHalo || colors.background);
      setPaint(layer, "text-halo-width", 1.25);
    }
    if (sourceLayer === "transportation_name") setPaint(layer, "text-color", colors.label);
  }
}

export function customizeSportsVectorStyle(input, theme = "light", { attribution = OPENFREEMAP_CREDITS, showBuildings = false } = {}) {
  validateSportsVectorStyle(input);
  const style = clone(input), colors = PALETTES[theme] || PALETTES.light;

  // Keep the basemap vector-based at every zoom, including any raster-derived
  // hillshade or image overlay a replacement style might include.
  const rasterSources = new Set(Object.entries(style.sources)
    .filter(([, source]) => ["raster", "raster-dem", "image", "video"].includes(source?.type))
    .map(([id]) => id));
  style.layers = style.layers.filter(layer => layer.type !== "raster" && layer.type !== "hillshade" &&
    !rasterSources.has(layer.source));
  for (const id of rasterSources) delete style.sources[id];

  const vectorSourceEntry = Object.entries(style.sources).find(([, source]) => source?.type === "vector");
  const vectorSourceName = vectorSourceEntry?.[0] || "openmaptiles";
  if (vectorSourceEntry?.[1]) vectorSourceEntry[1].attribution = attribution;
  style.layers.forEach(layer => styleLayer(layer, colors));

  if (showBuildings) {
    const firstSymbolIdx = style.layers.findIndex(layer => layer.type === "symbol");
    const buildingLayer = {
      id: "ot-3d-buildings",
      type: "fill-extrusion",
      source: vectorSourceName,
      "source-layer": "building",
      minzoom: 13.5,
      paint: {
        "fill-extrusion-color": [
          "interpolate",
          ["linear"],
          ["coalesce", ["get", "render_height"], ["get", "height"], 12],
          0, colors.buildingBase || colors.built,
          30, colors.buildingMid || colors.built,
          90, colors.buildingTall || colors.majorRoad,
        ],
        "fill-extrusion-height": ["coalesce", ["get", "render_height"], ["get", "height"], 10],
        "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], ["get", "min_height"], 0],
        "fill-extrusion-opacity": 0.86,
      },
    };
    if (firstSymbolIdx >= 0) style.layers.splice(firstSymbolIdx, 0, buildingLayer);
    else style.layers.push(buildingLayer);
  }
  return style;
}

export function createSportsMapStyleProvider({
  styleUrl = OPENFREEMAP_STYLE_URL,
  id = styleUrl === OPENFREEMAP_STYLE_URL ? "openfreemap" : "custom-vector",
  videoAttribution = id === "openfreemap" ? OPENFREEMAP_VIDEO_CREDIT : "",
  attribution = id === "openfreemap" ? OPENFREEMAP_CREDITS : videoAttribution || id,
  attributionLinks = id === "openfreemap" ? [
    { label: "OpenFreeMap", href: "https://openfreemap.org/" },
    { label: "OpenMapTiles", href: "https://openmaptiles.org/" },
    { label: "OpenStreetMap copyright", href: "https://www.openstreetmap.org/copyright" },
  ] : [],
  fetchImpl = (...args) => fetch(...args),
  validate = validateSportsVectorStyle,
} = {}) {
  let basePromise;
  return {
    id,
    videoAttribution,
    attributionLinks,
    async load(theme = "light", { signal, showBuildings = false } = {}) {
      if (!basePromise) {
        basePromise = fetchImpl(styleUrl, { signal, credentials: "omit", cache: "default" })
          .then(async response => {
            if (!response.ok) throw new Error(`Map style request failed (${response.status}).`);
            const style = await response.json();
            validate(style);
            return style;
          })
          .catch(error => { basePromise = null; throw error; });
      }
      const base = await basePromise;
      return customizeSportsVectorStyle(base, theme, { attribution, showBuildings });
    },
  };
}

export const openFreeMapProvider = createSportsMapStyleProvider();
