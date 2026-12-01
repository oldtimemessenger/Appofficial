const PROFILE_OWNERS = [
  "[data-profile]",
  "[data-avatar-profile]",
  "[data-collab-profile]",
  "[data-cpd-profile]",
  "[data-cpd-main-profile]",
  "[data-discovery-profile]",
  "[data-engagement-profile]",
  "[data-ff-open-user]",
  "[data-ff-profile]",
  "[data-group-member-profile]",
  "[data-group-sender-profile]",
  "[data-inbox-profile]",
  "[data-likes-profile]",
  "[data-open-user]",
  "[data-pa-profile]",
  "[data-place-profile]",
  "[data-pl-profile]",
  "[data-pm-profile]",
  "[data-rec-profile]",
  "[data-reposters-profile]",
  "[data-console-card]",
  "[data-console-person]",
  "[data-story-author]",
  "[data-stories-note-profile]",
  "[data-home-story-group]",
  "[data-stories-search-result]",
  "[data-act-profile]",
  "[data-notification-user]",
  "[data-notification-profile]",
  "[data-vibe-profile]",
  "[data-xe-profile]",
  "[data-nh-author-id]",
].join(",");

const AVATAR_PARTS = [
  ".home-reference-avatar",
  ".home-story-avatar",
  ".home-story-carousel-photo",
  ".home-viewer-creator-avatar",
  ".feed-author-avatar",
  ".rail-avatar",
  ".cpd-avatar",
  ".cpd-avatar-sm",
  ".community-post-avatar",
  ".places-post-author",
  ".plr-face",
  ".chat-suggested-avatar",
  ".cic-portrait",
  ".stories-search-avatar",
  ".chat-avatar-wrap:not(.is-group-avatar-wrap)",
  '[class*="avatar"]',
  "img",
].join(",");

function identityFrom(owner) {
  const data = owner.dataset || {};
  return data.liveAvatarUserId
    || data.profile
    || data.avatarProfile
  || data.collabProfile
    || data.cpdProfile
  || data.cpdMainProfile
  || data.discoveryProfile
  || data.engagementProfile
  || data.ffOpenUser
  || data.ffProfile
  || data.groupMemberProfile
  || data.groupSenderProfile
    || data.inboxProfile
  || data.likesProfile
  || data.openUser
  || data.paProfile
  || data.placeProfile
  || data.plProfile
  || data.pmProfile
  || data.recProfile
  || data.repostersProfile
    || data.consoleCard
    || data.consolePerson
  || data.storyAuthor
  || data.storiesNoteProfile
    || data.homeStoryGroup
    || data.storiesSearchResult
  || data.actProfile
    || data.notificationUser
    || data.notificationProfile
  || data.vibeProfile
  || data.xeProfile
  || data.nhAuthorId
    || "";
}

function nearestAvatar(owner) {
  if (owner.matches?.('[data-live-avatar-user-id]')) return owner;
  if (owner.matches?.('[class*="avatar"]')) return owner;
  return owner.querySelector?.(AVATAR_PARTS) || null;
}

function canonicalProfileId(id, resolveUser) {
  let profile = null;
  try { profile = resolveUser?.(id) || null; } catch {}
  return String(profile?.cloudAccountId || profile?.id || id || "");
}

