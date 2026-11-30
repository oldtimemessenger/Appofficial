// New Heights — Activity persistence, GPS calculations, scheduled runs,
// hydration tracking, weekly telemetry stats, and structured chat run cards.

const STORAGE_PREFIX = "new_heights_activities_v3:";
const REQUESTS_PREFIX = "new_heights_requests_v3:";
const SCHEDULES_PREFIX = "new_heights_schedules_v1:";
const HYDRATION_PREFIX = "new_heights_hydration_v1:";
const GOAL_PREFIX = "new_heights_goal_v1:";
const LAST_GPS_KEY = "new_heights_last_gps_v1";
const EARTH_RADIUS_MILES = 3958.7613;

export const RUN_CARD_PREFIX = "[[NH_RUN_CARD]]";

export const PACE_SPORTS = {
  run: {
    id: "run",
    label: "Run",
    noun: "Run",
    tagline: "Pace · Distance · Calories",
    accent: "#fc4c02",
    accentGlow: "#ff8c42",
    accentSoft: "rgba(252, 76, 2, 0.16)",
    defaultSpeedMph: 7.4,
    caloriesPerMile: 108,
    stepsPerMile: 1620,
  },
  ride: {
    id: "ride",
    label: "Cycle",
    noun: "Ride",
    tagline: "Speed · Elevation · Distance",
    accent: "#0ea5e9",
    accentGlow: "#38bdf8",
    accentSoft: "rgba(14, 165, 233, 0.16)",
    defaultSpeedMph: 16.2,
    caloriesPerMile: 44,
    stepsPerMile: 0,
  },
  walk: {
    id: "walk",
    label: "Walk",
    noun: "Walk",
    tagline: "Steps · Distance · Duration",
    accent: "#10b981",
    accentGlow: "#34d399",
    accentSoft: "rgba(16, 185, 129, 0.16)",
    defaultSpeedMph: 3.4,
    caloriesPerMile: 82,
    stepsPerMile: 2140,
  },
};

export function loadLastKnownGps() {
  try {
    const raw = localStorage.getItem(LAST_GPS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      Number.isFinite(parsed.lng) &&
      Number.isFinite(parsed.lat) &&
      Math.abs(parsed.lng) <= 180 &&
      Math.abs(parsed.lat) <= 90
    ) {
      return parsed;
    }
  } catch {}
  return null;
}

export function saveLastKnownGps(lng, lat, city = "") {
  if (!Number.isFinite(lng) || !Number.isFinite(lat)) return;
  try {
    localStorage.setItem(
      LAST_GPS_KEY,
      JSON.stringify({ lng, lat, city: String(city || ""), updatedAt: Date.now() })
    );
  } catch {}
}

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
    if (Number.isFinite(prev) && Number.isFinite(curr) && curr - prev > 0.6) {
      gainMeters += curr - prev;
    }
  }
  return Math.round(gainMeters * 3.28084);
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
    hour < 5 ? "Late Night" :
    hour < 12 ? "Morning" :
    hour < 17 ? "Afternoon" :
    hour < 20 ? "Evening" : "Night";
  const noun = (PACE_SPORTS[sportType] || PACE_SPORTS.run).noun;
  return `${timeOfDay} ${noun}`;
}

export function formatShortDate(iso) {
  try {
    const d = new Date(iso);
    return (
      d.toLocaleDateString(undefined, { month: "short", day: "numeric" }) +
      " · " +
      d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })
    );
  } catch {
    return "Today";
  }
}

export function formatScheduleWhen(iso) {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "Upcoming";
    const now = new Date();
    const diffMs = d.getTime() - now.getTime();
    const diffMin = Math.round(diffMs / 60000);
    if (diffMin >= -10 && diffMin <= 60) {
      return diffMin <= 1 ? "Starting now" : `In ${diffMin} min`;
    }
    const isToday = d.toDateString() === now.toDateString();
    const tomorrow = new Date(now);
    tomorrow.setDate(now.getDate() + 1);
    const isTomorrow = d.toDateString() === tomorrow.toDateString();
    const timePart = d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
    if (isToday) return `Today · ${timePart}`;
    if (isTomorrow) return `Tomorrow · ${timePart}`;
    return `${d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })} · ${timePart}`;
  } catch {
    return "Upcoming";
  }
}

export async function reverseGeocodeCity(lng, lat, fallback = "Recorded Route") {
  if (!Number.isFinite(lng) || !Number.isFinite(lat)) return fallback;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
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

export function loadPaceActivities(userId = "guest") {
  const key = STORAGE_PREFIX + String(userId || "guest");
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}
  return [];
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
    location_name: String(activity.location_name || "Recorded Route").trim(),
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
  };

  if (existingIdx >= 0) list[existingIdx] = record;
  else list.unshift(record);
  const trimmed = list.slice(0, 60);
  try {
    localStorage.setItem(key, JSON.stringify(trimmed));
  } catch {}
  return { record, list: trimmed };
}

export function loadActivityRequests(userId = "guest") {
  const key = REQUESTS_PREFIX + String(userId || "guest");
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}
  return [];
}

