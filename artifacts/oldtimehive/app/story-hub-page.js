import { renderIcon } from "./icons.js";
import { renderAvatarNoteBubble, getActiveAvatarNote } from "./avatar-notes.js";

const DEFAULT_AVATAR_URL = new URL("./avatar.svg", import.meta.url).href;
const GO_LIVE_ICON_SVG = `<svg viewBox="0 0 24 24" class="sh-icon navic lucide" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9"/><path d="M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5"/><circle cx="12" cy="12" r="2" fill="currentColor" stroke="none"/><path d="M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5"/><path d="M19.1 4.9C23 8.8 23 15.2 19.1 19.1"/></svg>`;
const LIVE_SPORTS_ICON_SVG = `<svg viewBox="0 0 24 24" class="sh-icon navic lucide" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>`;

function defaultEsc(value) {
  return String(value ?? "").replace(/[&<>"']/g, ch => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[ch]));
}

function firstName(person, fallback = "Friend") {
  const raw = String(person?.name || person?.username || fallback).trim();
  if (!raw) return fallback;
  return raw.split(/\s+/)[0] || fallback;
}

function handleText(person, fallback = "member") {
  const clean = String(person?.username || person?.name || fallback).trim().replace(/^@+/, "");
  return `@${clean || fallback}`;
}

function relativeAge(created) {
  const ts = Number(created);
  if (!Number.isFinite(ts) || ts <= 0) return "Just now";
  const mins = Math.floor(Math.max(0, Date.now() - ts) / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function renderAvatarImg(person, { mediaSource, esc }) {
  const raw = String(person?.avatar || person?.avatarReference || "").trim();
  const srcAttr = typeof mediaSource === "function"
    ? mediaSource(raw || DEFAULT_AVATAR_URL)
    : `src="${esc(raw || DEFAULT_AVATAR_URL)}"`;
  return `<img ${srcAttr} alt="" loading="lazy" decoding="async" />`;
}

/**
 * Standalone Story Hub Page — obsidian Stories screen with:
 * - Header: [User Avatar] [Place World] [Go Live] --- Stories --- [+]
 * - Friends strip: Your Story + Instagram-style floating Avatar Notes + Friend Story circles
 * - Discover: 2-column vertical full-bleed cards
 */
export function renderStoryHubPage({
  me = null,
  groups = [],
  closeFriendGroups = [],
  noteFriends = [],
  discoverItems = [],
  closeFriendsOnly = false,
  mediaSource = null,
  esc = defaultEsc,
} = {}) {
  const allGroups = Array.isArray(groups) ? groups.filter(g => Array.isArray(g?.items) && g.items.length > 0) : [];
  const cfGroups = Array.isArray(closeFriendGroups) ? closeFriendGroups.filter(g => Array.isArray(g?.items) && g.items.length > 0) : [];
  const myGroup = allGroups.find(g => g.isMine) || null;
  const activeGroups = closeFriendsOnly ? cfGroups : allGroups;
  const friendCircles = activeGroups.filter(g => !g.isMine);
  const storyAuthorIds = new Set(friendCircles.map(g => String(g.authorId)));
  const extraNoteFriends = (Array.isArray(noteFriends) ? noteFriends : []).filter(
    person => person?.id && String(person.id) !== String(me?.id || "") && !storyAuthorIds.has(String(person.id)) && Boolean(getActiveAvatarNote(person)),
  );

  const plusIcon = renderIcon("plus", { className: "sh-icon navic lucide", strokeWidth: 2 });
  const globeIcon = renderIcon("globe", { className: "sh-icon navic lucide", strokeWidth: 1.9 });
  const searchIcon = renderIcon("search", { className: "sh-icon navic lucide", strokeWidth: 2 });
  const closeFriendsIcon = renderIcon("closeFriends", { className: "sh-cf-svg" });

  const myAvatarHtml = renderAvatarImg(me, { mediaSource, esc });
  const myActiveNote = getActiveAvatarNote(me);
  const myNoteBubble = renderAvatarNoteBubble({
    note: myActiveNote,
    isMine: true,
    theme: "dark",
    esc,
  });

  const yourStoryItem = `
    <li class="sh-friend-item is-mine">
      <div class="ot-avnote-anchor">
        ${myNoteBubble}
        <div class="sh-your-story-anchor">
          <button
            type="button"
            class="sh-friend-hit"
            ${myGroup
              ? `data-sh-open-story="${esc(myGroup.authorId)}" data-sh-story-id="${esc(myGroup.items[0].id)}"`
              : `data-sh-create-story`}
            aria-label="${myGroup ? "View your Story" : "Add to your Story"}"
          >
            <span class="sh-ring ${myGroup ? "is-live" : "is-idle"}">
              <span class="sh-avatar">${myAvatarHtml}</span>
            </span>
          </button>
          <button type="button" class="sh-your-plus" data-sh-create-story aria-label="Create a new Story" title="Add to Story">+</button>
        </div>
        <span class="sh-friend-name is-muted">Your Story</span>
      </div>
    </li>
  `;

  const friendItemsHtml = friendCircles.map(group => {
    const newest = group.items[0];
    const person = group.person || { id: group.authorId, name: group.name };
    const name = firstName(person, group.name || "Friend");
    const friendNote = getActiveAvatarNote(person);
    return `
      <li class="sh-friend-item">
        <div class="ot-avnote-anchor">
          ${friendNote ? renderAvatarNoteBubble({ note: friendNote, isMine: false, userId: group.authorId, theme: "dark", esc }) : ""}
          <button
            type="button"
            class="sh-friend-hit"
            data-sh-open-story="${esc(group.authorId)}"
            data-sh-story-id="${esc(newest.id)}"
            aria-label="Open ${esc(group.name || name)}'s Story"
          >
            <span class="sh-ring is-live">
              <span class="sh-avatar">${renderAvatarImg(person, { mediaSource, esc })}</span>
            </span>
            <span class="sh-friend-name">${esc(name)}</span>
          </button>
        </div>
      </li>
    `;
  }).join("");

  const noteOnlyItemsHtml = extraNoteFriends.map(person => {
    const name = firstName(person, "Friend");
    const friendNote = getActiveAvatarNote(person);
    return `
      <li class="sh-friend-item">
        <div class="ot-avnote-anchor">
          ${renderAvatarNoteBubble({ note: friendNote, isMine: false, userId: person.id, theme: "dark", esc })}
          <button
            type="button"
            class="sh-friend-hit"
            data-avatar-note-view="${esc(person.id)}"
            aria-label="Read ${esc(person.name || name)}'s note"
          >
            <span class="sh-ring is-note-only">
              <span class="sh-avatar">${renderAvatarImg(person, { mediaSource, esc })}</span>
            </span>
            <span class="sh-friend-name">${esc(name)}</span>
          </button>
        </div>
      </li>
    `;
  }).join("");

  const findFriendsCircle = (friendCircles.length === 0 && extraNoteFriends.length === 0) ? `
    <li class="sh-friend-item">
      <div class="ot-avnote-anchor">
        <button type="button" class="sh-friend-hit" data-sh-find-friends aria-label="Find friends">
          <span class="sh-ring is-find">
            <span class="sh-avatar is-find-ic">${searchIcon}</span>
          </span>
          <span class="sh-friend-name is-muted">Find</span>
        </button>
      </div>
    </li>
  ` : "";

  const storyDiscoverCards = activeGroups.map(group => {
    const newest = group.items[0];
    const previewEntry = group.items.find(item => item.previewUrl) || newest;
    const person = group.person || { name: group.name };
    const handle = handleText(person, group.name || "member");
    const caption = String(newest.text || "").trim() || `Shared ${relativeAge(newest.created)}`;
    const mediaMarkup = previewEntry.previewUrl
      ? `<img class="sh-card-media" src="${esc(previewEntry.previewUrl)}" alt="" loading="lazy" decoding="async" />`
      : `<span class="sh-card-media sh-card-media--fallback" aria-hidden="true"></span>`;

    return `
      <article class="sh-card" data-sh-story-card="${esc(newest.id)}">
        <button
          type="button"
          class="sh-card-hit"
          data-sh-open-story="${esc(group.authorId)}"
          data-sh-story-id="${esc(newest.id)}"
          aria-label="${esc(handle)}: ${esc(caption)}"
        >
          ${mediaMarkup}
          <span class="sh-card-scrim" aria-hidden="true"></span>
          <span class="sh-card-meta">
            <span class="sh-card-author">
              <span class="sh-card-av">${renderAvatarImg(person, { mediaSource, esc })}</span>
              <span class="sh-card-handle">${esc(handle)}</span>
            </span>
            <span class="sh-card-caption">${esc(caption)}</span>
          </span>
        </button>
      </article>
    `;
  }).join("");

  const extraDiscoverCards = !closeFriendsOnly
    ? (Array.isArray(discoverItems) ? discoverItems : []).map(item => {
        const handle = handleText(item.author, item.authorName || "member");
        const caption = String(item.caption || "").trim() || "Featured moment";
        const mediaMarkup = item.previewUrl
          ? `<img class="sh-card-media" src="${esc(item.previewUrl)}" alt="" loading="lazy" decoding="async" />`
          : `<span class="sh-card-media sh-card-media--fallback" aria-hidden="true"></span>`;

        return `
          <article class="sh-card">
            <button
              type="button"
              class="sh-card-hit"
              data-sh-open-post="${esc(item.id)}"
              data-sh-post-author="${esc(item.authorId || "")}"
              aria-label="${esc(handle)}: ${esc(caption)}"
            >
              ${mediaMarkup}
              <span class="sh-card-scrim" aria-hidden="true"></span>
              <span class="sh-card-meta">
                <span class="sh-card-author">
                  <span class="sh-card-av">${renderAvatarImg(item.author, { mediaSource, esc })}</span>
                  <span class="sh-card-handle">${esc(handle)}</span>
                </span>
                <span class="sh-card-caption">${esc(caption)}</span>
              </span>
            </button>
          </article>
        `;
      }).join("")
    : "";

  const hasCards = Boolean(storyDiscoverCards || extraDiscoverCards);

  return `
    <section class="screen on sh-screen" data-scroll-context="story-hub" aria-labelledby="sh-page-title">
      <header class="sh-header">
        <div class="sh-header-left">
          <button type="button" class="sh-me-btn" data-sh-open-profile aria-label="Your profile">
            ${myAvatarHtml}
          </button>
          <button type="button" class="sh-places-btn" data-sh-open-places aria-label="Place World" title="Place World">
            ${globeIcon}
          </button>
          <button type="button" class="sh-live-btn" data-sh-go-live data-go-on-air aria-label="Go Live" title="Go Live">
            ${GO_LIVE_ICON_SVG}
            <span class="sh-live-dot" aria-hidden="true"></span>
          </button>
        </div>
        <h1 id="sh-page-title" class="sh-title">Stories</h1>
        <div class="sh-header-right">
          <button type="button" class="sh-sports-btn" data-sh-open-live-sports aria-label="Live Sports" title="Live Sports">
            ${LIVE_SPORTS_ICON_SVG}
          </button>
          <button type="button" class="sh-plus-btn" data-sh-create-story aria-label="Create Story" title="New Story">
            ${plusIcon}
          </button>
        </div>
      </header>

      <div class="sh-scroll">
        <div id="oldtime-radio-bar-mount"></div>
        <section class="sh-friends-block" aria-label="Friends and Notes">
          <div class="sh-section-head">
            <h2 class="sh-section-title">Friends</h2>
            <button
              type="button"
              class="sh-close-friends-btn${closeFriendsOnly ? " is-active" : ""}"
              data-sh-toggle-close-friends
              aria-pressed="${closeFriendsOnly}"
            >
              <span class="sh-cf-icon" aria-hidden="true">${closeFriendsIcon}</span>
              <span>Close Friends</span>
            </button>
          </div>
          <ul class="sh-friends-rail" role="list">
            ${yourStoryItem}
            ${friendItemsHtml}
            ${noteOnlyItemsHtml}
            ${findFriendsCircle}
          </ul>
        </section>

        <section class="sh-discover-block" aria-label="${closeFriendsOnly ? "Close Friends" : "Discover"}">
          <div class="sh-section-head">
            <h2 class="sh-section-title">${closeFriendsOnly ? "Close Friends" : "Discover"}</h2>
            ${closeFriendsOnly
              ? `<button type="button" class="sh-manage-cf-link" data-sh-manage-close-friends>Manage list</button>`
              : ""}
          </div>

          ${hasCards
            ? `<div class="sh-discover-grid">
                ${storyDiscoverCards}${extraDiscoverCards}
              </div>`
            : `<div class="sh-empty">
                <h3>${closeFriendsOnly ? "No Close Friends stories yet" : "Nothing to discover yet"}</h3>
                <p>${closeFriendsOnly
                  ? "Stories shared with your Close Friends circle will appear here."
                  : "Share a moment with the + button above or follow friends to fill Discover."}</p>
                ${closeFriendsOnly
                  ? `<button type="button" class="sh-empty-cta is-orange" data-sh-manage-close-friends>Manage Close Friends</button>`
                  : `<button type="button" class="sh-empty-cta" data-sh-create-story>Create Story</button>`}
              </div>`}
        </section>
      </div>
    </section>
  `;
}
