const EARTH_RADIUS_M = 6371008.8;
const TO_RAD = Math.PI / 180;

export const MAX_SPEED_METRES_PER_SECOND = {
  walk: 6.5,
  hike: 7.5,
  run: 12.5,
  cycle: 28,
};

export function metres(a, b) {
  if (!a || !b) return 0;
  const lat1 = Number(a.lat);
  const lon1 = Number(a.lon);
  const lat2 = Number(b.lat);
  const lon2 = Number(b.lon);
  if (![lat1, lon1, lat2, lon2].every(Number.isFinite)) return 0;
  const dLat = (lat2 - lat1) * TO_RAD;
  const dLon = (lon2 - lon1) * TO_RAD;
  const sinLat = Math.sin(dLat / 2);
  const sinLon = Math.sin(dLon / 2);
  const h =
    sinLat * sinLat +
    Math.cos(lat1 * TO_RAD) * Math.cos(lat2 * TO_RAD) * sinLon * sinLon;
  return 2 * EARTH_RADIUS_M * Math.atan2(Math.sqrt(h), Math.sqrt(Math.max(0, 1 - h)));
}

export function routeSegments(workout) {
  const points = Array.isArray(workout?.points) ? workout.points : [];
  const maxSpeed = MAX_SPEED_METRES_PER_SECOND[workout?.activityType] || 28;
  const segments = [];
  let current = [];
  for (const point of points) {
    if (!point || !Number.isFinite(point.lat) || !Number.isFinite(point.lon)) continue;
    if (Number.isFinite(point.accuracy) && point.accuracy > 50) {
      if (current.length) {
        segments.push(current);
        current = [];
      }
      continue;
    }
    const prev = current.at(-1);
    if (prev) {
      const dt = (Number(point.timestamp) - Number(prev.timestamp)) / 1000;
      const d = metres(prev, point);
      if (point.breakBefore || dt <= 0 || dt > 45 || d / dt > maxSpeed) {
        if (current.length) segments.push(current);
        current = [point];
        continue;
      }
    }
    current.push(point);
  }
  if (current.length) segments.push(current);
  return segments;
}

export function calculateWorkout(workout) {
  const segments = routeSegments(workout);
  let distanceM = 0;
  let elevationGainM = 0;
  for (const segment of segments) {
    for (let i = 1; i < segment.length; i++) {
      distanceM += metres(segment[i - 1], segment[i]);
      const altA = segment[i - 1].altitude;
      const altB = segment[i].altitude;
      if (Number.isFinite(altA) && Number.isFinite(altB) && altB > altA) {
        elevationGainM += altB - altA;
      }
    }
  }
  const events = Array.isArray(workout?.events) ? workout.events : [];
  const startedAt = Number(workout?.startedAt) || events[0]?.timestamp || 0;
  const endedAt = Number(workout?.endedAt) || Date.now();
  let durationMs = 0;
  let running = false;
  let windowStart = startedAt;
  for (const ev of events) {
    if (ev.type === "start" || ev.type === "resume") {
      running = true;
      windowStart = ev.timestamp;
    } else if ((ev.type === "pause" || ev.type === "finish") && running) {
      durationMs += Math.max(0, ev.timestamp - windowStart);
      running = false;
    }
  }
  if (running && endedAt > windowStart) {
    durationMs += Math.max(0, endedAt - windowStart);
  }
  const durationSec = Math.round(durationMs / 1000);
  const avgSpeedMps = durationSec > 0 ? distanceM / durationSec : 0;
  const paceSecPerKm = distanceM > 10 ? durationSec / (distanceM / 1000) : null;
  return {
    distanceM: Math.round(distanceM * 10) / 10,
    durationMs,
    durationSec,
    elevationGainM: Math.round(elevationGainM * 10) / 10,
    avgSpeedMps,
    paceSecPerKm,
    pointCount: Array.isArray(workout?.points) ? workout.points.length : 0,
  };
}
