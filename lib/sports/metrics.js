const EARTH_RADIUS_M = 6371008.8;
const RAD = Math.PI / 180;
const MAX_ACCURACY_M = 50;
const MAX_GAP_S = 45;

export const MAX_SPEED_METRES_PER_SECOND = Object.freeze({
  run: 12,
  walk: 5,
  cycle: 30,
  hike: 6,
});

function coordLat(p) {
  const v = p?.lat ?? p?.latitude;
  return typeof v === "number" && Number.isFinite(v) && v >= -90 && v <= 90 ? v : null;
}

function coordLon(p) {
  const v = p?.lon ?? p?.lng ?? p?.longitude;
  return typeof v === "number" && Number.isFinite(v) && v >= -180 && v <= 180 ? v : null;
}

export function metres(a, b) {
  const la1 = coordLat(a), lo1 = coordLon(a);
  const la2 = coordLat(b), lo2 = coordLon(b);
  if (la1 === null || lo1 === null || la2 === null || lo2 === null) return 0;
  const dLat = (la2 - la1) * RAD;
  const dLon = (lo2 - lo1) * RAD;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(la1 * RAD) * Math.cos(la2 * RAD) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

function activeWindows(workout) {
  const events = Array.isArray(workout?.events) ? workout.events : [];
  if (!events.length) {
    const start = Number(workout?.startedAt);
    const end = Number(workout?.endedAt ?? workout?.points?.at(-1)?.timestamp ?? start);
    return Number.isFinite(start) && Number.isFinite(end) && end >= start ? [[start, end]] : [];
  }
  const windows = [];
  let windowStart = null;
  for (const e of events) {
    const t = Number(e?.timestamp);
    if (!Number.isFinite(t)) continue;
    if (e.type === "start" || e.type === "resume") {
      if (windowStart === null) windowStart = t;
    } else if (e.type === "pause" || e.type === "finish") {
      if (windowStart !== null && t >= windowStart) {
        windows.push([windowStart, t]);
        windowStart = null;
      }
    }
  }
  if (windowStart !== null) {
    const end = Number(workout?.endedAt ?? workout?.points?.at(-1)?.timestamp ?? windowStart);
    if (Number.isFinite(end) && end >= windowStart) windows.push([windowStart, end]);
  }
  return windows;
}

function pointInWindows(timestamp, windows) {
  if (!windows.length) return true;
  return windows.some(([start, end]) => timestamp >= start && timestamp <= end);
}

export function routeSegments(workout) {
  const points = Array.isArray(workout?.points) ? workout.points : [];
  const windows = activeWindows(workout);
  const maxSpeed = MAX_SPEED_METRES_PER_SECOND[workout?.activityType] || 40;
  const segments = [];
  let current = [];

  for (const p of points) {
    const la = coordLat(p), lo = coordLon(p);
    const ts = Number(p?.timestamp);
    if (!p || la === null || lo === null || !Number.isFinite(ts)) {
      if (current.length) segments.push(current);
      current = [];
      continue;
    }
    if (Number.isFinite(p.accuracy) && p.accuracy > MAX_ACCURACY_M) {
      if (current.length) segments.push(current);
      current = [];
      continue;
    }
    if (!pointInWindows(ts, windows)) {
      if (current.length) segments.push(current);
      current = [];
      continue;
    }
    const prev = current.at(-1);
    if (prev) {
      const elapsedS = (ts - prev.timestamp) / 1000;
      const dist = metres(prev, p);
      if (p.breakBefore || elapsedS <= 0 || elapsedS > MAX_GAP_S || dist / elapsedS > maxSpeed) {
        if (current.length) segments.push(current);
        current = [];
      }
    }
    current.push(p);
  }
  if (current.length) segments.push(current);
  return segments;
}

export function calculateWorkout(workout) {
  const windows = activeWindows(workout);
  const activeMs = windows.reduce((sum, [s, e]) => sum + Math.max(0, e - s), 0);
  const activeSeconds = Math.round(activeMs / 1000);
  const segments = routeSegments(workout);
  let distanceM = 0;
  let movingMs = 0;
  let elevationGainM = 0;
  let hasAltitude = false;

  for (const seg of segments) {
    if (seg.length < 2) continue;
    for (let i = 1; i < seg.length; i++) {
      const prev = seg[i - 1], curr = seg[i];
      const d = metres(prev, curr);
      const dt = curr.timestamp - prev.timestamp;
      distanceM += d;
      if (dt > 0 && d / (dt / 1000) >= 0.3) movingMs += dt;
      if (
        Number.isFinite(prev.altitude) && Number.isFinite(prev.altitudeAccuracy) && prev.altitudeAccuracy <= 10 &&
        Number.isFinite(curr.altitude) && Number.isFinite(curr.altitudeAccuracy) && curr.altitudeAccuracy <= 10
      ) {
        hasAltitude = true;
        if (curr.altitude > prev.altitude) elevationGainM += curr.altitude - prev.altitude;
      }
    }
  }

  const movingSeconds = Math.round(movingMs / 1000);
  const paceSecondsPerKm = distanceM > 0 && activeSeconds > 0 ? activeSeconds / (distanceM / 1000) : null;
  return {
    distanceM,
    activeSeconds,
    movingSeconds,
    paceSecondsPerKm,
    elevationGainM: hasAltitude ? elevationGainM : null,
  };
}

export function privateRoute(workout, trimMetres = 250) {
  const segments = routeSegments(workout);
  const all = segments.flat();
  if (all.length < 2) return [];
  let total = 0;
  for (const seg of segments) {
    for (let i = 1; i < seg.length; i++) total += metres(seg[i - 1], seg[i]);
  }
  if (total < 1000) return [];

  let fromStart = 0;
  const trimmedSegments = [];
  for (const seg of segments) {
    const out = [];
    for (let i = 0; i < seg.length; i++) {
      if (i > 0) fromStart += metres(seg[i - 1], seg[i]);
      if (fromStart >= trimMetres) out.push(seg[i]);
    }
    if (out.length) trimmedSegments.push(out);
  }

  let fromEnd = 0;
  const finalSegments = [];
  for (let s = trimmedSegments.length - 1; s >= 0; s--) {
    const seg = trimmedSegments[s];
    const out = [];
    for (let i = seg.length - 1; i >= 0; i--) {
      if (i < seg.length - 1) fromEnd += metres(seg[i], seg[i + 1]);
      if (fromEnd >= trimMetres) out.unshift(seg[i]);
    }
    if (out.length > 1) finalSegments.unshift(out);
  }
  return finalSegments;
}
