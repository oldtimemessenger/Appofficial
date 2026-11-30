// New Heights Social Run Coordinator
// Handles phone-call-style live run requests, incoming ringing modal anywhere in Oldtime,
// dual live GPS coordinate streaming between friends, and scheduled run invites.
// Uses Oldtime's existing Cloudflare peer signaling + BroadcastChannel for instant multi-tab sync.

import { api } from "./store.js";
import { publish, subscribe } from "./comms/signaling.js";
import {
  PACE_SPORTS,
  addActivityRequest,
  saveScheduledRun,
  updateActivityRequestStatus,
} from "./pace-store.js";
import { PACE_SPORT_ICONS } from "./pace-icon.js";

const CHANNEL_NAME = "oldtime_nh_live_v1";

let mounted = false;
let broadcastChan = null;
let incomingInvite = null; // { runId, from, fromName, fromAvatar, convoId, sport, targetMiles, title, note, lng, lat }
let outgoingInvite = null; // { runId, to, toName, toAvatar, convoId, sport, targetMiles, title, note, status }
let activeSession = null; // { runId, sport, partners: Map<id, partnerState> }
let ringOverlayEl = null;
let ringAudioTimer = null;
let ringAudioCtx = null;
let ringTimeout = null;
let hooks = {
  toast: () => {},
  openNewHeights: () => {},
  sendRunCardToFriend: null,
};

const listeners = new Set();

function emit(event) {
  for (const fn of listeners) {
    try { fn(event); } catch {}
  }
}

export function onRunSocialEvent(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getIncomingRunInvite() {
  return incomingInvite;
}

export function getOutgoingRunInvite() {
  return outgoingInvite;
}

export function getActiveSocialSession() {
  return activeSession;
}

function makeUuid() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function findDirectConvoId(friendId) {
  const me = api.me();
  if (!me || !friendId) return "";
  const convos = api.db()?.convos || [];
  const targetUser = api.user(friendId);
  const friendCloudId = targetUser?.cloudAccountId || friendId;
  const dm = convos.find((c) => {
    if (!c || c.group || c.legacyArchive || !Array.isArray(c.members) || c.members.length !== 2) return false;
    return (
      c.members.includes(me.id) &&
      (c.members.includes(friendId) || c.members.includes(friendCloudId))
    );
  });
  return dm?.id || "";
}

function resolveFriendTargetId(friend) {
  if (!friend) return "";
  return friend.cloudAccountId || friend.id || "";
}

function playRingToneOnce() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!ringAudioCtx) ringAudioCtx = new AudioCtx();
    if (ringAudioCtx.state === "suspended") ringAudioCtx.resume().catch(() => {});
    const now = ringAudioCtx.currentTime;
    const notes = [587.33, 880]; // Clean modern D5 -> A5 chime
    notes.forEach((freq, idx) => {
      const osc = ringAudioCtx.createOscillator();
      const gain = ringAudioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.06, now + idx * 0.14 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.14 + 0.28);
      osc.connect(gain);
      gain.connect(ringAudioCtx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.3);
    });
  } catch {}
}

function startRingtone() {
  stopRingtone();
  playRingToneOnce();
  ringAudioTimer = setInterval(playRingToneOnce, 2200);
}

function stopRingtone() {
  if (ringAudioTimer) {
    clearInterval(ringAudioTimer);
    ringAudioTimer = null;
  }
  if (ringTimeout) {
    clearTimeout(ringTimeout);
    ringTimeout = null;
  }
}

function sendSignalEnvelope(type, runId, toFriend, payload, explicitConvoId = "") {
  const me = api.me();
  const convoId = explicitConvoId || toFriend?.convoId || findDirectConvoId(toFriend?.id || toFriend);
  const toId = typeof toFriend === "string" ? toFriend : resolveFriendTargetId(toFriend);
  const sentCloud = Boolean(convoId && toId && publish(type, runId, toId, payload, convoId));
  try {
    broadcastChan?.postMessage({
      type,
      callId: runId,
      from: me?.id || "guest",
      to: toId,
      conversationId: convoId,
      payload,
    });
  } catch {}
  return sentCloud;
}

function removeRingOverlay() {
  stopRingtone();
  if (ringOverlayEl) {
    ringOverlayEl.remove();
    ringOverlayEl = null;
  }
}

