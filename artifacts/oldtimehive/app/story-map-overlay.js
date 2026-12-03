// Interactive Story & Live Circle Map — Preserves the untouched MapLibre OpenFreeMap basemap
// (Daylight / Sunset / Midnight / Terrain + 3D) while mounting the upgraded Snapchat Map & Ephemeral
// Stories + Optional TikTok-Style Place Reviews + Granular Privacy HUD on top.
import { mountPlacesMap } from "./places-map.js";
import { reverseGeocodeRealTime } from "./place-suggestions.js";
import {
  mountMapStoriesOverlay,
  unmountMapStoriesOverlay,
} from "../src/mapStories/mountMapStories.tsx";

const STORY_LOCATIONS_KEY = "oldtime_story_locations_v1";
const MAP_THEME_KEY = "oldtime_story_map_theme_v1";
const VALID_THEMES = new Set(["daylight", "sunset", "night", "terrain"]);
const DEFAULT_ANCHOR = { lat: 25.7743, lon: -80.1937, city: "Downtown Miami" };

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export function getAllStoryPlaceLocations() {
  return readJson(STORY_LOCATIONS_KEY, {});
}

export function getStoryPlaceLocation(storyId) {
  const id = String(storyId || "").trim();
  if (!id) return null;
  const map = getAllStoryPlaceLocations();
  return map[id] || null;
}