export function saveActivityRequests(userId = "guest", list) {
  const key = REQUESTS_PREFIX + String(userId || "guest");
  try {
    localStorage.setItem(key, JSON.stringify(list.slice(0, 40)));
  } catch {}
  return list;
}

export function addActivityRequest(userId, req) {
  const list = loadActivityRequests(userId).filter((r) => r.id !== req.id);
  const entry = {
    id: req.id || `req_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    direction: req.direction === "incoming" ? "incoming" : "outgoing",
    status: req.status || (req.direction === "incoming" ? "pending" : "sent"),
    friendId: req.friendId || req.friend?.id || "",
    friendName: req.friendName || req.friend?.name || req.friend?.username || "Runner",
    friendUsername: req.friendUsername || req.friend?.username || "",
    friendAvatar: req.friendAvatar || req.friend?.avatar || "",
    convoId: req.convoId || req.friend?.convoId || "",
    sport: PACE_SPORTS[req.sport] ? req.sport : "run",
    targetMiles: Number.isFinite(Number(req.targetMiles)) ? Number(req.targetMiles) : null,
    title: req.title || `${(PACE_SPORTS[req.sport] || PACE_SPORTS.run).label} Invite`,
    note: String(req.note || "").trim() || "Let's share our live map and run together.",
    createdAt: req.createdAt || Date.now(),
  };
  list.unshift(entry);
  return saveActivityRequests(userId, list);
}

export function addOutgoingActivityRequest(userId, { friend, sport, note = "", targetMiles = null, id = "" }) {
  return addActivityRequest(userId, {
    id,
    direction: "outgoing",
    status: "sent",
    friend,
    sport,
    note,
    targetMiles,
  });
}

export function updateActivityRequestStatus(userId, requestId, status) {
  const list = loadActivityRequests(userId).map((r) =>
    r.id === requestId ? { ...r, status } : r
  );
  return saveActivityRequests(userId, list);
}

// Scheduled Runs persistence
export function loadScheduledRuns(userId = "guest") {
  const key = SCHEDULES_PREFIX + String(userId || "guest");
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());
      }
    }
  } catch {}
  return [];
}

export function saveScheduledRun(userId = "guest", item) {
  const key = SCHEDULES_PREFIX + String(userId || "guest");
  const list = loadScheduledRuns(userId).filter((s) => s.id !== item.id);
  const record = {
    id: item.id || `sched_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    title: String(item.title || "Sunset Run").trim().slice(0, 64),
    sport: PACE_SPORTS[item.sport] ? item.sport : "run",
    scheduledAt: item.scheduledAt || new Date(Date.now() + 3600 * 1000).toISOString(),
    targetMiles: Number.isFinite(Number(item.targetMiles)) && Number(item.targetMiles) > 0
      ? Number(Number(item.targetMiles).toFixed(1))
      : 3.1,
    location: String(item.location || "Live Shared Map").trim().slice(0, 96),
    note: String(item.note || "").trim().slice(0, 160),
    hostId: String(item.hostId || userId || "guest"),
    hostName: String(item.hostName || "You").trim(),
    hostAvatar: String(item.hostAvatar || ""),
    invitees: Array.isArray(item.invitees) ? item.invitees.slice(0, 6) : [],
    status: item.status || "going", // 'going' | 'invited' | 'live' | 'done' | 'cancelled'
    createdAt: item.createdAt || Date.now(),
  };
  list.push(record);
  list.sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());
  const trimmed = list.slice(0, 40);
  try {
    localStorage.setItem(key, JSON.stringify(trimmed));
  } catch {}
  return { record, list: trimmed };
}

export function updateScheduledRunStatus(userId = "guest", scheduleId, status) {
  const key = SCHEDULES_PREFIX + String(userId || "guest");
  const list = loadScheduledRuns(userId).map((s) =>
    s.id === scheduleId ? { ...s, status } : s
  );
  try {
    localStorage.setItem(key, JSON.stringify(list));
  } catch {}
  return list;
}

export function deleteScheduledRun(userId = "guest", scheduleId) {
  const key = SCHEDULES_PREFIX + String(userId || "guest");
  const list = loadScheduledRuns(userId).filter((s) => s.id !== scheduleId);
  try {
    localStorage.setItem(key, JSON.stringify(list));
  } catch {}
  return list;
}

// Daily Hydration Tracker (liters, resets automatically each calendar day)
function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function loadHydration(userId = "guest") {
  const key = HYDRATION_PREFIX + String(userId || "guest");
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.day === todayKey()) {
        return { liters: Number(parsed.liters) || 0, goalLiters: Number(parsed.goalLiters) || 3.0 };
      }
    }
  } catch {}
  return { liters: 0.75, goalLiters: 3.0 };
}

export function addHydration(userId = "guest", deltaLiters = 0.25) {
  const cur = loadHydration(userId);
  const next = {
    day: todayKey(),
    liters: Math.min(8, Math.max(0, Number((cur.liters + deltaLiters).toFixed(2)))),
    goalLiters: cur.goalLiters || 3.0,
  };
  try {
    localStorage.setItem(HYDRATION_PREFIX + String(userId || "guest"), JSON.stringify(next));
  } catch {}
  return next;
}

