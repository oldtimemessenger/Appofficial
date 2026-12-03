import type { CommPost, CommReport, CommState, CustomFeed, SignalMode } from "./types";
import { autoBuildCustomFeed, createInitialCommState } from "./seedData";

const STORAGE_KEY = "oldtime_community_hub_v2";

const CLIENT_SAFETY_PATTERNS: Array<{ pattern: RegExp; reason: string }> = [
  {
    pattern: /\b(csam|child\s*porn|cp\s*links?|underage\s*nudes?)\b/i,
    reason: "This content violates our zero-tolerance child safety policy.",
  },
  {
    pattern: /\b(kill\s+yourself|kys\b|commit\s+suicide|how\s+to\s+hang\s+yourself)\b/i,
    reason: "Content encouraging self-harm or suicide is not allowed under Community Guidelines.",
  },
  {
    pattern: /\b(i\s+will\s+kill\s+you|shoot\s+up\s+the\s+school|bomb\s+threat)\b/i,
    reason: "Threats of violence are not allowed under Community Guidelines.",
  },
  {
    pattern: /\b(send\s+crypto\s+to\s+double|free\s+ssn\s+lookup|buy\s+stolen\s+cards|carding\s+method)\b/i,
    reason: "Fraud, phishing, and scam solicitations are not allowed under Community Guidelines.",
  },
];

export function validateCommunityText(text: string): string | null {
  const normalized = String(text || "").trim();
  if (!normalized) return null;
  for (const rule of CLIENT_SAFETY_PATTERNS) {
    if (rule.pattern.test(normalized)) {
      return rule.reason;
    }
  }
  return null;
}

function hashAnonToken(rawId: string): string {
  let h = 2166136261;
  const input = `oldtime-anon-v1:${rawId || "member"}`;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `anon_${Math.abs(h).toString(16)}`;
}

function loadLocalFallback(): CommState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CommState;
      if (parsed && Number(parsed.version) >= 2 && Array.isArray(parsed.posts) && Array.isArray(parsed.feeds)) {
        return {
          ...parsed,
          hiddenPostIds: Array.isArray(parsed.hiddenPostIds) ? parsed.hiddenPostIds : [],
          blockedAuthorIds: Array.isArray(parsed.blockedAuthorIds) ? parsed.blockedAuthorIds : [],
          reports: Array.isArray(parsed.reports) ? parsed.reports : [],
        };
      }
    }
  } catch {
    // Ignore storage errors
  }
  const initial = createInitialCommState();
  saveLocalFallback(initial);
  return initial;
}

export function saveLocalFallback(state: CommState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors
  }
}