function renderIncomingOverlay() {
  removeRingOverlay();
  if (!incomingInvite) return;
  const inv = incomingInvite;
  const sport = PACE_SPORTS[inv.sport] || PACE_SPORTS.run;
  const initial = String(inv.fromName || "F").trim().slice(0, 1).toUpperCase();
  const hasPhoto = inv.fromAvatar && !inv.fromAvatar.startsWith("oldtime-media:");

  const el = document.createElement("div");
  el.className = "nh-ring-overlay";
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-modal", "true");
  el.setAttribute("aria-label", `Run request from ${inv.fromName}`);
  el.innerHTML = `
    <div class="nh-ring-card">
      <div class="nh-ring-kicker">
        <span class="nh-ring-sport-icon" aria-hidden="true">${PACE_SPORT_ICONS[sport.id] || PACE_SPORT_ICONS.run}</span>
        <span>Live ${escapeHtml(sport.label)} Request</span>
      </div>
      <div class="nh-ring-avatar-stage">
        <span class="nh-ring-wave nh-ring-wave-1" aria-hidden="true"></span>
        <span class="nh-ring-wave nh-ring-wave-2" aria-hidden="true"></span>
        <div class="nh-ring-avatar">
          ${hasPhoto ? `<img src="${escapeHtml(inv.fromAvatar)}" alt="" />` : `<span>${escapeHtml(initial)}</span>`}
        </div>
      </div>
      <h2 class="nh-ring-title">${escapeHtml(inv.fromName)}</h2>
      <p class="nh-ring-sub">Wants to go on a ${escapeHtml(sport.label.toLowerCase())}${inv.targetMiles ? ` · ${inv.targetMiles} mi goal` : ""} with live shared map</p>
      ${inv.note ? `<p class="nh-ring-note">“${escapeHtml(inv.note)}”</p>` : ""}
      <div class="nh-ring-actions">
        <button type="button" class="nh-ring-btn nh-ring-btn-decline" id="nh-ring-decline">Decline</button>
        <button type="button" class="nh-ring-btn nh-ring-btn-accept" id="nh-ring-accept">Accept &amp; Share Map</button>
      </div>
      <button type="button" class="nh-ring-schedule-link" id="nh-ring-later">Schedule for later instead</button>
    </div>
  `;

  document.body.appendChild(el);
  ringOverlayEl = el;
  startRingtone();

  ringTimeout = setTimeout(() => {
    if (incomingInvite?.runId === inv.runId) {
      incomingInvite = null;
      removeRingOverlay();
      emit({ type: "incoming-cleared", runId: inv.runId });
    }
  }, 45000);

  el.querySelector("#nh-ring-accept")?.addEventListener("click", () => acceptIncomingRunInvite(inv));
  el.querySelector("#nh-ring-decline")?.addEventListener("click", () => declineIncomingRunInvite(inv));
  el.querySelector("#nh-ring-later")?.addEventListener("click", () => {
    declineIncomingRunInvite(inv, { reason: "schedule-later", silent: true });
    hooks.openNewHeights?.({
      initialTab: "squad",
      scheduleFriendId: inv.from,
    });
  });
}

