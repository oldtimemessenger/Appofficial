import { isLocalMedia, mediaUrl, peekCachedMediaUrl } from "./local-media.js";

const MAX_PREFETCH_CACHE = 48;
const MAX_CONCURRENT_WARMS = 3;
const prefetchedUrls = new Map();
const inFlightRefs = new Set();
const warmQueue = [];
let activeWarms = 0;

export function shouldPredictivelyPreload(nav = globalThis.navigator) {
  const connection = nav?.connection || nav?.mozConnection || nav?.webkitConnection;
  if (connection?.saveData) return false;
  const effectiveType = String(connection?.effectiveType || "").toLowerCase();
  if (effectiveType === "slow-2g" || effectiveType === "2g") return false;
  return true;
}

function isWarmableUrl(value) {
  if (!value || typeof value !== "string") return false;
  return /^(https?:|\/api\/media\/|\/radio-covers\/|\/)/i.test(value);
}

function rememberPrefetched(url, linkNode = null) {
  if (prefetchedUrls.has(url)) {
    const existing = prefetchedUrls.get(url);
    prefetchedUrls.delete(url);
    prefetchedUrls.set(url, existing);
    return;
  }
  prefetchedUrls.set(url, linkNode);
  while (prefetchedUrls.size > MAX_PREFETCH_CACHE) {
    const oldestKey = prefetchedUrls.keys().next().value;
    const oldestLink = prefetchedUrls.get(oldestKey);
    prefetchedUrls.delete(oldestKey);
    try { oldestLink?.remove?.(); } catch {}
  }
}

function warmImageUrl(url) {
  if (!isWarmableUrl(url) || prefetchedUrls.has(url)) return;
  let linkNode = null;
  if (typeof document !== "undefined" && document.head && /^https?:/i.test(url)) {
    try {
      linkNode = document.createElement("link");
      linkNode.rel = "prefetch";
      linkNode.as = "image";
      linkNode.href = url;
      document.head.appendChild(linkNode);
    } catch {
      linkNode = null;
    }
  }
  rememberPrefetched(url, linkNode);
  if (typeof Image === "function") {
    try {
      const img = new Image();
      img.decoding = "async";
      try { img.fetchPriority = "low"; } catch {}
      img.src = url;
    } catch {}
  }
}

function enqueueMediaRef(ref, resolveUrl) {
  if (!ref || typeof ref !== "string") return;
  if (!isLocalMedia(ref)) {
    warmImageUrl(ref);
    return;
  }
  const alreadyCached = peekCachedMediaUrl(ref);
  if (alreadyCached) {
    warmImageUrl(alreadyCached);
    return;
  }
  if (inFlightRefs.has(ref)) return;
  inFlightRefs.add(ref);
  warmQueue.push({ ref, resolveUrl });
  drainWarmQueue();
}

function drainWarmQueue() {
  while (activeWarms < MAX_CONCURRENT_WARMS && warmQueue.length > 0) {
    const job = warmQueue.shift();
    if (!job) break;
    activeWarms++;
    Promise.resolve()
      .then(() => job.resolveUrl(job.ref, { timeoutMs: 10_000 }))
      .then(url => {
        if (url) warmImageUrl(url);
      })
      .catch(() => {})
      .finally(() => {
        inFlightRefs.delete(job.ref);
        activeWarms--;
        drainWarmQueue();
      });
  }
}

function extractPostImageRefs(post) {
  const refs = [];
  if (!post || typeof post !== "object") return refs;
  const mediaList = Array.isArray(post.media) ? post.media : [];
  for (const item of mediaList.slice(0, 2)) {
    if (typeof item === "string") {
      refs.push(item);
      continue;
    }
    const contentType = String(item?.contentType || item?.type || "").toLowerCase();
    if (item?.thumbnailReference) refs.push(item.thumbnailReference);
    else if (item?.poster) refs.push(item.poster);
    if (!contentType.startsWith("video/") && (item?.reference || item?.url)) {
      refs.push(item.reference || item.url);
    }
  }
  if (post.poster) refs.push(post.poster);
  if (post.img && post.kind !== "video") refs.push(post.img);
  if (post.author?.avatar) refs.push(post.author.avatar);
  return refs.filter(Boolean);
}

/**
 * Predictively resolves and preloads the next N posts' images, video posters,
 * and avatars ahead of the user's current scroll index.
 */
export function preloadNextFeedPosts(posts, currentIndex = 0, {
  ahead = 4,
  resolveUrl = mediaUrl,
} = {}) {
  if (!shouldPredictivelyPreload() || !Array.isArray(posts) || !posts.length) return;
  const start = Math.max(0, Math.trunc(currentIndex));
  const slice = posts.slice(start, start + Math.max(1, ahead) + 1);
  for (const post of slice) {
    for (const ref of extractPostImageRefs(post)) {
      enqueueMediaRef(ref, resolveUrl);
    }
  }
}

/**
 * Silently pre-warms the top Story groups' avatar and first image/thumbnail
 * so tapping a story from the Home rail opens with near-zero wait.
 */
export function preloadStoryRailMedia(storyGroups, {
  count = 4,
  resolveUrl = mediaUrl,
} = {}) {
  if (!shouldPredictivelyPreload() || !Array.isArray(storyGroups) || !storyGroups.length) return;
  for (const group of storyGroups.slice(0, Math.max(1, count))) {
    if (group?.person?.avatar) enqueueMediaRef(group.person.avatar, resolveUrl);
    const first = Array.isArray(group?.items) ? group.items[0] : null;
    if (!first) continue;
    if (first.previewUrl) enqueueMediaRef(first.previewUrl, resolveUrl);
    if (first.thumbnailReference) enqueueMediaRef(first.thumbnailReference, resolveUrl);
    if (first.media && first.kind !== "video") enqueueMediaRef(first.media, resolveUrl);
  }
}

/**
 * Watches visible posts in the feed scroller and continuously preloads
 * the next 4 posts ahead of the viewport.
 */
export function observeFeedPredictivePreload(feedRoot, posts, {
  ahead = 4,
  resolveUrl = mediaUrl,
} = {}) {
  if (!feedRoot || !Array.isArray(posts) || !posts.length || !shouldPredictivelyPreload()) {
    return () => {};
  }
  preloadNextFeedPosts(posts, 0, { ahead, resolveUrl });
  if (typeof IntersectionObserver !== "function") return () => {};

  const indexById = new Map();
  posts.forEach((post, idx) => {
    if (post?.id) indexById.set(String(post.id), idx);
  });
  const cards = [...feedRoot.querySelectorAll("[data-post-id], article.clip, article.home-reference-post, article.post")];
  if (!cards.length) return () => {};

  let highestPreloadedIndex = 0;
  const observer = new IntersectionObserver(entries => {
    if (!shouldPredictivelyPreload()) return;
    let maxVisible = -1;
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const el = entry.target;
      const postId = el.dataset?.postId || el.dataset?.id || el.querySelector?.("[data-like]")?.dataset?.like || "";
      const idx = postId && indexById.has(String(postId))
        ? indexById.get(String(postId))
        : cards.indexOf(el);
      if (idx > maxVisible) maxVisible = idx;
    }
    if (maxVisible >= 0 && maxVisible >= highestPreloadedIndex) {
      highestPreloadedIndex = maxVisible;
      preloadNextFeedPosts(posts, maxVisible + 1, { ahead, resolveUrl });
    }
  }, {
    root: feedRoot,
    rootMargin: "200px 0px",
    threshold: 0.05,
  });

  for (const card of cards) observer.observe(card);
  return () => observer.disconnect();
}