export function installLiveAvatarPresence({
  root = typeof document !== "undefined" ? document.body : null,
  resolveUser = () => null,
} = {}) {
  if (!root || typeof document === "undefined") return () => {};
  if (root.dataset?.liveAvatarPresenceInstalled === "true") return () => {};
  if (root.dataset) root.dataset.liveAvatarPresenceInstalled = "true";

  let liveByUserId = new Map();
  let liveByUsername = new Map();
  let scanQueued = false;

  const applyLiveState = () => {
    root.querySelectorAll?.("[data-live-avatar-user-id]").forEach(avatar => {
      const userId = String(avatar.dataset.liveAvatarUserId || "");
      const username = String(avatar.dataset.liveAvatarUsername || "").toLowerCase();
      const station = liveByUserId.get(userId) || liveByUsername.get(username) || null;
      avatar.classList.toggle("is-radio-live", Boolean(station));
      if (station) avatar.dataset.liveStationId = station.id;
      else delete avatar.dataset.liveStationId;

      const control = avatar.closest?.("button");
      if (!control) return;
      if (station) {
        if (!("liveAvatarOriginalLabel" in control.dataset)) {
          control.dataset.liveAvatarOriginalLabel = control.getAttribute("aria-label") || "";
        }
        control.dataset.liveAvatarControlUserId = userId;
        control.dataset.liveAvatarControlUsername = username;
        const original = control.dataset.liveAvatarOriginalLabel;
        control.setAttribute("aria-label", `${original ? `${original}. ` : ""}Live now. Activate to join.`);
      } else {
        delete control.dataset.liveAvatarControlUserId;
        delete control.dataset.liveAvatarControlUsername;
        if ("liveAvatarOriginalLabel" in control.dataset) {
          const original = control.dataset.liveAvatarOriginalLabel;
          if (original) control.setAttribute("aria-label", original);
          else control.removeAttribute("aria-label");
          delete control.dataset.liveAvatarOriginalLabel;
        }
      }
    });
  };

  const markAvatars = () => {
    scanQueued = false;
    root.querySelectorAll?.(PROFILE_OWNERS).forEach(owner => {
      const id = identityFrom(owner);
      if (!id) return;
      const avatar = nearestAvatar(owner);
      if (!avatar) return;
      let profile = null;
      try { profile = resolveUser?.(id) || null; } catch {}
      const canonicalId = canonicalProfileId(id, resolveUser);
      avatar.dataset.liveAvatarUserId = canonicalId;
      avatar.dataset.liveAvatarUsername = String(profile?.username || "").toLowerCase();
      avatar.classList.add("ot-live-avatar-target");
    });

    root.querySelectorAll?.("[data-live-avatar-user-id]").forEach(avatar => {
      avatar.classList.add("ot-live-avatar-target");
    });
    applyLiveState();
  };

  const queueScan = () => {
    if (scanQueued) return;
    scanQueued = true;
    if (typeof requestAnimationFrame === "function") requestAnimationFrame(markAvatars);
    else queueMicrotask(markAvatars);
  };

  const onStations = event => {
    const detail = event.detail;
    const stations = Array.isArray(detail) ? detail : Array.isArray(detail?.stations) ? detail.stations : [];
    liveByUserId = new Map();
    liveByUsername = new Map();
    for (const station of stations) {
      if (!station || station.status !== "live" || !station.id) continue;
      const hostId = String(station.hostId || station.host?.id || "");
      if (hostId) liveByUserId.set(hostId, station);
      const hostSummaryId = String(station.host?.id || "");
      if (hostSummaryId) liveByUserId.set(hostSummaryId, station);
      const username = String(station.host?.username || "").toLowerCase();
      if (username) liveByUsername.set(username, station);
    }
    markAvatars();
  };

  const onAvatarClick = event => {
    const clicked = event.target instanceof Element ? event.target : null;
    if (!clicked) return;
    const target = clicked.closest("[data-live-avatar-user-id]");
    const control = target ? null : clicked.closest("button[data-live-avatar-control-user-id]");
    const userId = String(target?.dataset.liveAvatarUserId || control?.dataset.liveAvatarControlUserId || "");
    const username = String(target?.dataset.liveAvatarUsername || control?.dataset.liveAvatarControlUsername || "").toLowerCase();
    const station = liveByUserId.get(userId) || liveByUsername.get(username);
    if (!station?.id) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    window.dispatchEvent(new CustomEvent("oldtime-radio-open-station", {
      detail: { stationId: station.id },
    }));
  };

  markAvatars();
  window.addEventListener("oldtime-radio-live-stations", onStations);
  document.addEventListener("click", onAvatarClick, true);
  const observer = typeof MutationObserver === "undefined"
    ? null
    : new MutationObserver(queueScan);
  observer?.observe(root, { childList: true, subtree: true });

  return () => {
    observer?.disconnect();
    window.removeEventListener("oldtime-radio-live-stations", onStations);
    document.removeEventListener("click", onAvatarClick, true);
    if (root.dataset) delete root.dataset.liveAvatarPresenceInstalled;
  };
}
