// Unified Places & Live Map — Real-time GPS nearby places, tagged place landing, live story photo pins, & privacy controls
import { mountPlacesMap } from "./places-map.js";
import {
  searchWorldwidePlacesFree,
  discoverNearbyPlacesRealTime,
  reverseGeocodeRealTime,
  haversineDistanceMiles,
  formatDistanceMiles,
} from "./place-suggestions.js";
import { getLocalReviewsForPlace, addLocalReviewForPlace } from "./places-reviews-overlay.js";
import { renderIcon } from "./icons.js";
import { isDefaultAvatarMediaReference } from "./story-media.js";

const STORY_LOCATIONS_KEY = "oldtime_story_locations_v1";
const MAP_PRIVACY_KEY = "oldtime_places_map_privacy_v1";
const MAP_SAVED_PLACES_KEY = "oldtime_places_saved_v2";
const MAP_INTRO_SEEN_KEY = "oldtime_places_map_intro_seen_v1";

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, ch => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[ch]));
}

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
  } catch {}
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

function readPrivacyState() {
  const saved = readJson(MAP_PRIVACY_KEY, {});
  const audience = ["friends", "close-friends", "only-these", "none"].includes(saved?.audience)
    ? saved.audience
    : "none";
  return {
    audience,
    selectedFriendIds: Array.isArray(saved?.selectedFriendIds) ? saved.selectedFriendIds : [],
  };
}

function writePrivacyState(state) {
  writeJson(MAP_PRIVACY_KEY, state);
}

function readSavedPlaces() {
  const list = readJson(MAP_SAVED_PLACES_KEY, []);
  return Array.isArray(list) ? list : [];
}

function writeSavedPlaces(list) {
  writeJson(MAP_SAVED_PLACES_KEY, Array.isArray(list) ? list.slice(0, 80) : []);
}

function cleanMediaUrl(url) {
  const raw = String(url || "").trim();
  if (!raw || isDefaultAvatarMediaReference(raw)) return "";
  if (/^oldtime-media:/i.test(raw)) return "";
  return raw;
}

