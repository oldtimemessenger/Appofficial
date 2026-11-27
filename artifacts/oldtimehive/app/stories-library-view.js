const icon = (name) => {
  const paths = {
    camera: '<path d="M4 7.5h3l1.5-2h7l1.5 2h3A1.5 1.5 0 0 1 21.5 9v9A1.5 1.5 0 0 1 20 19.5H4A1.5 1.5 0 0 1 2.5 18V9A1.5 1.5 0 0 1 4 7.5Z"/><circle cx="12" cy="13.5" r="3.5"/>',
    search: '<circle cx="10.8" cy="10.8" r="6.3"/><path d="m15.5 15.5 4.2 4.2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
  };
  return `<svg class="stories-library-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`;
};

function storyAge(created) {
  const timestamp = Number(created);
  if (!Number.isFinite(timestamp) || timestamp <= 0) return "Active now";
  const elapsed = Math.max(0, Date.now() - timestamp);
  const minutes = Math.floor(elapsed / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return "Active today";
}

function renderStoryCard(group, item, esc, avatarMarkup) {
  const name = String(group.name || group.person?.name || "Member");
  const caption = String(item.text || "").trim();
  const photo = item.previewUrl
    ? `<img class="stories-library-photo" src="${esc(item.previewUrl)}" alt="" loading="lazy" />`
    : `<span class="stories-library-photo stories-library-photo--quiet" aria-hidden="true"></span>`;
  const mediaLabel = caption ? `Story: ${caption}` : "Story";
  const label = `${name}, ${storyAge(item.created)}. Open ${mediaLabel}`;
  const itemCount = group.items.length > 1
    ? `<span class="stories-library-count" aria-label="${group.items.length} stories">${group.items.length}</span>`
    : "";

  return `<button type="button" class="stories-library-card" data-stories-open="${esc(group.authorId)}" data-stories-item="${esc(item.id)}" aria-label="${esc(label)}">
    ${photo}
    <span class="stories-library-shade" aria-hidden="true"></span>
    ${itemCount}
    <span class="stories-library-card-copy">
      <span class="stories-library-avatar-ring">${avatarMarkup(group.person)}</span>
      <span class="stories-library-name">${esc(name)}</span>
      <span class="stories-library-age">${esc(storyAge(item.created))}</span>
    </span>
  </button>`;
}

function renderAddTile() {
  return `<button type="button" class="stories-library-add" data-stories-create aria-label="Add to Story. Create a new Story">
    <span class="stories-library-add-mark">${icon("plus")}</span>
    <span class="stories-library-add-title">Add to Story</span>
    <span class="stories-library-add-subtitle">Share a moment</span>
  </button>`;
}

/** Render the Stories library screen from already-loaded, privacy-filtered groups. */
function renderNoteCard(note, esc, avatarMarkup) {
  const isMine = note.id === note.ownerId;
  return `<button type="button" class="stories-note-card" ${isMine ? "data-stories-note-edit" : `data-stories-note-profile="${esc(note.id)}"`} aria-label="${esc(isMine ? "Edit your Note" : `Open ${note.name}’s profile and Note`)}">
    <span class="stories-note-avatar">${avatarMarkup(note.person)}</span>
    <span class="stories-note-copy"><b>${esc(isMine ? "Your Note" : note.name)}</b><small>${note.username ? `@${esc(note.username)}` : isMine ? "Only you can edit this" : "Note"}</small><span>${esc(note.text)}</span></span>
  </button>`;
}

/** Render the Stories, Close Friends, and Notes areas from privacy-filtered data. */
export function renderStoriesLibrary({
  groups = [],
  closeFriendGroups = [],
  notes = [],
  section = "stories",
  esc = value => String(value ?? ""),
  avatarMarkup = () => "",
} = {}) {
  const activeSection = ["stories", "close-friends", "notes"].includes(section) ? section : "stories";
  const visibleGroups = activeSection === "close-friends"
    ? (Array.isArray(closeFriendGroups) ? closeFriendGroups : [])
    : (Array.isArray(groups) ? groups : []);
  const hasStories = visibleGroups.some(group => Array.isArray(group?.items) && group.items.length > 0);

  const cards = visibleGroups.flatMap(group =>
    Array.isArray(group?.items)
      ? group.items.map(item => renderStoryCard(group, item, esc, avatarMarkup))
      : [],
  ).join("");
  const noteCards = Array.isArray(notes) ? notes.map(note => renderNoteCard(note, esc, avatarMarkup)).join("") : "";
  const nav = `<nav class="stories-library-sections" role="tablist" aria-label="Stories sections">
    <button type="button" role="tab" aria-selected="${activeSection === "stories"}" data-stories-section="stories">Stories</button>
    <button type="button" role="tab" aria-selected="${activeSection === "close-friends"}" data-stories-section="close-friends">Close Friends</button>
    <button type="button" role="tab" aria-selected="${activeSection === "notes"}" data-stories-section="notes">Notes</button>
  </nav>`;

  return `<section class="stories-library" aria-labelledby="stories-library-title">
    <header class="stories-library-header">
      <h1 id="stories-library-title">Stories</h1>
      <div class="stories-library-actions">
        <button type="button" class="stories-library-action" data-stories-create aria-label="New Story">${icon("camera")}</button>
        ${activeSection === "stories" ? `<button type="button" class="stories-library-action" data-stories-search aria-label="Search friends’ active Stories">${icon("search")}</button>` : ""}
      </div>
    </header>
    ${nav}
    <div class="stories-library-scroll">
      ${activeSection === "notes"
        ? noteCards
          ? `<div class="stories-notes-list" role="list" aria-label="Friends’ Notes">${noteCards}</div>`
          : `<div class="stories-library-empty"><h2>No Notes yet</h2><p>Notes from people you can see will appear here.</p></div>`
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
