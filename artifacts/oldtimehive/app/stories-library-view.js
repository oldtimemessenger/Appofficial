import { renderIcon } from "./icons.js";
import { renderStashedNotesMarkup } from "./stories-notes.js";

const icon = (name) => renderIcon(name, { className: "stories-library-icon navic lucide" });

function storyAge(created) {
  const timestamp = Number(created);
  if (!Number.isFinite(timestamp) || timestamp <= 0) return "Active now";
  const elapsed = Math.max(0, Date.now() - timestamp);
  const minutes = Math.floor(elapsed / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

/** Render ONE Snapchat-style stacked card per person containing all of their active stories. */
function renderStoryStackCard(group, esc, isCloseFriends = false) {
  const items = Array.isArray(group?.items) ? group.items : [];
  const newest = items[0];
  if (!newest) return "";
  const count = items.length;
  const isStacked = count > 1;
  const name = String(group.name || group.person?.name || "Member");
  const caption = String(newest.text || "").trim();
  const previewItem = items.find(entry => entry.previewUrl) || newest;
  const photo = previewItem.previewUrl
    ? `<img class="stories-library-photo" src="${esc(previewItem.previewUrl)}" alt="" loading="lazy" />`
    : `<span class="stories-library-photo stories-library-photo--quiet" aria-hidden="true"></span>`;
  const mediaLabel = caption ? `Story: ${caption}` : "Story";
  const stackSummary = isStacked ? `${count} stories` : mediaLabel;
  const label = `${name}, ${storyAge(newest.created)}. Open ${stackSummary}`;

  return `<button type="button" class="stories-library-card${isStacked ? " is-stacked" : ""}${isCloseFriends ? " is-close-friends" : ""}" data-stories-open="${esc(group.authorId)}" data-stories-item="${esc(newest.id)}" data-stories-stack="true" data-stories-count="${count}" aria-label="${esc(label)}">
    ${photo}
    <span class="stories-library-shade" aria-hidden="true"></span>
    <span class="stories-library-card-copy">
      <span class="stories-library-name">${esc(name)}</span>
    </span>
  </button>`;
}

function renderAddTile() {
  return `<button type="button" class="stories-library-add" data-stories-create aria-label="Add to Story. Create a new Story">
    <span class="stories-library-add-mark">${icon("plus")}</span>
    <span class="stories-library-add-copy">
      <span class="stories-library-add-title">Add to Story</span>
      <span class="stories-library-add-subtitle">New story</span>
    </span>
  </button>`;
}

/** Render the Stories, Close Friends, and Notes areas from privacy-filtered data. */
export function renderStoriesLibrary({
  groups = [],
  closeFriendGroups = [],
  notes = [],
  me = null,
  section = "stories",
  esc = value => String(value ?? ""),
  avatarMarkup = () => "",
} = {}) {
  const activeSection = ["stories", "close-friends", "notes"].includes(section) ? section : "stories";
  const visibleGroups = activeSection === "close-friends"
    ? (Array.isArray(closeFriendGroups) ? closeFriendGroups : [])
    : (Array.isArray(groups) ? groups : []);
  const stackedGroups = visibleGroups.filter(group => Array.isArray(group?.items) && group.items.length > 0);
  const hasStories = stackedGroups.length > 0;

  // Snapchat-style: strictly ONE stacked card per person (never exploding multiple stories into duplicate tiles).
  const cards = stackedGroups
    .map(group => renderStoryStackCard(group, esc, activeSection === "close-friends"))
    .join("");

  const stashedNotesMarkup = activeSection === "notes"
    ? renderStashedNotesMarkup({ notes, me, avatarMarkup, escFn: esc })
    : "";

  const headingText = activeSection === "notes"
    ? "Notes"
    : activeSection === "close-friends"
      ? "Close Friends"
      : "Stories";

  const nav = `<nav class="stories-library-sections" role="tablist" aria-label="Stories sections">
    <button type="button" role="tab" aria-selected="${activeSection === "stories"}" data-stories-section="stories">Stories</button>
    <button type="button" role="tab" aria-selected="${activeSection === "close-friends"}" data-stories-section="close-friends">Close Friends</button>
    <button type="button" role="tab" aria-selected="${activeSection === "notes"}" data-stories-section="notes">Notes</button>
  </nav>`;

  return `<section class="stories-library${activeSection === "close-friends" ? " is-close-friends-theme" : ""}" aria-labelledby="stories-library-title">
    <header class="stories-library-header">
      <div class="stories-library-actions-left">
        <button type="button" class="stories-library-action" data-stories-find-friends aria-label="Friends" title="Friends">${icon("officialFriendsGroup")}</button>
        <button type="button" class="stories-library-action is-places-map-btn" data-stories-map aria-label="Places Map" title="Places Map">${icon("globe")}</button>
      </div>
      <h1 id="stories-library-title">${headingText}</h1>
      <div class="stories-library-actions">
        <button type="button" class="stories-library-action" data-go-on-air aria-label="Go On Air" title="Go On Air">${icon("mic")}</button>
        <button type="button" class="stories-library-action" data-stories-create aria-label="New Story">${icon("camera")}</button>
      </div>
    </header>
    ${activeSection === "stories" ? `<button type="button" class="stories-library-search-pill" data-stories-search aria-label="Search friends’ active Stories"><span class="stories-library-search-pill-inner">${icon("search")}<span>Search friends...</span></span></button>` : ""}
    ${nav}
    <div id="oldtime-radio-bar-mount" data-managed-slot></div>
    <div class="stories-library-scroll">
      ${activeSection === "notes"
        ? stashedNotesMarkup
        : `<div class="stories-library-grid" role="group" aria-label="${activeSection === "close-friends" ? "Close Friends Stories" : "Active Stories"}">
            ${activeSection === "stories" ? renderAddTile() : ""}${cards}
          </div>
          ${hasStories ? "" : `<div class="stories-library-empty">
            <h2>${activeSection === "close-friends" ? "No Close Friends Stories" : "No active Stories yet"}</h2>
            <p>${activeSection === "close-friends" ? "Stories from people you add to Close Friends will appear here." : "When you or people you follow share a moment, it will be here for a day."}</p>
            ${activeSection === "close-friends" ? `<button type="button" class="stories-library-empty-action" data-stories-manage-close-friends>Manage Close Friends</button>` : ""}
          </div>`}`}
    </div>
  </section>`;
}