function handleIncomingSignal(signal) {
  if (!signal || typeof signal !== "object") return;
  const me = api.me();
  const myIds = new Set([me?.id, me?.cloudAccountId].filter(Boolean));
  if (signal.from && myIds.has(signal.from)) return;
  if (signal.to && myIds.size && !myIds.has(signal.to)) return;

  const type = signal.type;
  const runId = signal.callId || "";
  const payload = signal.payload || {};
  const senderUser = api.user(signal.from);
  const senderName = payload.senderName || senderUser?.name || senderUser?.username || "Friend";
  const senderAvatar = payload.senderAvatar || senderUser?.avatar || "";
  const convoId = signal.conversationId || signal.convoId || "";

  if (type === "run-invite") {
    incomingInvite = {
      runId,
      from: signal.from || "",
      fromName: senderName,
      fromAvatar: senderAvatar,
      convoId,
      sport: PACE_SPORTS[payload.sport] ? payload.sport : "run",
      targetMiles: Number.isFinite(Number(payload.targetMiles)) ? Number(payload.targetMiles) : null,
      title: payload.title || `${senderName}'s Run`,
      note: payload.note || "",
      lng: Number.isFinite(Number(payload.lng)) ? Number(payload.lng) : null,
      lat: Number.isFinite(Number(payload.lat)) ? Number(payload.lat) : null,
    };
    addActivityRequest(me?.id || "guest", {
      id: runId,
      direction: "incoming",
      status: "pending",
      friendId: incomingInvite.from,
      friendName: senderName,
      friendAvatar: senderAvatar,
      convoId,
      sport: incomingInvite.sport,
      targetMiles: incomingInvite.targetMiles,
      title: incomingInvite.title,
      note: incomingInvite.note || "Live map run request",
    });
    renderIncomingOverlay();
    emit({ type: "incoming-invite", invite: incomingInvite });
    return;
  }

  if (type === "run-accept") {
    if (outgoingInvite && (!runId || outgoingInvite.runId === runId)) {
      const accepted = { ...outgoingInvite, status: "connected" };
      outgoingInvite = null;
      const partnerId = signal.from || accepted.to;
      ensureSession(accepted.runId, accepted.sport);
      upsertPartner(partnerId, {
        id: partnerId,
        name: senderName || accepted.toName,
        avatar: senderAvatar || accepted.toAvatar,
        convoId: convoId || accepted.convoId,
        status: "Live",
        coord:
          Number.isFinite(Number(payload.lng)) && Number.isFinite(Number(payload.lat))
            ? [Number(payload.lng), Number(payload.lat), 0]
            : null,
      });
      hooks.toast?.(`${senderName} accepted — live map connected!`);
      emit({ type: "invite-accepted", runId: accepted.runId, partnerId, partnerName: senderName });
    }
    return;
  }

  if (type === "run-decline") {
    if (outgoingInvite && (!runId || outgoingInvite.runId === runId)) {
      const targetName = outgoingInvite.toName;
      outgoingInvite = null;
      hooks.toast?.(
        payload.reason === "schedule-later"
          ? `${targetName} wants to schedule for later`
          : `${targetName} can't run right now`
      );
      emit({ type: "invite-declined", runId, reason: payload.reason || "declined" });
    }
    return;
  }

  if (type === "run-pos") {
    if (!Number.isFinite(Number(payload.lng)) || !Number.isFinite(Number(payload.lat))) return;
    ensureSession(runId || activeSession?.runId || makeUuid(), activeSession?.sport || "run");
    const partnerId = signal.from || "partner";
    const coord = [Number(payload.lng), Number(payload.lat), Number(payload.alt) || 0];
    upsertPartner(partnerId, {
      id: partnerId,
      name: senderName,
      avatar: senderAvatar,
      convoId,
      status: payload.paused ? "Paused" : "Live",
      coord,
      heading: Number.isFinite(Number(payload.heading)) ? Number(payload.heading) : null,
      distance: Number(payload.distance) || 0,
      paceSecPerMi: Number.isFinite(Number(payload.paceSec)) ? Number(payload.paceSec) : null,
      speedMph: Number(payload.speedMph) || 0,
      elapsedSec: Number(payload.elapsedSec) || 0,
      appendTrailPoint: coord,
    });
    emit({ type: "partner-pos", runId: activeSession.runId, partnerId });
    return;
  }

  if (type === "run-end") {
    if (activeSession) {
      const partnerId = signal.from || "";
      const existing = activeSession.partners.get(partnerId);
      if (existing) {
        existing.status = "Finished";
        if (Number.isFinite(Number(payload.distance))) existing.distance = Number(payload.distance);
        if (Number.isFinite(Number(payload.paceSec))) existing.paceSecPerMi = Number(payload.paceSec);
        if (Number.isFinite(Number(payload.duration))) existing.elapsedSec = Number(payload.duration);
      }
      hooks.toast?.(`${senderName} finished the run`);
      emit({ type: "partner-ended", runId, partnerId });
    }
    return;
  }

  if (type === "run-schedule") {
    if (!payload.scheduleId || !payload.scheduledAt) return;
    saveScheduledRun(me?.id || "guest", {
      id: payload.scheduleId,
      title: payload.title || "Scheduled Run",
      sport: payload.sport || "run",
      scheduledAt: payload.scheduledAt,
      targetMiles: payload.targetMiles || 3.1,
      location: payload.location || "Live Shared Map",
      note: payload.note || "",
      hostId: signal.from || "",
      hostName: senderName,
      hostAvatar: senderAvatar,
      invitees: [{ id: signal.from || "", name: senderName, avatar: senderAvatar, convoId }],
      status: payload.status || "invited",
    });
    hooks.toast?.(`${senderName} scheduled a run with you`);
    emit({ type: "schedule-received", scheduleId: payload.scheduleId });
  }
}