function normalizeTextKey(str) {
  return String(str || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

const FALLBACK_EXPLORE_SPOTS = [
  {
    id: "ot-spot-soho",
    label: "SoHo Espresso Row",
    city: "New York, NY",
    category: "Café",
    bucket: "food",
    address: "Greene St & Spring St, New York, NY",
    lat: 40.7233,
    lon: -74.003,
    rating: "4.8",
    gradient: "linear-gradient(155deg,#1e293b 0%,#334155 55%,#f97316 100%)",
  },
  {
    id: "ot-spot-miami",
    label: "South Beach Boardwalk",
    city: "Miami, FL",
    category: "Waterfront",
    bucket: "parks",
    address: "Ocean Dr, Miami Beach, FL",
    lat: 25.7826,
    lon: -80.1304,
    rating: "4.8",
    gradient: "linear-gradient(155deg,#0284c7 0%,#0ea5e9 52%,#f97316 100%)",
  },
  {
    id: "ot-spot-abbott",
    label: "Abbot Kinney Blvd",
    city: "Los Angeles, CA",
    category: "Culture",
    bucket: "culture",
    address: "Abbot Kinney Blvd, Venice, CA",
    lat: 33.9911,
    lon: -118.4695,
    rating: "4.7",
    gradient: "linear-gradient(155deg,#7c3aed 0%,#ec4899 55%,#fb923c 100%)",
  },
  {
    id: "ot-spot-austin",
    label: "South Congress Strip",
    city: "Austin, TX",
    category: "Nightlife",
    bucket: "nightlife",
    address: "S Congress Ave, Austin, TX",
    lat: 30.2496,
    lon: -97.7495,
    rating: "4.9",
    gradient: "linear-gradient(155deg,#0f766e 0%,#14b8a6 55%,#fbbf24 100%)",
  },
];

const PLACE_CATEGORIES = [
  { id: "all", label: "Nearby" },
  { id: "tagged", label: "Tagged" },
  { id: "food", label: "Food & Coffee" },
  { id: "nightlife", label: "Nightlife" },
  { id: "parks", label: "Parks & Views" },
  { id: "culture", label: "Culture" },
  { id: "saved", label: "Saved" },
];

const PRIVACY_SVGS = {
  friends: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M16 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm-7 1a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm0 2c-3.3 0-6 1.7-6 3.8V19h12v-1.2C15 15.7 12.3 14 9 14Zm7-.5c-.6 0-1.2.1-1.8.2 1.3 1 2.1 2.4 2.1 4.1V19H21v-1.5c0-2.2-2.2-4-5-4Z"/></svg>`,
  star: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="m12 2.6 2.9 5.9 6.5.9-4.7 4.6 1.1 6.4L12 17.3l-5.8 3.1 1.1-6.4-4.7-4.6 6.5-.9L12 2.6Z"/></svg>`,
  person: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><circle cx="12" cy="8.5" r="4"/><path d="M4.5 19.5c0-3.3 3.4-5.5 7.5-5.5s7.5 2.2 7.5 5.5v.5h-15v-.5Z"/></svg>`,
  locOff: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m2 2 20 20"/><path d="M10.5 6.3 21 3l-3.3 10.5"/><path d="M14.2 14.2 12 21l-2.6-6.4L3 12l6.8-2.2"/></svg>`,
  alert: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M12 2.8 1.9 20.2a1.3 1.3 0 0 0 1.1 2h18a1.3 1.3 0 0 0 1.1-2L12 2.8Zm1 14.7h-2v-2h2v2Zm0-3.8h-2V9h2v4.7Z"/></svg>`,
  directions: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg>`,
};

/**
 * Unified Places & Live Map Overlay.
 * Opens either in full explore mode (from Stories Map icon / Notes Map tile / Places tab)
 * or directly focused on a tagged place (`initialPlace`) as the Tagged Places Landing screen!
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
  onOpenPost = null,
  onOpenProfile = null,
  onFindFriends = null,
  onManageCloseFriends = null,
  onPickPlaceForStory = null,
  onCreateStoryAtPlace = null,
  toast = () => {},
} = {}) {
  document.getElementById("ot-story-map-overlay")?.remove();

  const myId = String(me?.id || "");
  const closeFriendIds = new Set(Array.isArray(me?.closeFriends) ? me.closeFriends.map(String) : []);
  const savedStoryLocs = getAllStoryPlaceLocations();
  const cleanInitialQuery = String(initialQuery || "").trim();

  // State
  let privacy = readPrivacyState();
  let savedPlaces = readSavedPlaces();
  let gpsState = { status: "idle", lat: null, lon: null, cityLabel: "", error: "" }; // idle | locating | active | denied | unavailable
  let activeCategory = "all";
  let sheetState = initialPlace ? "place" : (cleanInitialQuery ? "expanded" : "peek"); // peek | expanded | place
  let activePlace = null;
  let nearbyPlaces = [];
  let nearbyLoading = false;
  let searchQuery = cleanInitialQuery;
  let searchResults = [];
  let searchLoading = Boolean(cleanInitialQuery.length >= 2);
  let searchTimer = null;
  let privacySheetOpen = false;
  let introVisible = !initialPlace && !cleanInitialQuery && !localStorage.getItem(MAP_INTRO_SEEN_KEY);
  let selectedReviewStars = 5;
  let watchId = null;
  let mapController = null;
  let abortController = new AbortController();

  // Extract all real tagged places from posts + stories
  const taggedPlacesMap = new Map();
  const addTaggedPlace = (rawPlace, { post = null, story = null, author = null } = {}) => {
    const label = String(rawPlace?.label || rawPlace?.name || (typeof rawPlace === "string" ? rawPlace : "")).trim();
    if (!label) return;
    const key = String(rawPlace?.id || `custom:${normalizeTextKey(label)}`);
    let entry = taggedPlacesMap.get(key);
    const lat = Number(rawPlace?.lat);
    const lon = Number(rawPlace?.lon);
    const hasCoords = Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;
    if (!entry) {
      entry = {
        id: key,
        label,
        source: rawPlace?.source === "osm" ? "osm" : "custom",
        category: String(rawPlace?.category || "Tagged Place").trim(),
        city: String(rawPlace?.city || "").trim(),
        address: String(rawPlace?.address || rawPlace?.city || label).trim(),
        lat: hasCoords ? lat : null,
        lon: hasCoords ? lon : null,
        posts: [],
        stories: [],
        previewUrl: "",
        authorAvatar: "",
        authorName: "",
        isCloseFriend: false,
      };
      taggedPlacesMap.set(key, entry);
    } else if (hasCoords && (entry.lat === null || entry.lon === null)) {
      entry.lat = lat;
      entry.lon = lon;
    }
    if (post && !entry.posts.some(p => p.id === post.id)) {
      entry.posts.push(post);
      if (!entry.previewUrl) {
        const media0 = Array.isArray(post.media) ? post.media[0] : null;
        const thumb = cleanMediaUrl(media0?.thumbnailUrl || media0?.url || (typeof media0 === "string" ? media0 : "") || post.image || "");
        if (thumb) entry.previewUrl = thumb;
      }
    }
    if (story && !entry.stories.some(s => s.id === story.id)) {
      entry.stories.push(story);
      if (!entry.previewUrl) {
        const thumb = cleanMediaUrl(story.mediaUrl || story.previewUrl || story.image || "");
        if (thumb) entry.previewUrl = thumb;
      }
    }
    if (author) {
      const av = cleanMediaUrl(author.avatar || "");
      if (av && !entry.authorAvatar) entry.authorAvatar = av;
      if (!entry.authorName) entry.authorName = String(author.name || author.username || "Member");
      if (closeFriendIds.has(String(author.id))) entry.isCloseFriend = true;
    }
  };

  for (const post of Array.isArray(posts) ? posts : []) {
    const placeObj = post?.place || (post?.location ? { label: post.location } : null);
    if (!placeObj) continue;
    const authorId = typeof post.author === "string" ? post.author : (post.author?.id || post.authorId || "");
    const author = (typeof post.author === "object" && post.author) ? post.author : userById(authorId);
    addTaggedPlace(placeObj, { post, author });
  }

  for (const story of Array.isArray(stories) ? stories : []) {
    const loc = savedStoryLocs[String(story?.id || "")] || story?.place || (story?.location ? { label: story.location } : null);
    if (!loc) continue;
    const authorId = String(story?.authorId || story?.userId || (typeof story?.author === "string" ? story.author : story?.author?.id) || "");
    const author = userById(authorId) || (authorId === myId ? me : null);
    addTaggedPlace(loc, { story, author });
  }

  const taggedPlaces = [...taggedPlacesMap.values()];

  const normalizePlaceRecord = raw => {
    if (!raw) return null;
    const label = String(raw.label || raw.placeLabel || raw.name || "Place").trim();
    const id = String(raw.id || `custom:${normalizeTextKey(label)}`);
    const lat = Number(raw.lat);
    const lon = Number(raw.lon);
    const hasCoords = Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;
    // Match against tagged places to attach all tagged posts & stories!
    const normLabel = normalizeTextKey(label);
    const matchedTagged = taggedPlaces.find(tp =>
      tp.id === id || (normLabel && normalizeTextKey(tp.label) === normLabel)
    );
    const dist = (hasCoords && gpsState.lat !== null && gpsState.lon !== null)
      ? haversineDistanceMiles(gpsState.lat, gpsState.lon, lat, lon)
      : (raw.distanceMiles ?? null);
    return {
      id: matchedTagged?.id || id,
      label,
      source: raw.source === "osm" ? "osm" : (matchedTagged?.source || "custom"),
      category: String(raw.category || matchedTagged?.category || "Place").trim(),
      city: String(raw.city || matchedTagged?.city || "").trim(),
      address: String(raw.address || matchedTagged?.address || raw.city || label).trim(),
      hours: String(raw.hours || "").trim(),
      rating: raw.rating || "4.8",
      lat: hasCoords ? lat : (matchedTagged?.lat ?? null),
      lon: hasCoords ? lon : (matchedTagged?.lon ?? null),
      distanceMiles: dist,
      distanceLabel: formatDistanceMiles(dist) || raw.distanceLabel || "",
      posts: matchedTagged?.posts || [],
      stories: matchedTagged?.stories || [],
      previewUrl: raw.previewUrl || matchedTagged?.previewUrl || "",
      authorAvatar: raw.authorAvatar || matchedTagged?.authorAvatar || "",
      gradient: raw.gradient || "linear-gradient(155deg,#1d4ed8,#0ea5e9)",
    };
  };

  if (initialPlace) {
    activePlace = normalizePlaceRecord(initialPlace);
  }

  const isPlaceSaved = placeId => savedPlaces.some(p => p.id === placeId);
  const toggleSavePlace = place => {
    if (!place?.id) return false;
    if (isPlaceSaved(place.id)) {
      savedPlaces = savedPlaces.filter(p => p.id !== place.id);
      writeSavedPlaces(savedPlaces);
      toast(`Removed ${place.label} from saved places`);
      return false;
    }
    savedPlaces = [{
      id: place.id,
      label: place.label,
      category: place.category || "Place",
      city: place.city || "",
      address: place.address || place.label,
      lat: place.lat,
      lon: place.lon,
      previewUrl: place.previewUrl || "",
      savedAt: Date.now(),
    }, ...savedPlaces];
    writeSavedPlaces(savedPlaces);
    toast(`Saved ${place.label}`);
    return true;
  };

  // Build root overlay
  const overlay = document.createElement("div");
  overlay.id = "ot-story-map-overlay";
  overlay.className = "ot-places-map-overlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", "Places and Live Map");

  const close = () => {
    clearTimeout(searchTimer);
    if (watchId !== null && navigator.geolocation?.clearWatch) {
      try { navigator.geolocation.clearWatch(watchId); } catch {}
    }
    watchId = null;
    abortController.abort();
    mapController?.destroy();
    mapController = null;
    window.removeEventListener("keydown", onKey);
    overlay.remove();
  };

  const onKey = e => {
    if (e.key === "Escape") {
      if (privacySheetOpen) {
        privacySheetOpen = false;
        renderHudAndSheets();
      } else if (introVisible) {
        dismissIntro();
      } else if (activePlace && !initialPlace) {
        activePlace = null;
        sheetState = "peek";
        renderHudAndSheets();
      } else {
        close();
      }
    }
  };
  window.addEventListener("keydown", onKey);

  const dismissIntro = () => {
    introVisible = false;
    try { localStorage.setItem(MAP_INTRO_SEEN_KEY, "1"); } catch {}
    renderHudAndSheets();
  };

  // Build photo-card markers for the map
  const collectMapMarkers = () => {
    const markers = [];
    const seen = new Set();

    // 1. Selected / initial tagged place marker
    if (activePlace && Number.isFinite(Number(activePlace.lat)) && Number.isFinite(Number(activePlace.lon))) {
      seen.add(activePlace.id);
      markers.push({
        id: activePlace.id,
        placeLabel: activePlace.label,
        authorName: activePlace.label,
        previewUrl: activePlace.previewUrl || "",
        miniAvatarUrl: activePlace.authorAvatar || "",
        lat: activePlace.lat,
        lon: activePlace.lon,
        gradient: activePlace.gradient,
        cardStyle: "photo-card",
        isTaggedPlace: true,
        rawPlace: activePlace,
      });
    }

    // 2. Tagged places from posts & stories
    for (const tp of taggedPlaces) {
      if (seen.has(tp.id) || tp.lat === null || tp.lon === null) continue;
      seen.add(tp.id);
      markers.push({
        id: tp.id,
        placeLabel: tp.label,
        authorName: tp.authorName || tp.label,
        previewUrl: tp.previewUrl || "",
        miniAvatarUrl: tp.authorAvatar || "",
        lat: tp.lat,
        lon: tp.lon,
        cardStyle: "photo-card",
        isTaggedPlace: true,
        isCloseFriend: tp.isCloseFriend,
        rawPlace: tp,
      });
    }

    // 3. Real-time GPS nearby places (top 6 as floating cards, rest as map pins)
    for (const np of nearbyPlaces.slice(0, 6)) {
      if (seen.has(np.id)) continue;
      seen.add(np.id);
      markers.push({
        id: np.id,
        placeLabel: np.label,
        authorName: np.category || "Nearby",
        previewUrl: np.previewUrl || "",
        lat: np.lat,
        lon: np.lon,
        gradient: np.bucket === "food"
          ? "linear-gradient(155deg,#ea580c,#fb923c)"
          : np.bucket === "parks"
            ? "linear-gradient(155deg,#059669,#34d399)"
            : np.bucket === "nightlife"
              ? "linear-gradient(155deg,#4f46e5,#ec4899)"
              : "linear-gradient(155deg,#0284c7,#38bdf8)",
        cardStyle: "photo-card",
        rawPlace: np,
      });
    }

    // 4. Fallback showcase spots when user has no GPS & no tagged places yet
    if (markers.length < 3) {
      for (const spot of FALLBACK_EXPLORE_SPOTS) {
        if (seen.has(spot.id)) continue;
        seen.add(spot.id);
        markers.push({
          id: spot.id,
          placeLabel: spot.label,
          authorName: spot.city,
          lat: spot.lat,
          lon: spot.lon,
          gradient: spot.gradient,
          cardStyle: "photo-card",
          rawPlace: spot,
        });
      }
    }
    return markers;
  };

  const syncMapVisuals = () => {
    if (!mapController) return;
    const markers = collectMapMarkers();
    mapController.setStoryMarkers(markers);
    const pinPlaces = [
      ...nearbyPlaces,
      ...taggedPlaces.filter(p => p.lat !== null && p.lon !== null),
      ...savedPlaces.filter(p => Number.isFinite(Number(p.lat)) && Number.isFinite(Number(p.lon))),
    ];
    mapController.update(pinPlaces, activePlace?.id || "");
    if (gpsState.status === "active" && gpsState.lat !== null && gpsState.lon !== null) {
      mapController.setUserLocation(gpsState.lon, gpsState.lat, cleanMediaUrl(me?.avatar || ""));
    }
  };

  const openPlaceLanding = async placeObj => {
    const normalized = normalizePlaceRecord(placeObj);
    if (!normalized) return;
    activePlace = normalized;
    sheetState = "place";
    privacySheetOpen = false;
    selectedReviewStars = 5;
    renderHudAndSheets();

    // If tagged place has no saved coordinates, resolve them live so the map flies right to it
    if ((activePlace.lat === null || activePlace.lon === null) && activePlace.label) {
      try {
        const hits = await searchWorldwidePlacesFree(activePlace.label, gpsState.lat !== null ? gpsState : null);
        if (hits[0] && activePlace?.id === normalized.id) {
          activePlace = {
            ...activePlace,
            lat: hits[0].lat,
            lon: hits[0].lon,
            address: activePlace.address === activePlace.label ? hits[0].address : activePlace.address,
            city: activePlace.city || hits[0].city || "",
          };
          if (gpsState.lat !== null && gpsState.lon !== null) {
            const d = haversineDistanceMiles(gpsState.lat, gpsState.lon, activePlace.lat, activePlace.lon);
            activePlace.distanceMiles = d;
            activePlace.distanceLabel = formatDistanceMiles(d);
          }
          renderHudAndSheets();
        }
      } catch {}
    }

    syncMapVisuals();
    if (activePlace?.lat !== null && activePlace?.lon !== null) {
      mapController?.flyTo(activePlace.lon, activePlace.lat, 14.5);
    }
  };

  const loadNearbyForGps = async (lat, lon, category = activeCategory) => {
    nearbyLoading = true;
    renderHudAndSheets();
    try {
      const catQuery = ["food", "nightlife", "parks", "culture"].includes(category) ? category : "all";
      const results = await discoverNearbyPlacesRealTime({ lat, lon, radiusMeters: 3200, category: catQuery });
      nearbyPlaces = results;
    } catch {
      nearbyPlaces = [];
    } finally {
      nearbyLoading = false;
      syncMapVisuals();
      renderHudAndSheets();
    }
  };

  const handleGpsPosition = async (pos, { fly = false } = {}) => {
    const lat = Number(pos?.coords?.latitude);
    const lon = Number(pos?.coords?.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
    const isFirstFix = gpsState.status !== "active";
    gpsState = { ...gpsState, status: "active", lat, lon, error: "" };
    mapController?.setUserLocation(lon, lat, cleanMediaUrl(me?.avatar || ""));
    if (fly || (isFirstFix && !activePlace)) {
      mapController?.flyTo(lon, lat, 13.8);
    }
    renderHudAndSheets();
    const rev = await reverseGeocodeRealTime(lat, lon);
    if (rev?.label) {
      gpsState = { ...gpsState, cityLabel: rev.label };
      renderHudAndSheets();
    }
    if (isFirstFix || fly) {
      void loadNearbyForGps(lat, lon, activeCategory);
    }
  };

  const requestRealTimeGps = ({ fly = true, silent = false } = {}) => {
    if (!navigator.geolocation) {
      gpsState = { ...gpsState, status: "unavailable", error: "Location unavailable" };
      if (!silent) toast("Real-time GPS is not available in this browser.");
      renderHudAndSheets();
      return;
    }
    gpsState = { ...gpsState, status: "locating", error: "" };
    renderHudAndSheets();
    navigator.geolocation.getCurrentPosition(
      pos => {
        void handleGpsPosition(pos, { fly });
        if (watchId === null && navigator.geolocation.watchPosition) {
          watchId = navigator.geolocation.watchPosition(
            updated => {
              const uLat = Number(updated?.coords?.latitude);
              const uLon = Number(updated?.coords?.longitude);
              if (Number.isFinite(uLat) && Number.isFinite(uLon)) {
                const moved = gpsState.lat !== null ? haversineDistanceMiles(gpsState.lat, gpsState.lon, uLat, uLon) : 1;
                gpsState = { ...gpsState, status: "active", lat: uLat, lon: uLon };
                mapController?.setUserLocation(uLon, uLat, cleanMediaUrl(me?.avatar || ""));
                if (moved !== null && moved > 0.25) {
                  void loadNearbyForGps(uLat, uLon, activeCategory);
                }
              }
            },
            () => {},
            { enableHighAccuracy: true, maximumAge: 15000, timeout: 15000 }
          );
        }
      },
      err => {
        gpsState = {
          ...gpsState,
          status: err?.code === 1 ? "denied" : "unavailable",
          error: err?.code === 1 ? "Device location off" : "Location unavailable",
        };
        if (!silent) toast("Enable location access to see real-time nearby places.");
        renderHudAndSheets();
      },
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 10000 }
    );
  };

  // Shell DOM (map container stays persistent so tiles never reload when sheets change!)
  overlay.innerHTML = `
    <div class="ot-pm-stage">
      <div class="ot-pm-map" id="ot-pm-map"></div>
    </div>
    <div class="ot-pm-layer" id="ot-pm-layer"></div>
  `;
  document.body.appendChild(overlay);

  const layer = overlay.querySelector("#ot-pm-layer");

  const audienceLabel = code => ({
    friends: "Friends",
    "close-friends": "Close Friends",
    "only-these": "Selected friends",
    none: "No one",
  }[code] || "No one");

  const renderGpsStatusPill = () => {
    if (gpsState.status === "active") {
      const locText = gpsState.cityLabel || "Live GPS active";
      const shareTag = privacy.audience === "none" ? "" : ` · ${audienceLabel(privacy.audience)}`;
      return `<button type="button" class="ot-pm-status-pill is-live${privacy.audience === "close-friends" ? " is-cf-orange" : ""}" id="ot-pm-status-btn" aria-label="Live location status">
        <span class="ot-pm-live-dot" aria-hidden="true"></span>
        <span>${esc(locText)}${esc(shareTag)}</span>
      </button>`;
    }
    if (gpsState.status === "locating") {
      return `<button type="button" class="ot-pm-status-pill is-locating" id="ot-pm-status-btn">
        <span class="ot-pm-live-dot is-pulse" aria-hidden="true"></span>
        <span>Finding your location…</span>
      </button>`;
    }
    return `<button type="button" class="ot-pm-status-pill is-off" id="ot-pm-status-btn" aria-label="Enable device location">
      <span class="ot-pm-warn-ic" aria-hidden="true">${PRIVACY_SVGS.alert}</span>
      <span>Device location off</span>
    </button>`;
  };

  const renderPlaceRow = item => {
    const saved = isPlaceSaved(item.id);
    const dist = item.distanceLabel || (
      gpsState.lat !== null && item.lat !== null
        ? formatDistanceMiles(haversineDistanceMiles(gpsState.lat, gpsState.lon, item.lat, item.lon))
        : ""
    );
    const subParts = [item.category, dist, item.city || item.address].filter(Boolean);
    const taggedCount = (item.posts?.length || 0) + (item.stories?.length || 0);
    return `<div class="ot-pm-place-row" data-pm-open-place="${esc(item.id)}">
      <div class="ot-pm-place-thumb">
        ${item.previewUrl
          ? `<img src="${esc(item.previewUrl)}" alt="" loading="lazy" />`
          : `<span class="ot-pm-place-thumb-fallback" style="background:${esc(item.gradient || "linear-gradient(145deg,#1e293b,#334155)")}">${renderIcon("location")}</span>`}
      </div>
      <div class="ot-pm-place-copy">
        <strong>${esc(item.label)}</strong>
        <small>${esc(subParts.slice(0, 3).join(" · "))}</small>
        ${taggedCount > 0 ? `<span class="ot-pm-place-tag-meta">${taggedCount} tagged ${taggedCount === 1 ? "moment" : "moments"}</span>` : ""}
      </div>
      <button type="button" class="ot-pm-place-save${saved ? " is-saved" : ""}" data-pm-toggle-save="${esc(item.id)}" aria-label="${saved ? "Unsave place" : "Save place"}">
        ${renderIcon("bookmark", { filled: saved })}
      </button>
    </div>`;
  };

  const renderPlaceLandingSheet = () => {
    if (!activePlace) return "";
    const saved = isPlaceSaved(activePlace.id);
    const localReviews = getLocalReviewsForPlace(activePlace.id);
    const allPosts = Array.isArray(activePlace.posts) ? activePlace.posts : [];
    const allStories = Array.isArray(activePlace.stories) ? activePlace.stories : [];
    const dist = activePlace.distanceLabel || (
      gpsState.lat !== null && activePlace.lat !== null
        ? formatDistanceMiles(haversineDistanceMiles(gpsState.lat, gpsState.lon, activePlace.lat, activePlace.lon))
        : ""
    );
    const hasCoords = Number.isFinite(Number(activePlace.lat)) && Number.isFinite(Number(activePlace.lon));

    return `<section class="ot-pm-sheet is-place-landing" aria-label="${esc(activePlace.label)}">
      <div class="ot-pm-grab-wrap" id="ot-pm-place-back-bar">
        <span class="ot-pm-grab" aria-hidden="true"></span>
      </div>
      <div class="ot-pm-place-scroll">
        <header class="ot-pm-pl-head">
          <div class="ot-pm-pl-title-wrap">
            <span class="ot-pm-pl-cat">${esc(activePlace.category || "Place")}${dist ? ` · ${esc(dist)}` : ""}</span>
            <h2>${esc(activePlace.label)}</h2>
            <p class="ot-pm-pl-addr">${esc(activePlace.address || activePlace.city || "Tagged location")}</p>
          </div>
          <button type="button" class="ot-pm-pl-close" id="ot-pm-close-place" aria-label="Back to Places Map">
            ${renderIcon("close")}
          </button>
        </header>

        <div class="ot-pm-pl-actions">
          <button type="button" class="ot-pm-pl-act is-primary" id="ot-pm-pl-post-story">
            ${renderIcon("camera")}<span>Post here</span>
          </button>
          <button type="button" class="ot-pm-pl-act${saved ? " is-saved" : ""}" id="ot-pm-pl-save">
            ${renderIcon("bookmark", { filled: saved })}<span>${saved ? "Saved" : "Save"}</span>
          </button>
          <button type="button" class="ot-pm-pl-act" id="ot-pm-pl-directions" ${hasCoords ? "" : "disabled"}>
            ${PRIVACY_SVGS.directions}<span>Directions</span>
          </button>
          <button type="button" class="ot-pm-pl-act" id="ot-pm-pl-share">
            ${renderIcon("share")}<span>Share</span>
          </button>
        </div>

        ${allStories.length ? `
          <div class="ot-pm-pl-section">
            <h3>Live Stories here</h3>
            <div class="ot-pm-pl-stories-row">
              ${allStories.map(s => {
                const uid = String(s.authorId || s.userId || (typeof s.author === "string" ? s.author : s.author?.id) || "");
                const u = userById(uid) || (uid === myId ? me : null);
                const thumb = cleanMediaUrl(s.mediaUrl || s.previewUrl || u?.avatar || "");
                const isCf = closeFriendIds.has(uid);
                return `<button type="button" class="ot-pm-pl-story-card${isCf ? " is-cf" : ""}" data-pm-open-story="${esc(uid)}" data-pm-story-id="${esc(s.id)}">
                  ${thumb ? `<img src="${esc(thumb)}" alt="" />` : `<span>${esc((u?.name || "S").slice(0, 1).toUpperCase())}</span>`}
                  <small>${esc(u?.name || "Story")}</small>
                </button>`;
              }).join("")}
            </div>
          </div>
        ` : ""}

        <div class="ot-pm-pl-section">
          <h3>Tagged Posts</h3>
          ${allPosts.length ? `
            <div class="ot-pm-pl-posts-grid">
              ${allPosts.map(p => {
                const m0 = Array.isArray(p.media) ? p.media[0] : null;
                const img = cleanMediaUrl(m0?.thumbnailUrl || m0?.url || (typeof m0 === "string" ? m0 : "") || p.image || "");
                return `<button type="button" class="ot-pm-pl-post-tile" data-pm-open-post="${esc(p.id)}">
                  ${img ? `<img src="${esc(img)}" alt="" loading="lazy" />` : `<span class="ot-pm-pl-post-text">${esc(String(p.caption || p.text || activePlace.label).slice(0, 64))}</span>`}
                </button>`;
              }).join("")}
            </div>
          ` : `
            <div class="ot-pm-pl-empty">
              <p>No posts tagged at ${esc(activePlace.label)} yet. Be the first to drop a moment here.</p>
            </div>
          `}
        </div>

        <div class="ot-pm-pl-section">
          <h3>Community Tips & Reviews</h3>
          <form class="ot-pm-review-form" id="ot-pm-review-form">
            <div class="ot-pm-review-stars" role="group" aria-label="Rate this place">
              ${[1, 2, 3, 4, 5].map(n => `<button type="button" class="ot-pm-star-btn${n <= selectedReviewStars ? " is-on" : ""}" data-pm-star="${n}" aria-label="${n} stars">★</button>`).join("")}
            </div>
            <div class="ot-pm-review-input-row">
              <input type="text" id="ot-pm-review-input" maxlength="220" placeholder="Share a quick tip about ${esc(activePlace.label)}…" autocomplete="off" />
              <button type="submit" class="ot-pm-review-submit">Post</button>
            </div>
          </form>
          ${localReviews.length ? `
            <div class="ot-pm-reviews-list">
              ${localReviews.slice(0, 6).map(r => `<article class="ot-pm-review-item">
                <div class="ot-pm-review-head">
                  <strong>${esc(r.author || "Member")}</strong>
                  <span class="ot-pm-review-score">${"★".repeat(Math.max(1, Math.min(5, Number(r.rating) || 5)))}</span>
                </div>
                <p>${esc(r.text || "")}</p>
              </article>`).join("")}
            </div>
          ` : ""}
        </div>
      </div>
    </section>`;
  };

  const renderBrowseDrawer = () => {
    const q = searchQuery.trim().toLowerCase();
    const isExpanded = sheetState === "expanded" || Boolean(q);

    // Filter friends matching query
    const matchingFriends = q
      ? (Array.isArray(friends) ? friends : []).filter(f =>
          `${f?.name || ""} ${f?.username || ""}`.toLowerCase().includes(q)
        ).slice(0, 6)
      : [];

    // Decide list items for current tab
    let listItems = [];
    if (q) {
      const localMatches = [...taggedPlaces, ...nearbyPlaces, ...savedPlaces]
        .filter(p => `${p.label} ${p.city || ""} ${p.category || ""}`.toLowerCase().includes(q));
      const seenIds = new Set(localMatches.map(p => p.id));
      listItems = [
        ...localMatches,
        ...searchResults.filter(p => !seenIds.has(p.id)),
      ];
    } else if (activeCategory === "saved") {
      listItems = savedPlaces;
    } else if (activeCategory === "tagged") {
      listItems = taggedPlaces;
    } else if (activeCategory === "all") {
      listItems = nearbyPlaces.length ? nearbyPlaces : [...taggedPlaces, ...FALLBACK_EXPLORE_SPOTS];
    } else {
      const filteredNearby = nearbyPlaces.filter(p => p.bucket === activeCategory);
      listItems = filteredNearby.length
        ? filteredNearby
        : FALLBACK_EXPLORE_SPOTS.filter(p => p.bucket === activeCategory);
    }

    // Store lookup map for clicks
    overlay._placeLookup = new Map();
    for (const item of [...listItems, ...taggedPlaces, ...nearbyPlaces, ...savedPlaces, ...FALLBACK_EXPLORE_SPOTS]) {
      if (item?.id) overlay._placeLookup.set(item.id, item);
    }

    const activeFriendsPreview = (Array.isArray(friends) ? friends : []).slice(0, 3);

    return `<section class="ot-pm-sheet${isExpanded ? " is-expanded" : " is-peek"}" aria-label="Explore places and friends">
      <button type="button" class="ot-pm-grab-wrap" id="ot-pm-drawer-toggle" aria-label="${isExpanded ? "Collapse places drawer" : "Expand places drawer"}">
        <span class="ot-pm-grab" aria-hidden="true"></span>
      </button>

      <div class="ot-pm-search-bar">
        ${renderIcon("search")}
        <input type="search" id="ot-pm-search-input" value="${esc(searchQuery)}" placeholder="Search places or friends…" aria-label="Search places or friends" autocomplete="off" />
        ${searchQuery ? `<button type="button" class="ot-pm-search-clear" id="ot-pm-search-clear" aria-label="Clear search">${renderIcon("close")}</button>` : ""}
      </div>

      ${isExpanded ? `
        <div class="ot-pm-cat-rail" role="tablist" aria-label="Place categories">
          ${PLACE_CATEGORIES.map(c => `<button type="button" role="tab" class="ot-pm-cat-chip${activeCategory === c.id ? " is-active" : ""}" data-pm-cat="${c.id}" aria-selected="${activeCategory === c.id}">${esc(c.label)}</button>`).join("")}
        </div>

        <div class="ot-pm-drawer-scroll">
          ${matchingFriends.length ? `
            <div class="ot-pm-section">
              <h3>Friends</h3>
              <div class="ot-pm-friends-list">
                ${matchingFriends.map(f => {
                  const av = cleanMediaUrl(f.avatar || "");
                  return `<button type="button" class="ot-pm-friend-row" data-pm-profile="${esc(f.id)}">
                    <span class="ot-pm-friend-av">${av ? `<img src="${esc(av)}" alt="" />` : esc((f.name || "F").slice(0, 1).toUpperCase())}</span>
                    <span class="ot-pm-friend-copy"><strong>${esc(f.name || f.username || "Friend")}</strong><small>@${esc(f.username || "")}</small></span>
                  </button>`;
                }).join("")}
              </div>
            </div>
          ` : ""}

          ${gpsState.status !== "active" && !q && activeCategory === "all" ? `
            <div class="ot-pm-gps-banner">
              <div class="ot-pm-gps-banner-copy">
                <strong>See real-time places around you</strong>
                <p>Turn on live GPS to discover nearby cafés, parks, nightlife, and tagged moments.</p>
              </div>
              <button type="button" class="ot-pm-gps-enable-btn" id="ot-pm-enable-gps">Enable GPS</button>
            </div>
          ` : ""}

          <div class="ot-pm-section">
            <div class="ot-pm-sec-head">
              <h3>${q ? "Search results" : activeCategory === "saved" ? "Saved places" : activeCategory === "tagged" ? "Tagged places" : gpsState.status === "active" ? `Nearby ${gpsState.cityLabel ? `· ${gpsState.cityLabel}` : "now"}` : "Popular spots"}</h3>
              ${nearbyLoading || searchLoading ? `<span class="ot-pm-loading-dot">Updating…</span>` : ""}
            </div>
            ${listItems.length ? `
              <div class="ot-pm-places-list">
                ${listItems.slice(0, 18).map(renderPlaceRow).join("")}
              </div>
            ` : `
              <div class="ot-pm-empty-state">
                <p>${activeCategory === "saved" ? "Bookmark any place on the map to find it fast later." : "No matching places found yet. Try searching any city, café, or landmark."}</p>
              </div>
            `}
          </div>

          ${!q ? `
            <div class="ot-pm-invite-card">
              <div class="ot-pm-invite-map-stage" aria-hidden="true">
                <span class="ot-pm-invite-photo-card"></span>
                ${activeFriendsPreview.length
                  ? activeFriendsPreview.map((f, idx) => {
                      const av = cleanMediaUrl(f?.avatar || "");
                      return `<span class="ot-pm-invite-pin is-pos-${idx}">${av ? `<img src="${esc(av)}" alt="" />` : esc((f?.name || "F").slice(0, 1).toUpperCase())}</span>`;
                    }).join("")
                  : `<span class="ot-pm-invite-pin is-pos-0">A</span><span class="ot-pm-invite-pin is-pos-1">M</span><span class="ot-pm-invite-pin is-pos-2">K</span>`}
              </div>
              <h4>Places are better with friends</h4>
              <p>Invite friends to see live spots nearby and drop stories on the map together.</p>
              <button type="button" class="ot-pm-invite-btn" id="ot-pm-invite-friends">Invite friends</button>
            </div>
          ` : ""}
        </div>
      ` : ""}
    </section>`;
  };

  const renderPrivacySheet = () => {
    if (!privacySheetOpen) return "";
    const selectedSet = new Set(Array.isArray(privacy.selectedFriendIds) ? privacy.selectedFriendIds.map(String) : []);
    const selectedCount = selectedSet.size;
    const statusBannerText = privacy.audience === "none"
      ? "You are not sharing your location."
      : privacy.audience === "only-these"
        ? (selectedCount ? `Sharing live location with ${selectedCount} selected ${selectedCount === 1 ? "friend" : "friends"}.` : "Pick friends below to share your live location.")
        : `Sharing live location with ${audienceLabel(privacy.audience)}.`;
    const friendList = Array.isArray(friends) ? friends : [];

    return `<div class="ot-pm-modal-backdrop" id="ot-pm-privacy-backdrop">
      <div class="ot-pm-privacy-banner${privacy.audience === "none" ? " is-off" : " is-on"}">
        <span class="ot-pm-privacy-banner-ic" aria-hidden="true">${privacy.audience === "none" ? PRIVACY_SVGS.locOff : renderIcon("location")}</span>
        <span>${esc(statusBannerText)}</span>
      </div>
      <section class="ot-pm-privacy-sheet" role="dialog" aria-label="Who can see your location">
        <span class="ot-pm-grab" aria-hidden="true"></span>
        <h2>Who can see your location</h2>
        <p class="ot-pm-privacy-sub">When you share, your live location updates only while you use Places Map and automatically clears after 24 hours of inactivity.</p>
        <div class="ot-pm-privacy-options" role="radiogroup" aria-label="Location sharing audience">
          <button type="button" class="ot-pm-privacy-row" role="radio" aria-checked="${privacy.audience === "friends"}" data-pm-audience="friends">
            <span class="ot-pm-privacy-orb is-friends">${PRIVACY_SVGS.friends}</span>
            <span class="ot-pm-privacy-copy"><strong>Friends</strong><small>People you follow back</small></span>
            <span class="ot-pm-radio${privacy.audience === "friends" ? " is-checked" : ""}"></span>
          </button>
          <div class="ot-pm-privacy-row-wrap">
            <button type="button" class="ot-pm-privacy-row" role="radio" aria-checked="${privacy.audience === "close-friends"}" data-pm-audience="close-friends">
              <span class="ot-pm-privacy-orb is-close-friends">${PRIVACY_SVGS.star}</span>
              <span class="ot-pm-privacy-copy"><strong>Close Friends</strong><small class="ot-pm-cf-link" data-pm-manage-cf>${closeFriendIds.size ? `${closeFriendIds.size} in Close Friends · Edit ›` : "Choose people ›"}</small></span>
              <span class="ot-pm-radio is-cf${privacy.audience === "close-friends" ? " is-checked" : ""}"></span>
            </button>
          </div>
          <button type="button" class="ot-pm-privacy-row" role="radio" aria-checked="${privacy.audience === "only-these"}" data-pm-audience="only-these">
            <span class="ot-pm-privacy-orb is-selected">${PRIVACY_SVGS.person}</span>
            <span class="ot-pm-privacy-copy"><strong>Only these friends</strong><small>${selectedCount ? `${selectedCount} selected` : "Pick specific friends"}</small></span>
            <span class="ot-pm-radio${privacy.audience === "only-these" ? " is-checked" : ""}"></span>
          </button>
          ${privacy.audience === "only-these" ? `
            <div class="ot-pm-friend-picker" role="group" aria-label="Choose friends who can see your location">
              ${friendList.length ? friendList.slice(0, 12).map(f => {
                const fid = String(f.id);
                const checked = selectedSet.has(fid);
                const av = cleanMediaUrl(f.avatar || "");
                return `<button type="button" class="ot-pm-fp-row${checked ? " is-picked" : ""}" data-pm-toggle-friend="${esc(fid)}" aria-pressed="${checked}">
                  <span class="ot-pm-fp-av">${av ? `<img src="${esc(av)}" alt="" />` : esc((f.name || "F").slice(0, 1).toUpperCase())}</span>
                  <span class="ot-pm-fp-name">${esc(f.name || f.username || "Friend")}</span>
                  <span class="ot-pm-fp-check" aria-hidden="true">${checked ? "✓" : ""}</span>
                </button>`;
              }).join("") : `<p class="ot-pm-fp-empty">Follow friends to pick specific people here.</p>`}
            </div>
          ` : ""}
          <button type="button" class="ot-pm-privacy-row" role="radio" aria-checked="${privacy.audience === "none"}" data-pm-audience="none">
            <span class="ot-pm-privacy-orb is-none">${PRIVACY_SVGS.locOff}</span>
            <span class="ot-pm-privacy-copy"><strong>No one</strong><small>Don’t share location</small></span>
            <span class="ot-pm-radio${privacy.audience === "none" ? " is-checked" : ""}"></span>
          </button>
        </div>
        <button type="button" class="ot-pm-primary-btn" id="ot-pm-privacy-done">Done</button>
      </section>
    </div>`;
  };

  const renderIntroModal = () => {
    if (!introVisible) return "";
    const trio = [me, ...(Array.isArray(friends) ? friends : [])].filter(Boolean).slice(0, 3);
    return `<div class="ot-pm-modal-backdrop is-center" id="ot-pm-intro-backdrop">
      <section class="ot-pm-intro-card" role="dialog" aria-label="Welcome to Places Map">
        <div class="ot-pm-intro-trio" aria-hidden="true">
          ${trio.map((p, i) => {
            const av = cleanMediaUrl(p?.avatar || "");
            return `<span class="ot-pm-intro-av is-i-${i}">${av ? `<img src="${esc(av)}" alt="" />` : esc((p?.name || "O").slice(0, 1).toUpperCase())}</span>`;
          }).join("")}
        </div>
        <h2>See what everyone’s up to</h2>
        <ul class="ot-pm-intro-list">
          <li><span class="ot-pm-intro-ic">${renderIcon("officialFriendsGroup")}</span><span><strong>Catch up with friends</strong> and explore live spots around you.</span></li>
          <li><span class="ot-pm-intro-ic">${renderIcon("globe")}</span><span><strong>Discover tagged places and posts.</strong> See real-time cafés, parks, and moments nearby.</span></li>
          <li><span class="ot-pm-intro-ic">${renderIcon("lock")}</span><span><strong>Private by default.</strong> No one sees your location until you choose to share it.</span></li>
          <li><span class="ot-pm-intro-ic">${renderIcon("star")}</span><span><strong>Share with people you trust.</strong> Switch between Friends, Close Friends, or No one anytime.</span></li>
        </ul>
        <button type="button" class="ot-pm-primary-btn" id="ot-pm-intro-next">Next</button>
      </section>
    </div>`;
  };

  const renderHudAndSheets = () => {
    const focusedInput = layer.querySelector("#ot-pm-search-input");
    const wasSearchFocused = focusedInput && document.activeElement === focusedInput;
    const caretPos = wasSearchFocused ? focusedInput.selectionStart : null;

    layer.innerHTML = `
      <header class="ot-pm-top-hud">
        <button type="button" class="ot-pm-orb" id="ot-pm-back" aria-label="Close Places Map">${renderIcon("back")}</button>
        ${renderGpsStatusPill()}
        <div class="ot-pm-right-orbs">
          <button type="button" class="ot-pm-orb${privacy.audience !== "none" ? " is-sharing" : ""}" id="ot-pm-settings" aria-label="Location privacy settings" title="Who can see your location">
            ${renderIcon("gear")}
            ${gpsState.status !== "active" ? `<span class="ot-pm-orb-warn" aria-hidden="true">!</span>` : ""}
          </button>
          <button type="button" class="ot-pm-orb${gpsState.status === "active" ? " is-gps-on" : ""}" id="ot-pm-recenter" aria-label="Center on my live GPS location" title="My live location">
            ${renderIcon("locate")}
          </button>
          <button type="button" class="ot-pm-orb${activeCategory === "saved" ? " is-active-saved" : ""}" id="ot-pm-saved-btn" aria-label="Saved places" title="Saved places">
            ${renderIcon("bookmark", { filled: activeCategory === "saved" })}
            ${savedPlaces.length ? `<span class="ot-pm-orb-dot" aria-hidden="true"></span>` : ""}
          </button>
        </div>
      </header>

      ${sheetState === "place" && activePlace ? renderPlaceLandingSheet() : renderBrowseDrawer()}
      ${renderPrivacySheet()}
      ${renderIntroModal()}
    `;

    // Bind Top HUD
    layer.querySelector("#ot-pm-back").onclick = () => {
      if (activePlace && !initialPlace) {
        activePlace = null;
        sheetState = "peek";
        renderHudAndSheets();
      } else {
        close();
      }
    };

    layer.querySelector("#ot-pm-status-btn").onclick = () => {
      if (gpsState.status !== "active") {
        requestRealTimeGps({ fly: true });
      } else {
        privacySheetOpen = true;
        renderHudAndSheets();
      }
    };

    layer.querySelector("#ot-pm-settings").onclick = () => {
      privacySheetOpen = true;
      renderHudAndSheets();
    };

    layer.querySelector("#ot-pm-recenter").onclick = () => {
      if (gpsState.status === "active" && gpsState.lat !== null && gpsState.lon !== null) {
        mapController?.flyTo(gpsState.lon, gpsState.lat, 14.2);
        void loadNearbyForGps(gpsState.lat, gpsState.lon, activeCategory);
      } else {
        requestRealTimeGps({ fly: true });
      }
    };

    layer.querySelector("#ot-pm-saved-btn").onclick = () => {
      activePlace = null;
      activeCategory = activeCategory === "saved" ? "all" : "saved";
      sheetState = "expanded";
      renderHudAndSheets();
    };

    // Bind Browse Drawer
    const drawerToggle = layer.querySelector("#ot-pm-drawer-toggle");
    if (drawerToggle) {
      drawerToggle.onclick = () => {
        sheetState = sheetState === "expanded" ? "peek" : "expanded";
        renderHudAndSheets();
      };
    }

    const searchInput = layer.querySelector("#ot-pm-search-input");
    if (searchInput) {
      searchInput.onfocus = () => {
        if (sheetState !== "expanded") {
          sheetState = "expanded";
          renderHudAndSheets();
          requestAnimationFrame(() => layer.querySelector("#ot-pm-search-input")?.focus());
        }
      };
      searchInput.oninput = e => {
        searchQuery = e.target.value;
        sheetState = "expanded";
        clearTimeout(searchTimer);
        const q = searchQuery.trim();
        if (q.length < 2) {
          searchResults = [];
          searchLoading = false;
          renderHudAndSheets();
          return;
        }
        searchLoading = true;
        renderHudAndSheets();
        searchTimer = setTimeout(async () => {
          const hits = await searchWorldwidePlacesFree(q, gpsState.lat !== null ? gpsState : null);
          if (searchQuery.trim() !== q) return;
          searchResults = hits;
          searchLoading = false;
          renderHudAndSheets();
        }, 280);
      };
      if (wasSearchFocused) {
        searchInput.focus();
        if (caretPos !== null) {
          try { searchInput.setSelectionRange(caretPos, caretPos); } catch {}
        }
      }
    }

    const searchClear = layer.querySelector("#ot-pm-search-clear");
    if (searchClear) {
      searchClear.onclick = () => {
        searchQuery = "";
        searchResults = [];
        searchLoading = false;
        renderHudAndSheets();
      };
    }

    layer.querySelectorAll("[data-pm-cat]").forEach(btn => {
      btn.onclick = () => {
        activeCategory = btn.dataset.pmCat || "all";
        sheetState = "expanded";
        renderHudAndSheets();
        if (gpsState.status === "active" && ["all", "food", "nightlife", "parks", "culture"].includes(activeCategory)) {
          void loadNearbyForGps(gpsState.lat, gpsState.lon, activeCategory);
        }
      };
    });

    const enableGpsBtn = layer.querySelector("#ot-pm-enable-gps");
    if (enableGpsBtn) enableGpsBtn.onclick = () => requestRealTimeGps({ fly: true });

    layer.querySelectorAll("[data-pm-open-place]").forEach(row => {
      row.onclick = e => {
        if (e.target.closest("[data-pm-toggle-save]")) return;
        const hit = overlay._placeLookup?.get(row.dataset.pmOpenPlace);
        if (hit) void openPlaceLanding(hit);
      };
    });

    layer.querySelectorAll("[data-pm-toggle-save]").forEach(btn => {
      btn.onclick = e => {
        e.stopPropagation();
        const hit = overlay._placeLookup?.get(btn.dataset.pmToggleSave);
        if (hit) {
          toggleSavePlace(hit);
          renderHudAndSheets();
        }
      };
    });

    layer.querySelectorAll("[data-pm-profile]").forEach(btn => {
      btn.onclick = () => {
        const uid = btn.dataset.pmProfile;
        if (uid && typeof onOpenProfile === "function") {
          close();
          onOpenProfile(uid);
        }
      };
    });

    const inviteBtn = layer.querySelector("#ot-pm-invite-friends");
    if (inviteBtn) {
      inviteBtn.onclick = () => {
        if (typeof onFindFriends === "function") {
          close();
          onFindFriends();
        } else {
          toast("Share your link with friends to explore together!");
        }
      };
    }

    // Bind Place Landing Sheet
    const closePlaceBtn = layer.querySelector("#ot-pm-close-place");
    if (closePlaceBtn) {
      closePlaceBtn.onclick = () => {
        activePlace = null;
        sheetState = "peek";
        syncMapVisuals();
        renderHudAndSheets();
      };
    }
    const placeGrab = layer.querySelector("#ot-pm-place-back-bar");
    if (placeGrab) {
      placeGrab.onclick = () => {
        activePlace = null;
        sheetState = "peek";
        syncMapVisuals();
        renderHudAndSheets();
      };
    }
    const postHereBtn = layer.querySelector("#ot-pm-pl-post-story");
    if (postHereBtn && activePlace) {
      postHereBtn.onclick = () => {
        const target = { ...activePlace };
        close();
        if (typeof onCreateStoryAtPlace === "function") {
          onCreateStoryAtPlace(target);
        } else if (typeof onPickPlaceForStory === "function") {
          onPickPlaceForStory(target);
        }
      };
    }
    const savePlaceBtn = layer.querySelector("#ot-pm-pl-save");
    if (savePlaceBtn && activePlace) {
      savePlaceBtn.onclick = () => {
        toggleSavePlace(activePlace);
        renderHudAndSheets();
      };
    }
    const dirBtn = layer.querySelector("#ot-pm-pl-directions");
    if (dirBtn && activePlace) {
      dirBtn.onclick = () => {
        const url = `https://www.openstreetmap.org/directions?to=${encodeURIComponent(`${activePlace.lat},${activePlace.lon}`)}`;
        try { navigator.clipboard?.writeText(url); } catch {}
        toast(`Directions link copied for ${activePlace.label}`);
      };
    }
    const sharePlaceBtn = layer.querySelector("#ot-pm-pl-share");
    if (sharePlaceBtn && activePlace) {
      sharePlaceBtn.onclick = () => {
        const shareText = `${activePlace.label}${activePlace.city ? ` · ${activePlace.city}` : ""}`;
        if (navigator.share) {
          navigator.share({ title: activePlace.label, text: shareText }).catch(() => {});
        } else {
          try { navigator.clipboard?.writeText(shareText); } catch {}
          toast(`Copied ${activePlace.label}`);
        }
      };
    }
    layer.querySelectorAll("[data-pm-open-story]").forEach(btn => {
      btn.onclick = () => {
        const uid = btn.dataset.pmOpenStory;
        const sid = btn.dataset.pmStoryId;
        close();
        onOpenStory(uid, sid);
      };
    });
    layer.querySelectorAll("[data-pm-open-post]").forEach(btn => {
      btn.onclick = () => {
        const pid = btn.dataset.pmOpenPost;
        if (pid && typeof onOpenPost === "function") {
          close();
          onOpenPost(pid);
        }
      };
    });
    layer.querySelectorAll("[data-pm-star]").forEach(btn => {
      btn.onclick = () => {
        selectedReviewStars = Number(btn.dataset.pmStar) || 5;
        renderHudAndSheets();
      };
    });
    const reviewForm = layer.querySelector("#ot-pm-review-form");
    if (reviewForm && activePlace) {
      reviewForm.onsubmit = e => {
        e.preventDefault();
        const input = layer.querySelector("#ot-pm-review-input");
        const text = String(input?.value || "").trim();
        if (!text) return;
        addLocalReviewForPlace(activePlace.id, {
          author: me?.name || me?.username || "You",
          rating: selectedReviewStars,
          text,
          createdAt: Date.now(),
        });
        toast("Review added!");
        renderHudAndSheets();
      };
    }

    // Bind Location Privacy Sheet
    const privacyBackdrop = layer.querySelector("#ot-pm-privacy-backdrop");
    if (privacyBackdrop) {
      privacyBackdrop.onclick = e => {
        if (e.target === privacyBackdrop) {
          privacySheetOpen = false;
          renderHudAndSheets();
        }
      };
    }
    layer.querySelectorAll("[data-pm-audience]").forEach(btn => {
      btn.onclick = e => {
        if (e.target.closest("[data-pm-manage-cf]") && typeof onManageCloseFriends === "function") {
          e.stopPropagation();
          close();
          onManageCloseFriends();
          return;
        }
        const nextAud = btn.dataset.pmAudience || "none";
        privacy = { ...privacy, audience: nextAud };
        writePrivacyState(privacy);
        if (nextAud !== "none" && gpsState.status !== "active") {
          requestRealTimeGps({ fly: true, silent: true });
        }
        renderHudAndSheets();
      };
    });
    layer.querySelectorAll("[data-pm-toggle-friend]").forEach(btn => {
      btn.onclick = () => {
        const fid = String(btn.dataset.pmToggleFriend || "");
        if (!fid) return;
        const set = new Set(Array.isArray(privacy.selectedFriendIds) ? privacy.selectedFriendIds.map(String) : []);
        if (set.has(fid)) set.delete(fid);
        else set.add(fid);
        privacy = { ...privacy, selectedFriendIds: [...set] };
        writePrivacyState(privacy);
        renderHudAndSheets();
      };
    });
    const privacyDone = layer.querySelector("#ot-pm-privacy-done");
    if (privacyDone) {
      privacyDone.onclick = () => {
        privacySheetOpen = false;
        toast(privacy.audience === "none" ? "Location sharing paused" : `Location shared with ${audienceLabel(privacy.audience)}`);
        renderHudAndSheets();
      };
    }

    // Bind First-Visit Onboarding
    const introBackdrop = layer.querySelector("#ot-pm-intro-backdrop");
    if (introBackdrop) {
      introBackdrop.onclick = e => { if (e.target === introBackdrop) dismissIntro(); };
    }
    const introNext = layer.querySelector("#ot-pm-intro-next");
    if (introNext) introNext.onclick = dismissIntro;
  };

  renderHudAndSheets();

  // Mount live interactive MapLibre map
  const mapHost = overlay.querySelector("#ot-pm-map");
  const initialCenter = activePlace && Number.isFinite(Number(activePlace.lon)) && Number.isFinite(Number(activePlace.lat))
    ? [Number(activePlace.lon), Number(activePlace.lat)]
    : [-96.8, 37.8];
  const initialZoom = activePlace && Number.isFinite(Number(activePlace.lat)) ? 14.2 : 3.4;

  void mountPlacesMap(mapHost, {
    places: taggedPlaces.filter(p => p.lat !== null && p.lon !== null),
    selectedId: activePlace?.id || "",
    storyMarkers: collectMapMarkers(),
    theme: "snap",
    initialCenter,
    initialZoom,
    cooperativeGestures: false,
    signal: abortController.signal,
    onSelect: place => {
      void openPlaceLanding(place);
    },
    onStorySelect: marker => {
      if (marker?.rawPlace) void openPlaceLanding(marker.rawPlace);
      else if (marker?.authorId && marker?.storyId) {
        close();
        onOpenStory(marker.authorId, marker.storyId);
      }
    },
  }).then(ctrl => {
    mapController = ctrl;
    syncMapVisuals();
    if (activePlace && (activePlace.lat === null || activePlace.lon === null)) {
      void openPlaceLanding(activePlace);
    }
    // Automatically request real-time GPS on open (silently if not yet granted)
    requestRealTimeGps({ fly: !activePlace, silent: true });
    if (cleanInitialQuery.length >= 2) {
      void searchWorldwidePlacesFree(cleanInitialQuery).then(hits => {
        if (searchQuery.trim() !== cleanInitialQuery) return;
        searchResults = hits;
        searchLoading = false;
        renderHudAndSheets();
      }).catch(() => {
        searchLoading = false;
        renderHudAndSheets();
      });
    }
  }).catch(() => {});

  return { close };
}

export const openUnifiedPlacesMap = openStoryMapOverlay;
