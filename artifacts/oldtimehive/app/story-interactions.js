// Story interactions: private DM replies, public floating comment pop-ups + full draggable comments sheet,
// double-tap / dock heart reactions, and iOS-inspired floating Story action sheet.
import { icon } from "./icons.js";
import { bindMentionAutocomplete, renderMentionText } from "./mention-autocomplete.js";
import { getPostFacepops, renderFacepopStrip, openFacepopCapture, openFacepopViewer } from "./facepop.js";

export const MAX_BURSTS = 8, BURST_MS = 1000, MAX_COMMENT = 300, REPLY_FADE_MS = 6500, REPLY_FADE_STAGGER_MS = 850;
export function storyReplyFadeDelay(index = 0) {
  return REPLY_FADE_MS + Math.max(0, Math.floor(Number(index) || 0)) * REPLY_FADE_STAGGER_MS;
}
const IGNORE = "button,input,textarea,select,a,label,.row,.story-sheet,.story-live-chat,.story-insights,.story-bar,.story-facepop-tray,.story-comment-popup,.story-comments-sheet,.story-action-backdrop,.story-activity-backdrop,.story-activity-sheet,.ss-hitboxes,.ss-hit,.ss-dialog,[data-ce-source],.creative-attribution,[contenteditable=true]";
export const isIgnoredTap = target => !target?.closest || !!target.closest(IGNORE);

const TIKTOK_BURST_THEMES = [
  "story-burst-cyan",
  "story-burst-rose",
  "story-burst-violet",
  "story-burst-gold",
  "story-burst-mint",
];
const TIKTOK_BURST_GLYPHS = ["♥", "👍", "✨", "🔥", "♥"];

export function createBurst({ host, create, max = MAX_BURSTS, ttl = BURST_MS, reduced = false, setTimer = setTimeout, clearTimer = clearTimeout, random = Math.random }) {
  const live = new Map();
  let seq = 0;
  const drop = node => { clearTimer(live.get(node)); live.delete(node); node.remove(); };
  return {
    spawn(x, y, glyph = "\u2665") {
      if (reduced) return null;
      while (live.size >= max) drop(live.keys().next().value);
      const idx = seq++;
      const node = create();
      const theme = TIKTOK_BURST_THEMES[idx % TIKTOK_BURST_THEMES.length];
      node.className = `story-burst ${theme}`;
      node.setAttribute("aria-hidden", "true");
      node.style.left = `${Math.round(x)}px`;
      node.style.top = `${Math.round(y)}px`;
      const drift = Math.round((random() - 0.5) * 92);
      const sway = Math.round((random() - 0.5) * 44);
      const tilt = Math.round((random() - 0.5) * 28);
      node.style.setProperty("--drift", `${drift}px`);
      node.style.setProperty("--sway", `${sway}px`);
      node.style.setProperty("--tilt", `${tilt}deg`);
      if (typeof node.appendChild === "function" && "innerHTML" in node) {
        const displayGlyph = glyph && glyph !== "\u2665" && glyph !== "❤️"
          ? glyph
          : TIKTOK_BURST_GLYPHS[idx % TIKTOK_BURST_GLYPHS.length];
        node.innerHTML = `<span class="story-burst-orb"><span class="story-burst-glyph">${displayGlyph}</span></span><i class="story-burst-dot d1"></i><i class="story-burst-dot d2"></i><i class="story-burst-dot d3"></i><i class="story-burst-dot d4"></i><i class="story-burst-dot d5"></i>`;
      } else {
        node.textContent = glyph;
      }
      host.append(node);
      live.set(node, setTimer(() => drop(node), ttl));
      return node;
    },
    count: () => live.size,
    dispose() { for (const node of [...live.keys()]) drop(node); },
  };
}

export function validateStoryComment(text) {
  const body = String(text ?? "").trim();
  if (!body) throw new Error("Write a reply first.");
  if (body.length > MAX_COMMENT) throw new Error(`Replies can be up to ${MAX_COMMENT} characters.`);
  return body;
}

export function insertAtCursor(value, start, end, glyph, max = MAX_COMMENT) {
  const s = Math.max(0, Math.min(start ?? value.length, value.length)), e = Math.max(s, Math.min(end ?? s, value.length));
  const next = value.slice(0, s) + glyph + value.slice(e);
  return next.length > max ? { value, cursor: s } : { value: next, cursor: s + glyph.length };
}

export function createPause({ onPause, onResume }) {
  let holds = 0;
  return { hold() { if (holds++ === 0) onPause(); }, release() { if (holds > 0 && --holds === 0) onResume(); }, active: () => holds > 0, reset() { holds = 0; } };
}

export function createVisibilityPolling({
  document: doc,
  poll,
  shouldPoll = () => true,
  delay = 5000,
  setIntervalFn = setInterval,
  clearIntervalFn = clearInterval,
}) {
  let timer = null, disposed = false;
  const stop = () => {
    if (timer !== null) {
      clearIntervalFn(timer);
      timer = null;
    }
  };
  const start = () => {
    if (disposed || doc.hidden || !shouldPoll() || timer !== null) return;
    void poll();
    timer = setIntervalFn(() => {
      if (!disposed && !doc.hidden && shouldPoll()) void poll();
    }, delay);
  };
  const onVisibilityChange = () => {
    if (doc.hidden) stop();
    else start();
  };
  doc.addEventListener("visibilitychange", onVisibilityChange);
  start();
  return {
    start,
    stop,
    dispose() {
      disposed = true;
      stop();
      doc.removeEventListener("visibilitychange", onVisibilityChange);
    },
    isActive: () => timer !== null,
  };
}

export const STORY_HOLD_DELAY_MS = 180;
export function createPressPause({ hold, release, delay = STORY_HOLD_DELAY_MS, movement = 12, setTimer = setTimeout, clearTimer = clearTimeout }) {
  let pointer = null, timer = null, held = false, suppressClick = false;
  const finish = (suppress = false) => {
    if (timer !== null) clearTimer(timer);
    timer = null;
    if (held) release();
    if (held && suppress) suppressClick = true;
    held = false;
    pointer = null;
  };
  return {
    start(event) {
      if (pointer || (event.button !== undefined && event.button !== 0)) return;
      pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
      timer = setTimer(() => {
        timer = null;
        if (!pointer) return;
        held = true;
        hold();
      }, delay);
    },
    move(event) {
      if (!pointer || (pointer.id !== undefined && event.pointerId !== pointer.id)) return;
      if (Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) > movement) finish(true);
    },
    end(event) {
      if (!pointer || (pointer.id !== undefined && event.pointerId !== pointer.id)) return;
      finish(true);
    },
    cancel(event) {
      if (pointer && (pointer.id === undefined || event?.pointerId === undefined || event.pointerId === pointer.id)) finish(false);
    },
    consumeClick() {
      if (!suppressClick) return false;
      suppressClick = false;
      return true;
    },
    dispose() { finish(false); suppressClick = false; },
  };
}

export const STORY_DOUBLE_TAP_MS = 320;

export function createStoryTapRecognizer({
  onSingle = () => {},
  onDouble = () => {},
  setTimer = setTimeout,
  clearTimer = clearTimeout,
  delay = STORY_DOUBLE_TAP_MS,
  radius = 48,
} = {}) {
  let pending = null;
  const emitPending = () => {
    if (!pending) return;
    const current = pending;
    pending = null;
    clearTimer(current.timer);
    onSingle(current.point);
  };
  return {
    tap(point, at = Date.now()) {
      const next = [Number(point?.[0]) || 0, Number(point?.[1]) || 0];
      if (pending) {
        const elapsed = at - pending.at;
        const distance = Math.hypot(next[0] - pending.point[0], next[1] - pending.point[1]);
        if (elapsed >= 0 && elapsed <= delay && distance <= radius) {
          clearTimer(pending.timer);
          pending = null;
          onDouble(next);
          return "double";
        }
        emitPending();
      }
      const current = { point: next, at, timer: null };
      current.timer = setTimer(() => {
        if (pending !== current) return;
        pending = null;
        onSingle(current.point);
      }, delay);
      pending = current;
      return "pending";
    },
    dispose() {
      if (pending) clearTimer(pending.timer);
      pending = null;
    },
  };
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[ch]));
}