export function saveStoryPlaceLocation(storyId, place) {
  const id = String(storyId || "").trim();
  if (!id || !place) return;
  const lat = Number(place.lat);
  const lon = Number(place.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
  const all = getAllStoryPlaceLocations();
  all[id] = {
    id: String(place.id || `story-place:${id}`),
    label: String(place.label || "Pinned spot").trim(),
    city: String(place.city || "").trim(),
    address: String(place.address || "").trim(),
    lat,
    lon,
    savedAt: Date.now(),
  };
  writeJson(STORY_LOCATIONS_KEY, all);
}

function readMapTheme() {
  const saved = String(readJson(MAP_THEME_KEY, "night") || "night");
  return VALID_THEMES.has(saved) ? saved : "night";
}

/**
 * Interactive Story & Live Circle Map Overlay.
 * Keeps the exact existing MapLibre OpenFreeMap basemap untouched while mounting
 * live Actionmoji friends, thermal heatmaps, stacked 24h story rings, My Footsteps,
 * Story Viewer, Story Composer, Privacy Suite, and on-demand TikTok Place Drawer.
 */
export function openStoryMapOverlay({
  stories = [],
  posts = [],
  friends = [],
  userById = () => null,
  me = null,
  initialPlace = null,
  initialQuery = "",
  onOpenStory = () => {},
  onOpenProfile = null,
  onFindFriends = null,
  toast = () => {},
} = {}) {
  document.getElementById("ot-story-map-overlay")?.remove();

  const initialTheme = readMapTheme();
  const initialLat = Number(initialPlace?.lat);
  const initialLon = Number(initialPlace?.lon);
  const initialAnchor =
    Number.isFinite(initialLat) && Number.isFinite(initialLon)
      ? {
          lat: initialLat,
          lon: initialLon,
          city: String(initialPlace?.city || initialPlace?.label || DEFAULT_ANCHOR.city),
        }
      : { ...DEFAULT_ANCHOR };

  let mapController = null;
  let watchId = null;
  const abortController = new AbortController();
  let externalHandlers = {
    onMapMarkerSelect: () => {},
    onMapTap: () => {},
    onZoomChange: () => {},
    onGpsUpdate: () => {},
    onMapReady: () => {},
  };

  const overlay = document.createElement("div");
  overlay.id = "ot-story-map-overlay";
  overlay.className = `ot-places-map-overlay is-story-map-v2 is-theme-${initialTheme}`;
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", "Story Map");

  overlay.innerHTML = `
    <div class="ot-pm-stage">
      <div class="ot-pm-map" id="ot-pm-map"></div>
    </div>
    <div class="ot-pm-layer" id="ot-pm-layer"></div>
  `;
  document.body.appendChild(overlay);

  const mapHost = overlay.querySelector("#ot-pm-map");
  const layer = overlay.querySelector("#ot-pm-layer");

  const close = () => {
    if (watchId !== null && navigator.geolocation?.clearWatch) {
      try {
        navigator.geolocation.clearWatch(watchId);
      } catch {
        // Ignore
      }
    }
    watchId = null;
    abortController.abort();
    unmountMapStoriesOverlay(layer);
    mapController?.destroy();
    mapController = null;
    overlay.remove();
  };

  const syncMapThemeClass = theme => {
    for (const t of VALID_THEMES) {
      overlay.classList.remove(`is-theme-${t}`);
    }
    overlay.classList.add(`is-theme-${VALID_THEMES.has(theme) ? theme : "night"}`);
  };

  const handleGpsPosition = async (pos, { fly = false } = {}) => {
    const lat = Number(pos?.coords?.latitude);
    const lon = Number(pos?.coords?.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
    externalHandlers.onGpsUpdate(lat, lon);
    if (fly) {
      mapController?.flyTo(lon, lat, 13.8);
    }
    try {
      const rev = await reverseGeocodeRealTime(lat, lon);
      if (rev?.label) {
        externalHandlers.onGpsUpdate(lat, lon, rev.label);
      }
    } catch {
      // Ignore reverse geocode failures
    }
  };

  const requestGps = ({ fly = true, silent = false } = {}) => {
    if (!navigator.geolocation) {
      if (!silent) toast("Live GPS is not available in this browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      pos => {
        void handleGpsPosition(pos, { fly });
        if (watchId === null && navigator.geolocation.watchPosition) {
          watchId = navigator.geolocation.watchPosition(
            updated => {
              const uLat = Number(updated?.coords?.latitude);
              const uLon = Number(updated?.coords?.longitude);
              if (Number.isFinite(uLat) && Number.isFinite(uLon)) {
                externalHandlers.onGpsUpdate(uLat, uLon);
              }
            },
            () => {},
            { enableHighAccuracy: true, maximumAge: 15000, timeout: 15000 }
          );
        }
      },
      () => {
        if (!silent) toast("Turn on device location to center on your live GPS.");
      },
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 10000 }
    );
  };

  // Mount upgraded React Map Stories HUD over the untouched MapLibre canvas
  mountMapStoriesOverlay(layer, {
    rawStories: stories,
    rawPosts: posts,
    rawFriends: friends,
    userById,
    me,
    initialPlace,
    initialQuery: String(initialQuery || "").trim(),
    initialTheme,
    initialAnchor,
    getMapController: () => mapController,
    onSyncMapThemeClass: syncMapThemeClass,
    onCloseOverlay: close,
    onOpenNativeStory: (uid, sid) => {
      close();
      onOpenStory(uid, sid);
    },
    onOpenProfile: onOpenProfile || undefined,
    onFindFriends: onFindFriends || undefined,
    onNotify: msg => toast(msg),
    registerExternalEvents: handlers => {
      externalHandlers = handlers;
      if (mapController) {
        handlers.onMapReady();
      }
    },
    requestGps,
  });

  // Mount the exact untouched MapLibre basemap with additive callbacks
  void mountPlacesMap(mapHost, {
    places: [],
    selectedId: initialPlace?.id || "",
    storyMarkers: [],
    theme: initialTheme,
    showBuildings: false,
    enableRotate: true,
    initialCenter: [initialAnchor.lon, initialAnchor.lat],
    initialZoom: initialPlace ? 14.3 : 13.1,
    cooperativeGestures: false,
    signal: abortController.signal,
    onStorySelect: marker => {
      externalHandlers.onMapMarkerSelect(marker);
    },
    onMapTap: () => {
      externalHandlers.onMapTap();
    },
    onZoomChange: zoom => {
      externalHandlers.onZoomChange(zoom);
    },
  })
    .then(ctrl => {
      mapController = ctrl;
      externalHandlers.onMapReady();
      requestGps({ fly: !initialPlace, silent: true });
    })
    .catch(() => {});

  return { close };
}

export const openUnifiedPlacesMap = openStoryMapOverlay;
