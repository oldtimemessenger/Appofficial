// New Heights — Immersive Full-Screen 3D Activity & Group Route Studio
// Features:
// - Full-screen interactive 3D map across Landing, Live Recording, and 3D Flyover
// - Adobe Photoshop-style compact side tool rail & expandable dropdown flyouts
// - Named map modes: Daylight, Sunset, Night Time, Terrain
// - Safety privacy toggle: Hide Street Names (live map + exported cards)
// - Soft jet-fire cruising indicator + real-time Group Split-Screen Live HUD
// - Friend Activity Requests (send & accept/join live)
// - Camera / Upload Photo Route Sharing with 5 professional Strava-beating card templates

import { PACE_EMBLEM_SVG, PACE_SPORT_ICONS } from "./pace-icon.js";
import {
  PACE_SPORTS,
  DEMO_ROUTES,
  haversineMiles,
  computeElevationGainFeet,
  densifyWaypoints,
  formatDuration,
  formatPace,
  formatDistance,
  formatSpeed,
  estimateCalories,
  estimateSteps,
  defaultActivityTitle,
  reverseGeocodeCity,
  loadPaceActivities,
  savePaceActivity,
  loadActivityRequests,
  addOutgoingActivityRequest,
  updateActivityRequestStatus,
} from "./pace-store.js";
import { createPace3DMap, PACE_MAP_THEMES } from "./pace-map-3d.js";
import { buildPaceCardAsset, SHARE_CARD_TEMPLATES } from "./pace-card.js";

let activePaceOverlay = null;

