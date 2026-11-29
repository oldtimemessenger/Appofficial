// New Heights — Activity persistence, GPS math, Group Live sessions,
// Friend Activity Requests, and curated 3D skyline routes.

const STORAGE_PREFIX = "new_heights_activities_v2:";
const REQUESTS_PREFIX = "new_heights_requests_v1:";
const EARTH_RADIUS_MILES = 3958.7613;

export const PACE_SPORTS = {
  run: {
    id: "run",
    label: "Run",
    noun: "Run",
    tagline: "Pace · Distance · Calories",
    accent: "#ff5526",
    accentGlow: "#ff8c42",
    accentSoft: "rgba(255, 85, 38, 0.18)",
    defaultSpeedMph: 7.4,
    caloriesPerMile: 108,
    stepsPerMile: 1620,
  },
  ride: {
    id: "ride",
    label: "Ride",
    noun: "Ride",
    tagline: "Speed · Elevation · Distance",
    accent: "#38bdf8",
    accentGlow: "#7dd3fc",
    accentSoft: "rgba(56, 189, 248, 0.18)",
    defaultSpeedMph: 16.2,
    caloriesPerMile: 44,
    stepsPerMile: 0,
  },
  walk: {
    id: "walk",
    label: "Walk",
    noun: "Walk",
    tagline: "Steps · Distance · Duration",
    accent: "#10f29a",
    accentGlow: "#6ee7b7",
    accentSoft: "rgba(16, 242, 154, 0.18)",
    defaultSpeedMph: 3.4,
    caloriesPerMile: 82,
    stepsPerMile: 2140,
  },
};

export const DEMO_ROUTES = {
  miami_brickell: {
    id: "miami_brickell",
    name: "Brickell Bayfront Loop",
    location: "Miami, Florida",
    sport: "run",
    waypoints: [
      [-80.1916, 25.7614, 3.2],
      [-80.1904, 25.7629, 3.8],
      [-80.1893, 25.7646, 4.1],
      [-80.1886, 25.7664, 4.5],
      [-80.1882, 25.7685, 5.2],
      [-80.1886, 25.7704, 5.6],
      [-80.1874, 25.7719, 4.9],
      [-80.1862, 25.7736, 4.2],
      [-80.1860, 25.7755, 3.8],
      [-80.1876, 25.7764, 4.4],
      [-80.1896, 25.7758, 5.0],
      [-80.1912, 25.7740, 5.4],
      [-80.1918, 25.7716, 4.8],
      [-80.1924, 25.7690, 4.3],
      [-80.1930, 25.7662, 4.0],
      [-80.1928, 25.7636, 3.6],
      [-80.1916, 25.7614, 3.2],
    ],
  },
  nyc_midtown: {
    id: "nyc_midtown",
    name: "Midtown Skyline Ride",
    location: "New York, New York",
    sport: "ride",
    waypoints: [
      [-73.9857, 40.7580, 16.0],
      [-73.9835, 40.7612, 18.4],
      [-73.9814, 40.7644, 21.5],
      [-73.9792, 40.7669, 24.8],
      [-73.9760, 40.7656, 26.2],
      [-73.9730, 40.7643, 22.9],
      [-73.9714, 40.7618, 19.6],
      [-73.9734, 40.7589, 17.8],
      [-73.9756, 40.7560, 16.4],
      [-73.9776, 40.7532, 15.2],
      [-73.9808, 40.7545, 17.0],
      [-73.9838, 40.7558, 18.2],
      [-73.9857, 40.7580, 16.0],
    ],
  },
  sf_marin_terrain: {
    id: "sf_marin_terrain",
    name: "Twin Peaks Ridge Climb",
    location: "San Francisco, California",
    sport: "run",
    waypoints: [
      [-122.4477, 37.7544, 212.0],
      [-122.4455, 37.7562, 236.0],
      [-122.4438, 37.7588, 258.0],
      [-122.4416, 37.7604, 242.0],
      [-122.4390, 37.7591, 218.0],
      [-122.4398, 37.7560, 196.0],
      [-122.4426, 37.7538, 204.0],
      [-122.4454, 37.7528, 215.0],
      [-122.4477, 37.7544, 212.0],
    ],
  },
  miami_riverwalk: {
    id: "miami_riverwalk",
    name: "Downtown Riverwalk",
    location: "Miami, Florida",
    sport: "walk",
    waypoints: [
      [-80.1904, 25.7696, 3.0],
      [-80.1890, 25.7704, 3.4],
      [-80.1872, 25.7707, 3.6],
      [-80.1862, 25.7720, 3.9],
      [-80.1864, 25.7738, 4.1],
      [-80.1878, 25.7745, 4.3],
      [-80.1898, 25.7737, 4.5],
      [-80.1909, 25.7722, 4.0],
      [-80.1904, 25.7696, 3.0],
    ],
  },
};

