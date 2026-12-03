// New Heights — Immersive 3D Running, Cycling & Walking Studio
// Features:
// - Signature warm athletic orange theme with Daylight default map (Sunset, Midnight, Terrain)
// - 3D buildings hidden by default with instant 1-tap toggle to show
// - Full 3D Cinematic Flyover animations (1x / 1.5x / 2x) + client-side Flyover Video Recording
// - Live GPS recording with real-time route tracing, pace/speed/steps/calories/elevation HUD
// - Always-visible, searchable Friends List for instant Run / Cycle / Walk requests & Scheduling
// - Live dual-runner map sharing, weekly progress arc, hydration tracker & shareable cards

import "./pace-studio.css";
import { PACE_EMBLEM_SVG, PACE_SPORT_ICONS } from "./pace-icon.js";
import {
  PACE_SPORTS,
  loadLastKnownGps,
  saveLastKnownGps,
  haversineMiles,
  computeRouteDistanceMiles,
  computeElevationGainFeet,
  formatDuration,
  formatPace,
  formatDistance,
  formatSpeed,
  formatShortDate,
  formatScheduleWhen,
  estimateCalories,
  estimateSteps,
  defaultActivityTitle,
  reverseGeocodeCity,
  loadPaceActivities,
  savePaceActivity,
  loadActivityRequests,
  updateActivityRequestStatus,
  loadScheduledRuns,
  saveScheduledRun,
  deleteScheduledRun,
  loadHydration,
  addHydration,
  loadWeeklyGoalMiles,
  saveWeeklyGoalMiles,
  computeWeeklyStats,
} from "./pace-store.js";
import { createPace3DMap, PACE_MAP_THEMES } from "./pace-map-3d.js";
import { buildPaceCardAsset, buildScheduledRunCardAsset, SHARE_CARD_TEMPLATES } from "./pace-card.js";
import { selectVideoMime } from "./sports-video.js";
import {
  sendLiveRunInvite,
  cancelLiveRunInvite,
  acceptIncomingRunInvite,
  declineIncomingRunInvite,
  broadcastRunPosition,
  broadcastRunEnd,
  broadcastScheduledRun,
  onRunSocialEvent,
  getActiveSocialSession,
  getOutgoingRunInvite,
  getIncomingRunInvite,
} from "./pace-social.js";

let activePaceOverlay = null;

const SVGS = {
  close: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>`,
  buildings: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18"/><path d="M5 21V7l6-3v17"/><path d="M19 21V11l-8-3"/><path d="M8 10h.01M8 14h.01M8 18h.01M15 14h.01M15 18h.01"/></svg>`,
  flyover: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2L11 13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>`,
  video: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="14" height="12" rx="2.5"/><polygon points="22 8 16 12 22 16 22 8"/></svg>`,
  layers: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 3 2 8.5 12 14 22 8.5 12 3"/><polyline points="2 13.5 12 19 22 13.5"/><polyline points="2 18 12 23 22 18"/></svg>`,
  shield: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6l7-3z"/><path d="M9.5 12l2 2 3.5-4"/></svg>`,
  eyeOff: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a21.8 21.8 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.1 9.1 0 0 1 12 4c7 0 11 8 11 8a21.8 21.8 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`,
  locate: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>`,
  fitBoth: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>`,
  mapTab: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/></svg>`,
  squadTab: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
  statsTab: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19h16"/><path d="M7 15v-4"/><path d="M12 15V7"/><path d="M17 15v-6"/></svg>`,
  callRun: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.58 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`,
  calendar: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="3"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`,
  drop: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.7c-.4 0-.8.2-1 .5C8.5 6.8 5 11.1 5 14.8 5 18.8 8.1 22 12 22s7-3.2 7-7.2c0-3.7-3.5-8-6-11.6-.2-.3-.6-.5-1-.5z"/></svg>`,
  play: `<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>`,
  share: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg>`,
  camera: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>`,
  photo: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="7" width="13.5" height="13.5" rx="1.4"/><path d="M3.5 17.8 7.5 14 10.1 16.5 13.4 12.2 17 16.3"/><path d="M6.6 7 7.1 4.1a1.1 1.1 0 0 1 1.25-.9l11.1 1.85a1.1 1.1 0 0 1 .9 1.25l-1.9 11.4a1.1 1.1 0 0 1-1.25.9l-.2-.04"/></svg>`,
  search: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/></svg>`,
  download: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
};

const PARTNER_COLORS = ["#0ea5e9", "#10b981", "#f59e0b"];
const MAX_ACCEPTED_ACCURACY_METERS = 75;
const MIN_SEGMENT_MILES = 0.0022;
const MAX_SEGMENT_MILES = 0.4;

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

function describeGeolocationError(err) {
  if (!err) return "Waiting for location";
  if (err.code === 1) return "Location permission is off";
  if (err.code === 2) return "Location signal unavailable";
  if (err.code === 3) return "Finding location…";
  return "Waiting for location";
}

function renderAvatarCircle(person, cls = "nh-avatar-img") {
  const name = String(person?.name || person?.username || "R").trim();
  const initial = name.slice(0, 1).toUpperCase();
  const src = person?.avatar || "";
  const usablePhoto = src && !src.startsWith("oldtime-media:");
  if (usablePhoto) {
    return `<span class="nh-avatar-shell ${cls}"><img src="${escapeHtml(src)}" alt="${escapeHtml(name)}" referrerpolicy="no-referrer" /></span>`;
  }
  return `<span class="nh-avatar-shell ${cls} is-monogram" aria-hidden="true">${escapeHtml(initial)}</span>`;
}

