import { isDefaultAvatarMediaReference } from "./story-media.js";
import { icons as lucideIcons } from "./icons.js";

const fallbackEsc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function safeUrl(url) {
  const u = String(url ?? "").trim();
  if (!u) return "";
  if (/^(https?:|blob:)/i.test(u)) return u;
  if (/^data:image\//i.test(u)) return u;
  if (/^[a-z][a-z0-9+.-]*:/i.test(u) || u.startsWith("//")) return "";
  return u;
}

const isLocalMediaReference = value => {
  const reference = String(value ?? "").trim();
  return reference.startsWith("oldtime-media:") && reference.length > "oldtime-media:".length && !/[\s"'<>]/.test(reference);
};

function mediaAttributes(url, ownerId, e) {
  const reference = String(url ?? "").trim();
  if (isLocalMediaReference(reference)) {
    return `data-local-media="${e(reference)}"${ownerId ? ` data-local-media-owner="${e(ownerId)}"` : ""}`;
  }
  const safe = safeUrl(reference);
  return safe ? `src="${e(safe)}"` : "";
}

function postOwnerId(post = {}) {
  const author = post.author;
  return String((author && typeof author === "object" ? author.id : "") || post.authorId || (typeof author === "string" ? author : ""));
}

function postImage(post) {
  const p = post || {};
  const m = Array.isArray(p.media) ? p.media[0] : null;
  const mediaImage = m && typeof m === "object"
    ? m.poster || m.thumbnailReference || m.thumbnail || m.reference || m.url || m.src
    : m;
  const image = p.thumbnail || p.poster || p.image || p.cover || p.url ||
    mediaImage || "";
  const reference = String(image ?? "").trim();
  return isDefaultAvatarMediaReference(reference) || (!isLocalMediaReference(reference) && !safeUrl(reference)) ? "" : reference;
}

function thumb(url, e, cls = "", ownerId = "") {
  const attributes = mediaAttributes(url, ownerId, e);
  return attributes ? `<img class="ss-thumb ${cls}" ${attributes} alt="" loading="lazy" decoding="async">` : `<span class="ss-thumb ${cls}" aria-hidden="true"></span>`;
}

function shareFloatingPreviewMarkup(post, e) {
  const ownerId = postOwnerId(post);
  const image = postImage(post);
  if (image) {
    const attrs = mediaAttributes(image, ownerId, e);
    if (attrs) return `<img ${attrs} alt="" loading="lazy" decoding="async">`;
  }
  const videoRef = String(post?.videoReference ?? "").trim();
  if (videoRef) {
    const attrs = mediaAttributes(videoRef, ownerId, e);
    if (attrs) return `<video ${attrs} muted playsinline preload="metadata"></video>`;
  }
  return "";
}

export function relativePostAge(value) {
  const raw = String(value ?? "").trim();
  const parsed = typeof value === "number" ? value : /^\d+(?:\.\d+)?$/.test(raw) ? Number(raw) : Date.parse(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) return "";
  const timestamp = parsed < 1e12 ? parsed * 1000 : parsed;
  const seconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (seconds < 60) return "now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h`;
  return `${Math.floor(seconds / 86400)}d`;
}

export function shareMetricCount(value, fallback) {
  const count = value == null ? (Array.isArray(fallback) ? fallback.length : null) : Number(value);
  return Number.isSafeInteger(count) && count >= 0 ? count.toLocaleString("en-US") : null;
}

const IG_ICONS = {
  search: lucideIcons.search,
  groupAdd: lucideIcons.groupPlus,
  addStory: lucideIcons.circlePlus,
  copyLink: lucideIcons.link,
  whatsapp: lucideIcons.comment,
  messages: lucideIcons.messages,
  shareUp: lucideIcons.shareUp,
  repost: lucideIcons.repost,
  personSilhouette: lucideIcons.user,
};

export function renderSavedSheet({ post = {}, author = {}, saved = false, esc = fallbackEsc, icons = {} } = {}) {
  const e = esc || fallbackEsc;
  const id = e(post.id ?? "");
  return `<section class="panel saved-social-panel" role="dialog" aria-modal="true" aria-labelledby="saved-sheet-title" data-post-id="${id}">
    <div class="ss-grab" aria-hidden="true"></div>
    <header class="ss-head">
      ${thumb(postImage(post), e, "", postOwnerId(post))}
      <span class="ss-text"><b id="saved-sheet-title">Saved</b><small>Private</small></span>
      <button type="button" class="ss-save${saved ? " on" : ""}" data-saved-toggle aria-pressed="${!!saved}" aria-label="${saved ? "Remove from saved" : "Save"}">${saved ? (icons.mediaBookmarkOn || icons.bookmarkOn || "") : (icons.mediaBookmark || icons.bookmark || "")}</button>
      <button type="button" class="ss-close" data-social-sheet-close aria-label="Close">${icons.close || ""}</button>
    </header>
    <div class="ss-body">
      <p class="ss-description">Saved privately to your account.</p>
    </div>
  </section>`;
}

export function renderSharePeople({friends=[],selectedFriends=[],loading=false,failed=false,busy=false,esc=fallbackEsc,icons={}}={}) {
  const e=esc||fallbackEsc;
  const recipientList = friends.map(friend => {
    const unavailable = friend.unavailable === true;
    const name = String(friend.name || friend.username || "Friend");
    const username = String(friend.username || name);
    const selected = selectedFriends.map(String).includes(String(friend.id));
    const searchValue = `${name} ${username}`.toLowerCase();
    const avatar=mediaAttributes(isDefaultAvatarMediaReference(friend.avatar) ? "" : friend.avatar, friend.id, e);
    const face = `<span class="srp-avatar srp-initial srp-silhouette" aria-hidden="true">${avatar ? e(name.slice(0,1).toUpperCase()) : IG_ICONS.personSilhouette}</span>${avatar?`<img class="srp-avatar" ${avatar} alt="" width="66" height="66" loading="lazy" decoding="async">`:""}`;
    return `<li class="srp-cell" data-share-cell data-search="${e(searchValue)}">
      <label class="srp-friend ${unavailable ? "srp-off" : ""}">
        <input type="checkbox" data-share-friend value="${e(friend.id)}" aria-label="Share with @${e(username)}" ${selected ? "checked" : ""} ${unavailable||busy ? "disabled" : ""}>
        <span class="srp-face">${face}<span class="srp-badge">${icons.check || "✓"}</span></span>
        <span class="srp-name">${e(name)}</span>
      </label>
      ${unavailable ? `<small class="srp-reason">Can’t view</small>` : ""}
    </li>`;
  }).join("");
  const skeleton=loading&&!friends.length?Array.from({length:6},()=>`<li class="srp-placeholder" aria-hidden="true"><span></span><i></i></li>`).join(""):"";
  return `<ul class="srp-grid srp-ig-grid" aria-label="People to share with">${recipientList}${skeleton}</ul>
    <div class="srp-empty" ${friends.length||loading||failed?"hidden":""}><b>No contacts yet</b><span>Start a conversation or follow people to share directly.</span></div>
    <p class="srp-empty" data-share-no-matches hidden>No matching people.</p>
    ${failed?`<p class="srp-contacts-retry" role="status">${friends.length?"Some contacts couldn’t refresh.":"Couldn’t load contacts."}<button type="button" data-share-refresh>Try again</button></p>`:""}`;
}

export function renderShareSheet({
  post = {}, author = {}, friends = [], view = "share", friendsMode = false,
  selectedFriends = [], friendSearch = "", friendMessage="", reposted = false,
  canRepost = false, canStory=false, canCopy=false, canExternal=false,
  peopleLoading=false,peopleError=false,sending=false,viewerId="",communityPost=false,esc = fallbackEsc, icons = {}
} = {}) {
  const e=esc||fallbackEsc,id=e(post.id??"");
  const currentView=["messages","more"].includes(view)?view:"share";
  const image=postImage(post);
  const caption=String(post.caption||post.text||"").trim();
  const authorUsername=String(author.username||post.authorUsername||post.username||"").replace(/^@/,"");
  const authorName=String(author.name||authorUsername||"Oldtime member");
  const authorHandle=authorUsername?`@${authorUsername}`:"";
  const authorAvatar=mediaAttributes(
    isDefaultAvatarMediaReference(author.avatar)?"":author.avatar,
    author.id||postOwnerId(post),
    e
  );
  const creatorImage=authorAvatar
    ? `<img class="srp-share-avatar" ${authorAvatar} alt="" width="38" height="38" loading="lazy" decoding="async">`
    : `<span class="srp-share-avatar srp-share-avatar-empty" aria-hidden="true">${icons.user||""}</span>`;
  const textOnlyPost=!image&&post.kind!=="video"&&Boolean(caption);
  const communityTextSnapshot=communityPost&&textOnlyPost;
  const snapshotAge=relativePostAge(post.created||post.createdAt);
  const snapshotLikes=shareMetricCount(post.likeCount,post.likes);
  const snapshotReposts=shareMetricCount(post.repostCount??post.remixCount,post.reposts);
  const snapshotComments=shareMetricCount(post.commentCount,post.comments);
  const snapshotViews=Number.isSafeInteger(post.measuredViews)&&post.measuredViews>=0
    ? post.measuredViews.toLocaleString("en-US") : null;
  const isLiked=post.likedByMe===true||(viewerId&&Array.isArray(post.likes)&&post.likes.map(String).includes(String(viewerId)));
  const isReposted=post.repostedByMe===true||(viewerId&&Array.isArray(post.reposts)&&post.reposts.map(String).includes(String(viewerId)));
  const isSaved=post.savedByMe===true||(viewerId&&Array.isArray(post.saves)&&post.saves.map(String).includes(String(viewerId)));
  const snapshotMetric=(type,label,icon,count,active=false)=>{
    const spokenLabel=count===null?label:`${count} ${count==="1"?label.replace(/s$/,""):label}`;
    return icon
    ? `<span class="srp-snapshot-metric srp-snapshot-${type}${active?" is-active":""}" data-snapshot-metric="${type}" aria-label="${e(spokenLabel)}">${icon}${count===null?"":`<b>${e(count)}</b>`}</span>`
    : "";
  };
  const snapshotActions=[
    snapshotMetric("like","likes",isLiked?(icons.heartOn||icons.heart):(icons.heart||""),snapshotLikes,Boolean(isLiked)),
    snapshotMetric("repost","reposts",icons.repost||"",snapshotReposts,Boolean(isReposted)),
    snapshotMetric("comment","comments",icons.comment||"",snapshotComments),
    snapshotMetric("views","views",icons.viewBars||"",snapshotViews),
    snapshotMetric("save",isSaved?"Saved":"Save",isSaved?(icons.bookmarkOn||icons.bookmark):(icons.bookmark||""),null,Boolean(isSaved)),
    snapshotMetric("share","Share",icons.share||"",null),
  ].filter(Boolean).join("");
  const textSnapshot=communityTextSnapshot?`<div class="srp-text-snapshot" aria-label="Community post preview">
    <header class="srp-snapshot-author">${creatorImage}<span><b>${e(authorName)}</b><small>${e(authorHandle)}${snapshotAge?` · ${e(snapshotAge)}`:""}</small></span></header>
    <p class="srp-snapshot-copy">${e(caption)}</p>
    ${snapshotActions?`<div class="srp-snapshot-actions" aria-label="Post activity">${snapshotActions}</div>`:""}
  </div>`:"";
  const compactPreview=communityTextSnapshot?textSnapshot:`<div class="srp-share-compact">
    ${image?thumb(image,e,"srp-share-compact-thumb",postOwnerId(post)):`<span class="srp-share-compact-icon" aria-hidden="true">${post.kind==="video"?(icons.video||""):(icons.image||"")}</span>`}
    <span><b>${e(authorName)}</b><small>${e(authorHandle||"Post on Oldtime")}${caption?` · ${e(caption)}`:""}</small></span>
  </div>`;

  const actionDock = `<div class="srp-ig-actions" role="group" aria-label="Share actions">
    ${canStory?`<button type="button" class="srp-ig-action" data-share-story>
      <span class="srp-ig-orb srp-ig-orb-neutral">${IG_ICONS.addStory}</span>
      <span>Add to story</span>
    </button>`:""}
    ${canCopy?`<button type="button" class="srp-ig-action" data-share-copylink>
      <span class="srp-ig-orb srp-ig-orb-neutral">${IG_ICONS.copyLink}</span>
      <span>Copy link</span>
    </button>`:""}
    ${canCopy?`<button type="button" class="srp-ig-action" data-share-whatsapp>
      <span class="srp-ig-orb srp-ig-orb-whatsapp">${IG_ICONS.whatsapp}</span>
      <span>WhatsApp</span>
    </button>`:""}
    <button type="button" class="srp-ig-action" data-share-messages>
      <span class="srp-ig-orb srp-ig-orb-messages">${IG_ICONS.messages}</span>
      <span>Messages</span>
    </button>
    ${(canExternal||canCopy)?`<button type="button" class="srp-ig-action" data-share-external>
      <span class="srp-ig-orb srp-ig-orb-neutral">${IG_ICONS.shareUp}</span>
      <span>Share to...</span>
    </button>`:""}
    ${canRepost?`<button type="button" class="srp-ig-action${reposted?" is-active":""}" data-share-repost aria-pressed="${reposted}">
      <span class="srp-ig-orb srp-ig-orb-neutral">${IG_ICONS.repost}</span>
      <span>${reposted?"Reposted":"Repost"}</span>
    </button>`:""}
  </div>`;

  const floatingPreview = shareFloatingPreviewMarkup(post, e);
  const floatingThumbMarkup = floatingPreview
    ? `<div class="srp-floating-thumb" aria-hidden="true">${floatingPreview}</div>`
    : "";

  if (currentView === "more") {
    return `<section class="panel share-recipient-panel srp-ig-sheet${floatingPreview?" has-floating-thumb":""}${communityPost?" srp-community-share":""}" role="dialog" aria-modal="true" aria-labelledby="share-sheet-title" data-post-id="${id}">
      ${floatingThumbMarkup}
      <div class="srp-grab" aria-hidden="true"></div>
      <header class="srp-head">
        <span class="srp-head-leading"><button type="button" class="srp-back" data-share-back aria-label="Back to sharing">${icons.back||""}</button></span>
        <h2 id="share-sheet-title">More options</h2>
        <span class="srp-head-actions"><button type="button" class="srp-close" data-social-sheet-close aria-label="Close">${icons.close||""}</button></span>
      </header>
      <div class="srp-body srp-more-body">
        ${compactPreview}
        <div class="srp-more-list" role="group" aria-label="More sharing options">
          ${canRepost?`<button type="button" class="srp-more-option" data-share-repost aria-pressed="${reposted}" aria-label="${reposted?"Remove repost":"Repost to followers"}">
            <span class="srp-more-icon">${icons.repost||IG_ICONS.repost}</span><span><b>${reposted?"Remove repost":"Repost to followers"}</b><small>${reposted?"Undo your repost":"Share this post with your followers"}</small></span><span class="srp-more-chevron">${icons.chevronRight||""}</span>
          </button>`:""}
        </div>
        <p class="srp-error" data-sheet-error role="alert"></p>
      </div>
    </section>`;
  }

  return `<section class="panel share-recipient-panel srp-ig-sheet${floatingPreview?" has-floating-thumb":""}${currentView==="share"?" srp-main-view":""}${communityPost?" srp-community-share":""}" role="dialog" aria-modal="true" aria-labelledby="share-sheet-title" data-post-id="${id}">
    ${floatingThumbMarkup}
    <div class="srp-grab" aria-hidden="true"></div>
    <h2 id="share-sheet-title" class="sr-only">Share post</h2>
    <div class="srp-ig-top">
      <label class="srp-ig-search">
        <span class="srp-ig-search-ic" aria-hidden="true">${IG_ICONS.search}</span>
        <input type="search" data-share-search placeholder="Search" autocomplete="off" value="${e(friendSearch)}" aria-label="Search people">
      </label>
      <button type="button" class="srp-ig-group-btn" data-share-friends aria-label="Select multiple people" title="Group share">${IG_ICONS.groupAdd}</button>
      <button type="button" class="srp-ig-close-btn" data-social-sheet-close aria-label="Close">${icons.close||"✕"}</button>
    </div>
    <div class="srp-body srp-ig-body">
      ${communityTextSnapshot ? `<div class="srp-ig-snapshot-wrap">${textSnapshot}</div>` : ""}
      <div class="srp-people" data-share-people aria-busy="${peopleLoading}">
        ${renderSharePeople({friends,selectedFriends,loading:peopleLoading,failed:peopleError,busy:sending,esc:e,icons})}
      </div>
      <p class="srp-error" data-sheet-error role="alert"></p>
    </div>
    <div class="srp-compose srp-ig-compose" ${selectedFriends.length?"":"hidden"}>
      <div class="srp-compose-field">
        <textarea data-share-message rows="1" maxlength="500" placeholder="Write a message..." aria-label="Optional message">${e(friendMessage)}</textarea>
        <button type="button" class="srp-send" data-share-submit aria-label="${sending?"Sending message":selectedFriends.length?`Send to ${selectedFriends.length} ${selectedFriends.length===1?"person":"people"}`:"Send"}" ${!selectedFriends.length||sending?"disabled":""}>
          <span>${sending ? "Sending…" : "Send"}</span>
        </button>
      </div>
    </div>
    ${actionDock}
  </section>`;
}
