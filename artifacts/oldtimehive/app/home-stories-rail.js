import { renderIcon } from "./icons.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_INTERACTION_BOOST_MS = 30 * 60 * 1000;

function idOf(value) {
  if (value && typeof value === "object") value = value.id;
  return value == null ? "" : String(value);
}

function timestamp(story) {
  const value = Number(story?.created ?? story?.createdAt ?? 0);
  return Number.isFinite(value) && value > 0 ? value : 0;
}

/** Build Home's story bubbles from the already-loaded, privacy-filtered story cache. */
export function buildHomeStoryGroups({
  stories = [],
  me,
  user = () => null,
  isStoryActive = () => false,
  canSeeStory = () => false,
  blocked = () => false,
  interactionAt = () => 0,
  now = Date.now(),
  limit = 30,
} = {}) {
  if (!me?.id) return [];
  const ownerId = String(me.id);
  const following = new Set(Array.isArray(me.following) ? me.following.map(String) : []);
  const groups = new Map();

  for (const story of Array.isArray(stories) ? stories : []) {
    const authorId = idOf(story?.author);
    const storyId = idOf(story?.id);
    if (!authorId || !storyId || !isStoryActive(story)) continue;
    if (authorId !== ownerId && !following.has(authorId)) continue;
    if (authorId !== ownerId) {
      let isBlocked = true;
      try { isBlocked = blocked(ownerId, authorId) || blocked(authorId, ownerId); }
      catch { isBlocked = true; }
      if (isBlocked) continue;
    }
    let visible = false;
    try { visible = canSeeStory(story) === true; } catch { visible = false; }
    if (!visible) continue;

    let group = groups.get(authorId);
    if (!group) {
      const person = authorId === ownerId ? me : user(authorId);
      if (!person && authorId !== ownerId) continue;
      group = {
        authorId,
        isMine: authorId === ownerId,
        name: authorId === ownerId
          ? "Your story"
          : String(person?.name || person?.displayName || person?.username || "Member"),
        person: person || me,
        items: [],
      };
      groups.set(authorId, group);
    }
    const isCfStory = Boolean(
      story?.audience === "close-friends"
      || story?.visibility === "close-friends"
      || story?.closeFriendsOnly
      || story?.closeFriends
    );
    if (isCfStory) group.isCloseFriends = true;
    const created = timestamp(story);
    if (group.items.some(item => item.id === storyId)) continue;
    group.items.push({
      id: storyId,
      authorId,
      created,
      fresh: created > 0 && now >= created && now - created < DAY_MS,
      isCloseFriends: isCfStory,
      text: String(story.text || story.caption || "").trim(),
    });
  }

  return [...groups.values()]
    .map(group => ({
      ...group,
      items: group.items.sort((a, b) => b.created - a.created),
      freshCount: group.items.filter(item => item.fresh).length,
      latest: Math.max(0, ...group.items.map(item => item.created)),
      interaction: (() => {
        try {
          const value = Number(interactionAt(group.authorId));
          return Number.isFinite(value) && value > 0 ? value : 0;
        } catch { return 0; }
      })(),
    }))
    .map(group => {
      const age = now - group.interaction;
      const boost = group.interaction > 0 && age >= 0 && age < DAY_MS
        ? MAX_INTERACTION_BOOST_MS * (1 - age / DAY_MS)
        : 0;
      return { ...group, orderScore: group.latest + boost };
    })
    .sort((a, b) => Number(b.isMine) - Number(a.isMine) ||
      b.orderScore - a.orderScore || b.latest - a.latest || a.authorId.localeCompare(b.authorId))
    .slice(0, Math.max(1, limit));
}

export function renderHomeStoryRail(groups, {
  esc = value => String(value ?? ""),
  avatarMarkup = () => "",
} = {}) {
  if (!Array.isArray(groups) || !groups.length) return "";
  const bubbles = groups.map(group => {
    const newest = group.items[0];
    const label = `${group.name}, ${group.items.length} ${group.items.length === 1 ? "story" : "stories"}${group.freshCount ? `, ${group.freshCount} new` : ""}. Open newest Story`;
    return `<button type="button" class="home-story-bubble" data-home-story-group="${esc(group.authorId)}" data-home-story-open="${esc(newest?.id || "")}" aria-label="${esc(label)}">
      <span class="home-story-avatar">${avatarMarkup(group.person)}</span>
    </button>`;
  }).join("");
  return `<div class="home-stories-inline" aria-label="Stories from people you follow">
    <div class="home-stories-track" role="group" aria-label="Swipe through Stories">${bubbles}</div>
  </div>`;
}