function toDatetimeLocalValue(date) {
  const d = new Date(date);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function openOldTimePace({
  userId = "guest",
  displayName = "",
  username = "",
  avatarUrl = "",
  defaultCity = "",
  friends = [],
  refreshFriends = null,
  toast = () => {},
  onShareToUpdates = null,
  onShareToStory = null,
  onShareToChat = null,
  onShareToFriend = null,
  chatTargetLabel = "",
  initialTab = "map",
  sport: initialSport = "run",
  autoStartWithSession = null,
  scheduleFriendId = "",
} = {}) {
  if (activePaceOverlay) {
    activePaceOverlay.remove();
    activePaceOverlay = null;
  }

  let realFriends = (Array.isArray(friends) ? friends : [])
    .filter((f) => f && f.id && f.id !== userId)
    .slice(0, 60);

  const cachedGps = loadLastKnownGps();

  const state = {
    tab: ["map", "squad", "stats"].includes(initialTab) ? initialTab : "map",
    screen: "choose", // 'choose' | 'record' | 'summary'
    sport: PACE_SPORTS[initialSport] ? initialSport : "run",
    mapTheme: "daylight", // Restored warm Daylight default!
    showBuildings: false, // Hidden by default — user can toggle ON anytime
    hideStreetNames: false,
    openPopover: null, // 'style' | null
    friendsLoading: Boolean(refreshFriends && realFriends.length === 0),
    friendSearch: "",
    // Instant request confirmation target so user clearly sees who they are sending to
    requestDraftFriendId: "",
    requestDraftSport: PACE_SPORTS[initialSport] ? initialSport : "run",
    requestDraftMiles: 3.1,
    requestDraftNote: "",
    scheduleSheetOpen: Boolean(scheduleFriendId),
    scheduleDraft: {
      title: "Sunset Run",
      sport: PACE_SPORTS[initialSport] ? initialSport : "run",
      when: toDatetimeLocalValue(new Date(Date.now() + 45 * 60 * 1000)),
      targetMiles: 3.1,
      location: cachedGps?.city || defaultCity || "Live Shared Map",
      note: "",
      inviteeIds: scheduleFriendId ? [scheduleFriendId] : [],
    },
    activities: loadPaceActivities(userId),
    requests: loadActivityRequests(userId),
    schedules: loadScheduledRuns(userId),
    hydration: loadHydration(userId),
    weeklyGoalMiles: loadWeeklyGoalMiles(userId),
    // Real GPS telemetry
    gpsStatus: cachedGps ? "ready" : "acquiring",
    gpsMessage: cachedGps ? "GPS Ready" : "Locating GPS…",
    gpsAccuracyMeters: null,
    currentGps: cachedGps ? [cachedGps.lng, cachedGps.lat, 0] : null,
    currentHeading: null,
    currentCity: cachedGps?.city || defaultCity || "",
    // Live GPS recording
    recording: null,
    // Flyover & Video recording state
    flyoverSpeed: 1, // 1 | 1.5 | 2
    flyoverPlaying: false,
    flyoverRecording: false,
    flyoverVideoUrl: null,
    flyoverVideoBlob: null,
    flyoverVideoExt: "webm",
    flyoverVideoPreviewOpen: false,
    // Summary & share studio
    summaryActivity: null,
    summarySaved: false,
    summaryShareMode: "card", // 'card' | 'video'
    shareFriendPickerOpen: false,
    shareFriendSearch: "",
    summaryTemplate: "signature-orange",
    summaryPhotoUrl: null,
    summaryMapSnapshot: null,
    summaryCardUrl: null,
    summaryLightbox: false,
    busyAction: "",
  };

  let mapCtrl = null;
  let previewWatchId = null;
  let recordWatchId = null;
  let clockTimer = null;
  let posBroadcastTimer = null;
  let wakeLock = null;
  let lastGeocodedKey = "";
  let unsubSocial = null;
  let activeVideoRecorder = null;
  let videoCompositeRaf = null;
  let flyoverProgressSnapshot = { phaseLabel: "3D Flyover", distanceMi: 0, elapsedSec: 0 };

  const overlay = document.createElement("div");
  overlay.className = "ot-pace-overlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", "New Heights");
  overlay.dataset.sport = state.sport;

  overlay.innerHTML = `
    <div id="nh-fullscreen-map" class="nh-fullscreen-map"></div>
    <div id="nh-hud-layer" class="nh-hud-layer"></div>
    <div id="nh-card-lightbox" class="nh-card-lightbox" hidden>
      <img id="nh-lightbox-img" src="" alt="Activity share card" />
      <button type="button" class="nh-btn nh-btn-orange" id="nh-lightbox-close">Close</button>
    </div>
    <div id="nh-video-lightbox" class="nh-card-lightbox" hidden>
      <video id="nh-video-preview" class="nh-video-player" controls playsinline autoplay loop></video>
      <div class="nh-video-lightbox-actions">
        <button type="button" class="nh-btn nh-btn-orange" id="nh-video-download">${SVGS.download}<span>Save Video</span></button>
        <button type="button" class="nh-btn" id="nh-video-close">Close</button>
      </div>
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
  const videoLightboxEl = overlay.querySelector("#nh-video-lightbox");
  const videoPreviewEl = overlay.querySelector("#nh-video-preview");
  const cameraInput = overlay.querySelector("#nh-camera-input");
  const galleryInput = overlay.querySelector("#nh-gallery-input");

  // Refresh friends list asynchronously from cloud relationships & chats so friends are ALWAYS visible
  if (typeof refreshFriends === "function") {
    refreshFriends()
      .then((fresh) => {
        if (!activePaceOverlay || activePaceOverlay !== overlay) return;
        if (Array.isArray(fresh)) {
          realFriends = fresh.filter((f) => f && f.id && f.id !== userId).slice(0, 60);
        }
        state.friendsLoading = false;
        renderHud();
      })
      .catch(() => {
        if (!activePaceOverlay || activePaceOverlay !== overlay) return;
        state.friendsLoading = false;
        renderHud();
      });
  }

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

  const closeVideoLightbox = () => {
    state.flyoverVideoPreviewOpen = false;
    videoPreviewEl?.pause?.();
    videoLightboxEl.hidden = true;
  };
  overlay.querySelector("#nh-video-close")?.addEventListener("click", closeVideoLightbox);
  videoLightboxEl?.addEventListener("click", (e) => {
    if (e.target === videoLightboxEl) closeVideoLightbox();
  });
  overlay.querySelector("#nh-video-download")?.addEventListener("click", () => {
    if (!state.flyoverVideoUrl) return;
    const a = document.createElement("a");
    a.href = state.flyoverVideoUrl;
    a.download = `new-heights-flyover-${Date.now()}.${state.flyoverVideoExt}`;
    a.click();
    toast("Flyover video downloaded");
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
      toast("Photo added to activity card");
    } catch (err) {
      toast(err?.message || "Could not load photo");
    }
  };
  cameraInput?.addEventListener("change", handlePhotoChosen);
  galleryInput?.addEventListener("change", handlePhotoChosen);

  const stopPreviewWatch = () => {
    if (previewWatchId !== null && navigator.geolocation?.clearWatch) {
      try { navigator.geolocation.clearWatch(previewWatchId); } catch {}
      previewWatchId = null;
    }
  };

  const stopFlyoverVideoRecorder = () => {
    if (videoCompositeRaf) {
      cancelAnimationFrame(videoCompositeRaf);
      videoCompositeRaf = null;
    }
    if (activeVideoRecorder) {
      try {
        if (activeVideoRecorder.state !== "inactive") activeVideoRecorder.stop();
      } catch {}
      activeVideoRecorder = null;
    }
    state.flyoverRecording = false;
  };

  const revokeFlyoverVideoUrl = () => {
    if (state.flyoverVideoUrl) {
      try { URL.revokeObjectURL(state.flyoverVideoUrl); } catch {}
      state.flyoverVideoUrl = null;
      state.flyoverVideoBlob = null;
    }
  };

  const cleanupTracking = () => {
    if (recordWatchId !== null && navigator.geolocation?.clearWatch) {
      try { navigator.geolocation.clearWatch(recordWatchId); } catch {}
      recordWatchId = null;
    }
    if (clockTimer) { clearInterval(clockTimer); clockTimer = null; }
    if (posBroadcastTimer) { clearInterval(posBroadcastTimer); posBroadcastTimer = null; }
    if (wakeLock) { wakeLock.release?.().catch(() => {}); wakeLock = null; }
  };

  const closeOverlay = () => {
    stopPreviewWatch();
    cleanupTracking();
    stopFlyoverVideoRecorder();
    revokeFlyoverVideoUrl();
    unsubSocial?.();
    unsubSocial = null;
    mapCtrl?.destroy?.();
    mapCtrl = null;
    document.removeEventListener("keydown", onKeyDown);
    overlay.remove();
    if (activePaceOverlay === overlay) activePaceOverlay = null;
  };

  const onKeyDown = (e) => {
    if (e.key === "Escape") {
      if (state.flyoverVideoPreviewOpen) { closeVideoLightbox(); return; }
      if (state.summaryLightbox) {
        state.summaryLightbox = false;
        lightboxEl.hidden = true;
        return;
      }
      if (state.shareFriendPickerOpen) {
        state.shareFriendPickerOpen = false;
        renderHud();
        return;
      }
      if (state.requestDraftFriendId) {
        state.requestDraftFriendId = "";
        renderHud();
        return;
      }
      if (state.scheduleSheetOpen) {
        state.scheduleSheetOpen = false;
        renderHud();
        return;
      }
      if (state.openPopover) {
        state.openPopover = null;
        renderHud();
        return;
      }
      if (state.screen === "record" && state.recording) {
        toast("Tap Finish to save or end your session.");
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

  const updateCityFromCoords = (lng, lat) => {
    const key = `${lng.toFixed(2)},${lat.toFixed(2)}`;
    if (key === lastGeocodedKey && state.currentCity) return;
    lastGeocodedKey = key;
    reverseGeocodeCity(lng, lat, state.currentCity || "Live Route").then((city) => {
      if (!activePaceOverlay || activePaceOverlay !== overlay) return;
      if (city) {
        state.currentCity = city;
        saveLastKnownGps(lng, lat, city);
        if (state.recording) state.recording.locationName = city;
        const cityEl = hudLayer.querySelector("#nh-city-label");
        if (cityEl && !state.hideStreetNames) cityEl.textContent = city;
      }
    });
  };

  const getActivePartnersList = () => {
    const sess = getActiveSocialSession();
    if (!sess || !sess.partners?.size) return [];
    return [...sess.partners.values()];
  };

  const syncPartnersToMap = () => {
    if (!mapCtrl) return;
    const partners = getActivePartnersList().map((p) => ({
      id: p.id,
      name: p.name,
      avatar: p.avatar,
      color: p.color || "#0ea5e9",
      coord: p.coord,
      trail: p.trail || [],
      distance: p.distance || 0,
      sublabel: p.distance > 0 ? `${formatDistance(p.distance)} mi` : p.status || "Live",
    }));
    mapCtrl.updateGroupMarkers(partners);
  };

  const updateGpsPillDom = () => {
    const pill = hudLayer.querySelector("#nh-gps-pill");
    if (!pill) return;
    const isReady = state.gpsStatus === "ready" && Boolean(state.currentGps);
    const isDenied = state.gpsStatus === "denied" || state.gpsStatus === "unavailable";
    pill.classList.toggle("is-ready", isReady);
    pill.classList.toggle("is-warn", isDenied);
    const labelEl = pill.querySelector("[data-gps-label]");
    if (labelEl) {
      if (isReady) {
        const acc = Number.isFinite(state.gpsAccuracyMeters) ? ` · ±${Math.round(state.gpsAccuracyMeters)}m` : "";
        labelEl.textContent = `Real GPS${acc}`;
      } else {
        labelEl.textContent = state.gpsMessage || "Locating GPS…";
      }
    }
  };

  const applyGpsPosition = (pos, { forceFollow = false } = {}) => {
    const { longitude: lng, latitude: lat, altitude, heading, accuracy } = pos.coords;
    if (!Number.isFinite(lng) || !Number.isFinite(lat)) return;
    const alt = Number.isFinite(altitude) ? altitude : 0;
    const hdg = Number.isFinite(heading) && heading >= 0 ? heading : null;

    state.gpsStatus = "ready";
    state.gpsMessage = "Real GPS locked";
    state.gpsAccuracyMeters = Number.isFinite(accuracy) ? accuracy : state.gpsAccuracyMeters;
    state.currentGps = [lng, lat, alt];
    if (hdg !== null) state.currentHeading = hdg;
    saveLastKnownGps(lng, lat, state.currentCity);
    updateCityFromCoords(lng, lat);
    updateGpsPillDom();

    if (state.screen === "choose" && mapCtrl) {
      mapCtrl.updateLiveRoute([state.currentGps], {
        autoFollow: true,
        forceFollow,
        heading: state.currentHeading,
      });
    }
  };

  const requestLiveGpsLock = ({ userTriggered = false } = {}) => {
    if (!("geolocation" in navigator)) {
      state.gpsStatus = "unavailable";
      state.gpsMessage = "GPS unavailable";
      updateGpsPillDom();
      if (userTriggered) toast("Location services are unavailable on this device.");
      return;
    }

    if (userTriggered) {
      state.gpsStatus = "acquiring";
      state.gpsMessage = "Locking real GPS…";
      updateGpsPillDom();
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => applyGpsPosition(pos, { forceFollow: true }),
      (err) => {
        state.gpsStatus = err?.code === 1 ? "denied" : "unavailable";
        state.gpsMessage = describeGeolocationError(err);
        updateGpsPillDom();
        if (userTriggered) toast(state.gpsMessage);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 2000 }
    );

    stopPreviewWatch();
    previewWatchId = navigator.geolocation.watchPosition(
      (pos) => {
        if (state.screen === "choose") {
          applyGpsPosition(pos, { forceFollow: false });
        }
      },
      () => {},
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 3000 }
    );
  };

  // Mount full-screen 3D map — Daylight warm orange default with 3D buildings HIDDEN by default
  mapCtrl = createPace3DMap(mapHost, {
    center: cachedGps ? [cachedGps.lng, cachedGps.lat] : [-98.5795, 39.8283],
    zoom: cachedGps ? 15.6 : 3.4,
    pitch: cachedGps ? 48 : 0,
    bearing: 0,
    theme: state.mapTheme,
    accentColor: PACE_SPORTS[state.sport].accent,
    hideStreetNames: state.hideStreetNames,
    showBuildings: state.showBuildings, // false by default
    interactive: true,
  });

  mapCtrl.ready.then(() => {
    if (!mapCtrl) return;
    if (state.currentGps) {
      mapCtrl.updateLiveRoute([state.currentGps], { autoFollow: false });
    }
    syncPartnersToMap();
    requestLiveGpsLock({ userTriggered: false });
    if (autoStartWithSession) {
      startLiveRecording();
    }
  });

  // Subscribe to real-time run partner events
  unsubSocial = onRunSocialEvent((evt) => {
    if (!activePaceOverlay || activePaceOverlay !== overlay) return;
    state.requests = loadActivityRequests(userId);
    state.schedules = loadScheduledRuns(userId);

    if (evt.type === "partner-pos") {
      syncPartnersToMap();
      if (state.screen === "record") {
        updateRecordingDom();
      } else {
        renderHud();
      }
      return;
    }

    if (evt.type === "invite-accepted") {
      syncPartnersToMap();
      state.tab = "map";
      if (state.screen === "choose") {
        startLiveRecording();
      } else {
        renderHud();
      }
      return;
    }

    renderHud();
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
    set("elevation", `+${m.elevation} ft`);
    set("steps", m.steps.toLocaleString());

    const partners = getActivePartnersList();
    const lead = partners[0];
    if (lead) {
      set("partnerDist", formatDistance(lead.distance || 0));
      set("partnerPace", rec.sport === "ride" ? formatSpeed(lead.speedMph || 0) : formatPace(lead.paceSecPerMi));
      set("partnerStatus", lead.status || "Live");
      if (lead.coord && state.currentGps) {
        const gapMi = haversineMiles(state.currentGps[0], state.currentGps[1], lead.coord[0], lead.coord[1]);
        set("partnerGap", gapMi < 0.05 ? "Right beside you" : `${gapMi.toFixed(2)} mi apart`);
      }
    }
  };

  const pushPositionToPartners = () => {
    const rec = state.recording;
    if (!rec || !state.currentGps) return;
    const partners = getActivePartnersList();
    if (!partners.length) return;
    const m = computeLiveMetrics(rec);
    broadcastRunPosition({
      lng: state.currentGps[0],
      lat: state.currentGps[1],
      alt: state.currentGps[2] || 0,
      heading: state.currentHeading,
      distance: m.dist,
      paceSec: m.currentPace,
      speedMph: m.currentSpeed,
      elapsedSec: m.elapsedSec,
      paused: rec.paused,
    });
  };

  const appendRealGpsFix = (pos) => {
    const rec = state.recording;
    if (!rec) return;

    const { longitude: lng, latitude: lat, altitude, accuracy, speed, heading } = pos.coords;
    if (!Number.isFinite(lng) || !Number.isFinite(lat)) return;

    const acc = Number.isFinite(accuracy) ? accuracy : null;
    const alt = Number.isFinite(altitude) ? altitude : 0;
    const hdg = Number.isFinite(heading) && heading >= 0 ? heading : null;

    state.gpsStatus = "ready";
    state.gpsMessage = "Real GPS locked";
    if (acc !== null) state.gpsAccuracyMeters = acc;
    state.currentGps = [lng, lat, alt];
    if (hdg !== null) state.currentHeading = hdg;
    saveLastKnownGps(lng, lat, state.currentCity);
    updateCityFromCoords(lng, lat);
    updateGpsPillDom();

    if (rec.paused) return;
    if (rec.coords.length > 0 && acc !== null && acc > MAX_ACCEPTED_ACCURACY_METERS) return;

    const now = Date.now();
    const prev = rec.coords[rec.coords.length - 1];

    if (prev) {
      const segDist = haversineMiles(prev[0], prev[1], lng, lat);
      if (segDist < MIN_SEGMENT_MILES || segDist > MAX_SEGMENT_MILES) {
        if (Number.isFinite(speed) && speed > 0.35) {
          const mph = speed * 2.236936;
          rec.recentSpeedMph = rec.recentSpeedMph ? rec.recentSpeedMph * 0.6 + mph * 0.4 : mph;
          rec.recentPaceSecPerMi = rec.recentSpeedMph > 0.4 ? 3600 / rec.recentSpeedMph : null;
        }
        updateRecordingDom();
        return;
      }
      rec.distanceMiles += segDist;
      const dtSec = Math.max(0.5, (now - rec.lastPointTs) / 1000);
      const calcSpeed = segDist / (dtSec / 3600);
      const sensorSpeed = Number.isFinite(speed) && speed > 0.35 ? speed * 2.236936 : null;
      const chosenSpeed = sensorSpeed ?? calcSpeed;
      if (chosenSpeed > 0.4 && chosenSpeed < 55) {
        rec.recentSpeedMph = rec.recentSpeedMph
          ? rec.recentSpeedMph * 0.6 + chosenSpeed * 0.4
          : chosenSpeed;
        rec.recentPaceSecPerMi = 3600 / rec.recentSpeedMph;
      }
    }

    rec.gpsReady = true;
    rec.lastPointTs = now;
    rec.coords.push([
      Number(lng.toFixed(6)),
      Number(lat.toFixed(6)),
      Number(alt.toFixed(2)),
      Math.round(rec.elapsedMs / 1000),
    ]);

    mapCtrl?.updateLiveRoute(rec.coords, { autoFollow: true, heading: hdg });
    updateRecordingDom();
    pushPositionToPartners();
  };

  const startLiveRecording = () => {
    stopPreviewWatch();
    cleanupTracking();
    stopFlyoverVideoRecorder();
    mapCtrl?.stopFlyover?.();
    state.openPopover = null;
    state.scheduleSheetOpen = false;
    state.requestDraftFriendId = "";
    state.tab = "map";

    const now = Date.now();
    const initialCoords = state.currentGps
      ? [[Number(state.currentGps[0].toFixed(6)), Number(state.currentGps[1].toFixed(6)), Number((state.currentGps[2] || 0).toFixed(2)), 0]]
      : [];

    const rec = {
      sport: state.sport,
      startedAt: new Date(now).toISOString(),
      lastTickTs: now,
      lastPointTs: now,
      elapsedMs: 0,
      paused: false,
      gpsReady: initialCoords.length > 0,
      distanceMiles: 0,
      recentPaceSecPerMi: null,
      recentSpeedMph: 0,
      locationName: state.currentCity || "Live Route",
      coords: initialCoords,
    };

    state.recording = rec;
    state.screen = "record";
    overlay.dataset.sport = state.sport;
    mapCtrl?.setAccent(PACE_SPORTS[state.sport].accent);
    if (initialCoords.length) {
      mapCtrl?.updateLiveRoute(initialCoords, { autoFollow: true, forceFollow: true, heading: state.currentHeading });
    }
    syncPartnersToMap();
    renderHud();
    requestWakeLock();

    clockTimer = setInterval(() => {
      if (!state.recording || state.recording.paused) return;
      const t = Date.now();
      state.recording.elapsedMs += t - state.recording.lastTickTs;
      state.recording.lastTickTs = t;
      updateRecordingDom();
    }, 300);

    pushPositionToPartners();
    posBroadcastTimer = setInterval(pushPositionToPartners, 2500);

    if ("geolocation" in navigator) {
      recordWatchId = navigator.geolocation.watchPosition(
        (pos) => {
          if (state.recording === rec) appendRealGpsFix(pos);
        },
        (err) => {
          if (state.recording !== rec) return;
          state.gpsStatus = err?.code === 1 ? "denied" : "unavailable";
          state.gpsMessage = describeGeolocationError(err);
        },
        { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 }
      );
    }
  };

  const finishRecording = () => {
    const rec = state.recording;
    if (!rec) return;
    cleanupTracking();

    const coords = rec.coords.slice();
    const m = computeLiveMetrics(rec);
    const partners = getActivePartnersList();
    const groupParticipants = partners.map((g, i) => ({
      id: g.id,
      name: g.name,
      avatar: g.avatar || "",
      color: g.color || PARTNER_COLORS[i % PARTNER_COLORS.length],
      distance: Number((g.distance || 0).toFixed(2)),
      duration: Math.max(1, g.elapsedSec || m.elapsedSec),
      average_pace: g.paceSecPerMi ? Math.round(g.paceSecPerMi) : null,
      average_speed: Number((g.speedMph || 0).toFixed(1)),
      trail: Array.isArray(g.trail) ? g.trail.slice() : [],
      elevation_gain: 0,
    }));

    broadcastRunEnd({
      distance: m.dist,
      duration: Math.max(1, m.elapsedSec),
      paceSec: m.avgPace,
    });
    mapCtrl?.updateGroupMarkers([]);

    const activity = {
      id: `nh_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      user_id: String(userId || "guest"),
      sport_type: rec.sport,
      title: defaultActivityTitle(rec.sport, new Date()),
      location_name: rec.locationName || state.currentCity || "Live Route",
      distance: Number(m.dist.toFixed(2)),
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

  const triggerFlyover = ({ onDone } = {}) => {
    const act = state.summaryActivity;
    if (!act || !mapCtrl) {
      onDone?.();
      return;
    }
    const phaseEl = hudLayer.querySelector("#nh-flyover-phase");
    const readoutEl = hudLayer.querySelector("#nh-flyover-readout");
    const replayBtn = hudLayer.querySelector("#nh-play-again");

    const coords = Array.isArray(act.route_coordinates) ? act.route_coordinates : [];
    if (coords.length < 2) {
      if (phaseEl) phaseEl.textContent = "GPS Route Point";
      if (readoutEl) readoutEl.textContent = `${formatDistance(act.distance)} mi · ${formatDuration(act.duration)}`;
      if (coords.length === 1) {
        mapCtrl.updateLiveRoute(coords, { autoFollow: true, forceFollow: true });
      }
      if (onDone) onDone();
      else toast("Move outdoors with GPS to capture a 3D flyover route.");
      return;
    }

    state.flyoverPlaying = true;
    const baseMs = 12600;
    const durationMs = Math.round(baseMs / (state.flyoverSpeed || 1));

    if (replayBtn) replayBtn.textContent = "Playing…";
    mapCtrl.setAccent((PACE_SPORTS[act.sport_type] || PACE_SPORTS.run).accent);
    mapCtrl.startFlyover(coords, {
      durationMs,
      totalDurationSec: act.duration,
      totalDistanceMi: act.distance,
      onProgress: ({ phaseLabel, distanceMi, elapsedSec }) => {
        flyoverProgressSnapshot = {
          phaseLabel: phaseLabel || "3D Flyover",
          distanceMi,
          elapsedSec,
        };
        if (phaseEl) phaseEl.textContent = flyoverProgressSnapshot.phaseLabel;
        if (readoutEl) readoutEl.textContent = `${formatDistance(distanceMi)} mi · ${formatDuration(elapsedSec)}`;
      },
      onComplete: () => {
        state.flyoverPlaying = false;
        flyoverProgressSnapshot = {
          phaseLabel: "Flyover Complete",
          distanceMi: act.distance,
          elapsedSec: act.duration,
        };
        if (phaseEl) phaseEl.textContent = "Flyover Complete";
        if (readoutEl) readoutEl.textContent = `${formatDistance(act.distance)} mi · ${formatDuration(act.duration)}`;
        if (replayBtn) replayBtn.textContent = "Replay 3D";
        setTimeout(() => {
          const snap = mapCtrl?.captureSnapshot?.();
          if (snap) {
            state.summaryMapSnapshot = snap;
            refreshSummaryCardPreview();
          }
        }, 250);
        onDone?.();
      },
    });
  };

  // Client-side 3D Flyover Video Recording (composites live 3D map canvas + clean athletic HUD)
  const recordFlyoverVideo = async () => {
    const act = state.summaryActivity;
    if (!act || !mapCtrl) return;
    if (state.flyoverRecording) {
      stopFlyoverVideoRecorder();
      mapCtrl.stopFlyover();
      toast("Flyover recording stopped");
      renderHud();
      return;
    }

    const sourceCanvas = mapCtrl.getCanvas?.();
    if (!sourceCanvas || typeof MediaRecorder === "undefined") {
      toast("Video recording isn't supported in this browser.");
      return;
    }

    const mimeType = selectVideoMime(MediaRecorder);
    if (!mimeType) {
      toast("This browser cannot record flyover videos.");
      return;
    }

    revokeFlyoverVideoUrl();
    state.flyoverRecording = true;
    renderHud();

    const outW = 720;
    const outH = 1280;
    const comp = document.createElement("canvas");
    comp.width = outW;
    comp.height = outH;
    const ctx = comp.getContext("2d");
    const sport = PACE_SPORTS[act.sport_type] || PACE_SPORTS.run;
    const accent = sport.accent || "#fc4c02";

    const drawCompositeFrame = () => {
      if (!state.flyoverRecording) return;
      ctx.fillStyle = "#101216";
      ctx.fillRect(0, 0, outW, outH);

      const src = mapCtrl?.getCanvas?.();
      if (src && src.width > 0 && src.height > 0) {
        const scale = Math.max(outW / src.width, outH / src.height);
        const dw = src.width * scale;
        const dh = src.height * scale;
        try {
          ctx.drawImage(src, (outW - dw) / 2, (outH - dh) / 2, dw, dh);
        } catch {}
      }

      // Top & bottom cinematic readability gradients
      const topGrad = ctx.createLinearGradient(0, 0, 0, 220);
      topGrad.addColorStop(0, "rgba(12, 14, 18, 0.72)");
      topGrad.addColorStop(1, "rgba(12, 14, 18, 0)");
      ctx.fillStyle = topGrad;
      ctx.fillRect(0, 0, outW, 220);

      const botGrad = ctx.createLinearGradient(0, outH - 320, 0, outH);
      botGrad.addColorStop(0, "rgba(12, 14, 18, 0)");
      botGrad.addColorStop(1, "rgba(12, 14, 18, 0.88)");
      ctx.fillStyle = botGrad;
      ctx.fillRect(0, outH - 320, outW, 320);

      // Top brand badge
      ctx.fillStyle = accent;
      ctx.font = "800 22px -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.fillText("NEW HEIGHTS · 3D FLYOVER", 44, 72);
      ctx.fillStyle = "#ffffff";
      ctx.font = "800 38px -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.fillText(String(act.title || "Activity").slice(0, 22), 44, 118);

      // Bottom live animated telemetry bar
      ctx.fillStyle = "rgba(255,255,255,0.75)";
      ctx.font = "700 20px -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.fillText(flyoverProgressSnapshot.phaseLabel || "3D Flyover", 44, outH - 186);

      ctx.fillStyle = accent;
      ctx.font = "900 66px -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.fillText(`${formatDistance(flyoverProgressSnapshot.distanceMi)} mi`, 44, outH - 110);

      ctx.fillStyle = "#ffffff";
      ctx.font = "800 38px -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.fillText(formatDuration(flyoverProgressSnapshot.elapsedSec), 44, outH - 54);

      ctx.textAlign = "right";
      ctx.fillStyle = "rgba(255,255,255,0.88)";
      ctx.font = "700 26px -apple-system, BlinkMacSystemFont, sans-serif";
      const rightStat = act.sport_type === "ride"
        ? `${formatSpeed(act.average_speed)} mph`
        : `${formatPace(act.average_pace)} /mi`;
      ctx.fillText(`${sport.label} · ${rightStat}`, outW - 44, outH - 54);
      ctx.textAlign = "left";

      videoCompositeRaf = requestAnimationFrame(drawCompositeFrame);
    };

    try {
      const stream = comp.captureStream(30);
      const chunks = [];
      const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 3200000 });
      activeVideoRecorder = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      recorder.onstop = () => {
        if (videoCompositeRaf) {
          cancelAnimationFrame(videoCompositeRaf);
          videoCompositeRaf = null;
        }
        activeVideoRecorder = null;
        state.flyoverRecording = false;
        if (chunks.length) {
          const blob = new Blob(chunks, { type: mimeType });
          state.flyoverVideoBlob = blob;
          state.flyoverVideoExt = mimeType.includes("mp4") ? "mp4" : "webm";
          state.flyoverVideoUrl = URL.createObjectURL(blob);
          toast("3D flyover video recorded!");
        }
        renderHud();
      };

      recorder.start(250);
      drawCompositeFrame();
      toast("Recording 3D flyover video…");

      triggerFlyover({
        onDone: () => {
          setTimeout(() => {
            if (activeVideoRecorder && activeVideoRecorder.state !== "inactive") {
              activeVideoRecorder.stop();
            }
          }, 400);
        },
      });
    } catch (err) {
      stopFlyoverVideoRecorder();
      toast(err?.message || "Could not record flyover video.");
      renderHud();
    }
  };

  // Launch 3D flyover strictly from a real recorded GPS activity (never a fake demo loop)
  const launchQuickFlyover = () => {
    const latestWithTrack = state.activities.find((a) => Array.isArray(a.route_coordinates) && a.route_coordinates.length >= 2);
    if (latestWithTrack) {
      openSummaryScreen(latestWithTrack, { alreadySaved: true });
      return;
    }
    toast("Complete a real GPS run, ride, or walk to watch & share its 3D flyover.");
  };

  const openSummaryScreen = (activity, { alreadySaved = false } = {}) => {
    cleanupTracking();
    stopPreviewWatch();
    stopFlyoverVideoRecorder();
    revokeFlyoverVideoUrl();
    state.openPopover = null;
    state.scheduleSheetOpen = false;
    state.shareFriendPickerOpen = false;
    state.shareFriendSearch = "";
    state.requestDraftFriendId = "";
    state.tab = "map";
    state.screen = "summary";
    state.sport = activity.sport_type || "run";
    state.summaryActivity = { ...activity };
    state.summarySaved = alreadySaved;
    state.summaryShareMode = "card";
    state.summaryTemplate = activity.group_participants?.length ? "side-by-side" : "signature-orange";
    state.summaryPhotoUrl = null;
    state.summaryMapSnapshot = null;
    state.summaryCardUrl = null;
    overlay.dataset.sport = state.sport;
    renderHud();
    if (Array.isArray(activity.route_coordinates) && activity.route_coordinates.length >= 2) {
      triggerFlyover();
    } else if (Array.isArray(activity.route_coordinates) && activity.route_coordinates.length === 1) {
      mapCtrl?.updateLiveRoute?.(activity.route_coordinates, { autoFollow: true, forceFollow: true });
    }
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
      btn.textContent = "Saved to Stats";
      btn.disabled = true;
    }
    if (!silent) toast("Activity saved");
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

  const buildSharePayload = async (saved, { format = "feed", mode = state.summaryShareMode } = {}) => {
    if (mode === "video") {
      if (!state.flyoverVideoBlob) {
        return { needsVideoRecording: true };
      }
      const ext = state.flyoverVideoExt || "webm";
      const fileName = `new-heights-flyover-${saved.sport_type}-${Date.now()}.${ext}`;
      let file = null;
      try {
        file = new File([state.flyoverVideoBlob], fileName, {
          type: state.flyoverVideoBlob.type || (ext === "mp4" ? "video/mp4" : "video/webm"),
        });
      } catch {}
      return {
        mediaType: "video",
        blob: state.flyoverVideoBlob,
        file,
        dataUrl: state.flyoverVideoUrl || "",
        fileName,
      };
    }

    const snap = mapCtrl?.captureSnapshot?.() || state.summaryMapSnapshot;
    if (snap) state.summaryMapSnapshot = snap;
    const asset = await buildPaceCardAsset(saved, {
      format,
      template: state.summaryTemplate,
      mapSnapshot: state.summaryMapSnapshot,
      photoDataUrl: state.summaryPhotoUrl,
      displayName: displayName || username,
      username,
      avatarUrl,
      hideStreetNames: state.hideStreetNames,
    });
    return { mediaType: "photo", ...asset };
  };

  const handleShare = async (channel, { friend = null } = {}) => {
    if (!state.summaryActivity || state.busyAction) return;
    const mode = state.summaryShareMode === "video" ? "video" : "card";

    if (mode === "video" && !state.flyoverVideoBlob) {
      if (state.flyoverRecording) {
        toast("Finishing 3D flyover video recording…");
        return;
      }
      toast("Recording 3D flyover video first so you can share it…");
      recordFlyoverVideo();
      return;
    }

    if (channel === "friend" && !friend) {
      state.shareFriendPickerOpen = true;
      state.shareFriendSearch = "";
      renderHud();
      return;
    }

    state.busyAction = channel;
    const btn = hudLayer.querySelector(`[data-share="${channel}"]`);
    const orig = btn?.textContent || "";
    if (btn) { btn.disabled = true; btn.textContent = "Preparing…"; }
    try {
      const saved = persistCurrentActivity({ silent: true }) || state.summaryActivity;
      const payload = await buildSharePayload(saved, {
        format: channel === "story" ? "story" : "feed",
        mode,
      });
      if (payload.needsVideoRecording) {
        toast("Record the 3D flyover video first.");
        return;
      }
      const caption = buildShareCaption(saved);

      if (channel === "friend" && friend && onShareToFriend) {
        state.shareFriendPickerOpen = false;
        await onShareToFriend({ friend, activity: saved, caption, ...payload });
        closeOverlay();
        return;
      }
      if (channel === "story" && onShareToStory) {
        await onShareToStory({ activity: saved, caption, ...payload });
        closeOverlay();
        return;
      }
      if (channel === "updates" && onShareToUpdates) {
        await onShareToUpdates({ activity: saved, caption, ...payload });
        closeOverlay();
        return;
      }
      if (channel === "chat" && onShareToChat) {
        await onShareToChat({ activity: saved, caption, ...payload });
        closeOverlay();
        return;
      }
      const a = document.createElement("a");
      a.href = payload.dataUrl || state.flyoverVideoUrl || "";
      a.download =
        payload.mediaType === "video"
          ? `new-heights-flyover-${Date.now()}.${state.flyoverVideoExt || "webm"}`
          : `new-heights-${saved.sport_type}-${state.summaryTemplate}.png`;
      a.click();
      toast(payload.mediaType === "video" ? "3D flyover video saved" : "Activity card saved");
    } catch (err) {
      toast(err?.message || "Could not share activity");
    } finally {
      state.busyAction = "";
      if (btn) { btn.disabled = false; btn.textContent = orig; }
    }
  };

  const openInstantRequestSheet = (friend, sport = state.sport) => {
    if (!friend) return;
    state.requestDraftFriendId = friend.id;
    state.requestDraftSport = PACE_SPORTS[sport] ? sport : state.sport;
    state.requestDraftMiles = state.requestDraftSport === "ride" ? 10 : state.requestDraftSport === "walk" ? 2 : 3.1;
    state.requestDraftNote = "";
    renderHud();
  };

  const confirmAndSendInstantRequest = async () => {
    const friend = realFriends.find((f) => f.id === state.requestDraftFriendId);
    if (!friend) return;
    const sport = state.requestDraftSport || state.sport;
    state.sport = sport;
    overlay.dataset.sport = sport;
    mapCtrl?.setAccent(PACE_SPORTS[sport].accent);

    await sendLiveRunInvite({
      friend,
      sport,
      targetMiles: state.requestDraftMiles,
      currentGps: state.currentGps,
      note:
        state.requestDraftNote.trim() ||
        `Join me on a live ${PACE_SPORTS[sport].label.toLowerCase()} with shared map!`,
    });
    state.requestDraftFriendId = "";
    state.requests = loadActivityRequests(userId);
    state.tab = "map";
    toast(`Calling ${friend.name || friend.username} for a ${PACE_SPORTS[sport].label}…`);
    renderHud();
  };

  const handleShareScheduleCard = async (sched) => {
    try {
      const asset = await buildScheduledRunCardAsset(sched, {
        hostName: displayName || username || "Runner",
      });
      if (onShareToChat) {
        await onShareToChat({
          caption: `${sched.title} · ${formatScheduleWhen(sched.scheduledAt)} · ${sched.targetMiles} mi`,
          ...asset,
        });
        toast("Invite card shared");
        return;
      }
      const a = document.createElement("a");
      a.href = asset.dataUrl;
      a.download = `new-heights-schedule-${Date.now()}.png`;
      a.click();
      toast("Scheduled invite card saved");
    } catch {
      toast("Could not build invite card");
    }
  };

  // --- SVG Helpers for Stats Dashboard (Warm Athletic Orange) ---
  const renderSegmentedArcSvg = (weeklyMiles, goalMiles, pct) => {
    const totalSegs = 24;
    const filledSegs = Math.round((Math.min(100, pct) / 100) * totalSegs);
    const cx = 140, cy = 128, rInner = 82, rOuter = 112;
    const segs = [];
    for (let i = 0; i < totalSegs; i++) {
      const a = Math.PI + (i / (totalSegs - 1)) * Math.PI;
      const x1 = cx + Math.cos(a) * rInner;
      const y1 = cy + Math.sin(a) * rInner;
      const x2 = cx + Math.cos(a) * rOuter;
      const y2 = cy + Math.sin(a) * rOuter;
      const active = i < filledSegs;
      const color = active
        ? (i / totalSegs < 0.55 ? "#fc4c02" : "#ff9b3d")
        : "rgba(255,255,255,0.12)";
      segs.push(
        `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${color}" stroke-width="7.5" stroke-linecap="round"/>`
      );
    }
    return `
      <svg class="nh-arc-svg" viewBox="0 0 280 148" aria-hidden="true">
        ${segs.join("")}
      </svg>
      <div class="nh-arc-center">
        <strong class="nh-arc-value">${formatDistance(weeklyMiles)} mi</strong>
        <span class="nh-arc-meta">${pct}% of ${goalMiles} mi goal</span>
      </div>
    `;
  };

  const renderWeeklyCurveSvg = (days) => {
    const w = 320, h = 110, padX = 16, padY = 18;
    const maxVal = Math.max(2, ...days.map((d) => d.miles));
    const pts = days.map((d, i) => {
      const x = padX + (i / Math.max(1, days.length - 1)) * (w - padX * 2);
      const y = h - padY - (d.miles / maxVal) * (h - padY * 2);
      return { x, y, val: d.miles, isToday: d.isToday };
    });
    let lineD = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1];
      const cur = pts[i];
      const mx = ((prev.x + cur.x) / 2).toFixed(1);
      lineD += ` C ${mx} ${prev.y.toFixed(1)}, ${mx} ${cur.y.toFixed(1)}, ${cur.x.toFixed(1)} ${cur.y.toFixed(1)}`;
    }
    const areaD = `${lineD} L ${pts[pts.length - 1].x.toFixed(1)} ${h} L ${pts[0].x.toFixed(1)} ${h} Z`;
    return `
      <svg class="nh-curve-svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="nhCurveFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#fc4c02" stop-opacity="0.38"/>
            <stop offset="100%" stop-color="#fc4c02" stop-opacity="0"/>
          </linearGradient>
        </defs>
        <path d="${areaD}" fill="url(#nhCurveFill)"/>
        <path d="${lineD}" fill="none" stroke="#fc4c02" stroke-width="3" stroke-linecap="round"/>
        ${pts
          .map(
            (p) => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${p.isToday ? 5 : 3.4}" fill="${p.isToday ? "#ffffff" : "#ff8547"}" stroke="#140e0c" stroke-width="2"/>`
          )
          .join("")}
      </svg>
    `;
  };

  // --- View Renderers ---
  const renderStylePopover = () => {
    if (state.openPopover !== "style") return "";
    return `
      <div class="nh-popover" role="menu" aria-label="Map Style">
        <div class="nh-popover-title">Map Style</div>
        ${PACE_MAP_THEMES.map(
          (t) => `<button type="button" class="nh-pop-row${state.mapTheme === t.id ? " is-active" : ""}" data-map-mode="${t.id}">
            <span><strong>${escapeHtml(t.label)}</strong><small>${escapeHtml(t.desc)}</small></span>
            ${state.mapTheme === t.id ? `<span class="nh-pop-check" aria-hidden="true"></span>` : ""}
          </button>`
        ).join("")}
      </div>
    `;
  };

  const renderFloatingTopBar = () => {
    const isMap = state.tab === "map";
    const hasPartners = getActivePartnersList().length > 0;
    const hasRealTrack = state.activities.some((a) => Array.isArray(a.route_coordinates) && a.route_coordinates.length >= 2);
    const subtitle = state.hideStreetNames
      ? "Private Map"
      : state.currentCity || (state.screen === "record" ? "Live GPS" : "Live GPS");

    return `
      <header class="nh-topbar">
        <div class="nh-top-left">
          <button type="button" class="nh-orb-btn" id="nh-close-btn" aria-label="Close New Heights" title="Close">${SVGS.close}</button>
          <div class="nh-title-lockup">
            ${PACE_EMBLEM_SVG}
            <div class="nh-title-copy">
              <span class="nh-brand-title">New Heights</span>
              <span class="nh-brand-sub" id="nh-city-label">${escapeHtml(subtitle)}</span>
            </div>
          </div>
        </div>
        ${
          isMap
            ? `<div class="nh-top-controls">
                ${
                  state.screen === "choose"
                    ? `<button type="button" class="nh-toggle-chip is-flyover" id="nh-quick-flyover" title="${hasRealTrack ? "Watch your latest 3D GPS flyover" : "Record a real GPS route for 3D flyover"}">
                        ${SVGS.flyover}<span>Flyover</span>
                      </button>`
                    : ""
                }
              </div>`
            : `<div class="nh-top-controls">
                <button type="button" class="nh-schedule-top-btn" id="nh-open-schedule-top">${SVGS.calendar}<span>Schedule</span></button>
              </div>`
        }
      </header>
      ${
        isMap
          ? `<div class="nh-map-rail" role="toolbar" aria-label="Map controls">
              <button type="button" class="nh-orb-btn nh-rail-3d-btn${state.showBuildings ? " is-on" : ""}" id="nh-toggle-buildings" aria-pressed="${state.showBuildings}" title="${state.showBuildings ? "Hide 3D buildings" : "Show 3D buildings"}">
                ${SVGS.buildings}<span>3D</span>
              </button>
              <button type="button" class="nh-orb-btn${state.openPopover === "style" ? " is-on" : ""}" id="nh-style-btn" aria-label="Map style" title="Map style">${SVGS.layers}</button>
              <button type="button" class="nh-orb-btn${state.hideStreetNames ? " is-on" : ""}" id="nh-toggle-privacy" aria-label="Hide street names" aria-pressed="${state.hideStreetNames}" title="${state.hideStreetNames ? "Show street names" : "Hide street names"}">${state.hideStreetNames ? SVGS.eyeOff : SVGS.shield}</button>
              ${hasPartners ? `<button type="button" class="nh-orb-btn" id="nh-fit-both" aria-label="Show both on map" title="Show both on map">${SVGS.fitBoth}</button>` : ""}
              <button type="button" class="nh-orb-btn" id="nh-recenter-btn" aria-label="Center on my location" title="Center map">${SVGS.locate}</button>
            </div>
            ${renderStylePopover()}`
          : ""
      }
    `;
  };

  const renderOutgoingRingBanner = () => {
    const out = getOutgoingRunInvite();
    if (!out || state.screen === "summary") return "";
    const sportLabel = (PACE_SPORTS[out.sport] || PACE_SPORTS.run).label;
    return `
      <div class="nh-call-banner">
        <div class="nh-call-banner-left">
          ${renderAvatarCircle({ name: out.toName, avatar: out.toAvatar }, "nh-av-sm")}
          <div class="nh-call-banner-copy">
            <strong>Calling ${escapeHtml(out.toName)} · ${escapeHtml(sportLabel)}</strong>
            <span>Live map sharing ready when they accept</span>
          </div>
        </div>
        <div class="nh-call-banner-actions">
          ${state.screen === "choose" ? `<button type="button" class="nh-chip-orange" id="nh-start-while-ring">Start Now</button>` : ""}
          <button type="button" class="nh-chip-ghost" id="nh-cancel-ring">Cancel</button>
        </div>
      </div>
    `;
  };

  const renderMapBottomStage = () => {
    const partners = getActivePartnersList();

    if (state.screen === "summary" && state.summaryActivity) {
      const act = state.summaryActivity;
      const isVideoMode = state.summaryShareMode === "video";
      const hasRouteTrack = Array.isArray(act.route_coordinates) && act.route_coordinates.length >= 2;
      const shareTypeLabel = isVideoMode ? "Video" : "Card";
      return `
        <div class="nh-map-bottom">
          ${
            hasRouteTrack
              ? `<div class="nh-flyover-strip">
                  <div class="nh-flyover-copy">
                    <span class="nh-flyover-phase" id="nh-flyover-phase">${state.flyoverRecording ? "Recording 3D Video…" : "3D Flyover"}</span>
                    <strong class="nh-flyover-readout" id="nh-flyover-readout">${formatDistance(act.distance)} mi · ${formatDuration(act.duration)}</strong>
                  </div>
                  <div class="nh-flyover-controls">
                    <div class="nh-speed-pills" role="group" aria-label="Flyover speed">
                      ${[1, 1.5, 2]
                        .map(
                          (spd) => `<button type="button" class="nh-speed-btn${state.flyoverSpeed === spd ? " is-active" : ""}" data-fly-speed="${spd}">${spd}x</button>`
                        )
                        .join("")}
                    </div>
                    <button type="button" class="nh-chip-ghost" id="nh-play-again">Replay 3D</button>
                    <button type="button" class="nh-chip-orange${state.flyoverRecording ? " is-recording" : ""}" id="nh-record-flyover">
                      ${SVGS.video}<span>${state.flyoverRecording ? "Stop Rec" : "Record"}</span>
                    </button>
                  </div>
                </div>`
              : ""
          }

          <div class="nh-summary-sheet">
            <div class="nh-summary-head">
              <input type="text" class="nh-title-input" id="nh-title-input" value="${escapeHtml(act.title)}" maxlength="38" aria-label="Activity title" />
              <button type="button" class="nh-chip-ghost" id="nh-back-choose">Done</button>
            </div>

            <div class="nh-share-mode-tabs" role="tablist" aria-label="Choose format to share">
              <button type="button" role="tab" aria-selected="${!isVideoMode}" class="nh-share-mode-tab${!isVideoMode ? " is-active" : ""}" data-share-mode="card">
                ${SVGS.photo}<span>Activity Card</span>
              </button>
              <button type="button" role="tab" aria-selected="${isVideoMode}" class="nh-share-mode-tab${isVideoMode ? " is-active" : ""}" data-share-mode="video">
                ${SVGS.video}<span>3D Flyover Video</span>
              </button>
            </div>

            ${
              isVideoMode
                ? `<div class="nh-video-share-box">
                    <div class="nh-video-share-head">
                      <div>
                        <strong>${state.flyoverVideoUrl ? "3D Flyover Video Ready" : state.flyoverRecording ? "Recording 3D Flyover…" : "Record Your 3D Flyover"}</strong>
                        <p>${
                          state.flyoverVideoUrl
                            ? "Send this 3D flyover clip to a friend, post it to your Story, or save it to your device."
                            : hasRouteTrack
                              ? "Capture your real GPS route as a shareable vertical 3D flyover video."
                              : "Move outdoors with GPS enabled to capture a multi-point 3D flyover video."
                        }</p>
                      </div>
                    </div>
                    <div class="nh-video-share-btns">
                      ${
                        state.flyoverVideoUrl
                          ? `<button type="button" class="nh-chip-orange" id="nh-watch-video">${SVGS.play}<span>Watch Video</span></button>
                             <button type="button" class="nh-chip-ghost" id="nh-record-flyover-inline">${SVGS.video}<span>Re-record</span></button>`
                          : `<button type="button" class="nh-chip-orange${state.flyoverRecording ? " is-recording" : ""}" id="nh-record-flyover-inline" ${hasRouteTrack ? "" : "disabled"}>
                               ${SVGS.video}<span>${state.flyoverRecording ? "Stop Recording" : "Record 3D Video"}</span>
                             </button>`
                      }
                    </div>
                  </div>`
                : `<div class="nh-template-strip" role="tablist" aria-label="Activity card style">
                    ${SHARE_CARD_TEMPLATES.map(
                      (tpl) => `<button type="button" role="tab" aria-selected="${state.summaryTemplate === tpl.id}" class="nh-tpl-btn${state.summaryTemplate === tpl.id ? " is-active" : ""}" data-tpl="${tpl.id}">${escapeHtml(tpl.label)}</button>`
                    ).join("")}
                  </div>

                  <div class="nh-card-preview-row">
                    <img id="nh-card-thumb" class="nh-card-thumb" src="${state.summaryCardUrl || ""}" alt="Tap to preview activity card" />
                    <div class="nh-photo-col">
                      <div class="nh-photo-btns">
                        <button type="button" class="nh-chip-orange" id="nh-take-photo">${SVGS.camera}<span>Camera</span></button>
                        <button type="button" class="nh-chip-ghost" id="nh-upload-photo">${SVGS.photo}<span>Photo</span></button>
                      </div>
                      <p class="nh-photo-hint">Tap card to inspect full size</p>
                    </div>
                  </div>`
            }

            <div class="nh-share-grid">
              ${
                onShareToChat
                  ? `<button type="button" class="nh-btn nh-btn-orange is-full" data-share="chat">Send ${shareTypeLabel} to ${escapeHtml(chatTargetLabel || "Chat")}</button>`
                  : `<button type="button" class="nh-btn nh-btn-orange is-full" data-share="friend">Send ${shareTypeLabel} to Friend</button>`
              }
              <button type="button" class="nh-btn nh-btn-dark" data-share="story">Share to Story</button>
              <button type="button" class="nh-btn nh-btn-dark" data-share="updates">Post to Updates</button>
              ${
                onShareToChat && onShareToFriend
                  ? `<button type="button" class="nh-btn" data-share="friend">Other Friend</button>`
                  : `<button type="button" class="nh-btn" data-share="download">Save ${shareTypeLabel}</button>`
              }
              <button type="button" class="nh-btn" id="nh-save-btn" ${state.summarySaved ? "disabled" : ""}>${state.summarySaved ? "Saved" : "Save Stats"}</button>
            </div>
          </div>
        </div>
      `;
    }

    if (state.screen === "record" && state.recording) {
      const rec = state.recording;
      const m = computeLiveMetrics(rec);
      const lead = partners[0];

      if (lead) {
        const gapText =
          lead.coord && state.currentGps
            ? (() => {
                const gapMi = haversineMiles(state.currentGps[0], state.currentGps[1], lead.coord[0], lead.coord[1]);
                return gapMi < 0.05 ? "Right beside you" : `${gapMi.toFixed(2)} mi apart`;
              })()
            : "Sharing live map";

        return `
          <div class="nh-map-bottom">
            <div class="nh-live-hud is-corun">
              <div class="nh-corun-bar">
                <span class="nh-corun-live-tag">Shared Live Map</span>
                <span class="nh-corun-gap" data-live="partnerGap">${escapeHtml(gapText)}</span>
              </div>
              <div class="nh-corun-grid">
                <div class="nh-corun-col is-me">
                  <div class="nh-corun-who"><strong>You</strong><span>Active</span></div>
                  <div class="nh-corun-nums">
                    <div><strong data-live="distance">${formatDistance(m.dist)}</strong><span>mi</span></div>
                    <div><strong data-live="${rec.sport === "ride" ? "curSpeed" : "curPace"}">${rec.sport === "ride" ? formatSpeed(m.currentSpeed) : formatPace(m.currentPace)}</strong><span>${rec.sport === "ride" ? "mph" : "/mi"}</span></div>
                  </div>
                </div>
                <div class="nh-corun-col is-partner">
                  <div class="nh-corun-who"><strong>${escapeHtml(lead.name)}</strong><span data-live="partnerStatus">${escapeHtml(lead.status || "Live")}</span></div>
                  <div class="nh-corun-nums">
                    <div><strong data-live="partnerDist">${formatDistance(lead.distance || 0)}</strong><span>mi</span></div>
                    <div><strong data-live="partnerPace">${rec.sport === "ride" ? formatSpeed(lead.speedMph || 0) : formatPace(lead.paceSecPerMi)}</strong><span>${rec.sport === "ride" ? "mph" : "/mi"}</span></div>
                  </div>
                </div>
              </div>
              <div class="nh-live-actions">
                <button type="button" class="nh-btn" id="nh-pause-btn">${rec.paused ? "Resume" : "Pause"} · <span data-live="duration">${formatDuration(m.elapsedSec)}</span></button>
                <button type="button" class="nh-btn nh-btn-orange" id="nh-finish-btn">Finish ${PACE_SPORTS[rec.sport].label}</button>
              </div>
            </div>
          </div>
        `;
      }

      const thirdStat =
        rec.sport === "ride"
          ? `<div class="nh-stat-cell"><span class="nh-stat-k">Speed</span><strong class="nh-stat-v" data-live="curSpeed">${formatSpeed(m.currentSpeed)}</strong></div>`
          : rec.sport === "walk"
            ? `<div class="nh-stat-cell"><span class="nh-stat-k">Steps</span><strong class="nh-stat-v" data-live="steps">${m.steps.toLocaleString()}</strong></div>`
            : `<div class="nh-stat-cell"><span class="nh-stat-k">Pace</span><strong class="nh-stat-v" data-live="curPace">${formatPace(m.currentPace)}</strong></div>`;

      return `
        <div class="nh-map-bottom">
          <div class="nh-live-hud">
            <div class="nh-live-grid">
              <div class="nh-stat-cell"><span class="nh-stat-k">Miles</span><strong class="nh-stat-v is-accent" data-live="distance">${formatDistance(m.dist)}</strong></div>
              <div class="nh-stat-cell"><span class="nh-stat-k">Time</span><strong class="nh-stat-v" data-live="duration">${formatDuration(m.elapsedSec)}</strong></div>
              ${thirdStat}
              <div class="nh-stat-cell"><span class="nh-stat-k">Kcal</span><strong class="nh-stat-v" data-live="calories">${m.calories}</strong></div>
            </div>
            <div class="nh-live-actions">
              <button type="button" class="nh-btn" id="nh-pause-btn">${rec.paused ? "Resume" : "Pause"}</button>
              <button type="button" class="nh-btn nh-btn-orange" id="nh-finish-btn">Finish ${PACE_SPORTS[rec.sport].label}</button>
            </div>
          </div>
        </div>
      `;
    }

    // Idle Map Launch Console + Real GPS Indicator + Visible Quick Friends Bar
    const sportMeta = PACE_SPORTS[state.sport] || PACE_SPORTS.run;
    const gpsIsReady = state.gpsStatus === "ready" && Boolean(state.currentGps);
    const gpsIsWarn = state.gpsStatus === "denied" || state.gpsStatus === "unavailable";
    const gpsLabel = gpsIsReady
      ? `Real GPS${Number.isFinite(state.gpsAccuracyMeters) ? ` · ±${Math.round(state.gpsAccuracyMeters)}m` : ""}`
      : state.gpsMessage || "Locating GPS…";
    return `
      <div class="nh-map-bottom">
        ${renderOutgoingRingBanner()}
        <div class="nh-launch-console">
          <div class="nh-launch-top">
            <div class="nh-sport-seg" role="radiogroup" aria-label="Activity type">
              ${Object.values(PACE_SPORTS)
                .map(
                  (s) => `<button type="button" role="radio" aria-checked="${state.sport === s.id}" class="nh-seg-btn${state.sport === s.id ? " is-active" : ""}" data-pick-sport="${s.id}">
                    ${PACE_SPORT_ICONS[s.id]}<span>${s.label}</span>
                  </button>`
                )
                .join("")}
            </div>
            <button type="button" class="nh-invite-quick-btn" id="nh-quick-squad-btn" title="Pick a friend to invite or schedule">
              ${SVGS.callRun}<span>${partners.length ? `${partners.length} Live` : "Friends"}</span>
            </button>
          </div>
          ${
            realFriends.length
              ? `<div class="nh-map-friends-bar" aria-label="Quick invite a friend">
                  <span class="nh-map-friends-lbl">Invite:</span>
                  <div class="nh-map-friends-scroll">
                    ${realFriends
                      .slice(0, 8)
                      .map(
                        (f) => `<button type="button" class="nh-map-friend-chip" data-open-req="${escapeHtml(f.id)}" title="Send ${escapeHtml(sportMeta.label)} request to ${escapeHtml(f.name || f.username)}">
                          ${renderAvatarCircle(f, "nh-av-xs")}
                          <span>${escapeHtml((f.name || f.username || "Friend").split(" ")[0])}</span>
                        </button>`
                      )
                      .join("")}
                  </div>
                </div>`
              : ""
          }
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <button type="button" id="nh-gps-pill" class="nh-gps-pill${gpsIsReady ? " is-ready" : gpsIsWarn ? " is-warn" : ""}" title="Tap to refresh real GPS lock">
              <span class="nh-gps-dot" aria-hidden="true"></span>
              <span data-gps-label>${escapeHtml(gpsLabel)}</span>
            </button>
          </div>
          <button type="button" class="nh-start-cta" id="nh-start-btn">
            <span>${partners.length ? `Start Shared ${sportMeta.label}` : `Start ${sportMeta.label}`}</span>
          </button>
        </div>
      </div>
    `;
  };

  const renderSquadScreen = () => {
    const pendingIncoming = state.requests.filter((r) => r.direction === "incoming" && r.status === "pending");
    const activeIncoming = getIncomingRunInvite();
    const upcomingSchedules = state.schedules.filter((s) => s.status !== "cancelled");
    const sportMeta = PACE_SPORTS[state.sport] || PACE_SPORTS.run;
    const q = state.friendSearch.trim().toLowerCase();
    const filteredFriends = q
      ? realFriends.filter(
          (f) =>
            String(f.name || "").toLowerCase().includes(q) ||
            String(f.username || "").toLowerCase().includes(q) ||
            String(f.city || "").toLowerCase().includes(q)
        )
      : realFriends;

    return `
      <main class="nh-sheet-scroll">
        <div class="nh-sheet-inner">
          <section class="nh-squad-hero">
            <div class="nh-squad-hero-copy">
              <h1>Go Together</h1>
              <p>Pick Run, Cycle, or Walk and tap any friend to send an instant request or schedule a session.</p>
            </div>
            <div class="nh-squad-hero-controls">
              <div class="nh-sport-seg nh-sport-seg-compact" role="radiogroup" aria-label="Invite activity">
                ${Object.values(PACE_SPORTS)
                  .map(
                    (s) => `<button type="button" role="radio" aria-checked="${state.sport === s.id}" class="nh-seg-btn${state.sport === s.id ? " is-active" : ""}" data-pick-sport="${s.id}">
                      ${PACE_SPORT_ICONS[s.id]}<span>${s.label}</span>
                    </button>`
                  )
                  .join("")}
              </div>
              <button type="button" class="nh-btn nh-btn-orange nh-hero-sched-btn" id="nh-open-schedule">
                ${SVGS.calendar}<span>Schedule</span>
              </button>
            </div>
          </section>

          ${renderOutgoingRingBanner()}

          ${
            pendingIncoming.length || activeIncoming
              ? `<section class="nh-section">
                  <div class="nh-section-head">
                    <h2>Live Requests</h2>
                    <span class="nh-section-meta">${pendingIncoming.length || 1} waiting</span>
                  </div>
                  <div class="nh-incoming-list">
                    ${pendingIncoming
                      .map(
                        (r) => `<article class="nh-incoming-card">
                          <div class="nh-incoming-who">
                            ${renderAvatarCircle({ name: r.friendName, avatar: r.friendAvatar }, "nh-av-md")}
                            <div class="nh-incoming-copy">
                              <strong>${escapeHtml(r.friendName)}</strong>
                              <span>${escapeHtml((PACE_SPORTS[r.sport] || PACE_SPORTS.run).label)}${r.targetMiles ? ` · ${r.targetMiles} mi` : ""} · Live shared map</span>
                            </div>
                          </div>
                          <div class="nh-incoming-actions">
                            <button type="button" class="nh-chip-orange" data-accept-req="${escapeHtml(r.id)}">Accept &amp; Join</button>
                            <button type="button" class="nh-chip-ghost" data-decline-req="${escapeHtml(r.id)}">Decline</button>
                          </div>
                        </article>`
                      )
                      .join("")}
                  </div>
                </section>`
              : ""
          }

          <section class="nh-section">
            <div class="nh-section-head">
              <h2>Friends List</h2>
              <span class="nh-section-meta">${state.friendsLoading ? "Loading…" : `${realFriends.length} available`}</span>
            </div>

            ${
              realFriends.length > 0
                ? `<div class="nh-search-box">
                    <span class="nh-search-icon" aria-hidden="true">${SVGS.search}</span>
                    <input type="search" id="nh-friend-search" value="${escapeHtml(state.friendSearch)}" placeholder="Search friends by name or @username…" aria-label="Search friends" />
                  </div>
                  ${
                    filteredFriends.length
                      ? `<div class="nh-friend-list">
                          ${filteredFriends
                            .map(
                              (f) => `<article class="nh-friend-row">
                                <div class="nh-friend-row-who">
                                  ${renderAvatarCircle(f, "nh-av-md")}
                                  <div class="nh-friend-row-copy">
                                    <strong>${escapeHtml(f.name || f.username || "Friend")}</strong>
                                    <span>${f.username ? `@${escapeHtml(f.username)}` : ""}${f.username && (f.relationLabel || f.city) ? " · " : ""}${escapeHtml(f.relationLabel || f.city || "Ready")}</span>
                                  </div>
                                </div>
                                <div class="nh-friend-row-actions">
                                  <button type="button" class="nh-chip-orange" data-open-req="${escapeHtml(f.id)}" title="Send instant ${escapeHtml(sportMeta.label)} request to ${escapeHtml(f.name || f.username)}">
                                    ${SVGS.callRun}<span>${escapeHtml(sportMeta.label)} Now</span>
                                  </button>
                                  <button type="button" class="nh-chip-ghost" data-sched-friend="${escapeHtml(f.id)}" title="Schedule with ${escapeHtml(f.name || f.username)}">
                                    ${SVGS.calendar}<span>Schedule</span>
                                  </button>
                                </div>
                              </article>`
                            )
                            .join("")}
                        </div>`
                      : `<div class="nh-empty-card"><p>No friends match “${escapeHtml(state.friendSearch)}”.</p></div>`
                  }`
                : `<div class="nh-empty-card">
                    <h3>${state.friendsLoading ? "Loading your friends…" : "No friends connected yet"}</h3>
                    <p>${state.friendsLoading ? "Checking your Oldtime friends, following, and direct chats." : "Follow or message friends on Oldtime to see them here and send instant Run, Cycle, or Walk invites."}</p>
                  </div>`
            }
          </section>

          <section class="nh-section">
            <div class="nh-section-head">
              <h2>Scheduled Sessions</h2>
              <span class="nh-section-meta">${upcomingSchedules.length} upcoming</span>
            </div>
            ${
              upcomingSchedules.length
                ? `<div class="nh-schedule-list">
                    ${upcomingSchedules
                      .map((s) => {
                        const sp = PACE_SPORTS[s.sport] || PACE_SPORTS.run;
                        const names = (s.invitees || []).map((p) => p.name).filter(Boolean);
                        return `
                          <article class="nh-schedule-card">
                            <div class="nh-sched-top">
                              <div class="nh-sched-copy">
                                <span class="nh-sched-when">${escapeHtml(formatScheduleWhen(s.scheduledAt))}</span>
                                <h3>${escapeHtml(s.title)}</h3>
                                <p class="nh-sched-meta">${escapeHtml(sp.label)} · ${s.targetMiles} mi · ${escapeHtml(s.location)}</p>
                                ${names.length ? `<p class="nh-sched-who">With ${escapeHtml(names.join(", "))}</p>` : ""}
                              </div>
                            </div>
                            <div class="nh-sched-actions">
                              <button type="button" class="nh-chip-orange" data-start-sched="${escapeHtml(s.id)}">Start Live Map</button>
                              <button type="button" class="nh-chip-ghost" data-card-sched="${escapeHtml(s.id)}">${SVGS.share}<span>Card</span></button>
                              <button type="button" class="nh-chip-ghost is-danger" data-del-sched="${escapeHtml(s.id)}">Remove</button>
                            </div>
                          </article>
                        `;
                      })
                      .join("")}
                  </div>`
                : `<div class="nh-empty-card">
                    <p>No scheduled sessions yet. Tap Schedule next to any friend to set a time, sport, and distance goal.</p>
                  </div>`
            }
          </section>
        </div>
      </main>
    `;
  };

  const renderStatsScreen = () => {
    const stats = computeWeeklyStats(state.activities, state.weeklyGoalMiles);
    const hydrationPct = Math.min(100, Math.round((state.hydration.liters / Math.max(0.5, state.hydration.goalLiters)) * 100));
    const firstName = (displayName || username || "Runner").split(" ")[0];

    const leaderboard = [
      {
        id: userId,
        name: displayName || username || "You",
        avatar: avatarUrl,
        miles: stats.weeklyMiles,
        isMe: true,
      },
      ...realFriends.slice(0, 4).map((f) => {
        const sharedMiles = state.activities.reduce((sum, act) => {
          const match = (act.group_participants || []).find((g) => g.id === f.id);
          return sum + (match ? Number(match.distance) || 0 : 0);
        }, 0);
        return {
          id: f.id,
          name: f.name || f.username || "Friend",
          avatar: f.avatar || "",
          miles: Number(sharedMiles.toFixed(2)),
          isMe: false,
        };
      }),
    ].sort((a, b) => b.miles - a.miles);

    return `
      <main class="nh-sheet-scroll">
        <div class="nh-sheet-inner">
          <section class="nh-stats-greet">
            <div>
              <h1>Hello, ${escapeHtml(firstName)}</h1>
              <p>Weekly momentum, streaks &amp; route replays</p>
            </div>
            <button type="button" class="nh-goal-btn" id="nh-cycle-goal" title="Adjust weekly goal">Goal: ${state.weeklyGoalMiles} mi</button>
          </section>

          <section class="nh-arc-card">
            <div class="nh-arc-head">
              <span>This Week</span>
              <span class="nh-arc-streak">${stats.streakDays} day streak</span>
            </div>
            <div class="nh-arc-stage">
              ${renderSegmentedArcSvg(stats.weeklyMiles, stats.weeklyGoalMiles, stats.goalPct)}
            </div>
          </section>

          <section class="nh-bento-row">
            <article class="nh-journey-card">
              <h3>Today's Journey</h3>
              <strong class="nh-journey-dist">${formatDistance(stats.todayMiles)} mi</strong>
              <p class="nh-journey-sub">${stats.todayCalories} kcal · ${stats.todaySteps.toLocaleString()} steps</p>
              <button type="button" class="nh-chip-orange" id="nh-stats-start-run">Start Activity</button>
            </article>

            <article class="nh-hydration-card">
              <div class="nh-hydro-fill" style="height:${hydrationPct}%" aria-hidden="true"></div>
              <div class="nh-hydro-content">
                <span class="nh-hydro-icon" aria-hidden="true">${SVGS.drop}</span>
                <strong>${state.hydration.liters.toFixed(2)} L</strong>
                <small>of ${state.hydration.goalLiters.toFixed(1)} L</small>
                <button type="button" class="nh-hydro-btn" id="nh-add-water">+250 ml</button>
              </div>
            </article>
          </section>

          <section class="nh-curve-card">
            <div class="nh-section-head">
              <h2>7-Day Distance</h2>
              <span class="nh-section-meta">${formatDistance(stats.weeklyMiles)} mi total</span>
            </div>
            <div class="nh-curve-wrap">
              ${renderWeeklyCurveSvg(stats.days)}
            </div>
            <div class="nh-curve-days">
              ${stats.days
                .map((d) => `<span class="${d.isToday ? "is-today" : ""}">${d.label}</span>`)
                .join("")}
            </div>
          </section>

          <section class="nh-kpi-strip">
            <div class="nh-kpi-tile">
              <span class="nh-kpi-k">All-Time</span>
              <strong class="nh-kpi-v">${formatDistance(stats.totalMiles)} mi</strong>
            </div>
            <div class="nh-kpi-tile">
              <span class="nh-kpi-k">Sessions</span>
              <strong class="nh-kpi-v">${stats.totalSessions}</strong>
            </div>
            <div class="nh-kpi-tile">
              <span class="nh-kpi-k">Calories</span>
              <strong class="nh-kpi-v">${stats.totalCalories.toLocaleString()}</strong>
            </div>
          </section>

          ${
            leaderboard.length > 1
              ? `<section class="nh-section">
                  <div class="nh-section-head">
                    <h2>Weekly Circle Rank</h2>
                    <span class="nh-section-meta">This week</span>
                  </div>
                  <div class="nh-rank-list">
                    ${leaderboard
                      .map(
                        (row, i) => `<div class="nh-rank-row${row.isMe ? " is-me" : ""}">
                          <span class="nh-rank-num">${i + 1}</span>
                          ${renderAvatarCircle(row, "nh-av-sm")}
                          <span class="nh-rank-name">${escapeHtml(row.name)}${row.isMe ? " (You)" : ""}</span>
                          <strong class="nh-rank-dist">${formatDistance(row.miles)} mi</strong>
                        </div>`
                      )
                      .join("")}
                  </div>
                </section>`
              : ""
          }

          <section class="nh-section">
            <div class="nh-section-head">
              <h2>Recent Activities &amp; 3D Replays</h2>
              <span class="nh-section-meta">${state.activities.length} saved</span>
            </div>
            ${
              state.activities.length
                ? `<div class="nh-recent-list">
                    ${state.activities
                      .slice(0, 12)
                      .map((act) => {
                        const sp = PACE_SPORTS[act.sport_type] || PACE_SPORTS.run;
                        const coNames = (act.group_participants || []).map((g) => g.name).filter(Boolean);
                        return `
                          <button type="button" class="nh-recent-card" data-replay-id="${escapeHtml(act.id)}">
                            <div class="nh-recent-left">
                              <span class="nh-recent-sport" style="color:${sp.accent}">${PACE_SPORT_ICONS[sp.id]}</span>
                              <div class="nh-recent-copy">
                                <strong>${escapeHtml(act.title)}</strong>
                                <span>${formatShortDate(act.completed_at)}${coNames.length ? ` · With ${escapeHtml(coNames.join(", "))}` : ""}</span>
                              </div>
                            </div>
                            <div class="nh-recent-right">
                              <strong>${formatDistance(act.distance)} mi</strong>
                              <span>3D Flyover ›</span>
                            </div>
                          </button>
                        `;
                      })
                      .join("")}
                  </div>`
                : `<div class="nh-empty-card">
                    <p>Finish a GPS session or tap Flyover on the map to watch 3D replays and record flyover videos.</p>
                  </div>`
            }
          </section>
        </div>
      </main>
    `;
  };

  const renderBottomNavPill = () => {
    if (state.screen === "record" || state.screen === "summary") return "";
    const pendingCount = state.requests.filter((r) => r.direction === "incoming" && r.status === "pending").length;
    return `
      <nav class="nh-bottom-pill-wrap" aria-label="New Heights navigation">
        <div class="nh-bottom-pill">
          <button type="button" class="nh-nav-item${state.tab === "map" ? " is-active" : ""}" data-nh-tab="map">
            ${SVGS.mapTab}<span>Map</span>
          </button>
          <button type="button" class="nh-nav-item${state.tab === "squad" ? " is-active" : ""}" data-nh-tab="squad">
            ${SVGS.squadTab}<span>Friends</span>
            ${pendingCount ? `<span class="nh-nav-count">${pendingCount}</span>` : ""}
          </button>
          <button type="button" class="nh-nav-item${state.tab === "stats" ? " is-active" : ""}" data-nh-tab="stats">
            ${SVGS.statsTab}<span>Stats</span>
          </button>
        </div>
        ${
          state.tab !== "map"
            ? `<button type="button" class="nh-quick-orb" id="nh-quick-go-map" aria-label="Go to live map" title="Go to live map">${SVGS.play}</button>`
            : ""
        }
      </nav>
    `;
  };

  // Dedicated Instant Request modal showing the EXACT friend you're sending to + Run / Cycle / Walk choice
  const renderInstantRequestSheet = () => {
    if (!state.requestDraftFriendId) return "";
    const friend = realFriends.find((f) => f.id === state.requestDraftFriendId);
    if (!friend) return "";
    const sportMeta = PACE_SPORTS[state.requestDraftSport] || PACE_SPORTS.run;
    return `
      <div class="nh-modal-backdrop" id="nh-req-backdrop">
        <div class="nh-modal-sheet" role="dialog" aria-modal="true" aria-label="Send Instant Request">
          <div class="nh-modal-head">
            <h3>Instant Activity Request</h3>
            <button type="button" class="nh-orb-btn" id="nh-req-close" aria-label="Close">${SVGS.close}</button>
          </div>
          <div class="nh-modal-body">
            <div class="nh-sending-to-card">
              <span class="nh-sending-to-kicker">Sending to</span>
              <div class="nh-sending-to-row">
                ${renderAvatarCircle(friend, "nh-av-md")}
                <div class="nh-sending-to-copy">
                  <strong>${escapeHtml(friend.name || friend.username || "Friend")}</strong>
                  <span>${friend.username ? `@${escapeHtml(friend.username)}` : ""}${friend.username && friend.relationLabel ? " · " : ""}${escapeHtml(friend.relationLabel || "Live shared map")}</span>
                </div>
              </div>
            </div>

            <div class="nh-field">
              <span>Choose Activity</span>
              <div class="nh-chip-row">
                ${Object.values(PACE_SPORTS)
                  .map(
                    (s) => `<button type="button" class="nh-pick-chip${state.requestDraftSport === s.id ? " is-active" : ""}" data-req-sport="${s.id}">
                      ${s.label}
                    </button>`
                  )
                  .join("")}
              </div>
            </div>

            <div class="nh-field">
              <span>Distance Goal</span>
              <div class="nh-chip-row">
                ${[2, 3.1, 5, 10]
                  .map(
                    (mi) => `<button type="button" class="nh-pick-chip${Number(state.requestDraftMiles) === mi ? " is-active" : ""}" data-req-dist="${mi}">${mi === 3.1 ? "5K (3.1 mi)" : `${mi} mi`}</button>`
                  )
                  .join("")}
              </div>
            </div>

            <label class="nh-field">
              <span>Quick Note (Optional)</span>
              <input type="text" id="nh-req-note" maxlength="100" value="${escapeHtml(state.requestDraftNote)}" placeholder="Ready to head out with live maps?" />
            </label>
          </div>
          <div class="nh-modal-foot nh-modal-foot-split">
            <button type="button" class="nh-btn" id="nh-req-switch-sched">${SVGS.calendar}<span>Schedule Instead</span></button>
            <button type="button" class="nh-btn nh-btn-orange" id="nh-req-send">${SVGS.callRun}<span>Ring for ${escapeHtml(sportMeta.label)}</span></button>
          </div>
        </div>
      </div>
    `;
  };

  const renderScheduleSheet = () => {
    if (!state.scheduleSheetOpen) return "";
    const d = state.scheduleDraft;
    const selectedFriends = realFriends.filter((f) => d.inviteeIds.includes(f.id));

    return `
      <div class="nh-modal-backdrop" id="nh-sched-backdrop">
        <div class="nh-modal-sheet" role="dialog" aria-modal="true" aria-label="Schedule Activity">
          <div class="nh-modal-head">
            <h3>Schedule Session</h3>
            <button type="button" class="nh-orb-btn" id="nh-sched-close" aria-label="Close">${SVGS.close}</button>
          </div>
          <div class="nh-modal-body">
            ${
              selectedFriends.length
                ? `<div class="nh-sending-to-card">
                    <span class="nh-sending-to-kicker">Inviting ${selectedFriends.length} friend${selectedFriends.length === 1 ? "" : "s"}</span>
                    <div class="nh-selected-friends-row">
                      ${selectedFriends
                        .map(
                          (f) => `<span class="nh-selected-friend-chip">
                            ${renderAvatarCircle(f, "nh-av-xs")}
                            <strong>${escapeHtml(f.name || f.username || "Friend")}</strong>
                          </span>`
                        )
                        .join("")}
                    </div>
                  </div>`
                : ""
            }

            <label class="nh-field">
              <span>Session Title</span>
              <input type="text" id="nh-sched-title" maxlength="48" value="${escapeHtml(d.title)}" placeholder="Evening 5K" />
            </label>

            <div class="nh-field">
              <span>Activity</span>
              <div class="nh-chip-row">
                ${Object.values(PACE_SPORTS)
                  .map(
                    (s) => `<button type="button" class="nh-pick-chip${d.sport === s.id ? " is-active" : ""}" data-sched-sport="${s.id}">${s.label}</button>`
                  )
                  .join("")}
              </div>
            </div>

            <div class="nh-field">
              <span>When</span>
              <div class="nh-chip-row">
                <button type="button" class="nh-pick-chip" data-quick-time="30m">In 30 min</button>
                <button type="button" class="nh-pick-chip" data-quick-time="tonight">Today 6 PM</button>
                <button type="button" class="nh-pick-chip" data-quick-time="tomorrow">Tomorrow 7 AM</button>
              </div>
              <input type="datetime-local" id="nh-sched-when" value="${escapeHtml(d.when)}" />
            </div>

            <div class="nh-field">
              <span>Distance Goal</span>
              <div class="nh-chip-row">
                ${[2, 3.1, 5, 10]
                  .map(
                    (mi) => `<button type="button" class="nh-pick-chip${Number(d.targetMiles) === mi ? " is-active" : ""}" data-sched-dist="${mi}">${mi === 3.1 ? "5K (3.1)" : `${mi} mi`}</button>`
                  )
                  .join("")}
              </div>
            </div>

            <label class="nh-field">
              <span>Meeting Spot or Route</span>
              <input type="text" id="nh-sched-loc" maxlength="80" value="${escapeHtml(d.location)}" placeholder="Waterfront Park · Live Map" />
            </label>

            <label class="nh-field">
              <span>Note for Friends (Optional)</span>
              <input type="text" id="nh-sched-note" maxlength="120" value="${escapeHtml(d.note)}" placeholder="Easy pace, warm-up at the fountain" />
            </label>

            <div class="nh-field">
              <span>Select Friends (${realFriends.length})</span>
              ${
                realFriends.length
                  ? `<div class="nh-invite-pick-grid">
                      ${realFriends
                        .map((f) => {
                          const selected = d.inviteeIds.includes(f.id);
                          return `<button type="button" class="nh-invite-pill${selected ? " is-active" : ""}" data-toggle-invitee="${escapeHtml(f.id)}">
                            ${renderAvatarCircle(f, "nh-av-xs")}
                            <span>${escapeHtml(f.name || f.username || "Friend")}</span>
                          </button>`;
                        })
                        .join("")}
                    </div>`
                  : `<p class="nh-photo-hint">Follow or message friends on Oldtime to invite them here.</p>`
              }
            </div>
          </div>
          <div class="nh-modal-foot">
            <button type="button" class="nh-btn nh-btn-orange is-full" id="nh-sched-submit">
              ${selectedFriends.length ? `Schedule &amp; Invite ${selectedFriends.length} Friend${selectedFriends.length === 1 ? "" : "s"}` : "Save Scheduled Session"}
            </button>
          </div>
        </div>
      </div>
    `;
  };

  const renderShareFriendPickerSheet = () => {
    if (!state.shareFriendPickerOpen) return "";
    const isVideo = state.summaryShareMode === "video";
    const q = state.shareFriendSearch.trim().toLowerCase();
    const list = q
      ? realFriends.filter(
          (f) =>
            String(f.name || "").toLowerCase().includes(q) ||
            String(f.username || "").toLowerCase().includes(q)
        )
      : realFriends;

    return `
      <div class="nh-modal-backdrop" id="nh-share-friend-backdrop">
        <div class="nh-modal-sheet" role="dialog" aria-modal="true" aria-label="Send to Friend">
          <div class="nh-modal-head">
            <h3>Send ${isVideo ? "3D Flyover Video" : "Activity Card"}</h3>
            <button type="button" class="nh-orb-btn" id="nh-share-friend-close" aria-label="Close">${SVGS.close}</button>
          </div>
          <div class="nh-modal-body">
            ${
              realFriends.length
                ? `<div class="nh-search-box">
                    <span class="nh-search-icon" aria-hidden="true">${SVGS.search}</span>
                    <input type="search" id="nh-share-friend-search" value="${escapeHtml(state.shareFriendSearch)}" placeholder="Search friends…" aria-label="Search friends" />
                  </div>
                  <div class="nh-friend-list">
                    ${
                      list.length
                        ? list
                            .map(
                              (f) => `<article class="nh-friend-row">
                                <div class="nh-friend-row-who">
                                  ${renderAvatarCircle(f, "nh-av-md")}
                                  <div class="nh-friend-row-copy">
                                    <strong>${escapeHtml(f.name || f.username || "Friend")}</strong>
                                    <span>${f.username ? `@${escapeHtml(f.username)}` : escapeHtml(f.relationLabel || "Oldtime friend")}</span>
                                  </div>
                                </div>
                                <div class="nh-friend-row-actions">
                                  <button type="button" class="nh-chip-orange" data-send-summary-friend="${escapeHtml(f.id)}">
                                    ${SVGS.share}<span>Send</span>
                                  </button>
                                </div>
                              </article>`
                            )
                            .join("")
                        : `<div class="nh-empty-card"><p>No friends match “${escapeHtml(state.shareFriendSearch)}”.</p></div>`
                    }
                  </div>`
                : `<div class="nh-empty-card">
                    <h3>No friends connected yet</h3>
                    <p>Follow or message friends on Oldtime to send them your New Heights ${isVideo ? "3D flyover videos" : "activity cards"}.</p>
                  </div>`
            }
          </div>
        </div>
      </div>
    `;
  };

  const renderHud = () => {
    const isMap = state.tab === "map";
    hudLayer.className = `nh-hud-layer${isMap ? " is-map-tab" : " is-panel-tab"}`;

    hudLayer.innerHTML = `
      ${renderFloatingTopBar()}
      ${isMap ? renderMapBottomStage() : state.tab === "squad" ? renderSquadScreen() : renderStatsScreen()}
      ${renderBottomNavPill()}
      ${renderInstantRequestSheet()}
      ${renderScheduleSheet()}
      ${renderShareFriendPickerSheet()}
    `;

    bindEvents();
  };

  const bindEvents = () => {
    hudLayer.querySelector("#nh-close-btn")?.addEventListener("click", () => {
      if (state.screen === "record" && state.recording) {
        toast("Tap Finish to save or end your session.");
        return;
      }
      closeOverlay();
    });

    // 3D Buildings Toggle (OFF by default)
    hudLayer.querySelector("#nh-toggle-buildings")?.addEventListener("click", async () => {
      state.showBuildings = !state.showBuildings;
      await mapCtrl?.setShowBuildings(state.showBuildings);
      toast(state.showBuildings ? "3D buildings on" : "3D buildings hidden");
      renderHud();
    });

    // Quick 3D Flyover from Map Top Bar
    hudLayer.querySelector("#nh-quick-flyover")?.addEventListener("click", launchQuickFlyover);

    hudLayer.querySelector("#nh-style-btn")?.addEventListener("click", () => {
      state.openPopover = state.openPopover === "style" ? null : "style";
      renderHud();
    });

    hudLayer.querySelectorAll("[data-map-mode]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        state.mapTheme = btn.dataset.mapMode;
        state.openPopover = null;
        await mapCtrl?.setTheme(state.mapTheme);
        renderHud();
        if (state.screen === "summary") {
          setTimeout(() => {
            state.summaryMapSnapshot = mapCtrl?.captureSnapshot?.() || state.summaryMapSnapshot;
            refreshSummaryCardPreview();
          }, 420);
        }
      });
    });

    hudLayer.querySelector("#nh-toggle-privacy")?.addEventListener("click", async () => {
      state.hideStreetNames = !state.hideStreetNames;
      await mapCtrl?.setHideStreetNames(state.hideStreetNames);
      toast(state.hideStreetNames ? "Street names hidden" : "Street names visible");
      renderHud();
      if (state.screen === "summary") {
        setTimeout(() => {
          state.summaryMapSnapshot = mapCtrl?.captureSnapshot?.() || state.summaryMapSnapshot;
          refreshSummaryCardPreview();
        }, 280);
      }
    });

    hudLayer.querySelector("#nh-recenter-btn")?.addEventListener("click", () => {
      if (state.recording?.coords?.length) mapCtrl?.recenter(state.recording.coords);
      else if (state.summaryActivity?.route_coordinates?.length) mapCtrl?.recenter(state.summaryActivity.route_coordinates);
      else if (state.currentGps) mapCtrl?.recenter([state.currentGps]);
      else requestLiveGpsLock({ userTriggered: true });
    });

    hudLayer.querySelector("#nh-fit-both")?.addEventListener("click", () => {
      mapCtrl?.fitAllRunners(state.recording?.coords || (state.currentGps ? [state.currentGps] : []));
    });

    // Bottom Navigation Tabs
    hudLayer.querySelectorAll("[data-nh-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.tab = btn.dataset.nhTab;
        state.openPopover = null;
        renderHud();
        if (state.tab === "map") {
          setTimeout(() => mapCtrl?.resize?.(), 60);
        }
      });
    });

    hudLayer.querySelector("#nh-quick-go-map")?.addEventListener("click", () => {
      state.tab = "map";
      renderHud();
      setTimeout(() => mapCtrl?.resize?.(), 60);
    });

    // Sport switcher
    hudLayer.querySelectorAll("[data-pick-sport]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.sport = btn.dataset.pickSport;
        overlay.dataset.sport = state.sport;
        mapCtrl?.setAccent(PACE_SPORTS[state.sport].accent);
        renderHud();
      });
    });

    hudLayer.querySelector("#nh-quick-squad-btn")?.addEventListener("click", () => {
      state.tab = "squad";
      renderHud();
    });

    // Start / Pause / Finish Recording
    hudLayer.querySelector("#nh-start-btn")?.addEventListener("click", startLiveRecording);
    hudLayer.querySelector("#nh-start-while-ring")?.addEventListener("click", startLiveRecording);
    hudLayer.querySelector("#nh-cancel-ring")?.addEventListener("click", () => {
      cancelLiveRunInvite();
      toast("Request cancelled");
      renderHud();
    });

    hudLayer.querySelector("#nh-pause-btn")?.addEventListener("click", () => {
      if (!state.recording) return;
      state.recording.paused = !state.recording.paused;
      state.recording.lastTickTs = Date.now();
      pushPositionToPartners();
      renderHud();
    });
    hudLayer.querySelector("#nh-finish-btn")?.addEventListener("click", finishRecording);

    // Friends Search (preserve focus & caret cleanly)
    const searchInput = hudLayer.querySelector("#nh-friend-search");
    if (searchInput) {
      searchInput.addEventListener("input", (e) => {
        const val = e.target.value;
        const pos = e.target.selectionStart || val.length;
        state.friendSearch = val;
        renderHud();
        const nextInp = hudLayer.querySelector("#nh-friend-search");
        if (nextInp) {
          nextInp.focus();
          try { nextInp.setSelectionRange(pos, pos); } catch {}
        }
      });
    }

    // Open Instant Request Sheet showing the exact selected friend
    hudLayer.querySelectorAll("[data-open-req]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const friend = realFriends.find((f) => f.id === btn.dataset.openReq);
        if (friend) openInstantRequestSheet(friend, state.sport);
      });
    });

    // Instant Request Sheet bindings
    hudLayer.querySelector("#nh-req-close")?.addEventListener("click", () => {
      state.requestDraftFriendId = "";
      renderHud();
    });
    hudLayer.querySelector("#nh-req-backdrop")?.addEventListener("click", (e) => {
      if (e.target.id === "nh-req-backdrop") {
        state.requestDraftFriendId = "";
        renderHud();
      }
    });
    hudLayer.querySelectorAll("[data-req-sport]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.requestDraftSport = btn.dataset.reqSport;
        renderHud();
      });
    });
    hudLayer.querySelectorAll("[data-req-dist]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.requestDraftMiles = Number(btn.dataset.reqDist) || 3.1;
        renderHud();
      });
    });
    hudLayer.querySelector("#nh-req-note")?.addEventListener("input", (e) => {
      state.requestDraftNote = e.target.value;
    });
    hudLayer.querySelector("#nh-req-switch-sched")?.addEventListener("click", () => {
      const fid = state.requestDraftFriendId;
      state.requestDraftFriendId = "";
      state.scheduleDraft.sport = state.requestDraftSport || state.sport;
      state.scheduleDraft.inviteeIds = fid ? [fid] : [];
      state.scheduleSheetOpen = true;
      renderHud();
    });
    hudLayer.querySelector("#nh-req-send")?.addEventListener("click", confirmAndSendInstantRequest);

    // Schedule triggers
    hudLayer.querySelectorAll("[data-sched-friend]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const fid = btn.dataset.schedFriend;
        state.scheduleDraft.sport = state.sport;
        state.scheduleDraft.inviteeIds = fid ? [fid] : [];
        state.scheduleSheetOpen = true;
        renderHud();
      });
    });

    hudLayer.querySelector("#nh-open-schedule")?.addEventListener("click", () => {
      state.scheduleDraft.sport = state.sport;
      state.scheduleSheetOpen = true;
      renderHud();
    });
    hudLayer.querySelector("#nh-open-schedule-top")?.addEventListener("click", () => {
      state.scheduleDraft.sport = state.sport;
      state.scheduleSheetOpen = true;
      renderHud();
    });

    // Accept / Decline Incoming Requests
    hudLayer.querySelectorAll("[data-accept-req]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const req = state.requests.find((r) => r.id === btn.dataset.acceptReq);
        if (!req) return;
        acceptIncomingRunInvite(
          {
            runId: req.id,
            from: req.friendId,
            fromName: req.friendName,
            fromAvatar: req.friendAvatar,
            convoId: req.convoId || "",
            sport: req.sport || "run",
          },
          { currentGps: state.currentGps }
        );
        state.sport = req.sport || "run";
        state.requests = loadActivityRequests(userId);
        startLiveRecording();
      });
    });

    hudLayer.querySelectorAll("[data-decline-req]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const req = state.requests.find((r) => r.id === btn.dataset.declineReq);
        if (req) {
          declineIncomingRunInvite({
            runId: req.id,
            from: req.friendId,
            convoId: req.convoId || "",
          });
        }
        state.requests = updateActivityRequestStatus(userId, btn.dataset.declineReq, "declined");
        renderHud();
      });
    });

    // Scheduled Session Actions
    hudLayer.querySelectorAll("[data-start-sched]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const sched = state.schedules.find((s) => s.id === btn.dataset.startSched);
        if (!sched) return;
        state.sport = PACE_SPORTS[sched.sport] ? sched.sport : "run";
        overlay.dataset.sport = state.sport;
        mapCtrl?.setAccent(PACE_SPORTS[state.sport].accent);
        const firstInvitee = (sched.invitees || [])[0];
        if (firstInvitee) {
          const fullFriend = realFriends.find((f) => f.id === firstInvitee.id) || firstInvitee;
          await sendLiveRunInvite({
            friend: fullFriend,
            sport: state.sport,
            targetMiles: sched.targetMiles,
            title: sched.title,
            note: `Starting "${sched.title}" now — join on the live map!`,
            currentGps: state.currentGps,
          });
        }
        startLiveRecording();
      });
    });

    hudLayer.querySelectorAll("[data-card-sched]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const sched = state.schedules.find((s) => s.id === btn.dataset.cardSched);
        if (sched) handleShareScheduleCard(sched);
      });
    });

    hudLayer.querySelectorAll("[data-del-sched]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.schedules = deleteScheduledRun(userId, btn.dataset.delSched);
        toast("Scheduled session removed");
        renderHud();
      });
    });

    // Schedule Sheet Modal Controls
    hudLayer.querySelector("#nh-sched-close")?.addEventListener("click", () => {
      state.scheduleSheetOpen = false;
      renderHud();
    });
    hudLayer.querySelector("#nh-sched-backdrop")?.addEventListener("click", (e) => {
      if (e.target.id === "nh-sched-backdrop") {
        state.scheduleSheetOpen = false;
        renderHud();
      }
    });
    hudLayer.querySelector("#nh-sched-title")?.addEventListener("input", (e) => {
      state.scheduleDraft.title = e.target.value;
    });
    hudLayer.querySelector("#nh-sched-when")?.addEventListener("change", (e) => {
      state.scheduleDraft.when = e.target.value;
    });
    hudLayer.querySelector("#nh-sched-loc")?.addEventListener("input", (e) => {
      state.scheduleDraft.location = e.target.value;
    });
    hudLayer.querySelector("#nh-sched-note")?.addEventListener("input", (e) => {
      state.scheduleDraft.note = e.target.value;
    });
    hudLayer.querySelectorAll("[data-sched-sport]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.scheduleDraft.sport = btn.dataset.schedSport;
        renderHud();
      });
    });
    hudLayer.querySelectorAll("[data-sched-dist]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.scheduleDraft.targetMiles = Number(btn.dataset.schedDist) || 3.1;
        renderHud();
      });
    });
    hudLayer.querySelectorAll("[data-quick-time]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mode = btn.dataset.quickTime;
        const d = new Date();
        if (mode === "30m") {
          d.setMinutes(d.getMinutes() + 30);
        } else if (mode === "tonight") {
          d.setHours(18, 0, 0, 0);
          if (d.getTime() < Date.now()) d.setDate(d.getDate() + 1);
        } else if (mode === "tomorrow") {
          d.setDate(d.getDate() + 1);
          d.setHours(7, 0, 0, 0);
        }
        state.scheduleDraft.when = toDatetimeLocalValue(d);
        const inp = hudLayer.querySelector("#nh-sched-when");
        if (inp) inp.value = state.scheduleDraft.when;
      });
    });
    hudLayer.querySelectorAll("[data-toggle-invitee]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const fid = btn.dataset.toggleInvitee;
        const cur = state.scheduleDraft.inviteeIds;
        state.scheduleDraft.inviteeIds = cur.includes(fid)
          ? cur.filter((x) => x !== fid)
          : [...cur, fid].slice(0, 6);
        renderHud();
      });
    });
    hudLayer.querySelector("#nh-sched-submit")?.addEventListener("click", async () => {
      const d = state.scheduleDraft;
      const invitees = realFriends
        .filter((f) => d.inviteeIds.includes(f.id))
        .map((f) => ({ id: f.id, name: f.name || f.username || "Friend", avatar: f.avatar || "", convoId: f.convoId || "" }));
      const scheduledIso = d.when ? new Date(d.when).toISOString() : new Date(Date.now() + 3600000).toISOString();
      const { record, list } = saveScheduledRun(userId, {
        title: d.title.trim() || `${(PACE_SPORTS[d.sport] || PACE_SPORTS.run).label} Session`,
        sport: d.sport,
        scheduledAt: scheduledIso,
        targetMiles: d.targetMiles,
        location: d.location.trim() || "Live Shared Map",
        note: d.note.trim(),
        hostId: userId,
        hostName: displayName || username || "You",
        hostAvatar: avatarUrl,
        invitees,
        status: "going",
      });
      state.schedules = list;
      state.scheduleSheetOpen = false;
      state.tab = "squad";
      if (invitees.length) {
        await broadcastScheduledRun(invitees, record);
        toast(`Scheduled & invited ${invitees.map((x) => x.name.split(" ")[0]).join(", ")}`);
      } else {
        toast("Session scheduled");
      }
      renderHud();
    });

    // Stats Tab Actions
    hudLayer.querySelector("#nh-add-water")?.addEventListener("click", () => {
      state.hydration = addHydration(userId, 0.25);
      toast(`Hydration: ${state.hydration.liters.toFixed(2)} L`);
      renderHud();
    });
    hudLayer.querySelector("#nh-stats-start-run")?.addEventListener("click", () => {
      state.tab = "map";
      renderHud();
      setTimeout(() => mapCtrl?.resize?.(), 60);
    });
    hudLayer.querySelector("#nh-cycle-goal")?.addEventListener("click", () => {
      const presets = [10, 15, 20, 25, 35, 50];
      const idx = presets.indexOf(state.weeklyGoalMiles);
      state.weeklyGoalMiles = saveWeeklyGoalMiles(userId, presets[(idx + 1) % presets.length]);
      toast(`Weekly goal set to ${state.weeklyGoalMiles} mi`);
      renderHud();
    });
    hudLayer.querySelectorAll("[data-replay-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const found = state.activities.find((a) => a.id === btn.dataset.replayId);
        if (found) openSummaryScreen(found, { alreadySaved: true });
      });
    });

    // Summary, 3D Flyover & Video Recording Actions
    hudLayer.querySelector("#nh-gps-pill")?.addEventListener("click", () => {
      requestLiveGpsLock({ userTriggered: true });
    });
    hudLayer.querySelectorAll("[data-share-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.summaryShareMode = btn.dataset.shareMode === "video" ? "video" : "card";
        renderHud();
        if (state.summaryShareMode === "card") refreshSummaryCardPreview();
      });
    });
    hudLayer.querySelectorAll("[data-fly-speed]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.flyoverSpeed = Number(btn.dataset.flySpeed) || 1;
        renderHud();
        triggerFlyover();
      });
    });
    hudLayer.querySelector("#nh-play-again")?.addEventListener("click", () => triggerFlyover());
    hudLayer.querySelector("#nh-record-flyover")?.addEventListener("click", recordFlyoverVideo);
    hudLayer.querySelector("#nh-record-flyover-inline")?.addEventListener("click", recordFlyoverVideo);
    hudLayer.querySelector("#nh-watch-video")?.addEventListener("click", () => {
      if (!state.flyoverVideoUrl || !videoPreviewEl) return;
      videoPreviewEl.src = state.flyoverVideoUrl;
      state.flyoverVideoPreviewOpen = true;
      videoLightboxEl.hidden = false;
      videoPreviewEl.play?.().catch(() => {});
    });
    hudLayer.querySelector("#nh-save-video")?.addEventListener("click", () => {
      if (!state.flyoverVideoUrl) return;
      const a = document.createElement("a");
      a.href = state.flyoverVideoUrl;
      a.download = `new-heights-flyover-${Date.now()}.${state.flyoverVideoExt}`;
      a.click();
      toast("Flyover video downloaded");
    });

    // Share-to-Friend picker modal bindings
    hudLayer.querySelector("#nh-share-friend-close")?.addEventListener("click", () => {
      state.shareFriendPickerOpen = false;
      renderHud();
    });
    hudLayer.querySelector("#nh-share-friend-backdrop")?.addEventListener("click", (e) => {
      if (e.target.id === "nh-share-friend-backdrop") {
        state.shareFriendPickerOpen = false;
        renderHud();
      }
    });
    const shareFriendSearch = hudLayer.querySelector("#nh-share-friend-search");
    if (shareFriendSearch) {
      shareFriendSearch.addEventListener("input", (e) => {
        const val = e.target.value;
        const pos = e.target.selectionStart || val.length;
        state.shareFriendSearch = val;
        renderHud();
        const nextInp = hudLayer.querySelector("#nh-share-friend-search");
        if (nextInp) {
          nextInp.focus();
          try { nextInp.setSelectionRange(pos, pos); } catch {}
        }
      });
    }
    hudLayer.querySelectorAll("[data-send-summary-friend]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const friend = realFriends.find((f) => f.id === btn.dataset.sendSummaryFriend);
        if (friend) handleShare("friend", { friend });
      });
    });

    hudLayer.querySelector("#nh-back-choose")?.addEventListener("click", () => {
      stopFlyoverVideoRecorder();
      mapCtrl?.stopFlyover?.();
      state.screen = "choose";
      state.activities = loadPaceActivities(userId);
      requestLiveGpsLock({ userTriggered: false });
      renderHud();
    });
    hudLayer.querySelector("#nh-title-input")?.addEventListener("input", (e) => {
      if (!state.summaryActivity) return;
      state.summaryActivity.title = e.target.value;
      state.summarySaved = false;
    });
    hudLayer.querySelector("#nh-title-input")?.addEventListener("blur", () => refreshSummaryCardPreview());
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