export function haversineMiles(lng1, lat1, lng2, lat2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_MILES * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function computeRouteDistanceMiles(coords) {
  if (!Array.isArray(coords) || coords.length < 2) return 0;
  let total = 0;
  for (let i = 1; i < coords.length; i++) {
    total += haversineMiles(coords[i - 1][0], coords[i - 1][1], coords[i][0], coords[i][1]);
  }
  return total;
}

export function computeElevationGainFeet(coords) {
  if (!Array.isArray(coords) || coords.length < 2) return 0;
  let gainMeters = 0;
  for (let i = 1; i < coords.length; i++) {
    const prev = Number(coords[i - 1][2]);
    const curr = Number(coords[i][2]);
    if (Number.isFinite(prev) && Number.isFinite(curr) && curr - prev > 0.35) {
      gainMeters += curr - prev;
    }
  }
  return Math.round(gainMeters * 3.28084);
}

export function densifyWaypoints(waypoints, stepsPerSegment = 6) {
  if (!Array.isArray(waypoints) || waypoints.length < 2) return waypoints || [];
  const dense = [];
  for (let i = 0; i < waypoints.length - 1; i++) {
    const a = waypoints[i];
    const b = waypoints[i + 1];
    for (let s = 0; s < stepsPerSegment; s++) {
      const t = s / stepsPerSegment;
      dense.push([
        Number((a[0] + (b[0] - a[0]) * t).toFixed(6)),
        Number((a[1] + (b[1] - a[1]) * t).toFixed(6)),
        Number(((a[2] || 4) + ((b[2] || 4) - (a[2] || 4)) * t).toFixed(2)),
      ]);
    }
  }
  const last = waypoints[waypoints.length - 1];
  dense.push([Number(last[0].toFixed(6)), Number(last[1].toFixed(6)), Number((last[2] || 4).toFixed(2))]);
  return dense;
}

export function formatDuration(totalSeconds) {
  const sec = Math.max(0, Math.round(Number(totalSeconds) || 0));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function formatDurationHuman(totalSeconds) {
  const sec = Math.max(0, Math.round(Number(totalSeconds) || 0));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m ${String(s).padStart(2, "0")}s`;
}

export function formatPace(secPerMile) {
  if (!Number.isFinite(secPerMile) || secPerMile <= 0 || secPerMile > 3599) return "--:--";
  const total = Math.round(secPerMile);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function formatDistance(miles) {
  return Math.max(0, Number(miles) || 0).toFixed(2);
}

export function formatSpeed(mph) {
  return Math.max(0, Number(mph) || 0).toFixed(1);
}

export function estimateCalories(sportType, distanceMiles, durationSeconds) {
  const sport = PACE_SPORTS[sportType] || PACE_SPORTS.run;
  if (distanceMiles > 0.02) return Math.max(1, Math.round(distanceMiles * sport.caloriesPerMile));
  const perMin = sportType === "ride" ? 8.2 : sportType === "walk" ? 4.4 : 10.5;
  return Math.max(0, Math.round((durationSeconds / 60) * perMin));
}

export function estimateSteps(sportType, distanceMiles) {
  const sport = PACE_SPORTS[sportType] || PACE_SPORTS.walk;
  if (!sport.stepsPerMile) return 0;
  return Math.round(Math.max(0, distanceMiles) * sport.stepsPerMile);
}

export function defaultActivityTitle(sportType, date = new Date()) {
  const hour = date.getHours();
  const timeOfDay =
    hour < 5 ? "Midnight" :
    hour < 12 ? "Morning" :
    hour < 17 ? "Afternoon" :
    hour < 20 ? "Sunset" : "Night";
  const noun = (PACE_SPORTS[sportType] || PACE_SPORTS.run).noun;
  return `${timeOfDay} ${noun}`;
}

export function formatShortDate(iso) {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric" }) +
      " · " +
      d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  } catch {
    return "Today";
  }
}

export async function reverseGeocodeCity(lng, lat, fallback = "Miami, Florida") {
  if (!Number.isFinite(lng) || !Number.isFinite(lat)) return fallback;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&zoom=10`,
      { signal: controller.signal, headers: { Accept: "application/json" } }
    );
    clearTimeout(timer);
    if (!res.ok) return fallback;
    const data = await res.json();
    const addr = data?.address || {};
    const city = addr.city || addr.town || addr.village || addr.municipality || addr.county;
    const state = addr.state || addr.country;
    if (city && state) return `${city}, ${state}`;
    return city || state || fallback;
  } catch {
    return fallback;
  }
}