function ensureSession(runId, sport = "run") {
  if (!activeSession || activeSession.runId !== runId) {
    activeSession = {
      runId: runId || makeUuid(),
      sport: PACE_SPORTS[sport] ? sport : "run",
      partners: new Map(),
      startedAt: Date.now(),
    };
  }
  return activeSession;
}

const PARTNER_COLORS = ["#0ea5e9", "#10b981", "#f59e0b"];

function upsertPartner(partnerId, patch) {
  if (!activeSession || !partnerId) return null;
  let existing = activeSession.partners.get(partnerId);
  if (!existing) {
    const color = PARTNER_COLORS[activeSession.partners.size % PARTNER_COLORS.length];
    existing = {
      id: partnerId,
      name: patch.name || "Partner",
      avatar: patch.avatar || "",
      convoId: patch.convoId || "",
      color,
      status: patch.status || "Invited",
      coord: null,
      trail: [],
      heading: null,
      distance: 0,
      paceSecPerMi: null,
      speedMph: 0,
      elapsedSec: 0,
      lastSeenAt: Date.now(),
    };
    activeSession.partners.set(partnerId, existing);
  }
  if (patch.name) existing.name = patch.name;
  if (patch.avatar) existing.avatar = patch.avatar;
  if (patch.convoId) existing.convoId = patch.convoId;
  if (patch.status) existing.status = patch.status;
  if (patch.coord) existing.coord = patch.coord;
  if (patch.heading !== undefined) existing.heading = patch.heading;
  if (patch.distance !== undefined) existing.distance = patch.distance;
  if (patch.paceSecPerMi !== undefined) existing.paceSecPerMi = patch.paceSecPerMi;
  if (patch.speedMph !== undefined) existing.speedMph = patch.speedMph;
  if (patch.elapsedSec !== undefined) existing.elapsedSec = patch.elapsedSec;
  if (patch.appendTrailPoint) {
    existing.trail.push(patch.appendTrailPoint);
    if (existing.trail.length > 400) existing.trail.shift();
  }
  existing.lastSeenAt = Date.now();
  return existing;
}

export function mountNewHeightsSocial({ toast, openNewHeights, sendRunCardToFriend } = {}) {
  if (toast) hooks.toast = toast;
  if (openNewHeights) hooks.openNewHeights = openNewHeights;
  if (sendRunCardToFriend) hooks.sendRunCardToFriend = sendRunCardToFriend;
  if (mounted) return;
  mounted = true;

  subscribe((signal) => {
    if (typeof signal?.type === "string" && signal.type.startsWith("run-")) {
      handleIncomingSignal(signal);
    }
  });

  if (typeof BroadcastChannel === "function") {
    try {
      broadcastChan = new BroadcastChannel(CHANNEL_NAME);
      broadcastChan.onmessage = (event) => {
        if (event?.data?.type?.startsWith?.("run-")) {
          handleIncomingSignal(event.data);
        }
      };
    } catch {}
  }
}

