// Server-backed Followers/Following/Suggested screen for any profile (owner or visitor).
// GET /api/profiles/{username}/{followers|following}?limit=30&offset=N -> { users, hasMore, nextOffset }
// 403 = the member keeps this list private, 404 = blocked/unavailable. Counts are never hidden here.
import { api } from "./store.js";
import { hiddenListMessage } from "./profile-list-visibility.js";
import { isStoryActive } from "./story-lifecycle.js";
import { icons } from "./icons.js";

export const PROFILE_LIST_PAGE = 30;
export const PROFILE_LIST_MAX = 300;

export function profileListErrorMessage(error, kind, name) {
  if (error?.status === 403) return hiddenListMessage(kind, name);
  if (error?.status === 404) return "This list isn’t available.";
  return error?.message || "This list couldn’t be loaded.";
}

function formatTabCount(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return "";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (n >= 10_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  return String(n);
}

export function openProfileListSheet({
  sheet,
  kind = "following",
  profile,
  isOwner = false,
  esc = String,
  mediaSource = v => `src="${esc(v || "")}"`,
  toast = () => {},
  onProfile = () => {},
  onFollow = async () => {},
  isFollowing = () => false,
  isRequested = () => false,
  onClose = () => {},
} = {}) {
  if (!sheet || !profile) return;
  const owner = api.cloudAccountId();
  const handle = profile.username || profile.name || "profile";
  const name = profile.name || `@${handle}`;
  const dismissedIds = new Set();
  const state = {
    tab: ["following", "followers", "suggested"].includes(kind) ? kind : "following",
    users: [],
    hasMore: false,
    nextOffset: 0,
    status: "loading",
    error: "",
    forbidden: false,
    request: 0,
  };

  const countFor = tabName => {
    if (tabName === "following") {
      const val = profile.followingCount ?? (Array.isArray(profile.following) ? profile.following.length : null);
      return val == null ? "" : formatTabCount(val);
    }
    if (tabName === "followers") {
      const val = profile.followerCount ?? (Array.isArray(profile.followers) ? profile.followers.length : null);
      return val == null ? "" : formatTabCount(val);
    }
    return "";
  };

  const renderFrame = () => {
    const followingBadge = countFor("following");
    const followersBadge = countFor("followers");
    sheet.innerHTML = `<section class="panel pl-sheet pl-ref-sheet" role="dialog" aria-modal="true" aria-label="${esc(`${name} connections`)}">
      <header class="pl-head pl-ref-head">
        <button type="button" class="pl-back" data-pl-close aria-label="Back">${icons.back}</button>
        <h2 class="pl-ref-title">${esc(handle)}</h2>
        <span class="pl-ref-spacer" aria-hidden="true"></span>
      </header>
      <nav class="pl-ref-tabs" role="tablist" aria-label="Account lists">
        <button type="button" role="tab" class="pl-ref-tab${state.tab === "following" ? " is-on" : ""}" data-pl-tab="following" aria-selected="${state.tab === "following"}"><span>Following${followingBadge ? ` ${esc(followingBadge)}` : ""}</span></button>
        <button type="button" role="tab" class="pl-ref-tab${state.tab === "followers" ? " is-on" : ""}" data-pl-tab="followers" aria-selected="${state.tab === "followers"}"><span>Followers${followersBadge ? ` ${esc(followersBadge)}` : ""}</span></button>
        <button type="button" role="tab" class="pl-ref-tab${state.tab === "suggested" ? " is-on" : ""}" data-pl-tab="suggested" aria-selected="${state.tab === "suggested"}"><span>Suggested</span></button>
      </nav>
      <div class="pl-body pl-ref-body" aria-live="polite"></div>
    </section>`;
  };

  renderFrame();
  sheet.classList.add("on");
  const getBody = () => sheet.querySelector(".pl-body");
  const live = () => Boolean(getBody()?.isConnected && api.cloudAccountId() === owner);
  const close = () => {
    state.request++;
    sheet.classList.remove("on");
    sheet.innerHTML = "";
    sheet.onclick = null;
    sheet.onkeydown = null;
    onClose();
  };
  sheet.onclick = event => { if (event.target === sheet) close(); };
  sheet.onkeydown = event => { if (event.key === "Escape") close(); };

  const bindShellControls = () => {
    sheet.querySelector("[data-pl-close]")?.addEventListener("click", close);
    sheet.querySelectorAll("[data-pl-tab]").forEach(btn => {
      btn.addEventListener("click", () => {
        const nextTab = btn.dataset.plTab;
        if (!nextTab || nextTab === state.tab) return;
        state.tab = nextTab;
        state.users = [];
        state.hasMore = false;
        state.nextOffset = 0;
        state.error = "";
        state.forbidden = false;
        sheet.querySelectorAll("[data-pl-tab]").forEach(item => {
          const active = item.dataset.plTab === state.tab;
          item.classList.toggle("is-on", active);
          item.setAttribute("aria-selected", String(active));
        });
        void load(false);
      });
    });
  };
  bindShellControls();

  const followLabel = id => isFollowing(id) ? "Following" : isRequested(id) ? "Requested" : "Follow";

  const hasActiveStory = userId => {
    try {
      return api.stories().some(story => story.author === userId && isStoryActive(story) && api.canSeeStory(story));
    } catch {
      return false;
    }
  };

  const subtitleFor = person => {
    if (person.reasonLabel) return person.reasonLabel;
    if (state.tab === "suggested") {
      if (person.bio?.trim()) return person.bio.trim().slice(0, 44);
      if (person.city?.trim()) return person.city.trim();
      return "Popular creator";
    }
    return person.username ? `@${person.username}` : "Oldtime member";
  };

  const draw = () => {
    if (!live()) return;
    const body = getBody();
    const me = api.me()?.id;
    const visibleUsers = state.users.filter(person => {
      const id = person.localId || person.id;
      return !dismissedIds.has(String(id));
    });
    const rows = visibleUsers.map(person => {
      const id = person.localId || person.id;
      const displayName = person.displayName || person.name || person.username || "Member";
      const avatarSrc = person.avatar || person.avatarUrl || "";
      const initial = String(displayName).trim().slice(0, 1).toUpperCase() || "O";
      const storyRing = hasActiveStory(id);
      const followingNow = isFollowing(id);
      const requestedNow = isRequested(id);
      const canAct = id && id !== me;
      return `<li class="pl-row pl-ref-row" data-pl-item="${esc(id)}">
        <button type="button" class="pl-ref-avatar${storyRing ? " has-story" : ""}" data-pl-profile="${esc(id)}" aria-label="View ${esc(displayName)}'s profile">
          <span class="pl-ref-avatar-inner">
            <span class="pl-ref-initial" aria-hidden="true">${esc(initial)}</span>
            ${avatarSrc ? `<img ${mediaSource(avatarSrc)} alt="" loading="lazy" decoding="async" />` : ""}
          </span>
        </button>
        <div class="pl-ref-main">
          <button type="button" class="pl-person pl-ref-identity" data-pl-profile="${esc(id)}">
            <b>${esc(displayName)}</b>
            <small>${esc(subtitleFor(person))}</small>
          </button>
          ${canAct ? `<div class="pl-ref-actions">
            <button type="button" class="pl-ref-remove" data-pl-remove="${esc(id)}">Remove</button>
            <button type="button" class="pl-follow pl-ref-follow${followingNow || requestedNow ? " is-following" : ""}" data-pl-follow="${esc(id)}" aria-pressed="${followingNow}">${followLabel(id)}</button>
          </div>` : ""}
        </div>
      </li>`;
    }).join("");

    const skeleton = `<li class="pl-row pl-skel"><span></span><i></i></li>`.repeat(5);
    const capped = state.users.length >= PROFILE_LIST_MAX;
    const emptyCopy = state.tab === "suggested"
      ? "No suggested accounts right now."
      : state.tab === "followers"
        ? (isOwner ? "No followers yet." : `${name} has no followers yet.`)
        : (isOwner ? "You aren’t following anyone yet." : `${name} isn’t following anyone yet.`);

    body.innerHTML = state.status === "error" && !visibleUsers.length
      ? `<div class="pl-empty"><p>${esc(state.error)}</p>${state.forbidden ? "" : `<button type="button" class="pl-ref-retry" data-pl-retry>Try again</button>`}</div>`
      : state.status === "loading" && !visibleUsers.length
        ? `<ul class="pl-list pl-ref-list">${skeleton}</ul>`
        : !visibleUsers.length
          ? `<div class="pl-empty"><p>${esc(emptyCopy)}</p></div>`
          : `<ul class="pl-list pl-ref-list">${rows}</ul>${state.status === "error"
            ? `<p class="pl-note">${esc(state.error)} <button type="button" data-pl-retry>Try again</button></p>`
            : state.hasMore && !capped
              ? `<button type="button" class="pl-more" data-pl-more ${state.status === "loading" ? "disabled" : ""}>${state.status === "loading" ? "Loading…" : "Show more"}</button>`
              : ""}`;

    body.querySelectorAll(".pl-ref-avatar-inner img").forEach(img => {
      img.addEventListener("error", () => img.remove(), { once: true });
    });
    body.querySelector("[data-pl-retry]")?.addEventListener("click", () => load(state.users.length > 0));
    body.querySelector("[data-pl-more]")?.addEventListener("click", () => load(true));
    body.querySelectorAll("[data-pl-profile]").forEach(button => {
      button.onclick = () => {
        const id = button.dataset.plProfile;
        close();
        onProfile(id);
      };
    });
    body.querySelectorAll("[data-pl-remove]").forEach(button => {
      button.onclick = async () => {
        const id = button.dataset.plRemove;
        dismissedIds.add(String(id));
        if (state.tab === "following" && isOwner && isFollowing(id)) {
          try { await onFollow(id); } catch {}
        }
        draw();
      };
    });
    body.querySelectorAll("[data-pl-follow]").forEach(button => {
      button.onclick = async () => {
        if (button.disabled) return;
        const targetId = button.dataset.plFollow;
        button.disabled = true;
        try {
          await onFollow(targetId);
        } finally {
          if (button.isConnected) {
            button.disabled = false;
            const nowFollowing = isFollowing(targetId);
            const nowRequested = isRequested(targetId);
            button.textContent = followLabel(targetId);
            button.classList.toggle("is-following", nowFollowing || nowRequested);
            button.setAttribute("aria-pressed", String(nowFollowing));
          }
        }
      };
    });
  };

  const localFallbackList = tabName => {
    const me = api.me();
    const allUsers = Array.isArray(api.db()?.users) ? api.db().users : [];
    if (tabName === "suggested") {
      return allUsers
        .filter(u => u && u.id !== me?.id && !api.blocked(me?.id, u.id))
        .sort((a, b) => Number(isFollowing(a.id)) - Number(isFollowing(b.id)) || (Number(b.followerCount || b.followers?.length || 0) - Number(a.followerCount || a.followers?.length || 0)))
        .slice(0, 40);
    }
    const ids = tabName === "followers" ? (profile.followers || []) : (profile.following || []);
    return ids.map(id => api.user(id)).filter(Boolean);
  };

  async function load(append = false) {
    if (state.status === "loading" && append) return;
    const request = ++state.request;
    state.status = "loading";
    state.error = "";
    state.forbidden = false;
    draw();

    if (state.tab === "suggested") {
      const localSuggestions = localFallbackList("suggested");
      if (request !== state.request || !live()) return;
      state.users = localSuggestions;
      state.hasMore = false;
      state.nextOffset = localSuggestions.length;
      state.status = "ready";
      draw();
      return;
    }

    if (api.authMode() !== "cloud") {
      const localList = localFallbackList(state.tab);
      if (request !== state.request || !live()) return;
      state.users = localList;
      state.hasMore = false;
      state.nextOffset = localList.length;
      state.status = "ready";
      draw();
      return;
    }

    try {
      const page = await api.loadCloudProfileList(profile.username, state.tab, append ? state.nextOffset : 0, PROFILE_LIST_PAGE);
      if (request !== state.request || !live()) return;
      const seen = new Set(append ? state.users.map(user => user.id) : []);
      state.users = (append ? state.users : []).concat(page.users.filter(user => !seen.has(user.id) && seen.add(user.id))).slice(0, PROFILE_LIST_MAX);
      state.hasMore = page.hasMore;
      state.nextOffset = page.nextOffset;
      state.status = "ready";
    } catch (error) {
      if (request !== state.request || !live()) return;
      state.status = "error";
      state.forbidden = error?.status === 403 || error?.status === 404;
      state.error = profileListErrorMessage(error, state.tab, name);
    }
    draw();
  }

  void load(false);
  sheet.querySelector("[data-pl-close]")?.focus();
}