function buildStarterActivities(userId) {
  const now = Date.now();
  const brickellCoords = densifyWaypoints(DEMO_ROUTES.miami_brickell.waypoints, 5);
  const brickellDur = 1725;
  const nycCoords = densifyWaypoints(DEMO_ROUTES.nyc_midtown.waypoints, 5);
  const nycDur = 1140;

  return [
    {
      id: "nh_seed_miami_run",
      user_id: userId,
      sport_type: "run",
      title: "Morning Tempo Run",
      location_name: "Miami, Florida",
      distance: 3.42,
      duration: brickellDur,
      average_pace: Math.round(brickellDur / 3.42),
      average_speed: Number((3.42 / (brickellDur / 3600)).toFixed(1)),
      calories: 370,
      elevation_gain: 54,
      steps: estimateSteps("run", 3.42),
      route_coordinates: brickellCoords.map((pt, idx) => [
        pt[0],
        pt[1],
        pt[2],
        Math.round((idx / Math.max(1, brickellCoords.length - 1)) * brickellDur),
      ]),
      group_participants: [],
      started_at: new Date(now - 1000 * 60 * 60 * 14).toISOString(),
      completed_at: new Date(now - 1000 * 60 * 60 * 14 + brickellDur * 1000).toISOString(),
      seeded: true,
    },
    {
      id: "nh_seed_nyc_ride",
      user_id: userId,
      sport_type: "ride",
      title: "Sunset Skyline Ride",
      location_name: "New York, New York",
      distance: 5.24,
      duration: nycDur,
      average_pace: Math.round(nycDur / 5.24),
      average_speed: Number((5.24 / (nycDur / 3600)).toFixed(1)),
      calories: 235,
      elevation_gain: 148,
      steps: 0,
      route_coordinates: nycCoords.map((pt, idx) => [
        pt[0],
        pt[1],
        pt[2],
        Math.round((idx / Math.max(1, nycCoords.length - 1)) * nycDur),
      ]),
      group_participants: [
        {
          id: "mate_maya",
          name: "Maya Chen",
          username: "mayarides",
          color: "#38bdf8",
          distance: 5.18,
          duration: nycDur + 18,
          average_pace: Math.round((nycDur + 18) / 5.18),
          average_speed: 16.1,
          elevation_gain: 148,
        },
      ],
      started_at: new Date(now - 1000 * 60 * 60 * 44).toISOString(),
      completed_at: new Date(now - 1000 * 60 * 60 * 44 + nycDur * 1000).toISOString(),
      seeded: true,
    },
  ];
}

export function loadPaceActivities(userId = "guest") {
  const key = STORAGE_PREFIX + String(userId || "guest");
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length) return parsed;
    }
  } catch {}
  const starter = buildStarterActivities(userId || "guest");
  try {
    localStorage.setItem(key, JSON.stringify(starter));
  } catch {}
  return starter;
}