export async function sendLiveRunInvite({
  friend,
  sport = "run",
  targetMiles = null,
  note = "",
  currentGps = null,
  title = "",
} = {}) {
  if (!friend || !friend.id) return null;
  const me = api.me();
  const runId = makeUuid();
  const convoId = friend.convoId || findDirectConvoId(friend.id);
  const sportMeta = PACE_SPORTS[sport] || PACE_SPORTS.run;
  const cleanTitle = title || `${sportMeta.label} Together`;

  outgoingInvite = {
    runId,
    to: friend.id,
    toName: friend.name || friend.username || "Friend",
    toAvatar: friend.avatar || "",
    convoId,
    sport: sportMeta.id,
    targetMiles: Number.isFinite(Number(targetMiles)) ? Number(targetMiles) : null,
    title: cleanTitle,
    note,
    status: "ringing",
    createdAt: Date.now(),
  };

  ensureSession(runId, sportMeta.id);
  upsertPartner(friend.id, {
    id: friend.id,
    name: outgoingInvite.toName,
    avatar: outgoingInvite.toAvatar,
    convoId,
    status: "Ringing…",
  });

  addActivityRequest(me?.id || "guest", {
    id: runId,
    direction: "outgoing",
    status: "sent",
    friend,
    convoId,
    sport: sportMeta.id,
    targetMiles: outgoingInvite.targetMiles,
    title: cleanTitle,
    note: note || "Live shared map run request",
  });

  const payload = {
    sport: sportMeta.id,
    title: cleanTitle,
    note: note || "Tap Accept to share live maps & run together!",
    senderName: me?.name || me?.username || "Runner",
    senderAvatar: me?.avatar && !me.avatar.startsWith("oldtime-media:") ? me.avatar : "",
  };
  if (outgoingInvite.targetMiles) payload.targetMiles = outgoingInvite.targetMiles;
  if (Array.isArray(currentGps) && currentGps.length >= 2) {
    payload.lng = Number(currentGps[0]);
    payload.lat = Number(currentGps[1]);
  }

  sendSignalEnvelope("run-invite", runId, { ...friend, convoId }, payload, convoId);

  if (hooks.sendRunCardToFriend) {
    try {
      await hooks.sendRunCardToFriend(friend, {
        kind: "live",
        runId,
        sport: sportMeta.id,
        title: cleanTitle,
        targetMiles: outgoingInvite.targetMiles,
        location: "Live Shared Map",
        note: note || "Tap Join to share live maps together.",
        hostName: me?.name || me?.username || "Friend",
      });
    } catch {}
  }

  emit({ type: "outgoing-invite", invite: outgoingInvite });
  return outgoingInvite;
}

export function cancelLiveRunInvite() {
  if (!outgoingInvite) return;
  const inv = outgoingInvite;
  outgoingInvite = null;
  sendSignalEnvelope("run-decline", inv.runId, inv.to, { reason: "cancelled" }, inv.convoId);
  emit({ type: "outgoing-cancelled", runId: inv.runId });
}

export function acceptIncomingRunInvite(inv = incomingInvite, { currentGps = null } = {}) {
  if (!inv) return null;
  const me = api.me();
  incomingInvite = null;
  removeRingOverlay();
  updateActivityRequestStatus(me?.id || "guest", inv.runId, "accepted");

  const session = ensureSession(inv.runId, inv.sport);
  const partner = upsertPartner(inv.from, {
    id: inv.from,
    name: inv.fromName,
    avatar: inv.fromAvatar,
    convoId: inv.convoId,
    status: "Live",
    coord:
      Number.isFinite(inv.lng) && Number.isFinite(inv.lat)
        ? [inv.lng, inv.lat, 0]
        : null,
  });

  const payload = {
    sport: inv.sport,
    senderName: me?.name || me?.username || "Runner",
    senderAvatar: me?.avatar && !me.avatar.startsWith("oldtime-media:") ? me.avatar : "",
  };
  if (Array.isArray(currentGps) && currentGps.length >= 2) {
    payload.lng = Number(currentGps[0]);
    payload.lat = Number(currentGps[1]);
  }

  sendSignalEnvelope("run-accept", inv.runId, inv.from, payload, inv.convoId);
  emit({ type: "accepted-incoming", session, partner });

  hooks.openNewHeights?.({
    initialTab: "map",
    autoStartWithSession: session,
    sport: inv.sport,
  });
  return session;
}

export function declineIncomingRunInvite(inv = incomingInvite, { reason = "declined", silent = false } = {}) {
  if (!inv) return;
  const me = api.me();
  incomingInvite = null;
  removeRingOverlay();
  updateActivityRequestStatus(me?.id || "guest", inv.runId, "declined");
  sendSignalEnvelope("run-decline", inv.runId, inv.from, { reason }, inv.convoId);
  if (!silent) hooks.toast?.("Run request declined");
  emit({ type: "incoming-declined", runId: inv.runId });
}