async function apiRequest<T>(path: string, init?: RequestInit): Promise<T | null> {
  try {
    const res = await fetch(path, {
      ...init,
      headers: {
        "content-type": "application/json",
        ...(init?.headers || {}),
      },
    });
    if (res.status === 400) {
      const errBody = (await res.json().catch(() => null)) as { error?: string } | null;
      throw new Error(errBody?.error || "Content did not pass safety checks.");
    }
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch (err) {
    if (err instanceof Error && /Guidelines|safety|required/i.test(err.message)) {
      throw err;
    }
    return null;
  }
}

export async function fetchCommunityState(): Promise<CommState> {
  const remote = await apiRequest<CommState>("/api/comm/state");
  if (remote && Array.isArray(remote.posts) && Array.isArray(remote.feeds)) {
    saveLocalFallback(remote);
    return remote;
  }
  return loadLocalFallback();
}

export async function createPostRequest(
  currentState: CommState,
  payload: {
    text: string;
    threadParts?: string[];
    isGhost?: boolean;
    isAnonymous?: boolean;
    mediaUrl?: string;
    mediaAspect?: "landscape" | "portrait" | "square" | "wide";
    mediaCaption?: string;
    hashtags?: string[];
    communityId?: string | null;
    quotePostId?: string | null;
    pollOptions?: string[];
    authorId: string;
    authorHandle: string;
    authorName: string;
    authorAvatarUrl?: string;
  }
): Promise<CommState> {
  const safetyErr = validateCommunityText([payload.text, ...(payload.threadParts || [])].join("\n"));
  if (safetyErr) throw new Error(safetyErr);

  const remote = await apiRequest<{ post: CommPost; state: CommState }>("/api/comm/posts", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  if (remote?.state) {
    saveLocalFallback(remote.state);
    return remote.state;
  }

  // Optimistic local fallback
  const now = Date.now();
  const isAnonymous = payload.isAnonymous === true;
  const extraTags = payload.hashtags || [];
  const extracted = new Set<string>();
  const matches = [payload.text, ...(payload.threadParts || [])].join(" ").match(/#[a-zA-Z0-9_]{2,32}/g) || [];
  matches.forEach((m) => extracted.add(m.slice(1).toLowerCase()));
  extraTags.forEach((t) => {
    const clean = t.replace(/^#/, "").trim().toLowerCase();
    if (clean) extracted.add(clean);
  });
  if (payload.isGhost) extracted.add("ghost");

  const pollOptions = (payload.pollOptions || []).map((o) => o.trim()).filter(Boolean);
  const newPost: CommPost = {
    id: `post-${now}-${Math.random().toString(36).slice(2, 6)}`,
    authorId: isAnonymous ? hashAnonToken(payload.authorId) : payload.authorId,
    ownerId: payload.authorId,
    isAnonymous,
    authorHandle: isAnonymous ? "anonymous" : payload.authorHandle.replace(/^@/, ""),
    authorName: isAnonymous ? "Anonymous" : payload.authorName,
    authorAvatarBg: isAnonymous ? "#27272a" : "#f57816",
    authorAvatarInk: isAnonymous ? "#e4e4e7" : "#ffffff",
    authorAvatarUrl: isAnonymous ? undefined : payload.authorAvatarUrl,
    text: payload.text.trim(),
    threadParts: payload.threadParts?.filter((p) => p.trim()).length ? payload.threadParts.filter((p) => p.trim()) : undefined,
    createdAt: now,
    isGhost: payload.isGhost,
    expiresAt: payload.isGhost ? now + 24 * 3_600_000 : null,
    mediaUrl: payload.mediaUrl,
    mediaAspect: payload.mediaAspect || "landscape",
    mediaCaption: payload.mediaCaption,
    hashtags: [...extracted].slice(0, 8),
    communityId: payload.communityId || null,
    quotePostId: payload.quotePostId || null,
    poll:
      pollOptions.length >= 2
        ? {
            options: pollOptions.slice(0, 4).map((label, idx) => ({
              id: `opt-${now}-${idx}`,
              label,
              votes: 0,
            })),
            votedOptionId: null,
            endsAt: now + 24 * 3_600_000,
          }
        : null,
    likes: 0,
    reposts: 0,
    bookmarks: 0,
    views: 1,
    liked: false,
    reposted: false,
    bookmarked: false,
    reportsCount: 0,
    replies: [],
  };

  const next: CommState = {
    ...currentState,
    posts: [newPost, ...currentState.posts],
    communities: currentState.communities.map((c) =>
      c.id === newPost.communityId ? { ...c, recentPostsCount: c.recentPostsCount + 1 } : c
    ),
    updatedAt: now,
  };
  saveLocalFallback(next);
  return next;
}

export async function deletePostRequest(currentState: CommState, postId: string): Promise<CommState> {
  const remote = await apiRequest<{ state: CommState }>(`/api/comm/posts/${encodeURIComponent(postId)}`, {
    method: "DELETE",
  });
  if (remote?.state) {
    saveLocalFallback(remote.state);
    return remote.state;
  }
  const next: CommState = {
    ...currentState,
    posts: currentState.posts.filter((p) => p.id !== postId),
    updatedAt: Date.now(),
  };
  saveLocalFallback(next);
  return next;
}

export async function reportPostRequest(
  currentState: CommState,
  postId: string,
  payload: { reason: string; details?: string; reporterId: string; blockAuthor?: boolean }
): Promise<CommState> {
  const remote = await apiRequest<{ report: CommReport; state: CommState }>(
    `/api/comm/posts/${encodeURIComponent(postId)}/report`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
  if (remote?.state) {
    saveLocalFallback(remote.state);
    return remote.state;
  }
  const target = currentState.posts.find((p) => p.id === postId);
  const nextHidden = [...new Set([...(currentState.hiddenPostIds || []), postId])];
  const nextBlocked =
    payload.blockAuthor && target?.authorId
      ? [...new Set([...(currentState.blockedAuthorIds || []), target.authorId])]
      : currentState.blockedAuthorIds || [];
  const next: CommState = {
    ...currentState,
    hiddenPostIds: nextHidden,
    blockedAuthorIds: nextBlocked,
    updatedAt: Date.now(),
  };
  saveLocalFallback(next);
  return next;
}

export async function hidePostRequest(currentState: CommState, postId: string): Promise<CommState> {
  const remote = await apiRequest<{ state: CommState }>("/api/comm/moderation/hide", {
    method: "POST",
    body: JSON.stringify({ postId }),
  });
  if (remote?.state) {
    saveLocalFallback(remote.state);
    return remote.state;
  }
  const next: CommState = {
    ...currentState,
    hiddenPostIds: [...new Set([...(currentState.hiddenPostIds || []), postId])],
    updatedAt: Date.now(),
  };
  saveLocalFallback(next);
  return next;
}

export async function blockAuthorRequest(currentState: CommState, authorId: string): Promise<CommState> {
  const remote = await apiRequest<{ state: CommState }>("/api/comm/moderation/block", {
    method: "POST",
    body: JSON.stringify({ authorId }),
  });
  if (remote?.state) {
    saveLocalFallback(remote.state);
    return remote.state;
  }
  const next: CommState = {
    ...currentState,
    blockedAuthorIds: [...new Set([...(currentState.blockedAuthorIds || []), authorId])],
    updatedAt: Date.now(),
  };
  saveLocalFallback(next);
  return next;
}

export async function engagePostRequest(
  currentState: CommState,
  postId: string,
  payload: Record<string, unknown>
): Promise<CommState> {
  if (payload.action === "reply") {
    const safetyErr = validateCommunityText(String(payload.text || ""));
    if (safetyErr) throw new Error(safetyErr);
  }
  const remote = await apiRequest<{ state: CommState }>(
    `/api/comm/posts/${encodeURIComponent(postId)}/engage`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
  if (remote?.state) {
    saveLocalFallback(remote.state);
    return remote.state;
  }

  // Local state mirror
  const action = String(payload.action || "");
  const nextWeights = { ...currentState.topicWeights };
  const posts = currentState.posts.map((post) => {
    if (post.id !== postId) return post;
    if (action === "like") {
      const liked = !post.liked;
      post.hashtags.forEach((t) => {
        nextWeights[t] = (nextWeights[t] || 0) + (liked ? 1 : -0.5);
      });
      return { ...post, liked, likes: Math.max(0, post.likes + (liked ? 1 : -1)) };
    }
    if (action === "repost") {
      const reposted = !post.reposted;
      return { ...post, reposted, reposts: Math.max(0, post.reposts + (reposted ? 1 : -1)) };
    }
    if (action === "bookmark") {
      const bookmarked = !post.bookmarked;
      return { ...post, bookmarked, bookmarks: Math.max(0, post.bookmarks + (bookmarked ? 1 : -1)) };
    }
    if (action === "vote" && post.poll) {
      const optionId = String(payload.optionId || "");
      const prevId = post.poll.votedOptionId;
      if (prevId === optionId) return post;
      return {
        ...post,
        poll: {
          ...post.poll,
          votedOptionId: optionId,
          options: post.poll.options.map((opt) => {
            if (opt.id === optionId) return { ...opt, votes: opt.votes + 1 };
            if (opt.id === prevId) return { ...opt, votes: Math.max(0, opt.votes - 1) };
            return opt;
          }),
        },
      };
    }
    if (action === "signal") {
      const val = payload.value === "interested" || payload.value === "not_interested" ? payload.value : null;
      const delta = val === "interested" ? 3 : val === "not_interested" ? -4 : 0;
      post.hashtags.forEach((t) => {
        nextWeights[t] = (nextWeights[t] || 0) + delta;
      });
      return { ...post, interestSignal: val };
    }
    if (action === "reply") {
      const text = String(payload.text || "").trim();
      if (!text) return post;
      const isAnonymous = payload.isAnonymous === true;
      const rawAuthorId = String(payload.authorId || "me");
      return {
        ...post,
        replies: [
          ...post.replies,
          {
            id: `rep-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            authorId: isAnonymous ? hashAnonToken(rawAuthorId) : rawAuthorId,
            ownerId: rawAuthorId,
            isAnonymous,
            authorHandle: isAnonymous ? "anonymous" : String(payload.authorHandle || "you").replace(/^@/, ""),
            authorName: isAnonymous ? "Anonymous" : String(payload.authorName || "You"),
            authorAvatarBg: isAnonymous ? "#27272a" : "#f57816",
            authorAvatarInk: isAnonymous ? "#e4e4e7" : "#ffffff",
            authorAvatarUrl: isAnonymous
              ? undefined
              : typeof payload.authorAvatarUrl === "string"
                ? payload.authorAvatarUrl
                : undefined,
            text,
            createdAt: Date.now(),
            likes: 0,
            liked: false,
          },
        ],
      };
    }
    if (action === "like_reply") {
      const replyId = String(payload.replyId || "");
      return {
        ...post,
        replies: post.replies.map((r) =>
          r.id === replyId ? { ...r, liked: !r.liked, likes: Math.max(0, r.likes + (r.liked ? -1 : 1)) } : r
        ),
      };
    }
    return post;
  });

  const next = { ...currentState, posts, topicWeights: nextWeights, updatedAt: Date.now() };
  saveLocalFallback(next);
  return next;
}

export async function createFeedRequest(
  currentState: CommState,
  payload: Omit<CustomFeed, "id" | "createdAt">
): Promise<{ state: CommState; feed: CustomFeed }> {
  const safetyErr = validateCommunityText(`${payload.name}\n${payload.description}`);
  if (safetyErr) throw new Error(safetyErr);

  const remote = await apiRequest<{ feed: CustomFeed; state: CommState }>("/api/comm/feeds", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  if (remote?.state && remote.feed) {
    saveLocalFallback(remote.state);
    return remote;
  }
  const feed: CustomFeed = {
    ...payload,
    id: `feed-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: Date.now(),
  };
  const next = { ...currentState, feeds: [...currentState.feeds, feed], updatedAt: Date.now() };
  saveLocalFallback(next);
  return { state: next, feed };
}

export async function updateFeedRequest(
  currentState: CommState,
  feedId: string,
  patch: Partial<CustomFeed>
): Promise<CommState> {
  const remote = await apiRequest<{ state: CommState }>(
    `/api/comm/feeds/${encodeURIComponent(feedId)}`,
    { method: "PATCH", body: JSON.stringify(patch) }
  );
  if (remote?.state) {
    saveLocalFallback(remote.state);
    return remote.state;
  }
  const next = {
    ...currentState,
    feeds: currentState.feeds.map((f) => (f.id === feedId ? { ...f, ...patch } : f)),
    updatedAt: Date.now(),
  };
  saveLocalFallback(next);
  return next;
}

export async function deleteFeedRequest(currentState: CommState, feedId: string): Promise<CommState> {
  const remote = await apiRequest<{ state: CommState }>(
    `/api/comm/feeds/${encodeURIComponent(feedId)}`,
    { method: "DELETE" }
  );
  if (remote?.state) {
    saveLocalFallback(remote.state);
    return remote.state;
  }
  const next = {
    ...currentState,
    feeds: currentState.feeds.filter((f) => f.id !== feedId || f.isCore),
    updatedAt: Date.now(),
  };
  saveLocalFallback(next);
  return next;
}

export async function autoBuildFeedRequest(currentState: CommState, query: string) {
  const remote = await apiRequest<ReturnType<typeof autoBuildCustomFeed>>("/api/comm/feeds/auto-build", {
    method: "POST",
    body: JSON.stringify({ query }),
  });
  if (remote) return remote;
  return autoBuildCustomFeed(currentState, query);
}

export async function toggleFollowProfileRequest(currentState: CommState, profileId: string): Promise<CommState> {
  const remote = await apiRequest<{ state: CommState }>(
    `/api/comm/profiles/${encodeURIComponent(profileId)}/follow`,
    { method: "POST" }
  );
  if (remote?.state) {
    saveLocalFallback(remote.state);
    return remote.state;
  }
  const next = {
    ...currentState,
    profiles: currentState.profiles.map((p) =>
      p.id === profileId
        ? {
            ...p,
            isFollowed: !p.isFollowed,
            followersCount: Math.max(0, p.followersCount + (p.isFollowed ? -1 : 1)),
          }
        : p
    ),
    updatedAt: Date.now(),
  };
  saveLocalFallback(next);
  return next;
}

export async function dismissProfileRequest(currentState: CommState, profileId: string): Promise<CommState> {
  const remote = await apiRequest<{ state: CommState }>(
    `/api/comm/profiles/${encodeURIComponent(profileId)}/dismiss`,
    { method: "POST" }
  );
  if (remote?.state) {
    saveLocalFallback(remote.state);
    return remote.state;
  }
  const next = {
    ...currentState,
    dismissedProfileIds: [...new Set([...currentState.dismissedProfileIds, profileId])],
    updatedAt: Date.now(),
  };
  saveLocalFallback(next);
  return next;
}

export async function toggleJoinCommunityRequest(currentState: CommState, communityId: string): Promise<CommState> {
  const remote = await apiRequest<{ state: CommState }>(
    `/api/comm/communities/${encodeURIComponent(communityId)}/join`,
    { method: "POST" }
  );
  if (remote?.state) {
    saveLocalFallback(remote.state);
    return remote.state;
  }
  const next = {
    ...currentState,
    communities: currentState.communities.map((c) =>
      c.id === communityId
        ? { ...c, joined: !c.joined, membersCount: Math.max(0, c.membersCount + (c.joined ? -1 : 1)) }
        : c
    ),
    updatedAt: Date.now(),
  };
  saveLocalFallback(next);
  return next;
}

export async function toggleFollowHashtagRequest(currentState: CommState, tag: string): Promise<CommState> {
  const clean = tag.toLowerCase().replace(/^#/, "");
  const remote = await apiRequest<{ state: CommState }>(
    `/api/comm/hashtags/${encodeURIComponent(clean)}/follow`,
    { method: "POST" }
  );
  if (remote?.state) {
    saveLocalFallback(remote.state);
    return remote.state;
  }
  const exists = currentState.followedHashtags.includes(clean);
  const next = {
    ...currentState,
    followedHashtags: exists
      ? currentState.followedHashtags.filter((t) => t !== clean)
      : [...currentState.followedHashtags, clean],
    updatedAt: Date.now(),
  };
  saveLocalFallback(next);
  return next;
}

/**
 * Filter & rank posts according to active Feed + Signal Dial mode + user topic weights + moderation filters.
 */
export function selectFeedPosts(
  state: CommState,
  activeFeedId: string,
  signalMode: SignalMode
): CommPost[] {
  const now = Date.now();
  const followedIds = new Set(state.profiles.filter((p) => p.isFollowed).map((p) => p.id));
  const hiddenSet = new Set(state.hiddenPostIds || []);
  const blockedSet = new Set(state.blockedAuthorIds || []);

  let list = state.posts.filter((p) => {
    if (p.isGhost && p.expiresAt && p.expiresAt <= now) return false;
    if (hiddenSet.has(p.id)) return false;
    if (blockedSet.has(p.authorId)) return false;
    return true;
  });

  if (activeFeedId === "feed-liked") {
    list = list.filter((p) => p.liked);
  } else if (activeFeedId === "feed-saved") {
    list = list.filter((p) => p.bookmarked);
  } else if (activeFeedId === "feed-following") {
    list = list.filter((p) => followedIds.has(p.authorId) || p.authorId === "me" || p.ownerId === "me");
  } else if (activeFeedId === "feed-ghost") {
    list = list.filter((p) => p.isGhost === true);
  } else if (activeFeedId === "feed-for-you") {
    list = list.filter((p) => p.interestSignal !== "not_interested");
  } else {
    const customFeed = state.feeds.find((f) => f.id === activeFeedId);
    if (customFeed) {
      const profileSet = new Set(customFeed.profileIds);
      const topicSet = new Set(customFeed.topics.map((t) => t.toLowerCase()));
      const kws = customFeed.keywords.map((k) => k.toLowerCase());
      list = list.filter((p) => {
        if (profileSet.has(p.authorId)) return true;
        if (p.hashtags.some((h) => topicSet.has(h.toLowerCase()))) return true;
        const lowerText = p.text.toLowerCase();
        if (kws.some((k) => lowerText.includes(k))) return true;
        return false;
      });
    }
  }

  // Apply Signal Dial live filter
  if (signalMode === "deep") {
    list = list.filter((p) => (p.threadParts && p.threadParts.length > 0) || p.text.length >= 160 || Boolean(p.poll));
  } else if (signalMode === "quick") {
    list = list.filter((p) => (!p.threadParts || p.threadParts.length === 0) && p.text.length < 230);
  } else if (signalMode === "media") {
    list = list.filter((p) => Boolean(p.mediaUrl));
  }

  // Score & sort
  const scored = [...list];
  if (signalMode === "fresh" || activeFeedId === "feed-following") {
    scored.sort((a, b) => b.createdAt - a.createdAt);
  } else {
    scored.sort((a, b) => {
      const scoreOf = (p: CommPost) => {
        const ageHours = Math.max(0.25, (now - p.createdAt) / 3_600_000);
        const recency = 120 / Math.pow(ageHours + 1.2, 0.72);
        const engagement = Math.log10(1 + p.likes + p.reposts * 2 + p.replies.length * 3) * 32;
        const topicBoost = p.hashtags.reduce((sum, tag) => sum + (state.topicWeights[tag] || 0) * 8, 0);
        const followBoost = followedIds.has(p.authorId) ? 16 : 0;
        const signalBoost = p.interestSignal === "interested" ? 28 : p.interestSignal === "not_interested" ? -90 : 0;
        const threadBoost = p.threadParts?.length ? 10 : 0;
        return recency + engagement + topicBoost + followBoost + signalBoost + threadBoost;
      };
      return scoreOf(b) - scoreOf(a);
    });
  }

  return scored;
}

export function formatCompactCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (n >= 10_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  return String(n);
}

export function formatRelativeTime(timestamp: number): string {
  const diffSec = Math.max(1, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 60) return `${diffSec}s`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d`;
  return new Date(timestamp).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function formatGhostRemaining(expiresAt?: number | null): string {
  if (!expiresAt) return "24h";
  const diffMs = Math.max(0, expiresAt - Date.now());
  const hrs = Math.floor(diffMs / 3_600_000);
  const mins = Math.floor((diffMs % 3_600_000) / 60_000);
  if (hrs >= 1) return `${hrs}h ${mins}m left`;
  return `${Math.max(1, mins)}m left`;
}