export function savePaceActivity(userId = "guest", activity) {
  const key = STORAGE_PREFIX + String(userId || "guest");
  const list = loadPaceActivities(userId);
  const existingIdx = list.findIndex((a) => a.id === activity.id);
  const record = {
    id: activity.id || `nh_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    user_id: String(userId || "guest"),
    sport_type: PACE_SPORTS[activity.sport_type] ? activity.sport_type : "run",
    title: String(activity.title || defaultActivityTitle(activity.sport_type)).trim(),
    location_name: String(activity.location_name || "Miami, Florida").trim(),
    distance: Number((Number(activity.distance) || 0).toFixed(2)),
    duration: Math.max(1, Math.round(Number(activity.duration) || 0)),
    average_pace: Number.isFinite(activity.average_pace) ? Math.round(activity.average_pace) : null,
    average_speed: Number((Number(activity.average_speed) || 0).toFixed(1)),
    calories: Math.max(0, Math.round(Number(activity.calories) || 0)),
    elevation_gain: Math.max(0, Math.round(Number(activity.elevation_gain) || 0)),
    steps: Math.max(0, Math.round(Number(activity.steps) || 0)),
    route_coordinates: Array.isArray(activity.route_coordinates) ? activity.route_coordinates : [],
    group_participants: Array.isArray(activity.group_participants) ? activity.group_participants : [],
    started_at: activity.started_at || new Date().toISOString(),
    completed_at: activity.completed_at || new Date().toISOString(),
    seeded: false,
  };

  if (existingIdx >= 0) list[existingIdx] = record;
  else list.unshift(record);
  const trimmed = list.slice(0, 60);
  try {
    localStorage.setItem(key, JSON.stringify(trimmed));
  } catch {}
  return { record, list: trimmed };
}

// Friend Activity Requests (incoming & sent invites for Live Group Activities)
export function loadActivityRequests(userId = "guest", friends = []) {
  const key = REQUESTS_PREFIX + String(userId || "guest");
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}

  const firstFriend = friends[0] || { id: "nh_friend_1", name: "Alex Rivera", username: "alexruns", avatar: "" };
  const secondFriend = friends[1] || { id: "nh_friend_2", name: "Jordan Kim", username: "jordancycles", avatar: "" };

  const seeded = [
    {
      id: "req_live_brickell",
      direction: "incoming",
      status: "pending",
      friendId: firstFriend.id,
      friendName: firstFriend.name || firstFriend.username || "Alex Rivera",
      friendUsername: firstFriend.username || "alexruns",
      friendAvatar: firstFriend.avatar || "",
      sport: "run",
      routeId: "miami_brickell",
      title: "Bayfront 5K Live Pace",
      note: "Join my live split-screen run right now!",
      createdAt: Date.now() - 1000 * 60 * 4,
    },
    {
      id: "req_live_skyline",
      direction: "incoming",
      status: "pending",
      friendId: secondFriend.id,
      friendName: secondFriend.name || secondFriend.username || "Jordan Kim",
      friendUsername: secondFriend.username || "jordancycles",
      friendAvatar: secondFriend.avatar || "",
      sport: "ride",
      routeId: "nyc_midtown",
      title: "Sunset Tempo Ride",
      note: "Ready to ride together?",
      createdAt: Date.now() - 1000 * 60 * 18,
    },
  ];
  try {
    localStorage.setItem(key, JSON.stringify(seeded));
  } catch {}
  return seeded;
}

export function saveActivityRequests(userId = "guest", list) {
  const key = REQUESTS_PREFIX + String(userId || "guest");
  try {
    localStorage.setItem(key, JSON.stringify(list.slice(0, 40)));
  } catch {}
  return list;
}

export function addOutgoingActivityRequest(userId, friends, { friend, sport, routeId, note = "" }) {
  const list = loadActivityRequests(userId, friends);
  const req = {
    id: `req_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    direction: "outgoing",
    status: "sent",
    friendId: friend.id,
    friendName: friend.name || friend.username || "Friend",
    friendUsername: friend.username || "friend",
    friendAvatar: friend.avatar || "",
    sport: PACE_SPORTS[sport] ? sport : "run",
    routeId: routeId || "miami_brickell",
    title: `${(PACE_SPORTS[sport] || PACE_SPORTS.run).label} Session Invite`,
    note: note.trim() || "Join my live New Heights session!",
    createdAt: Date.now(),
  };
  list.unshift(req);
  return saveActivityRequests(userId, list);
}

export function updateActivityRequestStatus(userId, friends, requestId, status) {
  const list = loadActivityRequests(userId, friends).map((r) =>
    r.id === requestId ? { ...r, status } : r
  );
  return saveActivityRequests(userId, list);
}