export function loadWeeklyGoalMiles(userId = "guest") {
  try {
    const val = Number(localStorage.getItem(GOAL_PREFIX + String(userId || "guest")));
    if (Number.isFinite(val) && val >= 1 && val <= 200) return val;
  } catch {}
  return 15;
}

export function saveWeeklyGoalMiles(userId = "guest", miles = 15) {
  const safe = Math.min(200, Math.max(1, Number(miles) || 15));
  try {
    localStorage.setItem(GOAL_PREFIX + String(userId || "guest"), String(safe));
  } catch {}
  return safe;
}

// Compute real 7-day rolling telemetry for the Stats Dashboard
export function computeWeeklyStats(activities = [], weeklyGoalMiles = 15) {
  const now = new Date();
  const days = [];
  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - i);
    days.push({
      key: `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`,
      label: dayNames[d.getDay()],
      dateNum: d.getDate(),
      isToday: i === 0,
      miles: 0,
      calories: 0,
      steps: 0,
      durationSec: 0,
      count: 0,
    });
  }
  const byKey = new Map(days.map((d) => [d.key, d]));

  let totalMiles = 0;
  let totalCalories = 0;
  let totalSteps = 0;
  let totalDurationSec = 0;
  let weeklyMiles = 0;
  let weeklyCalories = 0;
  let weeklySteps = 0;
  let weeklyDurationSec = 0;

  const activeDaySet = new Set();
  for (const act of activities) {
    const dist = Number(act.distance) || 0;
    const cal = Number(act.calories) || 0;
    const steps = Number(act.steps) || 0;
    const dur = Number(act.duration) || 0;
    totalMiles += dist;
    totalCalories += cal;
    totalSteps += steps;
    totalDurationSec += dur;

    const dt = new Date(act.completed_at || act.started_at || Date.now());
    const dk = `${dt.getFullYear()}-${dt.getMonth()}-${dt.getDate()}`;
    activeDaySet.add(dk);
    const slot = byKey.get(dk);
    if (slot) {
      slot.miles += dist;
      slot.calories += cal;
      slot.steps += steps;
      slot.durationSec += dur;
      slot.count += 1;
      weeklyMiles += dist;
      weeklyCalories += cal;
      weeklySteps += steps;
      weeklyDurationSec += dur;
    }
  }

  // Calculate consecutive active day streak
  let streakDays = 0;
  for (let offset = 0; offset < 60; offset++) {
    const d = new Date(now);
    d.setDate(d.getDate() - offset);
    const dk = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    if (activeDaySet.has(dk)) {
      streakDays++;
    } else if (offset > 0) {
      break;
    }
  }

  const todaySlot = days[days.length - 1];
  const goalPct = Math.min(100, Math.round((weeklyMiles / Math.max(1, weeklyGoalMiles)) * 100));

  return {
    days,
    todayMiles: Number(todaySlot.miles.toFixed(2)),
    todaySteps: todaySlot.steps,
    todayCalories: todaySlot.calories,
    weeklyMiles: Number(weeklyMiles.toFixed(2)),
    weeklyCalories,
    weeklySteps,
    weeklyDurationSec,
    weeklyGoalMiles,
    goalPct,
    totalMiles: Number(totalMiles.toFixed(2)),
    totalCalories,
    totalSteps,
    totalDurationSec,
    totalSessions: activities.length,
    streakDays,
  };
}

// Structured Run Card message codec for Chat integration (zero DB schema migration!)
export function encodeRunChatCard(payload) {
  const clean = {
    kind: payload.kind === "schedule" ? "schedule" : "live", // 'live' | 'schedule'
    runId: String(payload.runId || ""),
    sport: PACE_SPORTS[payload.sport] ? payload.sport : "run",
    title: String(payload.title || "Live Run").slice(0, 64),
    targetMiles: Number.isFinite(Number(payload.targetMiles)) ? Number(payload.targetMiles) : null,
    scheduledAt: payload.scheduledAt || "",
    location: String(payload.location || "Live Shared Map").slice(0, 80),
    note: String(payload.note || "").slice(0, 140),
    hostName: String(payload.hostName || "").slice(0, 64),
  };
  return `${RUN_CARD_PREFIX}${JSON.stringify(clean)}`;
}

export function parseRunChatCard(text) {
  const raw = String(text || "").trim();
  if (!raw.startsWith(RUN_CARD_PREFIX)) return null;
  try {
    const parsed = JSON.parse(raw.slice(RUN_CARD_PREFIX.length));
    if (parsed && typeof parsed === "object" && (parsed.kind === "live" || parsed.kind === "schedule")) {
      return parsed;
    }
  } catch {}
  return null;
}

export function summarizeRunChatCard(card) {
  if (!card) return "New Heights Run";
  const sportLabel = (PACE_SPORTS[card.sport] || PACE_SPORTS.run).label;
  if (card.kind === "schedule") {
    return `Scheduled ${sportLabel} · ${formatScheduleWhen(card.scheduledAt)}`;
  }
  return `Live ${sportLabel} Invite · Join Map`;
}