const DEFAULT_PLUS_ICON = renderIcon("plus", { className: "home-story-plus-icon navic lucide", strokeWidth: 2 });

/** Render the horizontal circular avatar ring story carousel at the top of the main home feed. */
export function renderHomeStoryCarousel(groups, {
  me = null,
  esc = value => String(value ?? ""),
  avatarMarkup = () => "",
  plusIcon = DEFAULT_PLUS_ICON,
  isOnline = null,
} = {}) {
  const safeGroups = Array.isArray(groups) ? groups : [];
  const ownGroup = safeGroups.find(group => group.isMine) || null;
  const friendGroups = safeGroups.filter(group => !group.isMine);
  const mePerson = ownGroup?.person || me;

  const ownStoryId = ownGroup?.items?.[0]?.id || "";
  const hasOwnStory = Boolean(ownGroup && ownGroup.items.length);
  const ownRingClass = hasOwnStory ? "has-ring" : "is-add-only";
  const ownAvatarAction = hasOwnStory
    ? `data-home-story-carousel-open="${esc(ownGroup.authorId)}" data-home-story-item="${esc(ownStoryId)}" aria-label="View your story"`
    : `data-home-story-create aria-label="Add to your story"`;

  const ownCount = ownGroup?.items?.length || 0;
  const yourStoryTile = mePerson ? `<div class="home-story-carousel-item is-self" role="listitem">
    <div class="home-story-carousel-avatar-wrap">
      <button type="button" class="home-story-carousel-trigger ${ownRingClass}${ownCount > 1 ? " is-stacked" : ""}" ${ownAvatarAction}>
        <span class="home-story-carousel-ring">
          <span class="home-story-carousel-photo">${avatarMarkup(mePerson)}</span>
        </span>
      </button>
      <button type="button" class="home-story-carousel-plus" data-home-story-create aria-label="Create new story" title="Create new story">
        ${plusIcon}
      </button>
    </div>
    <span class="home-story-carousel-name">Your story</span>
  </div>` : "";

  const mapTile = `<div class="home-story-carousel-item is-map-tile" role="listitem">
    <div class="home-story-carousel-avatar-wrap">
      <button type="button" class="home-story-carousel-trigger is-map-trigger" data-stories-map aria-label="Open Places Map" title="Places Map">
        <span class="home-story-map-orb" aria-hidden="true">
          <span class="home-story-map-cards"><i></i><b></b></span>
        </span>
      </button>
    </div>
    <span class="home-story-carousel-name">Map</span>
  </div>`;

  const friendTiles = friendGroups.map(group => {
    const newest = group.items[0];
    const count = group.items.length;
    const isCf = Boolean(group.isCloseFriends);
    let activeNow = false;
    try { activeNow = typeof isOnline === "function" && isOnline(group) === true; } catch {}
    const displayName = String(group.person?.name || group.name || group.person?.username || "Member").trim().split(/\s+/)[0] || "Member";
    const ariaLabel = `${group.name}${activeNow ? ", active now" : ""}, ${count} ${count === 1 ? "story" : "stories"}. Open story`;
    return `<div class="home-story-carousel-item" role="listitem">
      <div class="home-story-carousel-avatar-wrap">
        <button type="button" class="home-story-carousel-trigger has-ring${isCf ? " is-close-friends" : ""}${group.freshCount ? " is-fresh" : ""}${count > 1 ? " is-stacked" : ""}" data-home-story-carousel-open="${esc(group.authorId)}" data-home-story-item="${esc(newest?.id || "")}" aria-label="${esc(ariaLabel)}">
          <span class="home-story-carousel-ring">
            <span class="home-story-carousel-photo">${avatarMarkup(group.person)}</span>
          </span>
        </button>
        ${activeNow ? `<span class="home-story-carousel-status" aria-hidden="true" title="Active now"></span>` : ""}
      </div>
      <span class="home-story-carousel-name">${esc(displayName)}</span>
    </div>`;
  }).join("");

  if (!yourStoryTile && !friendTiles) return "";

  return `<section class="home-story-carousel" aria-label="Stories">
    <div class="home-story-carousel-track" role="list">
      ${yourStoryTile}
      ${mapTile}
      ${friendTiles}
    </div>
  </section>`;
}