export function joinRunSessionFromCard({ runId, sport = "run", friend = null, currentGps = null } = {}) {
  const me = api.me();
  const id = runId || makeUuid();
  const session = ensureSession(id, sport);
  if (friend && friend.id) {
    const convoId = friend.convoId || findDirectConvoId(friend.id);
    upsertPartner(friend.id, {
      id: friend.id,
      name: friend.name || friend.username || "Runner",
      avatar: friend.avatar || "",
      convoId,
      status: "Live",
    });
    const payload = {
      sport,
      senderName: me?.name || me?.username || "Runner",
      senderAvatar: me?.avatar && !me.avatar.startsWith("oldtime-media:") ? me.avatar : "",
    };
    if (Array.isArray(currentGps) && currentGps.length >= 2) {
      payload.lng = Number(currentGps[0]);
      payload.lat = Number(currentGps[1]);
    }
    sendSignalEnvelope("run-accept", id, { ...friend, convoId }, payload, convoId);
  }
  return session;
}

export function broadcastRunPosition({
  lng,
  lat,
  alt = 0,
  heading = null,
  distance = 0,
  paceSec = null,
  speedMph = 0,
  elapsedSec = 0,
  paused = false,
} = {}) {
  if (!activeSession || !activeSession.partners.size) return;
  if (!Number.isFinite(lng) || !Number.isFinite(lat)) return;
  const me = api.me();
  const payload = {
    lng: Number(lng.toFixed(6)),
    lat: Number(lat.toFixed(6)),
    alt: Number((alt || 0).toFixed(1)),
    distance: Number((distance || 0).toFixed(3)),
    speedMph: Number((speedMph || 0).toFixed(1)),
    elapsedSec: Math.round(elapsedSec || 0),
    paused: Boolean(paused),
    senderName: me?.name || me?.username || "Runner",
  };
  if (Number.isFinite(heading)) payload.heading = Math.round(heading);
  if (Number.isFinite(paceSec)) payload.paceSec = Math.round(paceSec);
  if (me?.avatar && !me.avatar.startsWith("oldtime-media:")) payload.senderAvatar = me.avatar;

  for (const partner of activeSession.partners.values()) {
    sendSignalEnvelope("run-pos", activeSession.runId, partner.id, payload, partner.convoId);
  }
}

export function broadcastRunEnd({ distance = 0, duration = 0, paceSec = null } = {}) {
  if (!activeSession) return;
  const payload = {
    distance: Number((distance || 0).toFixed(2)),
    duration: Math.round(duration || 0),
    reason: "completed",
  };
  if (Number.isFinite(paceSec)) payload.paceSec = Math.round(paceSec);
  for (const partner of activeSession.partners.values()) {
    sendSignalEnvelope("run-end", activeSession.runId, partner.id, payload, partner.convoId);
  }
  activeSession = null;
  outgoingInvite = null;
}

export async function broadcastScheduledRun(invitees = [], schedule) {
  if (!schedule) return;
  const me = api.me();
  const runId = makeUuid();
  for (const friend of invitees) {
    if (!friend?.id) continue;
    const convoId = friend.convoId || findDirectConvoId(friend.id);
    const payload = {
      scheduleId: schedule.id,
      title: schedule.title,
      sport: schedule.sport,
      scheduledAt: schedule.scheduledAt,
      targetMiles: schedule.targetMiles,
      location: schedule.location,
      note: schedule.note || "",
      senderName: me?.name || me?.username || "Runner",
      senderAvatar: me?.avatar && !me.avatar.startsWith("oldtime-media:") ? me.avatar : "",
      status: "invited",
    };
    sendSignalEnvelope("run-schedule", runId, { ...friend, convoId }, payload, convoId);
    if (hooks.sendRunCardToFriend) {
      try {
        await hooks.sendRunCardToFriend(friend, {
          kind: "schedule",
          runId: schedule.id,
          sport: schedule.sport,
          title: schedule.title,
          targetMiles: schedule.targetMiles,
          scheduledAt: schedule.scheduledAt,
          location: schedule.location,
          note: schedule.note || "",
          hostName: me?.name || me?.username || "Friend",
        });
      } catch {}
    }
  }
}
