import type {
  ActionmojiStatus,
  FootstepStop,
  MapFriend,
  MapPrivacyConfig,
  MapStoryItem,
  MapThemeId,
  MapVenue,
  PlaceReviewItem,
} from "./types";

export const MAP_STYLE_OPTIONS: {
  id: MapThemeId;
  name: string;
  desc: string;
  swatch: string;
}[] = [
  {
    id: "daylight",
    name: "Daylight",
    desc: "Crisp daylight streets",
    swatch: "linear-gradient(135deg,#e0f2fe,#bbf7d0)",
  },
  {
    id: "sunset",
    name: "Sunset",
    desc: "Warm dusk twilight",
    swatch: "linear-gradient(135deg,#f59e0b,#db2777,#1e1b4b)",
  },
  {
    id: "night",
    name: "Midnight",
    desc: "Deep night contrast",
    swatch: "linear-gradient(135deg,#0f172a,#1e3a5f,#0891b2)",
  },
  {
    id: "terrain",
    name: "Terrain",
    desc: "Topographic outdoor view",
    swatch: "linear-gradient(135deg,#d9f99d,#a7f3d0,#93c5fd)",
  },
];

export const ACTIONMOJI_OPTIONS: ActionmojiStatus[] = [
  { id: "listening", emoji: "", label: "Listening", glow: "cyan" },
  { id: "coffee", emoji: "", label: "Coffee", glow: "gold" },
  { id: "moving", emoji: "", label: "On the move", glow: "emerald" },
  { id: "sleeping", emoji: "", label: "Sleeping", glow: "cyan" },
  { id: "music", emoji: "", label: "Live Music", glow: "rose" },
  { id: "food", emoji: "", label: "Food Run", glow: "gold" },
  { id: "exploring", emoji: "", label: "Exploring", glow: "rose" },
];

export const QUICK_VIBE_TAGS = [
  "#Aesthetic",
  "#GreatFood",
  "#Crowded",
  "#LateNight",
  "#PhotoSpot",
  "#Under20",
  "#HiddenGem",
  "#GoodMusic",
];

export const COMPOSER_STICKERS = ["🔥", "☕", "🎵", "✨", "📍", "🌮", "🏖️", "🙌", "💫", "🎧"];

export const STORY_MEDIA = {
  coffee: "/map-stories/map_story_coffee_lab_1796244386911.jpg",
  rooftop: "/map-stories/map_story_rooftop_vinyl_1796244387208.jpg",
  bayfront: "/map-stories/map_story_bayfront_sunset_1796244388570.jpg",
  market: "/map-stories/map_story_night_market_1796244389695.jpg",
  art: "/map-stories/map_story_art_courtyard_1796244389679.jpg",
  city: "/community-media/comm_trend_city_1796238796623.jpg",
  food: "/community-media/comm_trend_food_1796238797720.jpg",
  music: "/community-media/comm_trend_music_1796238797032.jpg",
  fitness: "/community-media/comm_trend_fitness_1796238796338.jpg",
};

export const COMPOSER_SCENE_PRESETS: { id: string; label: string; url: string }[] = [];

export const DEFAULT_PRIVACY: MapPrivacyConfig = {
  ghostMode: false,
  ghostDuration: "3h",
  ghostUntil: 0,
  audience: "all",
  excludedFriendIds: [],
  whitelistFriendIds: [],
  precision: "exact",
};

const PRIVACY_KEY = "oldtime_map_stories_privacy_v2";
const SAVED_VENUES_KEY = "oldtime_places_saved_v2";
const USER_STORIES_KEY = "oldtime_map_user_stories_v3";
const USER_REVIEWS_KEY = "oldtime_map_user_reviews_v3";

export function readPrivacyConfig(): MapPrivacyConfig {
  try {
    const raw = localStorage.getItem(PRIVACY_KEY);
    if (!raw) return { ...DEFAULT_PRIVACY };
    const parsed = JSON.parse(raw);
    const ghostUntil = Number(parsed?.ghostUntil) || 0;
    let ghostMode = Boolean(parsed?.ghostMode);
    if (ghostMode && parsed?.ghostDuration !== "always" && ghostUntil > 0 && Date.now() > ghostUntil) {
      ghostMode = false;
    }
    return {
      ghostMode,
      ghostDuration: ["3h", "24h", "always"].includes(parsed?.ghostDuration) ? parsed.ghostDuration : "3h",
      ghostUntil: ghostMode ? ghostUntil : 0,
      audience: ["all", "except", "only"].includes(parsed?.audience) ? parsed.audience : "all",
      excludedFriendIds: Array.isArray(parsed?.excludedFriendIds) ? parsed.excludedFriendIds : [],
      whitelistFriendIds: Array.isArray(parsed?.whitelistFriendIds) ? parsed.whitelistFriendIds : [],
      precision: parsed?.precision === "approx_500m" ? "approx_500m" : "exact",
    };
  } catch {
    return { ...DEFAULT_PRIVACY };
  }
}