function relativeTimeLabel(timestamp) {
  const ms = Number(timestamp) || 0;
  if (!ms) return "now";
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 60) return diffSec < 5 ? "now" : `${diffSec}s`;
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h`;
  return `${Math.floor(diffSec / 86400)}d`;
}

function commentAvatarHtml(item, api) {
  const user = api.user(item.author) || {};
  const src = item.avatar || user.avatar || "";
  const label = String(item.displayName || item.username || user.name || user.username || "M").trim();
  const initial = escapeHtml((label[0] || "M").toUpperCase());
  if (src) {
    return `<span class="story-comment-avatar"><img src="${escapeHtml(src)}" alt="" onerror="this.hidden=true" /><span>${initial}</span></span>`;
  }
  return `<span class="story-comment-avatar" aria-hidden="true"><span>${initial}</span></span>`;
}

const STORY_QUICK_EMOJIS = ["❤️", "🙌", "🔥", "👏", "😢", "😍", "😮", "😂"];

export function mountStoryInteractions({
  view,
  story,
  api,
  author = {},
  storyPreview = {},
  toast = () => {},
  pause,
  resume,
  onSave,
  onDelete,
  onShare,
  onDirectReply,
  onCopyLink,
  onBlock,
  onReport,
  onOpenProfile,
  onNavigate = () => {},
  viewerAvatarMarkup = "",
  win = window,
}) {
  const ownerId = api.me()?.id;
  const isStoryAuthor = String(story.author?.id || story.author || "") === String(ownerId || "");
  const isOwner = Boolean(isStoryAuthor);
  const doc = view.ownerDocument;
  const reduced = !!win.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const creatorHandle = String(author.username || api.user(story.author)?.username || author.name || "creator").replace(/^@/, "");
  const previewState = {
    url: String(storyPreview?.url || ""),
    kind: String(storyPreview?.kind || story.kind || ""),
    bg: String(storyPreview?.bg || "#1c1f26"),
    text: String(storyPreview?.text || story.text || story.caption || ""),
  };

  const layer = doc.createElement("div");
  layer.className = "story-burst-layer";
  view.append(layer);
  const burst = createBurst({ host: layer, create: () => doc.createElement("span"), reduced });
  const pauser = createPause({ onPause: pause, onResume: resume });

  // 1. Header More button (•••) — shown on Viewer side only; Owner More lives in the bottom dock
  const headerActions = view.querySelector(".story-header-actions");
  if (!headerActions) throw new Error("Story header controls could not be initialized.");
  const ownerControls = doc.createElement("div");
  ownerControls.className = "story-owner-controls";
  if (!isOwner) {
    ownerControls.innerHTML = `<button type="button" class="story-more-open" aria-label="Story options" aria-haspopup="dialog" aria-expanded="false">${icon("moreHorizontal")}</button>`;
  }
  headerActions.append(ownerControls);
  const headerMoreButton = ownerControls.querySelector(".story-more-open");

  // 2. Floating Bottom-Left Public Comment Pill (avatar + crisp white speech bubble)
  const commentPopup = doc.createElement("button");
  commentPopup.type = "button";
  commentPopup.className = "story-comment-popup";
  commentPopup.setAttribute("aria-label", "See all story comments");
  commentPopup.hidden = true;
  view.append(commentPopup);

  // 2b. Floating Story Facepops Tray (circular selfie reactions right on the story)
  const facepopKey = `story:${story.id}`;
  const facepopTray = doc.createElement("div");
  facepopTray.className = "story-facepop-tray";
  facepopTray.setAttribute("role", "list");
  facepopTray.setAttribute("aria-label", "Story Facepops");
  facepopTray.hidden = true;
  view.append(facepopTray);

  // 3. Bottom Dock — Owner Side (Insights, Facepop, Comments, Share, More) vs Viewer Side (Send message... + Heart, Facepop, Comment, Share)
  const bar = doc.createElement("div");
  bar.className = `story-bar${isOwner ? " is-owner-bar" : " is-viewer-bar"}`;
  const isLiked = story.viewerReaction === "❤️";
  bar.innerHTML = isOwner ? `
    <div class="story-dock-actions is-owner-dock">
      <button type="button" class="story-dock-btn story-owner-dock-item story-owner-activity-pill" aria-label="View story insights and viewers" title="Insights">
        <span class="story-owner-dock-ic">${icon("viewBars")}</span>
        <span class="story-owner-dock-label">Insights</span>
      </button>
      <button type="button" class="story-dock-btn story-owner-dock-item story-facepop-btn" aria-label="Add or view Story Facepops" title="Facepop">
        <span class="story-owner-dock-ic">${icon("smile")}<span class="story-facepop-badge" hidden>0</span></span>
        <span class="story-owner-dock-label">Facepop</span>
      </button>
      <button type="button" class="story-dock-btn story-owner-dock-item story-comments-open" aria-label="Open story comments" title="Comments">
        <span class="story-owner-dock-ic">${icon("mediaComment")}<span class="story-comments-badge" hidden>0</span></span>
        <span class="story-owner-dock-label">Comments</span>
      </button>
      ${typeof onShare === "function" ? `
        <button type="button" class="story-dock-btn story-owner-dock-item story-quick-share" aria-label="Share story" title="Share">
          <span class="story-owner-dock-ic">${icon("share")}</span>
          <span class="story-owner-dock-label">Share</span>
        </button>
      ` : ""}
      <button type="button" class="story-dock-btn story-owner-dock-item story-owner-more-btn" aria-label="More story options" aria-haspopup="dialog" aria-expanded="false" title="More">
        <span class="story-owner-dock-ic">${icon("moreHorizontal")}</span>
        <span class="story-owner-dock-label">More</span>
      </button>
    </div>
  ` : `
    <form class="story-compose" aria-label="Send message to @${escapeHtml(creatorHandle)}">
      <input class="story-reply-input" type="text" maxlength="${MAX_COMMENT}" placeholder="Send message..." aria-label="Send message to @${escapeHtml(creatorHandle)}" autocomplete="off" />
      <button type="submit" class="story-send" aria-label="Send private reply" title="Send private reply" hidden>${icon("sendUp")}</button>
    </form>
    <div class="story-dock-actions is-viewer-dock">
      <button type="button" class="story-dock-btn story-react-btn${isLiked ? " is-liked" : ""}" aria-pressed="${isLiked ? "true" : "false"}" aria-label="${isLiked ? "Remove heart reaction" : "Like story"}" title="Like">
        ${icon("mediaHeart", isLiked)}
      </button>
      <button type="button" class="story-dock-btn story-facepop-btn" aria-label="React with a Facepop" title="Facepop">
        ${icon("smile")}
        <span class="story-facepop-badge" hidden>0</span>
      </button>
      <button type="button" class="story-dock-btn story-comments-open" aria-label="Open public story comments" title="Comments">
        ${icon("mediaComment")}
        <span class="story-comments-badge" hidden>0</span>
      </button>
      ${typeof onShare === "function" ? `
        <button type="button" class="story-dock-btn story-quick-share" aria-label="Share story" title="Share">
          ${icon("share")}
        </button>
      ` : ""}
    </div>
  `;
  view.append(bar);

  // 4. Full Public Story Comments Translucent Frosted Sheet
  const commentsSheet = doc.createElement("div");
  commentsSheet.className = "story-comments-sheet";
  commentsSheet.hidden = true;
  commentsSheet.innerHTML = `
    <section class="panel comment-panel story-comments-panel" role="dialog" aria-modal="true" aria-label="Story comments">
      <div class="grab" data-sheet-handle aria-hidden="true"></div>
      <div class="story-comments-header">
        <span class="story-comments-header-spacer" aria-hidden="true"></span>
        <div class="story-comments-title-wrap">
          <h2>Comments</h2>
          <span class="story-comments-count">0</span>
        </div>
        <button type="button" class="story-comments-close" aria-label="Close story comments">${icon("close")}</button>
      </div>
      <div class="story-comments-facepop-slot" data-story-comments-facepops></div>
      <div class="story-comments-list" role="log" aria-live="polite" aria-label="Public story comments"></div>
      <div class="story-comments-quick-row" role="group" aria-label="Quick emoji comments">
        ${STORY_QUICK_EMOJIS.map(em => `<button type="button" data-story-quick-emoji="${em}" aria-label="Add ${em}">${em}</button>`).join("")}
      </div>
      <form class="story-comments-composer" aria-label="Add a public story comment">
        ${viewerAvatarMarkup ? `<span class="story-comments-composer-av">${viewerAvatarMarkup}</span>` : ""}
        <div class="story-comments-pill">
          <input class="story-comments-input" type="text" maxlength="${MAX_COMMENT}" placeholder="Add a comment or @mention friends..." aria-label="Add a public comment" autocomplete="off" />
          <button type="submit" class="story-comments-submit" aria-label="Post public comment" hidden>${icon("sendUp")}</button>
        </div>
      </form>
      <div class="story-comments-disabled" hidden role="status">Comments are turned off for this story.</div>
    </section>
  `;
  view.append(commentsSheet);

  // 5. Dedicated Story Owner Activity Sheet with Floating Story Card on Top (matches Share sheet floating card behavior)
  let activityBackdrop = null;
  let activitySheet = null;
  let activityCardMedia = null;
  let activityCardCount = null;
  let activityHeaderCount = null;
  let activityCommentsList = null;
  let activityCommentsSeeAll = null;
  let activityViewersList = null;
  let activityViewersHeading = null;

  if (isOwner) {
    activityBackdrop = doc.createElement("div");
    activityBackdrop.className = "story-activity-backdrop";
    activityBackdrop.hidden = true;
    activitySheet = doc.createElement("section");
    activitySheet.className = "story-activity-sheet";
    activitySheet.setAttribute("role", "dialog");
    activitySheet.setAttribute("aria-modal", "true");
    activitySheet.setAttribute("aria-label", "Story insights");
    activitySheet.innerHTML = `
      <div class="story-activity-floating-wrap">
        <button type="button" class="story-activity-floating-card" aria-label="Return to story">
          <span class="story-activity-floating-media" data-activity-preview></span>
          <span class="story-activity-floating-badge">
            ${icon("users")}
            <b data-activity-card-count>0</b>
          </span>
        </button>
      </div>
      <div class="story-activity-topbar">
        <div class="story-activity-metric-tab is-active">
          ${icon("users")}
          <span data-activity-header-count>0</span>
        </div>
        <div class="story-activity-topbar-actions">
          <button type="button" class="story-activity-icon-btn story-activity-delete" aria-label="Delete story" title="Delete story">${icon("trash")}</button>
          <button type="button" class="story-activity-icon-btn story-activity-close" aria-label="Close activity" title="Close">${icon("close")}</button>
        </div>
      </div>
      <div class="story-activity-body">
        <section class="story-activity-section story-activity-comments-sec">
          <div class="story-activity-sec-head">
            <h3>Comments</h3>
            <button type="button" class="story-activity-see-all" data-activity-see-all>
              <span>See all</span>
              ${icon("chevronRight")}
            </button>
          </div>
          <div class="story-activity-comments-list" data-activity-comments-list></div>
        </section>
        <section class="story-activity-section story-activity-viewers-sec">
          <div class="story-activity-sec-head">
            <h3 data-activity-viewers-heading>Who viewed this story</h3>
          </div>
          <ul class="story-activity-viewers-list" data-activity-viewers-list></ul>
        </section>
      </div>
    `;
    activityBackdrop.append(activitySheet);
    view.append(activityBackdrop);

    activityCardMedia = activitySheet.querySelector("[data-activity-preview]");
    activityCardCount = activitySheet.querySelector("[data-activity-card-count]");
    activityHeaderCount = activitySheet.querySelector("[data-activity-header-count]");
    activityCommentsList = activitySheet.querySelector("[data-activity-comments-list]");
    activityCommentsSeeAll = activitySheet.querySelector("[data-activity-see-all]");
    activityViewersList = activitySheet.querySelector("[data-activity-viewers-list]");
    activityViewersHeading = activitySheet.querySelector("[data-activity-viewers-heading]");
  }

  // 6. Clean iOS Stacked White More Sheet + Separate Cancel Button (ONLY real supported actions)
  const actionBackdrop = doc.createElement("div");
  actionBackdrop.className = "story-action-backdrop";
  actionBackdrop.hidden = true;
  const moreMenu = doc.createElement("div");
  moreMenu.className = "story-more-menu story-sheet";
  moreMenu.setAttribute("role", "dialog");
  moreMenu.setAttribute("aria-modal", "true");
  moreMenu.setAttribute("aria-label", "Story options");
  moreMenu.hidden = true;
  moreMenu.innerHTML = `
    <div class="story-ios-card">
      ${isOwner ? `
        <button type="button" class="story-ios-row story-delete is-destructive">Delete story</button>
        <button type="button" class="story-ios-row story-save">${story.savedToProfile ? "Remove from profile" : "Save to profile"}</button>
        <button type="button" class="story-ios-row story-toggle-comments">${story.commentsEnabled === false ? "Turn on commenting" : "Turn off commenting"}</button>
        <button type="button" class="story-ios-row story-copy-link">Copy link</button>
        ${typeof onShare === "function" ? `<button type="button" class="story-ios-row story-share">Share story</button>` : ""}
      ` : `
        <button type="button" class="story-ios-row story-report is-destructive">Report story</button>
        <button type="button" class="story-ios-row story-block is-destructive">Block @${escapeHtml(creatorHandle)}</button>
        <button type="button" class="story-ios-row story-favorite">${story.favorited ? "Remove from Favorites" : "Add to Favorites"}</button>
        <button type="button" class="story-ios-row story-copy-link">Copy link</button>
        ${typeof onShare === "function" ? `<button type="button" class="story-ios-row story-share">Share story</button>` : ""}
      `}
    </div>
    <button type="button" class="story-ios-done story-panel-close">Cancel</button>
  `;
  actionBackdrop.append(moreMenu);
  view.append(actionBackdrop);

  // References
  const compose = bar.querySelector(".story-compose");
  const field = bar.querySelector(".story-reply-input");
  const sendButton = bar.querySelector(".story-send");
  const commentsOpenBtn = bar.querySelector(".story-comments-open");
  const commentsBadge = bar.querySelector(".story-comments-badge");
  const reactBtn = bar.querySelector(".story-react-btn");
  const quickShareBtn = bar.querySelector(".story-quick-share");
  const ownerActivityPill = bar.querySelector(".story-owner-activity-pill");
  const ownerActivityThumb = bar.querySelector("[data-activity-dock-thumb]");
  const ownerMoreBtn = bar.querySelector(".story-owner-more-btn");
  const activeMoreButton = ownerMoreBtn || headerMoreButton;

  const commentsPanel = commentsSheet.querySelector(".story-comments-panel");
  const commentsCloseBtn = commentsSheet.querySelector(".story-comments-close");
  const commentsCountEl = commentsSheet.querySelector(".story-comments-count");
  const commentsList = commentsSheet.querySelector(".story-comments-list");
  const commentsComposer = commentsSheet.querySelector(".story-comments-composer");
  const commentsInput = commentsSheet.querySelector(".story-comments-input");
  const commentsSubmit = commentsSheet.querySelector(".story-comments-submit");
  const commentsDisabledEl = commentsSheet.querySelector(".story-comments-disabled");
  const commentsQuickRow = commentsSheet.querySelector(".story-comments-quick-row");

  const mentionCleanups = [];
  if (field) mentionCleanups.push(bindMentionAutocomplete(field, { api }));
  if (commentsInput) mentionCleanups.push(bindMentionAutocomplete(commentsInput, { api }));

  let disposed = false;
  let replyHold = false;
  let commentsHold = false;
  let commentsOpen = false;
  let menuHold = false;
  let activityHold = false;
  let activityOpen = false;
  let menuCloseTimer = null;
  let activityCloseTimer = null;
  let commentsCloseTimer = null;
  let reactionPending = false;
  let submittingDirectReply = false;
  let submittingPublicComment = false;
  let repliesRequestPending = false;
  let popupIndex = 0;
  let popupCycleTimer = null;
  let latestActivityData = null;
  let lastSeenReactionCount = Number(story.reactionCount) || 0;
  let ownerActivityPoll = null;
  const burstTimers = new Set();

  const scheduleBurstTimer = (fn, delay) => {
    const id = win.setTimeout(() => {
      burstTimers.delete(id);
      if (!disposed) fn();
    }, delay);
    burstTimers.add(id);
    return id;
  };

  const spawnAmbientReactions = (reactions = []) => {
    if (reduced || disposed) return;
    const list = reactions.filter(Boolean).slice(0, 3);
    if (!list.length) return;
    const rect = view.getBoundingClientRect();
    const baseX = Math.max(44, (rect.width || 360) - 26);
    const baseY = Math.max(120, (rect.height || 640) - 116);
    list.forEach((glyph, idx) => {
      scheduleBurstTimer(() => {
        const node = burst.spawn(baseX - (idx % 2) * 8, baseY, glyph);
        node?.classList?.add("is-ambient");
      }, idx * 420);
    });
  };

  const renderActivityPreviewCard = () => {
    if (!activityCardMedia) return;
    activityCardMedia.style.background = previewState.bg || "#1c1f26";
    if (previewState.url) {
      const isVideo = previewState.url.startsWith("data:video") || previewState.kind === "video";
      activityCardMedia.innerHTML = isVideo
        ? `<video src="${escapeHtml(previewState.url)}" muted playsinline preload="metadata"></video>`
        : `<img src="${escapeHtml(previewState.url)}" alt="" />`;
    } else if (previewState.text) {
      activityCardMedia.innerHTML = `<span class="story-activity-preview-text">${escapeHtml(previewState.text.slice(0, 72))}</span>`;
    } else {
      activityCardMedia.innerHTML = `<span class="story-activity-preview-text">Your story</span>`;
    }
  };
  renderActivityPreviewCard();

  const updateOwnerActivityDockThumb = activity => {
    if (!ownerActivityThumb) return;
    const firstViewer = Array.isArray(activity?.viewers) ? activity.viewers[0] : null;
    if (!firstViewer) {
      ownerActivityThumb.classList.remove("has-avatar");
      ownerActivityThumb.innerHTML = icon("users");
      return;
    }
    const user = api.user(firstViewer.id) || {};
    const avatarSrc = firstViewer.avatar || user.avatar || "";
    const initial = escapeHtml((firstViewer.displayName || firstViewer.username || "V")[0].toUpperCase());
    ownerActivityThumb.classList.add("has-avatar");
    ownerActivityThumb.innerHTML = avatarSrc
      ? `<img src="${escapeHtml(avatarSrc)}" alt="" onerror="this.hidden=true" /><span>${initial}</span>`
      : `<span>${initial}</span>`;
  };

  // --- Private DM Reply Composer (Viewer Side) ---
  const syncDirectComposer = () => {
    if (!field || !sendButton || !compose) return;
    const hasText = !!field.value.trim();
    sendButton.hidden = !hasText;
    sendButton.disabled = !hasText || submittingDirectReply || field.disabled;
    compose.classList.toggle("has-draft", hasText);
  };
  if (field && compose) {
    field.oninput = syncDirectComposer;
    field.addEventListener("keydown", event => {
      if (event.key === "Enter" && !event.isComposing && !event.defaultPrevented) {
        event.preventDefault();
        if (!field.disabled) compose.requestSubmit();
      }
    });
    field.onfocus = () => {
      compose.classList.add("is-focused");
      if (!replyHold) { replyHold = true; pauser.hold(); }
    };
    field.onblur = () => {
      compose.classList.remove("is-focused");
      if (replyHold) { replyHold = false; pauser.release(); }
    };
    compose.onsubmit = async event => {
      event.preventDefault();
      if (isStoryAuthor || submittingDirectReply) return;
      try {
        const body = validateStoryComment(field.value);
        submittingDirectReply = true;
        field.disabled = true;
        syncDirectComposer();
        compose.setAttribute("aria-busy", "true");
        if (typeof onDirectReply === "function") {
          await onDirectReply(body);
        }
        field.value = "";
        syncDirectComposer();
        field.blur();
        toast(`Private reply sent to @${creatorHandle}`);
      } catch (error) {
        toast(error.message || "Reply could not be sent.");
      } finally {
        submittingDirectReply = false;
        field.disabled = false;
        syncDirectComposer();
        compose.removeAttribute("aria-busy");
      }
    };
    syncDirectComposer();
  }

  // --- Public Story Comments (Floating White Pill + Translucent Comments Sheet + Activity Comments Preview) ---
  const getPublicComments = () => (Array.isArray(story.comments) ? story.comments : []).filter(item => item?.id);

  const deleteStoryComment = async (item, triggerBtn) => {
    if (triggerBtn) triggerBtn.disabled = true;
    try {
      if (story.cloud && item.cloud !== false) {
        await api.deleteCloudStoryComment(story.id, item.id);
      }
      story.comments = getPublicComments().filter(c => c.id !== item.id);
      renderComments();
      toast("Comment deleted");
    } catch (error) {
      if (triggerBtn) triggerBtn.disabled = false;
      toast(error.message || "Comment could not be deleted.");
    }
  };

  const syncCommentComposer = () => {
    const enabled = story.commentsEnabled !== false;
    const canComment = enabled && (!story.cloud || !isStoryAuthor);
    commentsComposer.hidden = !canComment;
    commentsQuickRow.hidden = !canComment;
    commentsDisabledEl.hidden = enabled;
    const hasText = !!commentsInput.value.trim();
    commentsSubmit.hidden = !hasText;
    commentsSubmit.disabled = !hasText || submittingPublicComment || commentsInput.disabled;
  };

  commentsInput.addEventListener("input", syncCommentComposer);
  commentsQuickRow.querySelectorAll("[data-story-quick-emoji]").forEach(btn => {
    btn.onclick = () => {
      const em = btn.dataset.storyQuickEmoji;
      const focused = doc.activeElement === commentsInput;
      const start = focused && typeof commentsInput.selectionStart === "number" ? commentsInput.selectionStart : commentsInput.value.length;
      const end = focused && typeof commentsInput.selectionEnd === "number" ? commentsInput.selectionEnd : start;
      const { value, cursor } = insertAtCursor(commentsInput.value, start, end, em, MAX_COMMENT);
      commentsInput.value = value;
      syncCommentComposer();
      commentsInput.focus();
      commentsInput.setSelectionRange?.(cursor, cursor);
    };
  });

  const renderFloatingPopup = comments => {
    const enabled = story.commentsEnabled !== false;
    if (!enabled || !comments.length || commentsOpen || menuHold || activityOpen) {
      commentPopup.hidden = true;
      return;
    }
    const safeIdx = popupIndex % comments.length;
    const active = comments[comments.length - 1 - safeIdx] || comments[comments.length - 1];
    commentPopup.innerHTML = `
      ${commentAvatarHtml(active, api)}
      <span class="story-comment-popup-pill">${escapeHtml(active.text || "")}</span>
    `;
    commentPopup.hidden = false;
  };

  const renderActivityComments = comments => {
    if (!activityCommentsList) return;
    const enabled = story.commentsEnabled !== false;
    if (activityCommentsSeeAll) {
      activityCommentsSeeAll.hidden = !enabled;
    }
    activityCommentsList.innerHTML = "";
    if (!enabled) {
      activityCommentsList.innerHTML = `<p class="story-activity-empty">Commenting is turned off for this story.</p>`;
      return;
    }
    if (!comments.length) {
      activityCommentsList.innerHTML = `<p class="story-activity-empty">No comments yet.</p>`;
      return;
    }
    const recent = [...comments].reverse().slice(0, 3);
    for (const item of recent) {
      const row = doc.createElement("div");
      row.className = "story-activity-comment-row";
      const user = api.user(item.author) || {};
      const handle = item.username || user.username || "member";
      const timeStr = relativeTimeLabel(item.created);
      row.innerHTML = `
        <button type="button" class="story-activity-person-trigger" data-open-user="${escapeHtml(item.author || "")}">
          ${commentAvatarHtml(item, api)}
        </button>
        <div class="story-activity-comment-main">
          <div class="story-activity-comment-meta">
            <b>${escapeHtml(handle)}</b>
            <small>${escapeHtml(timeStr)}</small>
          </div>
          <p class="story-activity-comment-text">${renderMentionText(item.text || "")}</p>
        </div>
        <button type="button" class="story-activity-comment-del" aria-label="Delete comment" title="Delete comment">${icon("trash")}</button>
      `;
      row.querySelector("[data-open-user]")?.addEventListener("click", () => {
        if (item.author && typeof onOpenProfile === "function") {
          closeActivitySheet();
          onOpenProfile(item.author);
        }
      });
      const delBtn = row.querySelector(".story-activity-comment-del");
      delBtn?.addEventListener("click", () => void deleteStoryComment(item, delBtn));
      activityCommentsList.append(row);
    }
  };

  const renderComments = () => {
    const comments = getPublicComments();
    const count = comments.length;
    const enabled = story.commentsEnabled !== false;

    if (commentsBadge) {
      commentsBadge.textContent = count > 99 ? "99+" : String(count);
      commentsBadge.hidden = count === 0;
    }
    if (commentsCountEl) commentsCountEl.textContent = String(count);

    renderFloatingPopup(comments);
    renderActivityComments(comments);
    syncCommentComposer();

    commentsList.innerHTML = "";
    if (!enabled) {
      commentsList.innerHTML = `<div class="story-comments-empty">Comments are turned off for this story.</div>`;
      return;
    }
    if (!count) {
      commentsList.innerHTML = `<div class="story-comments-empty">No comments yet.${!isStoryAuthor ? " Add the first comment below." : ""}</div>`;
      return;
    }

    for (const item of comments) {
      const row = doc.createElement("article");
      row.className = "story-comment-row";
      row.dataset.commentId = String(item.id);
      const user = api.user(item.author) || {};
      const handle = item.username || user.username || "member";
      const timeStr = relativeTimeLabel(item.created);
      row.innerHTML = `
        ${commentAvatarHtml(item, api)}
        <div class="story-comment-main">
          <div class="story-comment-meta">
            <b>${escapeHtml(handle)}</b>
            <small>${escapeHtml(timeStr)}</small>
          </div>
          <p class="story-comment-body">${renderMentionText(item.text || "")}</p>
        </div>
      `;
      if (String(item.author) === String(ownerId) || isOwner) {
        const delBtn = doc.createElement("button");
        delBtn.type = "button";
        delBtn.className = "story-comment-row-delete";
        delBtn.setAttribute("aria-label", "Delete comment");
        delBtn.title = "Delete comment";
        delBtn.innerHTML = icon("trash");
        delBtn.onclick = () => void deleteStoryComment(item, delBtn);
        row.append(delBtn);
      }
      commentsList.append(row);
    }
  };

  const openCommentsSheet = () => {
    if (menuHold) closeMenu();
    if (activityOpen) closeActivitySheet();
    if (commentsCloseTimer) { win.clearTimeout(commentsCloseTimer); commentsCloseTimer = null; }
    commentsOpen = true;
    commentsSheet.hidden = false;
    commentsPanel.classList.remove("is-expanded");
    if (!commentsHold) { commentsHold = true; pauser.hold(); }
    if (doc.activeElement === field) field.blur();
    renderComments();
    win.requestAnimationFrame(() => {
      if (commentsOpen && !disposed) commentsSheet.classList.add("is-open");
    });
  };

  const closeCommentsSheet = () => {
    if (!commentsOpen) return;
    commentsOpen = false;
    commentsSheet.classList.remove("is-open");
    commentsPanel.classList.remove("is-expanded");
    if (commentsHold) { commentsHold = false; pauser.release(); }
    if (commentsCloseTimer) win.clearTimeout(commentsCloseTimer);
    commentsCloseTimer = win.setTimeout(() => {
      commentsSheet.hidden = true;
      commentsCloseTimer = null;
      renderFloatingPopup(getPublicComments());
    }, reduced ? 0 : 220);
  };

  commentsOpenBtn?.addEventListener("click", openCommentsSheet);
  commentPopup.addEventListener("click", openCommentsSheet);
  commentsCloseBtn?.addEventListener("click", closeCommentsSheet);
  commentsSheet.addEventListener("click", event => {
    if (event.target === commentsSheet) closeCommentsSheet();
  });
  commentsSheet.addEventListener("keydown", event => {
    if (event.key === "Escape" && commentsOpen) {
      event.preventDefault();
      event.stopPropagation();
      closeCommentsSheet();
    }
  });

  commentsComposer.onsubmit = async event => {
    event.preventDefault();
    if (story.commentsEnabled === false || submittingPublicComment) return;
    try {
      const body = validateStoryComment(commentsInput.value);
      submittingPublicComment = true;
      commentsInput.disabled = true;
      syncCommentComposer();
      let comment;
      if (story.cloud && !isStoryAuthor) {
        comment = await api.sendCloudStoryComment(story.id, body);
      } else {
        const me = api.me() || {};
        comment = {
          id: "sc-" + Date.now() + "-" + Math.random().toString(36).slice(2, 7),
          author: me.id || "viewer",
          username: me.username || "you",
          displayName: me.name || me.username || "You",
          avatar: me.avatar || "",
          text: body,
          created: Date.now(),
          cloud: false,
        };
      }
      story.comments = [...getPublicComments().filter(item => item.id !== comment.id), comment].slice(-200);
      popupIndex = 0;
      commentsInput.value = "";
      renderComments();
      commentsList.scrollTop = commentsList.scrollHeight;
    } catch (error) {
      toast(error.message || "Comment could not be posted.");
    } finally {
      submittingPublicComment = false;
      commentsInput.disabled = false;
      syncCommentComposer();
    }
  };

  let lastSeenCommentCount = getPublicComments().length;
  const loadComments = async () => {
    if (!story.cloud || story.commentsEnabled === false || disposed || repliesRequestPending) return;
    repliesRequestPending = true;
    try {
      const replies = await api.loadCloudStoryComments(story.id);
      if (!disposed) {
        const grew = replies.length > lastSeenCommentCount;
        lastSeenCommentCount = replies.length;
        story.comments = replies;
        renderComments();
        if (grew && !commentsOpen && !activityOpen && !menuHold) {
          spawnAmbientReactions(["✨"]);
        }
      }
    } catch {
      // Keep any currently rendered comments without breaking the story viewer
    } finally {
      repliesRequestPending = false;
    }
  };

  renderComments();
  const replyPolling = createVisibilityPolling({
    document: doc,
    poll: loadComments,
    shouldPoll: () => Boolean(story.cloud && story.commentsEnabled !== false && !disposed),
    delay: 5000,
    setIntervalFn: win.setInterval.bind(win),
    clearIntervalFn: win.clearInterval.bind(win),
  });

  if (!reduced) {
    popupCycleTimer = win.setInterval(() => {
      const comments = getPublicComments();
      if (comments.length > 1 && !commentsOpen && !menuHold && !activityOpen && !disposed) {
        popupIndex = (popupIndex + 1) % comments.length;
        renderFloatingPopup(comments);
      }
    }, 4500);
  }

  // --- Heart Reaction (Double-tap & Dock Heart Button) ---
  const syncHeartButton = () => {
    if (!reactBtn) return;
    const liked = story.viewerReaction === "❤️";
    reactBtn.classList.toggle("is-liked", liked);
    reactBtn.setAttribute("aria-pressed", String(liked));
    reactBtn.setAttribute("aria-label", liked ? "Remove heart reaction" : "Like story");
    reactBtn.innerHTML = icon("mediaHeart", liked);
  };

  const spawnLiveBurstCluster = (point, emoji = "♥") => {
    const [x, y] = point;
    burst.spawn(x, y, emoji);
    if (reduced) return;
    scheduleBurstTimer(() => burst.spawn(x + 12, y - 6, "♥"), 90);
    scheduleBurstTimer(() => burst.spawn(x - 10, y - 12, "✨"), 185);
  };

  if (!isOwner && (Number(story.reactionCount) > 0 || story.viewerReaction)) {
    const initialGlyphs = story.viewerReaction ? [story.viewerReaction, "♥"] : ["♥", "✨"];
    scheduleBurstTimer(() => spawnAmbientReactions(initialGlyphs), 420);
  }

  const saveReaction = async (emoji, point) => {
    if (isStoryAuthor) return;
    if (reactionPending) return;
    reactionPending = true;
    const previous = story.viewerReaction || null;
    const nextReaction = previous === emoji ? null : emoji;
    try {
      if (story.cloud) {
        if (nextReaction === null) await api.removeCloudStoryReaction(story.id);
        else await api.setCloudStoryReaction(story.id, emoji);
      }
      story.viewerReaction = nextReaction;
      if (disposed) return;
      syncHeartButton();
      if (nextReaction) spawnLiveBurstCluster(point, emoji);
    } catch (error) {
      story.viewerReaction = previous;
      syncHeartButton();
      toast(error.message || "Your reaction could not be sent.");
    } finally {
      reactionPending = false;
    }
  };

  reactBtn?.addEventListener("click", () => {
    const box = view.getBoundingClientRect();
    const btnBox = reactBtn.getBoundingClientRect();
    const point = [btnBox.left - box.left + btnBox.width / 2, btnBox.top - box.top];
    void saveReaction("❤️", point);
  });

  quickShareBtn?.addEventListener("click", async () => {
    quickShareBtn.disabled = true;
    try {
      const result = await onShare?.();
      if (result === "copied") toast("Story link copied");
      else if (result === "failed") toast("Story link could not be shared or copied.");
    } catch (error) {
      toast(error.message || "Story could not be shared.");
    } finally {
      quickShareBtn.disabled = false;
    }
  });

  // --- Dedicated Story Owner Activity Sheet (Floating Story Card on Top) ---
  const renderActivityViewers = activity => {
    if (!activityViewersList) return;
    const viewCount = Number(activity?.viewCount) || 0;
    const viewers = Array.isArray(activity?.viewers) ? activity.viewers : [];
    if (activityCardCount) activityCardCount.textContent = String(viewCount);
    if (activityHeaderCount) activityHeaderCount.textContent = String(viewCount);
    if (activityViewersHeading) {
      activityViewersHeading.textContent = viewCount > 0
        ? `Who viewed this story (${viewCount})`
        : "Who viewed this story";
    }
    updateOwnerActivityDockThumb(activity);
    activityViewersList.innerHTML = "";
    if (!viewers.length) {
      activityViewersList.innerHTML = `<li class="story-activity-empty">No views yet.</li>`;
      return;
    }
    for (const viewer of viewers) {
      const li = doc.createElement("li");
      li.className = "story-activity-viewer-row";
      const user = api.user(viewer.id) || {};
      const avatarSrc = viewer.avatar || user.avatar || "";
      const displayName = viewer.displayName || user.name || viewer.username || "Oldtime member";
      const username = String(viewer.username || user.username || "").replace(/^@/, "");
      const initial = escapeHtml((displayName || username || "M")[0].toUpperCase());
      li.innerHTML = `
        <button type="button" class="story-activity-viewer-btn">
          <span class="story-comment-avatar story-activity-viewer-av">
            ${avatarSrc ? `<img src="${escapeHtml(avatarSrc)}" alt="" onerror="this.hidden=true" />` : ""}
            <span>${initial}</span>
            ${viewer.reaction ? `<span class="story-activity-viewer-react" aria-label="Reacted ${escapeHtml(viewer.reaction)}">${escapeHtml(viewer.reaction)}</span>` : ""}
          </span>
          <span class="story-activity-viewer-copy">
            <b>${escapeHtml(displayName)}</b>
            ${username ? `<small>@${escapeHtml(username)}</small>` : ""}
          </span>
        </button>
      `;
      li.querySelector(".story-activity-viewer-btn")?.addEventListener("click", () => {
        if (viewer.id && typeof onOpenProfile === "function") {
          closeActivitySheet();
          onOpenProfile(viewer.id);
        }
      });
      activityViewersList.append(li);
    }
  };

  const fetchOwnerActivity = async ({ showLoading = false } = {}) => {
    if (!isOwner) return;
    if (showLoading && activityViewersList) {
      activityViewersList.innerHTML = `<li class="story-activity-empty">Loading viewers…</li>`;
    }
    if (!story.cloud) {
      latestActivityData = { viewCount: 0, reactionCount: 0, viewers: [] };
      renderActivityViewers(latestActivityData);
      return;
    }
    try {
      const activity = await api.loadCloudStoryActivity(story.id);
      if (disposed) return;
      const prevCount = lastSeenReactionCount;
      const nextCount = Number(activity?.reactionCount) || 0;
      const reactionGlyphs = (Array.isArray(activity?.viewers) ? activity.viewers : [])
        .map(v => v?.reaction)
        .filter(Boolean);
      const isFirstFetch = latestActivityData === null;
      latestActivityData = activity;
      lastSeenReactionCount = nextCount;
      renderActivityViewers(activity);
      if (reactionGlyphs.length && (isFirstFetch || nextCount > prevCount)) {
        const toShow = isFirstFetch ? reactionGlyphs.slice(0, 3) : reactionGlyphs.slice(0, Math.min(3, nextCount - prevCount));
        spawnAmbientReactions(toShow);
      }
    } catch {
      if (disposed) return;
      if (activityViewersList && showLoading) {
        activityViewersList.innerHTML = "";
        const li = doc.createElement("li");
        li.className = "story-activity-empty";
        li.textContent = "Couldn't load views right now.";
        const retry = doc.createElement("button");
        retry.type = "button";
        retry.className = "story-activity-retry";
        retry.textContent = "Try again";
        retry.onclick = () => void fetchOwnerActivity({ showLoading: true });
        li.append(" ", retry);
        activityViewersList.append(li);
      }
    }
  };

  const closeActivitySheet = () => {
    if (!isOwner || !activityBackdrop || (!activityOpen && activityBackdrop.hidden)) return;
    activityOpen = false;
    activityBackdrop.classList.remove("is-open");
    activitySheet?.classList.remove("is-open");
    if (activityHold) { activityHold = false; pauser.release(); }
    if (activityCloseTimer) win.clearTimeout(activityCloseTimer);
    activityCloseTimer = win.setTimeout(() => {
      if (activityBackdrop) activityBackdrop.hidden = true;
      activityCloseTimer = null;
      renderFloatingPopup(getPublicComments());
    }, reduced ? 0 : 220);
  };

  const openActivitySheet = () => {
    if (!isOwner || !activityBackdrop || !activitySheet) return;
    if (commentsOpen) closeCommentsSheet();
    if (menuHold) closeMenu();
    if (activityCloseTimer) { win.clearTimeout(activityCloseTimer); activityCloseTimer = null; }
    activityOpen = true;
    activityBackdrop.hidden = false;
    if (!activityHold) { activityHold = true; pauser.hold(); }
    commentPopup.hidden = true;
    renderActivityPreviewCard();
    renderActivityComments(getPublicComments());
    if (latestActivityData) renderActivityViewers(latestActivityData);
    void fetchOwnerActivity({ showLoading: !latestActivityData });
    win.requestAnimationFrame(() => {
      if (activityOpen && !disposed) {
        activityBackdrop.classList.add("is-open");
        activitySheet.classList.add("is-open");
      }
    });
  };

  if (isOwner) {
    // Quietly fetch & poll owner insights so live reactions animate non-invasively for the owner too
    void fetchOwnerActivity({ showLoading: false });
    ownerActivityPoll = createVisibilityPolling({
      document: doc,
      poll: () => fetchOwnerActivity({ showLoading: false }),
      shouldPoll: () => Boolean(story.cloud && !disposed),
      delay: 7500,
      setIntervalFn: win.setInterval.bind(win),
      clearIntervalFn: win.clearInterval.bind(win),
    });
    ownerActivityPill?.addEventListener("click", openActivitySheet);
    activityBackdrop?.addEventListener("click", event => {
      if (event.target === activityBackdrop) closeActivitySheet();
    });
    activitySheet?.querySelector(".story-activity-floating-card")?.addEventListener("click", closeActivitySheet);
    activitySheet?.querySelector(".story-activity-close")?.addEventListener("click", closeActivitySheet);
    activitySheet?.querySelector(".story-activity-delete")?.addEventListener("click", async () => {
      closeActivitySheet();
      await onDelete?.();
    });
    activityCommentsSeeAll?.addEventListener("click", () => {
      closeActivitySheet();
      openCommentsSheet();
    });
  }

  // --- Clean Stacked White More Action Sheet ---
  const closeMenu = () => {
    if (!menuHold && actionBackdrop.hidden) return;
    actionBackdrop.classList.remove("is-open");
    moreMenu.classList.remove("is-open");
    activeMoreButton?.setAttribute("aria-expanded", "false");
    if (menuHold) { menuHold = false; pauser.release(); }
    if (menuCloseTimer) win.clearTimeout(menuCloseTimer);
    menuCloseTimer = win.setTimeout(() => {
      actionBackdrop.hidden = true;
      moreMenu.hidden = true;
      menuCloseTimer = null;
      renderFloatingPopup(getPublicComments());
    }, reduced ? 0 : 210);
  };

  const openMenu = () => {
    if (commentsOpen) closeCommentsSheet();
    if (activityOpen) closeActivitySheet();
    if (menuCloseTimer) { win.clearTimeout(menuCloseTimer); menuCloseTimer = null; }
    actionBackdrop.hidden = false;
    moreMenu.hidden = false;
    activeMoreButton?.setAttribute("aria-expanded", "true");
    if (!menuHold) { menuHold = true; pauser.hold(); }
    if (doc.activeElement === field) field.blur();
    commentPopup.hidden = true;
    win.requestAnimationFrame(() => {
      if (menuHold && !disposed) {
        actionBackdrop.classList.add("is-open");
        moreMenu.classList.add("is-open");
      }
    });
  };

  if (activeMoreButton) {
    activeMoreButton.onclick = () => (menuHold ? closeMenu() : openMenu());
  }
  moreMenu.querySelector(".story-panel-close")?.addEventListener("click", () => {
    closeMenu();
    activeMoreButton?.focus?.({ preventScroll: true });
  });
  actionBackdrop.addEventListener("click", event => {
    if (event.target === actionBackdrop) closeMenu();
  });

  const blockBtn = moreMenu.querySelector(".story-block");
  if (blockBtn) blockBtn.onclick = async () => {
    closeMenu();
    await onBlock?.();
  };

  const reportBtn = moreMenu.querySelector(".story-report");
  if (reportBtn) reportBtn.onclick = async () => {
    closeMenu();
    await onReport?.();
  };

  const favoriteBtn = moreMenu.querySelector(".story-favorite");
  if (favoriteBtn) favoriteBtn.onclick = () => {
    story.favorited = !story.favorited;
    favoriteBtn.textContent = story.favorited ? "Remove from Favorites" : "Add to Favorites";
    toast(story.favorited ? "Added to Favorites" : "Removed from Favorites");
    closeMenu();
  };

  const saveBtn = moreMenu.querySelector(".story-save");
  if (saveBtn) saveBtn.onclick = async () => {
    try {
      await onSave?.();
      saveBtn.textContent = story.savedToProfile ? "Remove from profile" : "Save to profile";
      toast(story.savedToProfile ? "Saved to your profile" : "Removed from your profile");
      closeMenu();
    } catch (error) {
      toast(error.message || "Story could not be saved.");
    }
  };

  const deleteBtn = moreMenu.querySelector(".story-delete");
  if (deleteBtn) deleteBtn.onclick = async () => {
    closeMenu();
    await onDelete?.();
  };

  const toggleCommentsBtn = moreMenu.querySelector(".story-toggle-comments");
  if (toggleCommentsBtn) toggleCommentsBtn.onclick = async () => {
    const nextEnabled = story.commentsEnabled === false;
    toggleCommentsBtn.disabled = true;
    try {
      if (story.cloud) await api.updateCloudStory(story.id, { commentsEnabled: nextEnabled });
      story.commentsEnabled = nextEnabled;
      toggleCommentsBtn.textContent = nextEnabled ? "Turn off commenting" : "Turn on commenting";
      if (nextEnabled) replyPolling.start();
      else replyPolling.stop();
      renderComments();
      toast(nextEnabled ? "Commenting turned on" : "Commenting turned off");
      closeMenu();
    } catch (error) {
      toast(error.message || "Story settings could not be saved.");
    } finally {
      toggleCommentsBtn.disabled = false;
    }
  };

  moreMenu.querySelector(".story-copy-link")?.addEventListener("click", async () => {
    closeMenu();
    await onCopyLink?.();
  });

  const shareMenuBtn = moreMenu.querySelector(".story-share");
  if (shareMenuBtn) shareMenuBtn.onclick = async () => {
    closeMenu();
    try {
      const result = await onShare?.();
      if (result === "copied") toast("Story link copied");
      else if (result === "failed") toast("Story link could not be shared or copied.");
    } catch (error) {
      toast(error.message || "Story could not be shared.");
    }
  };

  const panelEscape = event => {
    if (event.key !== "Escape") return;
    if (menuHold) {
      event.stopPropagation();
      closeMenu();
      activeMoreButton?.focus?.({ preventScroll: true });
    } else if (activityOpen) {
      event.stopPropagation();
      closeActivitySheet();
    } else if (commentsOpen) {
      event.stopPropagation();
      closeCommentsSheet();
    }
  };
  view.addEventListener("keydown", panelEscape);

  // --- Stage Tap, Hold-to-Pause, and Double-Tap Heart ---
  const media = view.querySelector(".story-stage");
  const pressPause = createPressPause({
    hold: () => pauser.hold(),
    release: () => pauser.release(),
    setTimer: win.setTimeout.bind(win),
    clearTimer: win.clearTimeout.bind(win),
  });
  const tapRecognizer = createStoryTapRecognizer({
    setTimer: (callback, delay) => win.setTimeout(callback, delay),
    clearTimer: timer => win.clearTimeout(timer),
    onSingle: point => { if (!isStoryAuthor) burst.spawn(...point); onNavigate(point); },
    onDouble: point => { if (!isStoryAuthor) void saveReaction("❤️", point); },
  });
  const pointerDown = event => {
    if (isIgnoredTap(event.target)) return;
    pressPause.start(event);
    try { if (media?.setPointerCapture && event.pointerId !== undefined) media.setPointerCapture(event.pointerId); } catch {}
  };
  const pointerMove = event => pressPause.move(event);
  const pointerEnd = event => pressPause.end(event);
  const pointerCancel = event => pressPause.cancel(event);
  const tap = event => {
    if (isIgnoredTap(event.target)) return;
    if (pressPause.consumeClick()) return;
    if (menuHold) { closeMenu(); return; }
    if (activityOpen) { closeActivitySheet(); return; }
    if (commentsOpen) { closeCommentsSheet(); return; }
    const box = view.getBoundingClientRect();
    const outcome = tapRecognizer.tap([event.clientX - box.left, event.clientY - box.top], win.Date.now());
    if (outcome === "double") { event.preventDefault(); event.stopPropagation(); }
  };
  media?.addEventListener("pointerdown", pointerDown);
  media?.addEventListener("pointermove", pointerMove);
  media?.addEventListener("pointerup", pointerEnd);
  media?.addEventListener("pointercancel", pointerCancel);
  media?.addEventListener("lostpointercapture", pointerCancel);
  media?.addEventListener("click", tap);

  // --- Story Facepops (floating circular reactions + capture/viewer with pause/resume) ---
  const facepopDockBtn = bar.querySelector(".story-facepop-btn");
  const facepopDockBadge = bar.querySelector(".story-facepop-badge");
  const commentsFacepopSlot = commentsSheet.querySelector("[data-story-comments-facepops]");
  let facepopHold = false;

  const holdForFacepopOverlay = () => {
    if (!facepopHold) { facepopHold = true; pauser.hold(); }
    const waitOverlay = () => {
      if (disposed) return;
      if (!doc.querySelector(".facepop-overlay")) {
        if (facepopHold) { facepopHold = false; pauser.release(); }
        renderStoryFacepops();
        return;
      }
      win.setTimeout(waitOverlay, 240);
    };
    win.setTimeout(waitOverlay, 320);
  };

  const launchStoryFacepopCapture = () => {
    const currentMe = api.me?.() || {};
    holdForFacepopOverlay();
    openFacepopCapture({
      postId: facepopKey,
      author: {
        id: currentMe.id || ownerId || "me",
        username: currentMe.username || "member",
        displayName: currentMe.name || currentMe.username || "You",
      },
      toast,
      onSaved: () => {
        renderStoryFacepops();
        toast("Facepop added to story");
      },
    });
  };

  const launchStoryFacepopViewer = startId => {
    const list = getPostFacepops(facepopKey);
    if (!list.length) return;
    const startIndex = Math.max(0, list.findIndex(item => String(item.id) === String(startId)));
    holdForFacepopOverlay();
    openFacepopViewer({
      postId: facepopKey,
      items: list,
      startIndex,
      viewerId: ownerId || api.me()?.id || "",
      toast,
      onDeleted: () => renderStoryFacepops(),
    });
  };

  const renderStoryFacepops = () => {
    const items = getPostFacepops(facepopKey);
    if (facepopDockBadge) {
      facepopDockBadge.textContent = items.length > 99 ? "99+" : String(items.length);
      facepopDockBadge.hidden = items.length === 0;
    }
    if (items.length) {
      facepopTray.hidden = false;
      facepopTray.innerHTML = `
        <button type="button" class="story-fp-add-chip" data-story-fp-add aria-label="Add Facepop to story">
          ${icon("camera")}
        </button>
        ${items.slice(0, 7).map(item => `
          <button type="button" class="story-fp-bubble" data-story-fp-open="${escapeHtml(item.id)}" aria-label="View @${escapeHtml(item.username)}'s Facepop ${escapeHtml(item.emoji)}">
            <img src="${escapeHtml(item.photoUrl)}" alt="" loading="lazy" decoding="async" />
            <span class="story-fp-emoji" aria-hidden="true">${escapeHtml(item.emoji)}</span>
          </button>
        `).join("")}
      `;
      facepopTray.querySelector("[data-story-fp-add]")?.addEventListener("click", event => {
        event.stopPropagation();
        launchStoryFacepopCapture();
      });
      facepopTray.querySelectorAll("[data-story-fp-open]").forEach(btn => {
        btn.addEventListener("click", event => {
          event.stopPropagation();
          launchStoryFacepopViewer(btn.dataset.storyFpOpen);
        });
      });
    } else {
      facepopTray.hidden = true;
      facepopTray.innerHTML = "";
    }

    if (commentsFacepopSlot) {
      commentsFacepopSlot.innerHTML = renderFacepopStrip({ postId: facepopKey, canAdd: true });
      commentsFacepopSlot.querySelector("[data-facepop-add]")?.addEventListener("click", launchStoryFacepopCapture);
      commentsFacepopSlot.querySelectorAll("[data-facepop-open]").forEach(btn => {
        btn.addEventListener("click", () => launchStoryFacepopViewer(btn.dataset.facepopOpen));
      });
    }
  };

  facepopDockBtn?.addEventListener("click", event => {
    event.stopPropagation();
    launchStoryFacepopCapture();
  });
  renderStoryFacepops();

  return {
    burst,
    setPreviewMedia(url) {
      if (!url) return;
      previewState.url = String(url);
      renderActivityPreviewCard();
    },
    closeSheet: () => { closeMenu(); closeActivitySheet(); closeCommentsSheet(); },
    dispose() {
      disposed = true;
      mentionCleanups.forEach(fn => fn?.());
      replyPolling.dispose();
      ownerActivityPoll?.dispose();
      for (const id of burstTimers) win.clearTimeout(id);
      burstTimers.clear();
      if (popupCycleTimer) win.clearInterval(popupCycleTimer);
      if (menuCloseTimer) win.clearTimeout(menuCloseTimer);
      if (activityCloseTimer) win.clearTimeout(activityCloseTimer);
      if (commentsCloseTimer) win.clearTimeout(commentsCloseTimer);
      if (replyHold) { replyHold = false; pauser.release(); }
      if (commentsHold) { commentsHold = false; pauser.release(); }
      if (menuHold) { menuHold = false; pauser.release(); }
      if (activityHold) { activityHold = false; pauser.release(); }
      if (facepopHold) { facepopHold = false; pauser.release(); }
      pressPause.dispose();
      tapRecognizer.dispose();
      burst.dispose();
      pauser.reset();
      view.removeEventListener("keydown", panelEscape);
      media?.removeEventListener("pointerdown", pointerDown);
      media?.removeEventListener("pointermove", pointerMove);
      media?.removeEventListener("pointerup", pointerEnd);
      media?.removeEventListener("pointercancel", pointerCancel);
      media?.removeEventListener("lostpointercapture", pointerCancel);
      media?.removeEventListener("click", tap);
      ownerControls.remove();
      commentPopup.remove();
      facepopTray.remove();
      bar.remove();
      commentsSheet.remove();
      activityBackdrop?.remove();
      actionBackdrop.remove();
      layer.remove();
    },
    isPaused: () => pauser.active(),
  };
}