const SVGS = {
  close: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>`,
  layers: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 3 2 8.5 12 14 22 8.5 12 3"/><polyline points="2 13.5 12 19 22 13.5"/><polyline points="2 18 12 23 22 18"/></svg>`,
  shield: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6l7-3z"/><path d="M9.5 12l2 2 3.5-4"/></svg>`,
  eyeOff: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a21.8 21.8 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.1 9.1 0 0 1 12 4c7 0 11 8 11 8a21.8 21.8 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`,
  group: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
  locate: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>`,
  replay: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="6 4 20 12 6 20 6 4"/></svg>`,
  camera: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>`,
  photo: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>`,
};

const GROUP_COLORS = ["#38bdf8", "#a855f7", "#10f29a"];

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read photo."));
    reader.readAsDataURL(file);
  });
}

export function openOldTimePace({
  userId = "guest",
  displayName = "",
  username = "",
  avatarUrl = "",
  defaultCity = "Miami, Florida",
  friends = [],
  toast = () => {},
  onShareToUpdates = null,
  onShareToStory = null,
  onShareToChat = null,
  onSendActivityRequest = null,
  chatTargetLabel = "",
} = {}) {
  if (activePaceOverlay) {
    activePaceOverlay.remove();
    activePaceOverlay = null;
  }

  const normalizedFriends = (Array.isArray(friends) ? friends : [])
    .filter((f) => f && f.id && f.id !== userId)
    .slice(0, 12);

  const fallbackFriends = normalizedFriends.length
    ? normalizedFriends
    : [
        { id: "nh_friend_1", name: "Alex Rivera", username: "alexruns", avatar: "" },
        { id: "nh_friend_2", name: "Jordan Kim", username: "jordancycles", avatar: "" },
        { id: "nh_friend_3", name: "Maya Chen", username: "mayawalks", avatar: "" },
      ];

  const state = {
    screen: "choose", // 'choose' | 'record' | 'summary'
    sport: "run",
    mapTheme: "daylight", // 'daylight' | 'sunset' | 'night' | 'terrain'
    hideStreetNames: false,
    sourceMode: "gps", // 'gps' | 'demo'
    demoRouteId: "miami_brickell",
    openTool: null, // 'style' | 'sport' | 'group' | 'gps' | 'replay' | null
    activities: loadPaceActivities(userId),
    requests: loadActivityRequests(userId, fallbackFriends),
    // Group live lobby
    groupMode: false,
    selectedSquad: [], // array of friend objects joined for split-screen live session
    // Recording runtime
    recording: null,
    // Summary & share studio
    summaryActivity: null,
    summarySaved: false,
    summaryTemplate: "photo-overlay",
    summaryPhotoUrl: null,
    summaryMapSnapshot: null,
    summaryCardUrl: null,
    summaryLightbox: false,
    busyAction: "",
  };

  let mapCtrl = null;
  let geoWatchId = null;
  let clockTimer = null;
  let simTimer = null;
  let wakeLock = null;

  const overlay = document.createElement("div");
  overlay.className = "ot-pace-overlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", "New Heights — 3D Activity Studio");
  overlay.dataset.sport = state.sport;

  // Persistent full-screen 3D map container + HUD layer + Lightbox
  overlay.innerHTML = `
    <div id="nh-fullscreen-map" class="nh-fullscreen-map"></div>
    <div id="nh-hud-layer" class="nh-hud-layer"></div>
    <div id="nh-card-lightbox" class="nh-card-lightbox" hidden>
      <img id="nh-lightbox-img" src="" alt="New Heights shareable route card preview" />
      <button type="button" class="nh-btn nh-btn-primary" id="nh-lightbox-close">Close Preview</button>
    </div>
    <input type="file" id="nh-camera-input" accept="image/*" capture="environment" hidden />
    <input type="file" id="nh-gallery-input" accept="image/*" hidden />
  `;
  document.body.appendChild(overlay);
  activePaceOverlay = overlay;

  const mapHost = overlay.querySelector("#nh-fullscreen-map");
  const hudLayer = overlay.querySelector("#nh-hud-layer");
  const lightboxEl = overlay.querySelector("#nh-card-lightbox");
  const lightboxImg = overlay.querySelector("#nh-lightbox-img");
  const cameraInput = overlay.querySelector("#nh-camera-input");
  const galleryInput = overlay.querySelector("#nh-gallery-input");

  overlay.querySelector("#nh-lightbox-close")?.addEventListener("click", () => {
    state.summaryLightbox = false;
    lightboxEl.hidden = true;
  });
  lightboxEl?.addEventListener("click", (e) => {
    if (e.target === lightboxEl) {
      state.summaryLightbox = false;
      lightboxEl.hidden = true;
    }
  });

  const handlePhotoChosen = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const dataUrl = await readFileAsDataUrl(file);
      state.summaryPhotoUrl = dataUrl;
      state.summaryTemplate = "photo-overlay";
      await refreshSummaryCardPreview();
      renderHud();
      toast("Photo applied to route card");
    } catch (err) {
      toast(err?.message || "Could not load photo");
    }
  };
  cameraInput?.addEventListener("change", handlePhotoChosen);
  galleryInput?.addEventListener("change", handlePhotoChosen);

  const cleanupTracking = () => {
    if (geoWatchId !== null && navigator.geolocation?.clearWatch) {
      try { navigator.geolocation.clearWatch(geoWatchId); } catch {}
      geoWatchId = null;
    }
    if (clockTimer) { clearInterval(clockTimer); clockTimer = null; }
    if (simTimer) { clearInterval(simTimer); simTimer = null; }
    if (wakeLock) { wakeLock.release?.().catch(() => {}); wakeLock = null; }
  };

  const closeOverlay = () => {
    cleanupTracking();
    mapCtrl?.destroy?.();
    mapCtrl = null;
    document.removeEventListener("keydown", onKeyDown);
    overlay.remove();
    if (activePaceOverlay === overlay) activePaceOverlay = null;
  };

  const onKeyDown = (e) => {
    if (e.key === "Escape") {
      if (state.summaryLightbox) {
        state.summaryLightbox = false;
        lightboxEl.hidden = true;
        return;
      }
      if (state.openTool) {
        state.openTool = null;
        renderHud();
        return;
      }
      if (state.screen === "record" && state.recording) {
        toast("Pause or tap Finish to end your live session");
        return;
      }
      closeOverlay();
    }
  };
  document.addEventListener("keydown", onKeyDown);

  const requestWakeLock = async () => {
    try {
      if ("wakeLock" in navigator) wakeLock = await navigator.wakeLock.request("screen");
    } catch {}
  };

  const recommendedDemoForSport = (sport) => {
    if (sport === "ride") return "nyc_midtown";
    if (sport === "walk") return "miami_riverwalk";
    return state.mapTheme === "terrain" ? "sf_marin_terrain" : "miami_brickell";
  };

  // Mount the SINGLE persistent full-screen 3D map immediately on launch!
  const initDemo = DEMO_ROUTES[state.demoRouteId] || DEMO_ROUTES.miami_brickell;
  mapCtrl = createPace3DMap(mapHost, {
    center: initDemo.waypoints[0].slice(0, 2),
    zoom: 16.0,
    pitch: 62,
    bearing: -20,
    theme: state.mapTheme,
    accentColor: PACE_SPORTS[state.sport].accent,
    hideStreetNames: state.hideStreetNames,
    interactive: true,
  });

  // Immediately show jet-fire cruising position on the full-screen map
  mapCtrl.ready.then(() => {
    if (!mapCtrl) return;
    mapCtrl.updateLiveRoute(initDemo.waypoints.slice(0, 2), { autoFollow: false });
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          if (state.screen === "choose" && state.sourceMode === "gps" && mapCtrl) {
            const pt = [pos.coords.longitude, pos.coords.latitude];
            mapCtrl.updateLiveRoute([pt], { autoFollow: true });
          }
        },
        () => {},
        { enableHighAccuracy: true, timeout: 4500, maximumAge: 30000 }
      );
    }
  });

  const computeLiveMetrics = (rec) => {
    const elapsedSec = Math.max(0, Math.floor(rec.elapsedMs / 1000));
    const dist = rec.distanceMiles;
    const avgPace = dist > 0.015 ? elapsedSec / dist : null;
    const avgSpeed = elapsedSec > 2 && dist > 0 ? dist / (elapsedSec / 3600) : 0;
    const currentPace = rec.recentPaceSecPerMi || avgPace;
    const currentSpeed = rec.recentSpeedMph || avgSpeed;
    const calories = estimateCalories(rec.sport, dist, elapsedSec);
    const steps = estimateSteps(rec.sport, dist);
    const elevation = computeElevationGainFeet(rec.coords);
    return { elapsedSec, dist, avgPace, avgSpeed, currentPace, currentSpeed, calories, steps, elevation };
  };

  const updateRecordingDom = () => {
    if (state.screen !== "record" || !state.recording) return;
    const rec = state.recording;
    const m = computeLiveMetrics(rec);
    const set = (key, val) => {
      const el = hudLayer.querySelector(`[data-live="${key}"]`);
      if (el) el.textContent = val;
    };
    set("distance", formatDistance(m.dist));
    set("duration", formatDuration(m.elapsedSec));
    set("curPace", formatPace(m.currentPace));
    set("avgPace", formatPace(m.avgPace));
    set("calories", String(m.calories));
    set("curSpeed", formatSpeed(m.currentSpeed));
    set("avgSpeed", formatSpeed(m.avgSpeed));
    set("elevation", `+${m.elevation}`);
    set("steps", m.steps.toLocaleString());

    // Update live split-screen group leaderboard
    if (rec.groupLive?.length) {
      const allSorted = [
        { id: "__me", dist: m.dist },
        ...rec.groupLive.map((g) => ({ id: g.id, dist: g.distance })),
      ].sort((a, b) => b.dist - a.dist);
      const myRank = allSorted.findIndex((x) => x.id === "__me") + 1;
      set("myRank", `#${myRank}`);

      rec.groupLive.forEach((g) => {
        const gRank = allSorted.findIndex((x) => x.id === g.id) + 1;
        set(`mate-dist-${g.id}`, `${formatDistance(g.distance)} mi`);
        set(
          `mate-pace-${g.id}`,
          rec.sport === "ride" ? `${formatSpeed(g.speedMph)} mph` : `${formatPace(g.paceSecPerMi)} /mi`
        );
        set(`mate-rank-${g.id}`, `#${gRank}`);
      });
    }
  };

  const appendGpsPoint = (lng, lat, ele = 4) => {
    const rec = state.recording;
    if (!rec || rec.paused) return;
    const now = Date.now();
    const prev = rec.coords[rec.coords.length - 1];

    if (prev) {
      const segDist = haversineMiles(prev[0], prev[1], lng, lat);
      if (segDist < 0.0018 || segDist > 0.35) return;
      rec.distanceMiles += segDist;
      const dtSec = Math.max(0.5, (now - rec.lastPointTs) / 1000);
      const instSpeed = segDist / (dtSec / 3600);
      if (instSpeed > 0.5 && instSpeed < 48) {
        rec.recentSpeedMph = rec.recentSpeedMph
          ? rec.recentSpeedMph * 0.65 + instSpeed * 0.35
          : instSpeed;
        rec.recentPaceSecPerMi = 3600 / rec.recentSpeedMph;
      }
    } else if (rec.sourceMode === "gps") {
      reverseGeocodeCity(lng, lat, defaultCity).then((city) => {
        if (state.recording === rec && city) rec.locationName = city;
      });
    }

    rec.gpsReady = true;
    rec.lastPointTs = now;
    rec.coords.push([
      Number(lng.toFixed(6)),
      Number(lat.toFixed(6)),
      Number((ele || 4).toFixed(2)),
      Math.round(rec.elapsedMs / 1000),
    ]);

    mapCtrl?.updateLiveRoute(rec.coords, { autoFollow: true });
    updateRecordingDom();
  };

  const tickGroupTeammates = (rec) => {
    if (!rec.groupLive?.length || rec.paused) return;
    const dense = rec.groupDenseRoute;
    const updatedMarkers = [];
    for (const mate of rec.groupLive) {
      mate.cursor = (mate.cursor + mate.stepRate) % dense.length;
      const idx = Math.floor(mate.cursor);
      const nextIdx = (idx + 1) % dense.length;
      const curPt = dense[idx];
      const nextPt = dense[nextIdx];
      const seg = haversineMiles(curPt[0], curPt[1], nextPt[0], nextPt[1]);
      mate.distance += seg * mate.stepRate;
      const elapsedHr = Math.max(0.001, rec.elapsedMs / 3600000);
      mate.speedMph = Math.max(2.5, mate.distance / elapsedHr);
      mate.paceSecPerMi = 3600 / mate.speedMph;
      const dx = nextPt[0] - curPt[0];
      const dy = nextPt[1] - curPt[1];
      const heading = (Math.atan2(dx, dy) * 180) / Math.PI;
      updatedMarkers.push({
        id: mate.id,
        name: mate.name,
        color: mate.color,
        coord: [curPt[0] + mate.offsetLng, curPt[1] + mate.offsetLat],
        heading,
      });
    }
    mapCtrl?.updateGroupMarkers(updatedMarkers);
  };

  const startDemoSimulation = (rec) => {
    const demo = DEMO_ROUTES[state.demoRouteId] || DEMO_ROUTES.miami_brickell;
    const dense = densifyWaypoints(demo.waypoints, 8);
    rec.locationName = demo.location;
    rec.demoCursor = 0;

    appendGpsPoint(dense[0][0], dense[0][1], dense[0][2]);
    rec.demoCursor = 1;

    const intervalMs = rec.sport === "ride" ? 500 : rec.sport === "run" ? 700 : 900;
    simTimer = setInterval(() => {
      if (!state.recording || state.recording !== rec || rec.paused) return;
      const pt = dense[rec.demoCursor % dense.length];
      rec.demoCursor += 1;
      appendGpsPoint(pt[0] + (Math.random() - 0.5) * 0.000015, pt[1] + (Math.random() - 0.5) * 0.000015, pt[2]);
      tickGroupTeammates(rec);
    }, intervalMs);
  };

  const startLiveRecording = ({ forceGroupMate = null } = {}) => {
    cleanupTracking();
    mapCtrl?.stopFlyover?.();
    state.openTool = null;

    if (forceGroupMate) {
      state.groupMode = true;
      if (!state.selectedSquad.some((f) => f.id === forceGroupMate.id)) {
        state.selectedSquad = [forceGroupMate, ...state.selectedSquad].slice(0, 3);
      }
    }

    const demo = DEMO_ROUTES[state.demoRouteId] || DEMO_ROUTES.miami_brickell;
    const denseGroup = densifyWaypoints(demo.waypoints, 8);
    const activeSquad = state.groupMode
      ? (state.selectedSquad.length ? state.selectedSquad : [fallbackFriends[0]])
      : [];

    const groupLive = activeSquad.map((friend, i) => ({
      id: friend.id,
      name: friend.name || friend.username || `Athlete ${i + 1}`,
      username: friend.username || "athlete",
      color: GROUP_COLORS[i % GROUP_COLORS.length],
      cursor: 2 + i * 2,
      stepRate: 0.92 + i * 0.11,
      distance: 0.03 * (i + 1),
      speedMph: PACE_SPORTS[state.sport].defaultSpeedMph * (0.95 + i * 0.06),
      paceSecPerMi: 3600 / (PACE_SPORTS[state.sport].defaultSpeedMph * (0.95 + i * 0.06)),
      offsetLng: (i % 2 === 0 ? 1 : -1) * 0.00008,
      offsetLat: (i % 2 === 0 ? -1 : 1) * 0.00006,
    }));

    const now = Date.now();
    const rec = {
      sport: state.sport,
      sourceMode: state.sourceMode,
      startedAt: new Date(now).toISOString(),
      lastTickTs: now,
      lastPointTs: now,
      elapsedMs: 0,
      paused: false,
      gpsReady: false,
      distanceMiles: 0,
      recentPaceSecPerMi: null,
      recentSpeedMph: 0,
      locationName: state.sourceMode === "demo" ? demo.location : defaultCity,
      coords: [],
      groupLive,
      groupDenseRoute: denseGroup,
    };

    state.recording = rec;
    state.screen = "record";
    overlay.dataset.sport = state.sport;
    mapCtrl?.setAccent(PACE_SPORTS[state.sport].accent);
    renderHud();
    requestWakeLock();

    clockTimer = setInterval(() => {
      if (!state.recording || state.recording.paused) return;
      const t = Date.now();
      state.recording.elapsedMs += t - state.recording.lastTickTs;
      state.recording.lastTickTs = t;
      if (state.recording.sourceMode !== "demo") tickGroupTeammates(state.recording);
      updateRecordingDom();
    }, 300);

    if (state.sourceMode === "demo") {
      startDemoSimulation(rec);
    } else if ("geolocation" in navigator) {
      geoWatchId = navigator.geolocation.watchPosition(
        (pos) => {
          appendGpsPoint(pos.coords.longitude, pos.coords.latitude, Number.isFinite(pos.coords.altitude) ? pos.coords.altitude : 4);
        },
        () => {
          if (state.recording === rec && rec.coords.length === 0) {
            rec.sourceMode = "demo";
            toast("GPS unavailable indoors — cruising live 3D city route");
            startDemoSimulation(rec);
          }
        },
        { enableHighAccuracy: true, maximumAge: 1500, timeout: 8000 }
      );
    } else {
      rec.sourceMode = "demo";
      startDemoSimulation(rec);
    }
  };

  const finishRecording = () => {
    const rec = state.recording;
    if (!rec) return;
    cleanupTracking();
    mapCtrl?.updateGroupMarkers([]);

    let coords = rec.coords.slice();
    if (coords.length < 3) {
      const fb = DEMO_ROUTES[recommendedDemoForSport(rec.sport)] || DEMO_ROUTES.miami_brickell;
      coords = densifyWaypoints(fb.waypoints.slice(0, 7), 4).map((pt, idx) => [pt[0], pt[1], pt[2], idx * 14]);
      rec.distanceMiles = Math.max(rec.distanceMiles, 0.84);
      rec.elapsedMs = Math.max(rec.elapsedMs, 410_000);
      rec.locationName = fb.location;
    }

    const m = computeLiveMetrics(rec);
    const groupParticipants = (rec.groupLive || []).map((g) => ({
      id: g.id,
      name: g.name,
      username: g.username,
      color: g.color,
      distance: Number(Math.max(0.12, g.distance).toFixed(2)),
      duration: Math.max(1, m.elapsedSec),
      average_pace: Math.round(g.paceSecPerMi || 500),
      average_speed: Number((g.speedMph || 7).toFixed(1)),
      elevation_gain: m.elevation,
    }));

    const activity = {
      id: `nh_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      user_id: String(userId || "guest"),
      sport_type: rec.sport,
      title: defaultActivityTitle(rec.sport, new Date()),
      location_name: rec.locationName || defaultCity,
      distance: Number(Math.max(0.01, m.dist).toFixed(2)),
      duration: Math.max(1, m.elapsedSec),
      average_pace: m.avgPace ? Math.round(m.avgPace) : null,
      average_speed: Number(m.avgSpeed.toFixed(1)),
      calories: m.calories,
      elevation_gain: m.elevation,
      steps: m.steps,
      route_coordinates: coords,
      group_participants: groupParticipants,
      started_at: rec.startedAt,
      completed_at: new Date().toISOString(),
    };

    state.recording = null;
    openSummaryScreen(activity, { alreadySaved: false });
  };

  const refreshSummaryCardPreview = async () => {
    const act = state.summaryActivity;
    if (!act) return;
    const snap = mapCtrl?.captureSnapshot?.() || state.summaryMapSnapshot;
    if (snap) state.summaryMapSnapshot = snap;
    const asset = await buildPaceCardAsset(act, {
      format: "feed",
      template: state.summaryTemplate,
      mapSnapshot: state.summaryMapSnapshot,
      photoDataUrl: state.summaryPhotoUrl,
      displayName: displayName || username,
      username,
      avatarUrl,
      hideStreetNames: state.hideStreetNames,
    });
    if (state.summaryActivity?.id !== act.id) return;
    state.summaryCardUrl = asset.dataUrl;
    const thumb = hudLayer.querySelector("#nh-card-thumb");
    if (thumb) thumb.src = asset.dataUrl;
    if (state.summaryLightbox && lightboxImg) lightboxImg.src = asset.dataUrl;
  };

  const triggerFlyover = () => {
    const act = state.summaryActivity;
    if (!act || !mapCtrl) return;
    const phaseEl = hudLayer.querySelector("#nh-flyover-phase");
    const readoutEl = hudLayer.querySelector("#nh-flyover-readout");
    const replayBtn = hudLayer.querySelector("#nh-play-again");
    if (replayBtn) replayBtn.textContent = "Flying…";

    mapCtrl.setAccent((PACE_SPORTS[act.sport_type] || PACE_SPORTS.run).accent);
    mapCtrl.startFlyover(act.route_coordinates, {
      durationMs: 12800,
      totalDurationSec: act.duration,
      totalDistanceMi: act.distance,
      onProgress: ({ phaseLabel, distanceMi, elapsedSec }) => {
        if (phaseEl) phaseEl.textContent = phaseLabel || "3D Jet Flyover";
        if (readoutEl) readoutEl.textContent = `${formatDistance(distanceMi)} mi · ${formatDuration(elapsedSec)}`;
      },
      onComplete: () => {
        if (phaseEl) phaseEl.textContent = "3D Flyover Complete";
        if (readoutEl) readoutEl.textContent = `${formatDistance(act.distance)} mi · ${formatDuration(act.duration)}`;
        if (replayBtn) replayBtn.textContent = "Play Again";
        setTimeout(() => {
          const snap = mapCtrl?.captureSnapshot?.();
          if (snap) {
            state.summaryMapSnapshot = snap;
            refreshSummaryCardPreview();
          }
        }, 250);
      },
    });
  };

  const openSummaryScreen = (activity, { alreadySaved = false } = {}) => {
    cleanupTracking();
    state.openTool = null;
    state.screen = "summary";
    state.sport = activity.sport_type || "run";
    state.summaryActivity = { ...activity };
    state.summarySaved = alreadySaved;
    state.summaryTemplate = activity.group_participants?.length ? "side-by-side" : "photo-overlay";
    state.summaryPhotoUrl = null;
    state.summaryMapSnapshot = null;
    state.summaryCardUrl = null;
    overlay.dataset.sport = state.sport;
    renderHud();
    triggerFlyover();
    refreshSummaryCardPreview();
  };

  const persistCurrentActivity = ({ silent = false } = {}) => {
    if (!state.summaryActivity) return null;
    const { record, list } = savePaceActivity(userId, state.summaryActivity);
    state.summaryActivity = record;
    state.activities = list;
    state.summarySaved = true;
    const btn = hudLayer.querySelector("#nh-save-btn");
    if (btn) {
      btn.textContent = "Saved";
      btn.disabled = true;
    }
    if (!silent) toast("Saved to New Heights Replays");
    return record;
  };

  const buildShareCaption = (act) => {
    const loc = state.hideStreetNames ? "Private Route" : act.location_name;
    const squadSuffix = act.group_participants?.length
      ? ` with ${act.group_participants.map((g) => g.name).join(", ")}`
      : "";
    if (act.sport_type === "ride") {
      return `${act.title}${squadSuffix} · ${formatDistance(act.distance)} mi in ${formatDuration(act.duration)} (${formatSpeed(act.average_speed)} mph) · ${loc} #NewHeights`;
    }
    if (act.sport_type === "walk") {
      return `${act.title}${squadSuffix} · ${formatDistance(act.distance)} mi · ${(act.steps || 0).toLocaleString()} steps · ${loc} #NewHeights`;
    }
    return `${act.title}${squadSuffix} · ${formatDistance(act.distance)} mi in ${formatDuration(act.duration)} (${formatPace(act.average_pace)} /mi) · ${loc} #NewHeights`;
  };

  const handleShare = async (channel) => {
    if (!state.summaryActivity || state.busyAction) return;
    state.busyAction = channel;
    const btn = hudLayer.querySelector(`[data-share="${channel}"]`);
    const orig = btn?.textContent || "";
    if (btn) { btn.disabled = true; btn.textContent = "Rendering…"; }
    try {
      const saved = persistCurrentActivity({ silent: true }) || state.summaryActivity;
      const snap = mapCtrl?.captureSnapshot?.() || state.summaryMapSnapshot;
      if (snap) state.summaryMapSnapshot = snap;
      const asset = await buildPaceCardAsset(saved, {
        format: channel === "story" ? "story" : "feed",
        template: state.summaryTemplate,
        mapSnapshot: state.summaryMapSnapshot,
        photoDataUrl: state.summaryPhotoUrl,
        displayName: displayName || username,
        username,
        avatarUrl,
        hideStreetNames: state.hideStreetNames,
      });
      const caption = buildShareCaption(saved);

      if (channel === "story" && onShareToStory) {
        await onShareToStory({ activity: saved, caption, ...asset });
        closeOverlay();
        return;
      }
      if (channel === "updates" && onShareToUpdates) {
        await onShareToUpdates({ activity: saved, caption, ...asset });
        closeOverlay();
        return;
      }
      if (channel === "chat" && onShareToChat) {
        await onShareToChat({ activity: saved, caption, ...asset });
        closeOverlay();
        return;
      }
      const a = document.createElement("a");
      a.href = asset.dataUrl;
      a.download = `new-heights-${saved.sport_type}-${state.summaryTemplate}.png`;
      a.click();
      toast("Route card saved to device");
    } catch (err) {
      toast(err?.message || "Could not share route card");
    } finally {
      state.busyAction = "";
      if (btn) { btn.disabled = false; btn.textContent = orig; }
    }
  };

  // Render the compact Photoshop-style dropdown panel for whichever right-rail icon is open
  const renderToolDropdown = () => {
    if (!state.openTool) return "";

    if (state.openTool === "style") {
      return `<div class="nh-ps-dropdown" role="menu" aria-label="Map Modes">
        <div class="nh-dd-head"><span class="nh-dd-title">Map Mode</span></div>
        ${PACE_MAP_THEMES.map(
          (t) => `<button type="button" class="nh-dd-item${state.mapTheme === t.id ? " is-selected" : ""}" data-map-mode="${t.id}">
            <span class="nh-dd-item-copy"><span>${t.label}</span><small>${t.desc}</small></span>
            ${state.mapTheme === t.id ? `<span class="nh-dd-dot"></span>` : ""}
          </button>`
        ).join("")}
      </div>`;
    }

    if (state.openTool === "sport") {
      return `<div class="nh-ps-dropdown" role="menu" aria-label="Activity Sport">
        <div class="nh-dd-head"><span class="nh-dd-title">Activity Type</span></div>
        ${Object.values(PACE_SPORTS)
          .map(
            (s) => `<button type="button" class="nh-dd-item${state.sport === s.id ? " is-selected" : ""}" data-pick-sport="${s.id}">
              <span class="nh-dd-item-copy"><span>${s.label}</span><small>${s.tagline}</small></span>
              ${state.sport === s.id ? `<span class="nh-dd-dot"></span>` : ""}
            </button>`
          )
          .join("")}
      </div>`;
    }

    if (state.openTool === "gps") {
      return `<div class="nh-ps-dropdown" role="menu" aria-label="GPS & Routes">
        <div class="nh-dd-head"><span class="nh-dd-title">Tracking Source</span></div>
        <button type="button" class="nh-dd-item${state.sourceMode === "gps" ? " is-selected" : ""}" data-source="gps">
          <span class="nh-dd-item-copy"><span>Live Device GPS</span><small>Track outdoors in real time</small></span>
          ${state.sourceMode === "gps" ? `<span class="nh-dd-dot"></span>` : ""}
        </button>
        <button type="button" class="nh-dd-item${state.sourceMode === "demo" ? " is-selected" : ""}" data-source="demo">
          <span class="nh-dd-item-copy"><span>3D City Route Preview</span><small>Cruise live 3D skyline routes</small></span>
          ${state.sourceMode === "demo" ? `<span class="nh-dd-dot"></span>` : ""}
        </button>
        <div class="nh-dd-head" style="margin-top:4px"><span class="nh-dd-title">Featured 3D Routes</span></div>
        ${Object.values(DEMO_ROUTES)
          .map(
            (r) => `<button type="button" class="nh-dd-item${state.demoRouteId === r.id ? " is-selected" : ""}" data-demo-route="${r.id}">
              <span class="nh-dd-item-copy"><span>${escapeHtml(r.name)}</span><small>${escapeHtml(r.location)}</small></span>
            </button>`
          )
          .join("")}
      </div>`;
    }

    if (state.openTool === "group") {
      const pendingIncoming = state.requests.filter((r) => r.direction === "incoming" && r.status === "pending");
      return `<div class="nh-ps-dropdown" role="dialog" aria-label="Group Sessions & Activity Requests">
        <div class="nh-dd-head"><span class="nh-dd-title">Group Live Mode</span></div>
        <button type="button" class="nh-dd-item${state.groupMode ? " is-selected" : ""}" id="nh-toggle-group-mode">
          <span class="nh-dd-item-copy"><span>Split-Screen Group Live</span><small>${state.groupMode ? `Active · ${Math.max(1, state.selectedSquad.length)} squad mate(s)` : "Compare live metrics side-by-side"}</small></span>
          ${state.groupMode ? `<span class="nh-dd-dot"></span>` : ""}
        </button>

        ${
          pendingIncoming.length
            ? `<div class="nh-dd-head" style="margin-top:4px"><span class="nh-dd-title">Incoming Requests (${pendingIncoming.length})</span></div>
               ${pendingIncoming
                 .map(
                   (r) => `<div class="nh-req-card">
                     <div class="nh-req-top"><span>${escapeHtml(r.friendName)}</span><small style="color:var(--nh-accent)">${(PACE_SPORTS[r.sport] || PACE_SPORTS.run).label}</small></div>
                     <p class="nh-req-note">${escapeHtml(r.note)}</p>
                     <div class="nh-req-actions">
                       <button type="button" class="nh-dd-btn-sm" data-join-req="${escapeHtml(r.id)}">Join Live</button>
                       <button type="button" class="nh-dd-btn-ghost" data-decline-req="${escapeHtml(r.id)}">Decline</button>
                     </div>
                   </div>`
                 )
                 .join("")}`
            : ""
        }

        <div class="nh-dd-head" style="margin-top:4px"><span class="nh-dd-title">Request Friends to Join</span></div>
        ${fallbackFriends
          .slice(0, 5)
          .map((f) => {
            const inSquad = state.selectedSquad.some((s) => s.id === f.id);
            return `<div class="nh-dd-item" style="cursor:default">
              <span class="nh-dd-item-copy"><span>${escapeHtml(f.name || f.username)}</span><small>@${escapeHtml(f.username || "member")}</small></span>
              <button type="button" class="${inSquad ? "nh-dd-btn-ghost" : "nh-dd-btn-sm"}" data-invite-friend="${escapeHtml(f.id)}">${inSquad ? "Invited" : "Request"}</button>
            </div>`;
          })
          .join("")}
      </div>`;
    }

    if (state.openTool === "replay") {
      return `<div class="nh-ps-dropdown" role="menu" aria-label="Saved Replays">
        <div class="nh-dd-head"><span class="nh-dd-title">3D Flyover Replays</span></div>
        ${state.activities
          .slice(0, 8)
          .map(
            (act) => `<button type="button" class="nh-dd-item" data-replay-id="${escapeHtml(act.id)}">
              <span class="nh-dd-item-copy">
                <span>${escapeHtml(act.title)}</span>
                <small>${formatDistance(act.distance)} mi · ${formatDuration(act.duration)}${act.group_participants?.length ? " · Group" : ""}</small>
              </span>
              <span style="color:var(--nh-accent);font-size:10px;font-weight:800">PLAY</span>
            </button>`
          )
          .join("")}
      </div>`;
    }

    return "";
  };

  const renderBottomDock = () => {
    if (state.screen === "choose") {
      return `
        <div class="nh-bottom-dock">
          <div class="nh-launch-bar">
            <div class="nh-launch-sports" role="radiogroup" aria-label="Choose sport">
              ${Object.values(PACE_SPORTS)
                .map(
                  (s) => `<button type="button" role="radio" aria-checked="${state.sport === s.id}" class="nh-sport-chip${state.sport === s.id ? " is-selected" : ""}" data-pick-sport="${s.id}">
                    ${PACE_SPORT_ICONS[s.id]}<span>${s.label}</span>
                  </button>`
                )
                .join("")}
            </div>
            <button type="button" class="nh-start-pill" id="nh-start-btn">${state.groupMode ? "START GROUP" : "START"}</button>
          </div>
        </div>
      `;
    }

    if (state.screen === "record" && state.recording) {
      const rec = state.recording;
      const m = computeLiveMetrics(rec);

      if (rec.groupLive?.length) {
        const leadMate = rec.groupLive[0];
        return `
          <div class="nh-bottom-dock">
            <div class="nh-live-panel">
              <div class="nh-split-group">
                <div class="nh-split-col is-me">
                  <div class="nh-split-head"><span>You (${PACE_SPORTS[rec.sport].label})</span><span class="nh-split-rank" data-live="myRank">#1</span></div>
                  <div class="nh-split-metrics">
                    <div><strong data-live="distance">${formatDistance(m.dist)}</strong><span>Miles</span></div>
                    <div><strong data-live="${rec.sport === "ride" ? "curSpeed" : "curPace"}">${rec.sport === "ride" ? formatSpeed(m.currentSpeed) : formatPace(m.currentPace)}</strong><span>${rec.sport === "ride" ? "MPH" : "/MI"}</span></div>
                  </div>
                </div>
                <div class="nh-split-col" style="border-color:${leadMate.color}">
                  <div class="nh-split-head"><span>${escapeHtml(leadMate.name)}</span><span class="nh-split-rank" style="background:${leadMate.color}" data-live="mate-rank-${escapeHtml(leadMate.id)}">#2</span></div>
                  <div class="nh-split-metrics">
                    <div><strong data-live="mate-dist-${escapeHtml(leadMate.id)}">${formatDistance(leadMate.distance)} mi</strong><span>Live Dist</span></div>
                    <div><strong data-live="mate-pace-${escapeHtml(leadMate.id)}">${rec.sport === "ride" ? `${formatSpeed(leadMate.speedMph)} mph` : `${formatPace(leadMate.paceSecPerMi)} /mi`}</strong><span>Live ${rec.sport === "ride" ? "Spd" : "Pace"}</span></div>
                  </div>
                </div>
              </div>
              <div class="nh-live-actions">
                <button type="button" class="nh-btn" id="nh-pause-btn">${rec.paused ? "Resume" : "Pause"} · <span data-live="duration">${formatDuration(m.elapsedSec)}</span></button>
                <button type="button" class="nh-btn nh-btn-primary" id="nh-finish-btn">Finish Group</button>
              </div>
            </div>
          </div>
        `;
      }

      const thirdBox =
        rec.sport === "ride"
          ? `<div class="nh-stat-box"><span class="nh-stat-lbl">Speed</span><span class="nh-stat-num" data-live="curSpeed">${formatSpeed(m.currentSpeed)}</span></div>`
          : rec.sport === "walk"
            ? `<div class="nh-stat-box"><span class="nh-stat-lbl">Steps</span><span class="nh-stat-num" data-live="steps">${m.steps.toLocaleString()}</span></div>`
            : `<div class="nh-stat-box"><span class="nh-stat-lbl">Pace</span><span class="nh-stat-num" data-live="curPace">${formatPace(m.currentPace)}</span></div>`;

      const fourthBox =
        rec.sport === "ride"
          ? `<div class="nh-stat-box"><span class="nh-stat-lbl">Elev ft</span><span class="nh-stat-num" data-live="elevation">+${m.elevation}</span></div>`
          : `<div class="nh-stat-box"><span class="nh-stat-lbl">Kcal</span><span class="nh-stat-num" data-live="calories">${m.calories}</span></div>`;

      return `
        <div class="nh-bottom-dock">
          <div class="nh-live-panel">
            <div class="nh-live-grid">
              <div class="nh-stat-box"><span class="nh-stat-lbl">Miles</span><span class="nh-stat-num is-accent" data-live="distance">${formatDistance(m.dist)}</span></div>
              <div class="nh-stat-box"><span class="nh-stat-lbl">Time</span><span class="nh-stat-num" data-live="duration">${formatDuration(m.elapsedSec)}</span></div>
              ${thirdBox}
              ${fourthBox}
            </div>
            <div class="nh-live-actions">
              <button type="button" class="nh-btn" id="nh-pause-btn">${rec.paused ? "Resume" : "Pause"}</button>
              <button type="button" class="nh-btn nh-btn-primary" id="nh-finish-btn">Finish</button>
            </div>
          </div>
        </div>
      `;
    }

    if (state.screen === "summary" && state.summaryActivity) {
      const act = state.summaryActivity;
      return `
        <div class="nh-bottom-dock">
          <div class="nh-flyover-bar-strip">
            <div class="nh-flyover-info">
              <span class="nh-flyover-phase" id="nh-flyover-phase">3D Jet Flyover</span>
              <span class="nh-flyover-readout" id="nh-flyover-readout">${formatDistance(act.distance)} mi · ${formatDuration(act.duration)}</span>
            </div>
            <button type="button" class="nh-dd-btn-sm" id="nh-play-again">Play Again</button>
          </div>

          <div class="nh-summary-sheet">
            <div class="nh-summary-top-row">
              <input type="text" class="nh-title-input" id="nh-title-input" value="${escapeHtml(act.title)}" maxlength="38" aria-label="Activity title" />
              <button type="button" class="nh-dd-btn-ghost" id="nh-back-choose">New</button>
            </div>

            <div class="nh-template-strip" role="tablist" aria-label="Share card style">
              ${SHARE_CARD_TEMPLATES.map(
                (tpl) => `<button type="button" role="tab" aria-selected="${state.summaryTemplate === tpl.id}" class="nh-tpl-chip${state.summaryTemplate === tpl.id ? " is-active" : ""}" data-tpl="${tpl.id}">${tpl.label}</button>`
              ).join("")}
            </div>

            <div class="nh-card-preview-box">
              <img id="nh-card-thumb" class="nh-card-thumb" src="${state.summaryCardUrl || ""}" alt="Tap to inspect route card" title="Tap to preview full card" />
              <div class="nh-photo-actions">
                <div class="nh-photo-row">
                  <button type="button" class="nh-dd-btn-sm" id="nh-take-photo">${SVGS.camera} Take Photo</button>
                  <button type="button" class="nh-dd-btn-ghost" id="nh-upload-photo">${SVGS.photo} Upload Photo</button>
                </div>
                <div style="font-size:11px;color:var(--nh-muted)">
                  ${state.hideStreetNames ? "Street names hidden for safety" : escapeHtml(act.location_name)} · Tap card to zoom
                </div>
              </div>
            </div>

            <div class="nh-share-grid">
              <button type="button" class="nh-btn nh-btn-story is-full" data-share="story">Share to Story</button>
              <button type="button" class="nh-btn nh-btn-primary" data-share="updates">Share to Updates</button>
              ${
                onShareToChat
                  ? `<button type="button" class="nh-btn" data-share="chat">Send to ${escapeHtml(chatTargetLabel || "Chat")}</button>`
                  : `<button type="button" class="nh-btn" data-share="download">Download Card</button>`
              }
              <button type="button" class="nh-btn is-full" id="nh-save-btn" ${state.summarySaved ? "disabled" : ""}>${state.summarySaved ? "Saved to Replays" : "Save Activity"}</button>
            </div>
          </div>
        </div>
      `;
    }

    return "";
  };

  const renderHud = () => {
    const modeLabel = PACE_MAP_THEMES.find((m) => m.id === state.mapTheme)?.label || "Daylight";
    const pendingReqCount = state.requests.filter((r) => r.direction === "incoming" && r.status === "pending").length;

    hudLayer.innerHTML = `
      <div class="nh-topbar">
        <div class="nh-brand-bar nh-interactive">
          ${PACE_EMBLEM_SVG}
          <div class="nh-brand-meta">
            <span class="nh-brand-name">NEW HEIGHTS</span>
            <span class="nh-brand-sub">${modeLabel}${state.hideStreetNames ? " · Private" : ""}${state.groupMode ? " · Group" : ""}</span>
          </div>
        </div>
        <div class="nh-top-right">
          <button type="button" class="nh-mini-btn" id="nh-recenter-btn" aria-label="Recenter map" title="Recenter">${SVGS.locate}</button>
          <button type="button" class="nh-mini-btn" id="nh-close-btn" aria-label="Close New Heights" title="Close">${SVGS.close}</button>
        </div>
      </div>

      <div class="nh-ps-rail-wrap">
        ${renderToolDropdown()}
        <div class="nh-ps-rail" role="toolbar" aria-label="New Heights Map Tools">
          <button type="button" class="nh-ps-tool has-flyout${state.openTool === "style" ? " is-open" : ""}" data-tool="style" title="Map Modes (Daylight, Sunset, Night Time, Terrain)" aria-label="Map Modes">${SVGS.layers}</button>
          <button type="button" class="nh-ps-tool has-flyout${state.openTool === "sport" ? " is-open" : ""}" data-tool="sport" title="Activity Sport" aria-label="Activity Sport">${PACE_SPORT_ICONS[state.sport]}</button>
          <button type="button" class="nh-ps-tool${state.hideStreetNames ? " is-on" : ""}" id="nh-toggle-privacy" title="${state.hideStreetNames ? "Street names hidden (safety on)" : "Hide street names for safety"}" aria-label="Hide street names for safety" aria-pressed="${state.hideStreetNames}">${state.hideStreetNames ? SVGS.eyeOff : SVGS.shield}</button>
          <span class="nh-ps-sep" aria-hidden="true"></span>
          <button type="button" class="nh-ps-tool has-flyout${state.openTool === "group" || state.groupMode ? " is-open" : ""}" data-tool="group" title="Group Live & Friend Requests" aria-label="Group Live and Requests">
            ${SVGS.group}
            ${pendingReqCount ? `<span class="nh-ps-badge">${pendingReqCount}</span>` : ""}
          </button>
          <button type="button" class="nh-ps-tool has-flyout${state.openTool === "gps" ? " is-open" : ""}" data-tool="gps" title="GPS & Featured 3D Routes" aria-label="GPS and Routes">${SVGS.locate}</button>
          <button type="button" class="nh-ps-tool has-flyout${state.openTool === "replay" ? " is-open" : ""}" data-tool="replay" title="3D Flyover Replays" aria-label="Saved Replays">${SVGS.replay}</button>
        </div>
      </div>

      ${renderBottomDock()}
    `;

    // Bind top & rail buttons
    hudLayer.querySelector("#nh-close-btn")?.addEventListener("click", closeOverlay);
    hudLayer.querySelector("#nh-recenter-btn")?.addEventListener("click", () => {
      mapCtrl?.recenter(state.recording?.coords || state.summaryActivity?.route_coordinates);
    });

    hudLayer.querySelector("#nh-toggle-privacy")?.addEventListener("click", async () => {
      state.hideStreetNames = !state.hideStreetNames;
      await mapCtrl?.setHideStreetNames(state.hideStreetNames);
      toast(state.hideStreetNames ? "Street names hidden for safety" : "Street names visible");
      renderHud();
      if (state.screen === "summary") {
        setTimeout(() => {
          state.summaryMapSnapshot = mapCtrl?.captureSnapshot?.() || state.summaryMapSnapshot;
          refreshSummaryCardPreview();
        }, 280);
      }
    });

    hudLayer.querySelectorAll("[data-tool]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const next = btn.dataset.tool;
        state.openTool = state.openTool === next ? null : next;
        renderHud();
      });
    });

    // Dropdown handlers
    hudLayer.querySelectorAll("[data-map-mode]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        state.mapTheme = btn.dataset.mapMode;
        state.openTool = null;
        await mapCtrl?.setTheme(state.mapTheme);
        if (state.mapTheme === "terrain" && state.screen === "choose") {
          state.demoRouteId = "sf_marin_terrain";
          const r = DEMO_ROUTES.sf_marin_terrain;
          mapCtrl?.updateLiveRoute(r.waypoints.slice(0, 2), { autoFollow: true });
        }
        renderHud();
        if (state.screen === "summary") {
          setTimeout(() => {
            state.summaryMapSnapshot = mapCtrl?.captureSnapshot?.() || state.summaryMapSnapshot;
            refreshSummaryCardPreview();
          }, 420);
        }
      });
    });

    hudLayer.querySelectorAll("[data-pick-sport]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.sport = btn.dataset.pickSport;
        state.demoRouteId = recommendedDemoForSport(state.sport);
        state.openTool = null;
        overlay.dataset.sport = state.sport;
        mapCtrl?.setAccent(PACE_SPORTS[state.sport].accent);
        renderHud();
      });
    });

    hudLayer.querySelectorAll("[data-source]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.sourceMode = btn.dataset.source;
        renderHud();
      });
    });

    hudLayer.querySelectorAll("[data-demo-route]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.demoRouteId = btn.dataset.demoRoute;
        state.sourceMode = "demo";
        state.openTool = null;
        const r = DEMO_ROUTES[state.demoRouteId];
        if (r && state.screen === "choose") {
          mapCtrl?.updateLiveRoute(r.waypoints.slice(0, 2), { autoFollow: true });
        }
        renderHud();
      });
    });

    hudLayer.querySelector("#nh-toggle-group-mode")?.addEventListener("click", () => {
      state.groupMode = !state.groupMode;
      if (state.groupMode && !state.selectedSquad.length) {
        state.selectedSquad = [fallbackFriends[0]];
      }
      toast(state.groupMode ? "Group split-screen mode enabled" : "Switched to Solo mode");
      renderHud();
    });

    hudLayer.querySelectorAll("[data-join-req]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const req = state.requests.find((r) => r.id === btn.dataset.joinReq);
        if (!req) return;
        state.requests = updateActivityRequestStatus(userId, fallbackFriends, req.id, "accepted");
        state.sport = req.sport || "run";
        state.demoRouteId = req.routeId || "miami_brickell";
        state.sourceMode = "demo";
        toast(`Joined ${req.friendName}'s live session`);
        startLiveRecording({
          forceGroupMate: {
            id: req.friendId,
            name: req.friendName,
            username: req.friendUsername,
            avatar: req.friendAvatar,
          },
        });
      });
    });

    hudLayer.querySelectorAll("[data-decline-req]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.requests = updateActivityRequestStatus(userId, fallbackFriends, btn.dataset.declineReq, "declined");
        renderHud();
      });
    });

    hudLayer.querySelectorAll("[data-invite-friend]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const friend = fallbackFriends.find((f) => f.id === btn.dataset.inviteFriend);
        if (!friend) return;
        state.groupMode = true;
        if (!state.selectedSquad.some((s) => s.id === friend.id)) {
          state.selectedSquad = [...state.selectedSquad, friend].slice(0, 3);
        }
        state.requests = addOutgoingActivityRequest(userId, fallbackFriends, {
          friend,
          sport: state.sport,
          routeId: state.demoRouteId,
        });
        if (onSendActivityRequest) {
          try {
            await onSendActivityRequest({
              friend,
              sport: state.sport,
              routeName: (DEMO_ROUTES[state.demoRouteId] || DEMO_ROUTES.miami_brickell).name,
            });
          } catch {}
        }
        toast(`Activity request sent to ${friend.name || friend.username}`);
        renderHud();
      });
    });

    hudLayer.querySelectorAll("[data-replay-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const found = state.activities.find((a) => a.id === btn.dataset.replayId);
        if (found) openSummaryScreen(found, { alreadySaved: true });
      });
    });

    // Bottom Dock Bindings
    hudLayer.querySelector("#nh-start-btn")?.addEventListener("click", () => startLiveRecording());

    hudLayer.querySelector("#nh-pause-btn")?.addEventListener("click", () => {
      if (!state.recording) return;
      state.recording.paused = !state.recording.paused;
      state.recording.lastTickTs = Date.now();
      renderHud();
    });

    hudLayer.querySelector("#nh-finish-btn")?.addEventListener("click", finishRecording);

    hudLayer.querySelector("#nh-play-again")?.addEventListener("click", triggerFlyover);

    hudLayer.querySelector("#nh-back-choose")?.addEventListener("click", () => {
      mapCtrl?.stopFlyover?.();
      state.screen = "choose";
      state.activities = loadPaceActivities(userId);
      renderHud();
    });

    hudLayer.querySelector("#nh-title-input")?.addEventListener("input", (e) => {
      if (!state.summaryActivity) return;
      state.summaryActivity.title = e.target.value;
      state.summarySaved = false;
    });

    hudLayer.querySelector("#nh-title-input")?.addEventListener("blur", () => {
      refreshSummaryCardPreview();
    });

    hudLayer.querySelectorAll("[data-tpl]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        state.summaryTemplate = btn.dataset.tpl;
        renderHud();
        await refreshSummaryCardPreview();
      });
    });

    hudLayer.querySelector("#nh-take-photo")?.addEventListener("click", () => cameraInput?.click());
    hudLayer.querySelector("#nh-upload-photo")?.addEventListener("click", () => galleryInput?.click());
    hudLayer.querySelector("#nh-card-thumb")?.addEventListener("click", () => {
      if (!state.summaryCardUrl) return;
      state.summaryLightbox = true;
      lightboxImg.src = state.summaryCardUrl;
      lightboxEl.hidden = false;
    });

    hudLayer.querySelector("#nh-save-btn")?.addEventListener("click", () => persistCurrentActivity({ silent: false }));
    hudLayer.querySelectorAll("[data-share]").forEach((btn) => {
      btn.addEventListener("click", () => handleShare(btn.dataset.share));
    });
  };

  renderHud();
  return { close: closeOverlay };
}