export function writePrivacyConfig(cfg: MapPrivacyConfig) {
  try {
    localStorage.setItem(PRIVACY_KEY, JSON.stringify(cfg));
  } catch {
    // Ignore storage quota errors
  }
}

export function readSavedVenueIds(): string[] {
  try {
    const raw = localStorage.getItem(SAVED_VENUES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.map((p: any) => (typeof p === "string" ? p : String(p?.id || ""))).filter(Boolean);
  } catch {
    return [];
  }
}

export function writeSavedVenueIds(ids: string[]) {
  try {
    localStorage.setItem(SAVED_VENUES_KEY, JSON.stringify(ids.slice(0, 80)));
  } catch {
    // Ignore
  }
}

export function readPersistedUserStories(): MapStoryItem[] {
  try {
    const raw = localStorage.getItem(USER_STORIES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    const now = Date.now();
    return Array.isArray(parsed)
      ? parsed.filter((s: MapStoryItem) => s && s.id && (!s.expiresAt || s.expiresAt > now))
      : [];
  } catch {
    return [];
  }
}

export function writePersistedUserStories(items: MapStoryItem[]) {
  try {
    localStorage.setItem(USER_STORIES_KEY, JSON.stringify(items.slice(0, 40)));
  } catch {
    // Ignore
  }
}

export function readPersistedUserReviews(): PlaceReviewItem[] {
  try {
    const raw = localStorage.getItem(USER_REVIEWS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writePersistedUserReviews(items: PlaceReviewItem[]) {
  try {
    localStorage.setItem(USER_REVIEWS_KEY, JSON.stringify(items.slice(0, 60)));
  } catch {
    // Ignore
  }
}

export function formatRelativeAge(ts: number): string {
  const diffMin = Math.max(0, Math.floor((Date.now() - ts) / 60_000));
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const hrs = Math.floor(diffMin / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export function haversineMiles(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 3958.8;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

export function formatDistance(miles: number): string {
  if (!Number.isFinite(miles)) return "Nearby";
  if (miles < 0.1) return "Nearby";
  if (miles < 10) return `${miles.toFixed(1)} mi`;
  return `${Math.round(miles)} mi`;
}

function cleanAvatar(url?: string): string {
  const s = String(url || "").trim();
  if (!s || /avatar\.svg$/i.test(s) || /^oldtime-media:/i.test(s)) return "";
  return s;
}

const AVATAR_PALETTE = ["#0ea5e9", "#f43f5e", "#f59e0b", "#10b981", "#8b5cf6", "#ec4899"];

export function buildLiveFriends(
  anchor: { lat: number; lon: number; city: string },
  rawFriends: any[],
  me: any
): MapFriend[] {
  const closeSet = new Set(Array.isArray(me?.closeFriends) ? me.closeFriends.map(String) : []);
  const myId = String(me?.id || "");
  const realOnes = (Array.isArray(rawFriends) ? rawFriends : []).filter((f) => {
    if (!f || !f.id || String(f.id) === myId) return false;
    const lat = Number(f.lat ?? f.location?.lat);
    const lon = Number(f.lon ?? f.location?.lon);
    return Number.isFinite(lat) && Number.isFinite(lon);
  });

  return realOnes.map((real, idx) => {
    const lat = Number(real.lat ?? real.location?.lat);
    const lon = Number(real.lon ?? real.location?.lon);
    const fullName = String(real.name || real.displayName || real.username || "Friend");
    const firstName = fullName.split(/\s+/)[0] || fullName;
    const id = String(real.id);
    const isClose = closeSet.has(id);
    return {
      id,
      name: fullName,
      firstName,
      username: String(real.username || firstName.toLowerCase()),
      avatarUrl: cleanAvatar(real.avatar || real.avatarUrl),
      avatarBg: AVATAR_PALETTE[idx % AVATAR_PALETTE.length],
      neighborhood: String(real.neighborhood || real.city || anchor.city || "Nearby"),
      city: String(real.city || anchor.city || ""),
      lat,
      lon,
      distanceLabel: formatDistance(haversineMiles(anchor.lat, anchor.lon, lat, lon)),
      isLive: Boolean(real.isLive ?? true),
      lastSeenLabel: real.lastSeenLabel ? String(real.lastSeenLabel) : "Live",
      batteryPct: Number.isFinite(Number(real.batteryPct)) ? Number(real.batteryPct) : 100,
      charging: Boolean(real.charging),
      actionmoji: ACTIONMOJI_OPTIONS[0],
      isCloseFriend: isClose,
      sharingLiveWithMe: Boolean(real.sharingLiveWithMe ?? true),
      iShareLiveWithThem: isClose,
      locationRequested: false,
    };
  });
}

export function buildSeedVenues(
  anchor: { lat: number; lon: number; city: string },
  persistedStories: MapStoryItem[],
  persistedReviews: PlaceReviewItem[]
): MapVenue[] {
  const venueMap = new Map<string, MapVenue>();
  const city = anchor.city || "Nearby";

  const ensureVenue = (
    venueId: string,
    venueName: string,
    venueCity: string,
    lat: number,
    lon: number,
    coverUrl: string
  ): MapVenue => {
    const existing = venueMap.get(venueId);
    if (existing) {
      if (!existing.coverUrl && coverUrl) existing.coverUrl = coverUrl;
      return existing;
    }
    const vLat = Number.isFinite(lat) ? lat : anchor.lat;
    const vLon = Number.isFinite(lon) ? lon : anchor.lon;
    const created: MapVenue = {
      id: venueId,
      name: venueName || city || "Local Spot",
      category: "Spot",
      neighborhood: venueCity || city,
      city: venueCity || city,
      address: venueCity || city,
      lat: vLat,
      lon: vLon,
      distanceLabel: formatDistance(haversineMiles(anchor.lat, anchor.lon, vLat, vLon)),
      isOpen: true,
      hoursLabel: "Live now",
      rating: 0,
      reviewCount: 0,
      priceLevel: "",
      vibePills: [],
      coverUrl: coverUrl || "",
      emoji: "",
      gradient: "linear-gradient(155deg,#18181b,#27272a,#3f3f46)",
      stories: [],
      reviews: [],
    };
    venueMap.set(venueId, created);
    return created;
  };

  for (const story of persistedStories) {
    if (!story || story.visibility !== "public_map_24h") continue;
    const venue = ensureVenue(
      story.venueId,
      story.venueName,
      story.venueCity || city,
      story.lat,
      story.lon,
      story.mediaUrl
    );
    venue.stories.push(story);
  }

  for (const review of persistedReviews) {
    if (!review || !review.venueId) continue;
    const venue = ensureVenue(
      review.venueId,
      venueMap.get(review.venueId)?.name || city || "Local Spot",
      city,
      anchor.lat,
      anchor.lon,
      review.mediaUrl
    );
    venue.reviews.push(review);
    if (Array.isArray(review.vibeTags)) {
      for (const tag of review.vibeTags) {
        const clean = tag.replace(/^#/, "");
        if (clean && !venue.vibePills.includes(clean) && venue.vibePills.length < 4) {
          venue.vibePills.push(clean);
        }
      }
    }
  }

  return Array.from(venueMap.values()).map((venue) => {
    const reviewCount = venue.reviews.length;
    const rating = reviewCount
      ? Number(
          (
            venue.reviews.reduce((acc, r) => acc + Number(r.rating || 5), 0) / reviewCount
          ).toFixed(1)
        )
      : 0;
    return {
      ...venue,
      rating,
      reviewCount,
    };
  });
}

export function buildHeatmapPoints(
  _anchor: { lat: number; lon: number },
  venues: MapVenue[]
): { lat: number; lon: number; weight: number }[] {
  if (!venues.length) return [];
  const pts: { lat: number; lon: number; weight: number }[] = [];
  venues.forEach((v, idx) => {
    if (!v.stories.length) return;
    const intensity = Math.min(1.4, 0.6 + v.stories.length * 0.22);
    pts.push({ lat: v.lat, lon: v.lon, weight: intensity });
    const spread = 0.0022;
    const rings = Math.max(4, v.stories.length * 2 + 2);
    for (let i = 0; i < rings; i += 1) {
      const angle = (i / rings) * Math.PI * 2 + idx * 0.5;
      const r = spread * (0.45 + ((i * 37) % 100) / 140);
      pts.push({
        lat: v.lat + Math.sin(angle) * r,
        lon: v.lon + Math.cos(angle) * r,
        weight: intensity * 0.65,
      });
    }
  });
  return pts;
}

export function buildMyFootsteps(_anchor: { lat: number; lon: number }): FootstepStop[] {
  return [];
}
