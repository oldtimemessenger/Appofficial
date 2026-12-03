import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Bookmark,
  CategoryIcon,
  ChevronRight,
  Compass,
  Edit3,
  EyeOff,
  Flame,
  Ghost,
  Heart,
  LayoutGrid,
  List,
  Monitor,
  Moon,
  PenSquare,
  Pin,
  Plus,
  Radio,
  Search,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Trash2,
  Trophy,
  Users,
  X,
} from "./icons";
import "./community-hub.css";
import type {
  CommCurrentUser,
  CommPost,
  CommState,
  CommunityHubProps,
  SignalMode,
} from "./types";
import { computeTrendingStories, createInitialCommState } from "./seedData";
import {
  autoBuildFeedRequest,
  blockAuthorRequest,
  createFeedRequest,
  createPostRequest,
  deleteFeedRequest,
  deletePostRequest,
  dismissProfileRequest,
  engagePostRequest,
  fetchCommunityState,
  formatCompactCount,
  hidePostRequest,
  reportPostRequest,
  selectFeedPosts,
  toggleFollowHashtagRequest,
  toggleFollowProfileRequest,
  toggleJoinCommunityRequest,
  updateFeedRequest,
} from "./communityClient";
import { CommAvatar, PostCard } from "./PostCard";
import { ComposeThreadSheet, CreateFeedSheet, ThreadDetailSheet } from "./CommunitySheets";
import {
  PostActivitySheet,
  PostInsightsSheet,
  PostOptionsSheet,
  PostShareSheet,
  ReportPostSheet,
} from "./PostDetailSheets";
import { LiveSportsFeed } from "../sports/LiveSportsFeed";

type ActiveScreen =
  | { kind: "timeline"; feedId: string }
  | { kind: "feeds" }
  | { kind: "search" }
  | { kind: "profiles" }
  | { kind: "hashtag"; tag: string }
  | { kind: "community"; communityId: string }
  | { kind: "sports" };

type ThemePreference = "auto" | "light" | "dark";

const THEME_STORAGE_KEY = "oldtime_community_theme_mode";

function readInitialThemePreference(): ThemePreference {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "light" || saved === "dark" || saved === "auto") return saved;
  } catch {
    // Ignore storage issues
  }
  return "auto";
}

function readSystemPrefersDark(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

const SIGNAL_MODES: { id: SignalMode; label: string }[] = [
  { id: "balanced", label: "Balanced" },
  { id: "deep", label: "Deep Posts" },
  { id: "quick", label: "Quick Takes" },
  { id: "media", label: "Media" },
  { id: "fresh", label: "Fresh" },
];

export function CommunityHub({
  currentUser,
  initialView = "timeline",
  onOpenProfile,
  onToast,
}: CommunityHubProps) {
  const me: CommCurrentUser = useMemo(
    () => ({
      id: currentUser?.id || "me",
      username: (currentUser?.username || "member").replace(/^@/, ""),
      displayName: currentUser?.displayName || currentUser?.username || "Member",
      avatar: currentUser?.avatar || "",
    }),
    [currentUser]
  );

  const [state, setState] = useState<CommState>(() => createInitialCommState());
  const [stateLoaded, setStateLoaded] = useState(false);
  const [screen, setScreen] = useState<ActiveScreen>(() => {
    if (initialView === "feeds") return { kind: "feeds" };
    if (initialView === "search") return { kind: "search" };
    if (initialView === "sports") return { kind: "sports" };
    return { kind: "timeline", feedId: "feed-for-you" };
  });

  // Automatic or switchable dark mode matching Stories page (#0e0f12)
  const [themePref, setThemePref] = useState<ThemePreference>(readInitialThemePreference);
  const [systemDark, setSystemDark] = useState<boolean>(readSystemPrefersDark);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    setSystemDark(mq.matches);
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);

  const resolvedTheme: "light" | "dark" =
    themePref === "auto" ? (systemDark ? "dark" : "light") : themePref;

  const setAndSaveTheme = (next: ThemePreference) => {
    setThemePref(next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
    if (next === "auto") {
      notify(`Theme: Auto (${systemDark ? "Dark" : "Light"})`);
    } else if (next === "dark") {
      notify("Dark mode enabled");
    } else {
      notify("Light mode enabled");
    }
  };

  const cycleTheme = () => {
    const order: ThemePreference[] = ["auto", "dark", "light"];
    const next = order[(order.indexOf(themePref) + 1) % order.length];
    setAndSaveTheme(next);
  };

  const [signalMode, setSignalMode] = useState<SignalMode>("balanced");
  const [searchQuery, setSearchQuery] = useState("");
  const [showAllTrends, setShowAllTrends] = useState(false);
  const [showAllCommunities, setShowAllCommunities] = useState(false);
  const [editingFeeds, setEditingFeeds] = useState(false);

  // Hashtag & Community page state
  const [topicSort, setTopicSort] = useState<"hottest" | "latest" | "media">("hottest");
  const [topicLayout, setTopicLayout] = useState<"masonry" | "threads">("masonry");

  // Modals / Sheets
  const [createFeedOpen, setCreateFeedOpen] = useState(false);
  const [composeState, setComposeState] = useState<{
    open: boolean;
    initialTag?: string;
    initialCommunityId?: string | null;
    initialGhost?: boolean;
    initialAnonymous?: boolean;
    quotePost?: CommPost | null;
  }>({ open: false });
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [optionsPostId, setOptionsPostId] = useState<string | null>(null);
  const [reportPostId, setReportPostId] = useState<string | null>(null);
  const [insightsState, setInsightsState] = useState<{
    postId: string;
    initialTab: "likes" | "views" | "reposts";
  } | null>(null);
  const [activityState, setActivityState] = useState<{
    postId: string;
    returnToThread: boolean;
  } | null>(null);
  const [sharePostId, setSharePostId] = useState<string | null>(null);
  const [translations, setTranslations] = useState<Record<string, string>>({});
  const [translatingIds, setTranslatingIds] = useState<Record<string, boolean>>({});

  const notify = (msg: string) => {
    if (onToast) onToast(msg);
  };

  useEffect(() => {
    let alive = true;
    void fetchCommunityState().then((loaded) => {
      if (alive) {
        setState(loaded);
        setStateLoaded(true);
      }
    });
    return () => {
      alive = false;
    };
  }, []);

  const profileMap = useMemo(() => {
    return new Map(state.profiles.map((p) => [p.id, p]));
  }, [state.profiles]);

  const postMap = useMemo(() => {
    return new Map(state.posts.map((p) => [p.id, p]));
  }, [state.posts]);

  const communityMap = useMemo(() => {
    return new Map(state.communities.map((c) => [c.id, c]));
  }, [state.communities]);

  const trendingStories = useMemo(() => computeTrendingStories(state), [state]);

  const pinnedFeeds = useMemo(() => {
    return state.feeds.filter((f) => f.pinned);
  }, [state.feeds]);

  const suggestedProfiles = useMemo(() => {
    return state.profiles.filter(
      (p) => !state.dismissedProfileIds.includes(p.id)
    );
  }, [state.profiles, state.dismissedProfileIds]);

  const activeFeedId = screen.kind === "timeline" ? screen.feedId : "";
  const activeFeed = state.feeds.find((f) => f.id === activeFeedId);

  const timelinePosts = useMemo(() => {
    if (screen.kind !== "timeline") return [];
    return selectFeedPosts(state, screen.feedId, signalMode);
  }, [state, screen, signalMode]);

  const activeThreadPost = activeThreadId ? postMap.get(activeThreadId) || null : null;
  const optionsPost = optionsPostId ? postMap.get(optionsPostId) || null : null;
  const reportPost = reportPostId ? postMap.get(reportPostId) || null : null;
  const insightsPost = insightsState ? postMap.get(insightsState.postId) || null : null;
  const activityPost = activityState ? postMap.get(activityState.postId) || null : null;
  const sharePost = sharePostId ? postMap.get(sharePostId) || null : null;

  /* ---- Mutations ---- */
  const handleLike = (postId: string) => {
    void engagePostRequest(state, postId, { action: "like" }).then(setState);
  };

  const handleRepost = (postId: string) => {
    void engagePostRequest(state, postId, { action: "repost" }).then((next) => {
      setState(next);
      notify("Updated repost");
    });
  };

  const handleBookmark = (postId: string) => {
    void engagePostRequest(state, postId, { action: "bookmark" }).then((next) => {
      setState(next);
      const updated = next.posts.find((p) => p.id === postId);
      notify(updated?.bookmarked ? "Saved to bookmarks" : "Removed from saved");
    });
  };

  const handleVote = (postId: string, optionId: string) => {
    void engagePostRequest(state, postId, { action: "vote", optionId }).then(setState);
  };

  const handleInterestSignal = (postId: string, value: "interested" | "not_interested") => {
    void engagePostRequest(state, postId, { action: "signal", value }).then((next) => {
      setState(next);
      notify(
        value === "interested"
          ? "Got it — tuning your feed toward more like this."
          : "Hidden — showing fewer posts like this."
      );
    });
  };

  const handleReply = async (postId: string, text: string, isAnonymous = false) => {
    const next = await engagePostRequest(state, postId, {
      action: "reply",
      text,
      isAnonymous,
      authorId: me.id,
      authorHandle: me.username,
      authorName: me.displayName,
      authorAvatarUrl: me.avatar,
    });
    setState(next);
    notify(isAnonymous ? "Anonymous reply posted" : "Reply posted");
  };

  const handleLikeReply = (postId: string, replyId: string) => {
    void engagePostRequest(state, postId, { action: "like_reply", replyId }).then(setState);
  };

  const handleFollowProfile = (profileId: string) => {
    void toggleFollowProfileRequest(state, profileId).then((next) => {
      setState(next);
      const p = next.profiles.find((pr) => pr.id === profileId);
      if (p) notify(p.isFollowed ? `Following @${p.handle}` : `Unfollowed @${p.handle}`);
    });
  };

  const handleDismissProfile = (profileId: string) => {
    void dismissProfileRequest(state, profileId).then(setState);
  };

  const handleToggleCommunity = (communityId: string) => {
    void toggleJoinCommunityRequest(state, communityId).then((next) => {
      setState(next);
      const c = next.communities.find((cm) => cm.id === communityId);
      if (c) notify(c.joined ? `Joined ${c.name}` : `Left ${c.name}`);
    });
  };

  const handleToggleHashtag = (tag: string) => {
    void toggleFollowHashtagRequest(state, tag).then((next) => {
      setState(next);
      const following = next.followedHashtags.includes(tag.toLowerCase());
      notify(following ? `Following #${tag}` : `Unfollowed #${tag}`);
    });
  };

  const handleShare = (label: string) => {
    try {
      void navigator.clipboard?.writeText(window.location.href);
    } catch {
      // Clipboard optional in iframe
    }
    notify(`Link copied for ${label}`);
  };

  const handleTranslatePost = async (post: CommPost) => {
    if (translations[post.id]) {
      setTranslations((prev) => {
        const next = { ...prev };
        delete next[post.id];
        return next;
      });
      return;
    }
    setTranslatingIds((prev) => ({ ...prev, [post.id]: true }));
    try {
      const targetLang = (typeof navigator !== "undefined" ? navigator.language : "en")
        .split("-")[0]
        .toLowerCase();
      const res = await fetch("/api/translate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: post.text, targetLang }),
      });
      if (!res.ok) throw new Error("Translate unavailable");
      const data = (await res.json()) as { translatedText?: string };
      if (data.translatedText) {
        setTranslations((prev) => ({ ...prev, [post.id]: data.translatedText! }));
        notify("Post translated");
      } else {
        notify("Translation unavailable right now");
      }
    } catch {
      notify("Translation unavailable right now");
    } finally {
      setTranslatingIds((prev) => ({ ...prev, [post.id]: false }));
    }
  };

  const handleDeletePost = (postId: string) => {
    void deletePostRequest(state, postId).then((next) => {
      setState(next);
      if (activeThreadId === postId) setActiveThreadId(null);
      notify("Post deleted");
    });
  };

  const handleHidePost = (postId: string) => {
    void hidePostRequest(state, postId).then((next) => {
      setState(next);
      if (activeThreadId === postId) setActiveThreadId(null);
      notify("Post hidden from your feed");
    });
  };

  const handleBlockAuthor = (post: CommPost) => {
    void blockAuthorRequest(state, post.authorId).then((next) => {
      setState(next);
      if (activeThreadId === post.id) setActiveThreadId(null);
      notify(post.isAnonymous ? "Blocked anonymous author" : `Blocked @${post.authorHandle}`);
    });
  };

  const handleReportPost = async (
    post: CommPost,
    payload: { reason: string; details: string; blockAuthor: boolean }
  ) => {
    const next = await reportPostRequest(state, post.id, {
      reason: payload.reason,
      details: payload.details,
      reporterId: me.id,
      blockAuthor: payload.blockAuthor,
    });
    setState(next);
    if (activeThreadId === post.id) setActiveThreadId(null);
    notify("Report submitted for moderation review and post hidden.");
  };

  const handleCreatePost = async (payload: {
    text: string;
    threadParts: string[];
    isGhost: boolean;
    isAnonymous: boolean;
    mediaUrl?: string;
    hashtags: string[];
    communityId: string | null;
    quotePostId: string | null;
    pollOptions: string[];
  }) => {
    const next = await createPostRequest(state, {
      ...payload,
      authorId: me.id,
      authorHandle: me.username,
      authorName: me.displayName,
      authorAvatarUrl: me.avatar,
    });
    setState(next);
    notify(
      payload.isAnonymous
        ? "Anonymous post published"
        : payload.isGhost
          ? "24h Ghost post published"
          : "Post published"
    );
  };

  /* ---- Helper Renderers ---- */
  const renderPostItem = (post: CommPost, showInterest = false) => (
    <PostCard
      key={post.id}
      post={post}
      authorProfile={profileMap.get(post.authorId)}
      quotedPost={post.quotePostId ? postMap.get(post.quotePostId) : undefined}
      community={post.communityId ? communityMap.get(post.communityId) : undefined}
      translatedText={translations[post.id]}
      showInterestPrompt={showInterest}
      onOpenThread={(p) => setActiveThreadId(p.id)}
      onOpenHashtag={(tag) => {
        setTopicSort("hottest");
        setScreen({ kind: "hashtag", tag });
      }}
      onOpenCommunity={(cid) => {
        setTopicSort("hottest");
        setScreen({ kind: "community", communityId: cid });
      }}
      onLike={handleLike}
      onRepost={handleRepost}
      onQuote={(p) => setComposeState({ open: true, quotePost: p })}
      onBookmark={handleBookmark}
      onVote={handleVote}
      onFollowProfile={handleFollowProfile}
      onInterestSignal={handleInterestSignal}
      onShare={(p) => setSharePostId(p.id)}
      onOpenMore={(p) => setOptionsPostId(p.id)}
    />
  );

  /* ---- Search Filtering ---- */
  const qLower = searchQuery.trim().toLowerCase();
  const hiddenSet = useMemo(() => new Set(state.hiddenPostIds || []), [state.hiddenPostIds]);
  const blockedSet = useMemo(() => new Set(state.blockedAuthorIds || []), [state.blockedAuthorIds]);

  const filteredSearchPosts = useMemo(() => {
    if (!qLower) return [];
    return state.posts.filter(
      (p) =>
        !hiddenSet.has(p.id) &&
        !blockedSet.has(p.authorId) &&
        (p.text.toLowerCase().includes(qLower) ||
          p.authorHandle.toLowerCase().includes(qLower) ||
          p.authorName.toLowerCase().includes(qLower) ||
          p.hashtags.some((h) => h.toLowerCase().includes(qLower)))
    );
  }, [state.posts, qLower, hiddenSet, blockedSet]);

  const filteredSearchProfiles = useMemo(() => {
    if (!qLower) return [];
    return state.profiles.filter(
      (p) =>
        p.handle.toLowerCase().includes(qLower) ||
        p.displayName.toLowerCase().includes(qLower) ||
        p.bio.toLowerCase().includes(qLower) ||
        (p.city || "").toLowerCase().includes(qLower)
    );
  }, [state.profiles, qLower]);

  const filteredSearchCommunities = useMemo(() => {
    if (!qLower) return [];
    return state.communities.filter(
      (c) =>
        c.name.toLowerCase().includes(qLower) ||
        c.description.toLowerCase().includes(qLower) ||
        c.hashtags.some((h) => h.includes(qLower))
    );
  }, [state.communities, qLower]);

  const ThemeIcon = themePref === "auto" ? Monitor : themePref === "dark" ? Moon : Sun;
  const themeLabel =
    themePref === "auto"
      ? `Theme: Auto (${systemDark ? "Dark" : "Light"}) — tap to switch`
      : themePref === "dark"
        ? "Theme: Dark — tap to switch"
        : "Theme: Light — tap to switch";

  /* ---- Render Center Column Based on Active Screen ---- */
  const renderCenterContent = () => {
    // 1. LIVE SPORTS EMBEDDED VIEW
    if (screen.kind === "sports") {
      return (
        <div>
          {renderFeedTabsBar()}
          <div className="ch-sports-wrap">
            <LiveSportsFeed
              embedded
              currentUser={{
                id: me.id,
                username: me.username,
                name: me.displayName,
                avatar: me.avatar,
              }}
              onOpenProfile={() => onOpenProfile?.(me.id)}
            />
          </div>
        </div>
      );
    }

    // 2. FEEDS & POPULAR COMMUNITIES HUB
    if (screen.kind === "feeds") {
      const likedCount = state.posts.filter((p) => p.liked).length;
      const savedCount = state.posts.filter((p) => p.bookmarked).length;
      const visibleCommunities = showAllCommunities
        ? state.communities
        : state.communities.slice(0, 6);

      return (
        <div className="ch-hub-view">
          <div className="ch-hub-head">
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <button
                type="button"
                className="ch-icon-btn"
                onClick={() => setScreen({ kind: "timeline", feedId: "feed-for-you" })}
                aria-label="Back to timeline"
              >
                <ArrowLeft size={20} />
              </button>
              <h1 className="ch-hub-title">Feeds</h1>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <button
                type="button"
                className={`ch-icon-btn${editingFeeds ? " is-active" : ""}`}
                onClick={() => setEditingFeeds((v) => !v)}
                aria-label="Edit pinned feeds"
                title="Edit pinned feeds"
              >
                <Edit3 size={18} />
              </button>
              <button
                type="button"
                className="ch-icon-btn"
                onClick={() => setCreateFeedOpen(true)}
                aria-label="Create custom feed"
                title="Create custom feed"
              >
                <Plus size={22} />
              </button>
            </div>
          </div>

          {/* Appearance Switcher: Automatic / Light / Dark */}
          <div>
            <div className="ch-section-row" style={{ marginBottom: 7 }}>
              <h2 className="ch-section-heading">Appearance</h2>
              <span className="ch-post-meta">
                {themePref === "auto"
                  ? `System (${systemDark ? "Dark" : "Light"})`
                  : themePref === "dark"
                    ? "Dark"
                    : "Light"}
              </span>
            </div>
            <div className="ch-theme-seg" role="radiogroup" aria-label="Community appearance">
              <button
                type="button"
                role="radio"
                aria-checked={themePref === "auto"}
                className={themePref === "auto" ? "is-active" : ""}
                onClick={() => setAndSaveTheme("auto")}
              >
                <Monitor size={15} />
                <span>Auto</span>
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={themePref === "light"}
                className={themePref === "light" ? "is-active" : ""}
                onClick={() => setAndSaveTheme("light")}
              >
                <Sun size={15} />
                <span>Light</span>
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={themePref === "dark"}
                className={themePref === "dark" ? "is-active" : ""}
                onClick={() => setAndSaveTheme("dark")}
              >
                <Moon size={15} />
                <span>Dark</span>
              </button>
            </div>
          </div>

          {/* 2-up Liked & Saved Tiles */}
          <div className="ch-hub-shortcuts">
            <button
              type="button"
              className="ch-shortcut-tile"
              onClick={() => setScreen({ kind: "timeline", feedId: "feed-liked" })}
            >
              <div>
                <div>Liked</div>
                <span className="ch-row-sub ch-tabular">{likedCount} posts</span>
              </div>
              <Heart size={20} />
            </button>
            <button
              type="button"
              className="ch-shortcut-tile"
              onClick={() => setScreen({ kind: "timeline", feedId: "feed-saved" })}
            >
              <div>
                <div>Saved</div>
                <span className="ch-row-sub ch-tabular">{savedCount} bookmarks</span>
              </div>
              <Bookmark size={20} />
            </button>
          </div>

          {/* X-Style Editorial Featured Communities Banner Strip */}
          <div className="ch-explore-comm-section">
            <div className="ch-section-row">
              <h2 className="ch-section-heading">Featured communities</h2>
              <button
                type="button"
                className="ch-text-link"
                onClick={() => setScreen({ kind: "sports" })}
              >
                Live Sports
              </button>
            </div>
            <div className="ch-comm-banner-strip">
              <button
                type="button"
                className="ch-comm-banner-card"
                onClick={() => setScreen({ kind: "sports" })}
              >
                <img
                  src="/community-media/comm_sports_arena.jpg"
                  alt="Sports"
                  className="ch-comm-banner-img"
                  loading="lazy"
                />
                <span className="ch-comm-banner-scrim" aria-hidden="true" />
                <span className="ch-comm-banner-ic" aria-hidden="true">
                  <Trophy size={15} />
                </span>
                <span className="ch-comm-banner-copy">
                  <strong>Sports</strong>
                  <span className="ch-tabular">Live scores · Topics</span>
                </span>
              </button>

              {state.communities.slice(0, 6).map((comm) => (
                <button
                  key={`banner-${comm.id}`}
                  type="button"
                  className="ch-comm-banner-card"
                  onClick={() => {
                    setTopicSort("hottest");
                    setScreen({ kind: "community", communityId: comm.id });
                  }}
                >
                  {comm.bannerImage && (
                    <img
                      src={comm.bannerImage}
                      alt={comm.name}
                      className="ch-comm-banner-img"
                      loading="lazy"
                    />
                  )}
                  <span className="ch-comm-banner-scrim" aria-hidden="true" />
                  <span className="ch-comm-banner-ic" aria-hidden="true">
                    <CategoryIcon name={comm.name} size={15} />
                  </span>
                  <span className="ch-comm-banner-copy">
                    <strong>{comm.name}</strong>
                    <span className="ch-tabular">{formatCompactCount(comm.membersCount)} members</span>
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Core & Custom Feeds */}
          <div className="ch-group-box">
            {state.feeds.map((feed) => {
              const feedCover =
                feed.id === "feed-auto-builders"
                  ? "/community-media/comm_trend_tech_1796238795433.jpg"
                  : feed.id === "feed-auto-city"
                    ? "/community-media/comm_miami_night.jpg"
                    : "";
              return (
                <div
                  key={feed.id}
                  className="ch-group-row"
                  onClick={() => {
                    if (!editingFeeds) setScreen({ kind: "timeline", feedId: feed.id });
                  }}
                  style={{ cursor: editingFeeds ? "default" : "pointer" }}
                >
                  <div className="ch-group-row-main">
                    {feedCover ? (
                      <span className="ch-feed-thumb">
                        <img src={feedCover} alt="" loading="lazy" />
                      </span>
                    ) : (
                      <span
                        className={`ch-feed-icon-box${feed.id === "feed-ghost" ? " is-ghost" : ""}`}
                      >
                        {feed.id === "feed-ghost" ? (
                          <Ghost size={18} />
                        ) : feed.id === "feed-for-you" ? (
                          <Flame size={18} />
                        ) : feed.id === "feed-following" ? (
                          <Users size={18} />
                        ) : (
                          <CategoryIcon name={feed.name} size={17} />
                        )}
                      </span>
                    )}
                    <div style={{ minWidth: 0 }}>
                      <span className="ch-row-title">{feed.name}</span>
                      <span className="ch-row-sub">
                        {feed.autoReason || feed.description}
                      </span>
                    </div>
                  </div>

                  {editingFeeds ? (
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <button
                        type="button"
                        className={`ch-action-chip${feed.pinned ? " is-selected" : ""}`}
                        onClick={() =>
                          void updateFeedRequest(state, feed.id, { pinned: !feed.pinned }).then(setState)
                        }
                      >
                        <Pin size={13} />
                        <span>{feed.pinned ? "Pinned" : "Pin"}</span>
                      </button>
                      {!feed.isCore && (
                        <button
                          type="button"
                          className="ch-icon-btn"
                          aria-label={`Delete ${feed.name}`}
                          onClick={() =>
                            void deleteFeedRequest(state, feed.id).then((next) => {
                              setState(next);
                              notify(`Removed "${feed.name}"`);
                            })
                          }
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  ) : (
                    <ChevronRight size={18} style={{ color: "var(--ch-ink-3)", flexShrink: 0 }} />
                  )}
                </div>
              );
            })}

            {/* Live Sports Core Feed Row */}
            <button
              type="button"
              className="ch-group-row"
              onClick={() => setScreen({ kind: "sports" })}
            >
              <span className="ch-group-row-main">
                <span className="ch-feed-thumb">
                  <img src="/community-media/comm_sports_arena.jpg" alt="" loading="lazy" />
                </span>
                <span style={{ minWidth: 0 }}>
                  <span className="ch-row-title">Sports</span>
                  <span className="ch-row-sub">Live scores and sports topics</span>
                </span>
              </span>
              <ChevronRight size={18} style={{ color: "var(--ch-ink-3)" }} />
            </button>
          </div>

          {/* Custom Feed Creation Card */}
          <button
            type="button"
            className="ch-group-box ch-group-row"
            onClick={() => setCreateFeedOpen(true)}
          >
            <span className="ch-group-row-main">
              <span className="ch-feed-icon-box" style={{ background: "var(--ch-primary)", color: "var(--ch-primary-ink)" }}>
                <Plus size={18} />
              </span>
              <span>
                <span className="ch-row-title">Create custom feed</span>
                <span className="ch-row-sub">Build a feed by city or topic</span>
              </span>
            </span>
            <ChevronRight size={18} style={{ color: "var(--ch-ink-3)" }} />
          </button>

          {/* Popular Communities with X-Style Cover Thumbnails & Join Controls */}
          <div>
            <div className="ch-section-row">
              <h2 className="ch-section-heading">Popular communities</h2>
              <button
                type="button"
                className="ch-text-link"
                onClick={() => setShowAllCommunities((v) => !v)}
              >
                {showAllCommunities ? "Show less" : "See all"}
              </button>
            </div>

            <div className="ch-group-box">
              {visibleCommunities.map((comm) => (
                <div
                  key={comm.id}
                  className="ch-group-row ch-comm-row"
                  onClick={() => {
                    setTopicSort("hottest");
                    setScreen({ kind: "community", communityId: comm.id });
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      setTopicSort("hottest");
                      setScreen({ kind: "community", communityId: comm.id });
                    }
                  }}
                >
                  <span className="ch-group-row-main">
                    <span className="ch-comm-thumb">
                      {comm.bannerImage ? (
                        <img src={comm.bannerImage} alt={comm.name} loading="lazy" />
                      ) : (
                        <CategoryIcon name={comm.name} size={18} />
                      )}
                    </span>
                    <span style={{ minWidth: 0, flex: 1 }}>
                      <span className="ch-row-title">{comm.name}</span>
                      <span className="ch-row-sub ch-tabular">
                        {formatCompactCount(comm.membersCount)} members · {comm.recentPostsCount} posts
                      </span>
                    </span>
                  </span>
                  <button
                    type="button"
                    className={`ch-follow-btn-sm${comm.joined ? " is-following" : ""}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleCommunity(comm.id);
                    }}
                  >
                    {comm.joined ? "Joined" : "Join"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      );
    }

    // 3. SEARCH & TRENDING HUB
    if (screen.kind === "search") {
      const visibleTrends = showAllTrends ? trendingStories : trendingStories.slice(0, 5);
      return (
        <div className="ch-hub-view">
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <button
              type="button"
              className="ch-icon-btn"
              onClick={() => setScreen({ kind: "timeline", feedId: "feed-for-you" })}
              aria-label="Back to timeline"
            >
              <ArrowLeft size={20} />
            </button>
            <div className="ch-search-box" style={{ flex: 1 }}>
              <Search size={18} style={{ color: "var(--ch-ink-3)", flexShrink: 0 }} />
              <input
                type="search"
                className="ch-search-input"
                placeholder="Search posts, #hashtags, communities, people…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                autoFocus
              />
              {searchQuery && (
                <button
                  type="button"
                  className="ch-icon-btn"
                  style={{ width: 28, height: 28, minWidth: 28, minHeight: 28 }}
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                >
                  <X size={15} />
                </button>
              )}
            </div>
          </div>

          {/* Quick Jump Topic Chips */}
          <div className="ch-chip-row">
            {["hardware", "coffee", "miami", "hypertrophy", "livemusic", "houston", "designsystems"].map(
              (tag) => (
                <button
                  key={tag}
                  type="button"
                  className="ch-action-chip"
                  onClick={() => {
                    setTopicSort("hottest");
                    setScreen({ kind: "hashtag", tag });
                  }}
                >
                  #{tag}
                </button>
              )
            )}
          </div>

          {qLower ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {filteredSearchCommunities.length > 0 && (
                <div>
                  <h2 className="ch-section-heading" style={{ marginBottom: 8 }}>
                    Communities
                  </h2>
                  <div className="ch-group-box">
                    {filteredSearchCommunities.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        className="ch-group-row"
                        onClick={() => setScreen({ kind: "community", communityId: c.id })}
                      >
                        <div>
                          <span className="ch-row-title">{c.name}</span>
                          <span className="ch-row-sub ch-tabular">
                            {formatCompactCount(c.membersCount)} members · {c.description}
                          </span>
                        </div>
                        <ChevronRight size={17} style={{ color: "var(--ch-ink-3)" }} />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {filteredSearchProfiles.length > 0 && (
                <div>
                  <h2 className="ch-section-heading" style={{ marginBottom: 8 }}>
                    People
                  </h2>
                  <div className="ch-group-box">
                    {filteredSearchProfiles.map((p) => (
                      <div key={p.id} className="ch-group-row">
                        <div className="ch-group-row-main">
                          <CommAvatar
                            name={p.displayName}
                            bg={p.avatarBg}
                            ink={p.avatarInk}
                            url={p.avatarUrl}
                            size={38}
                          />
                          <div style={{ minWidth: 0 }}>
                            <span className="ch-row-title">{p.handle}</span>
                            <span className="ch-row-sub">{p.bio}</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          className={`ch-follow-btn-sm${p.isFollowed ? " is-following" : ""}`}
                          onClick={() => handleFollowProfile(p.id)}
                        >
                          {p.isFollowed ? "Following" : "Follow"}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <h2 className="ch-section-heading" style={{ marginBottom: 8 }}>
                  Posts ({filteredSearchPosts.length})
                </h2>
                {filteredSearchPosts.length === 0 ? (
                  <div className="ch-empty">
                    <h3>No exact matches</h3>
                    <p>Try searching a hashtag or auto-build a custom feed for "{searchQuery}".</p>
                    <button
                      type="button"
                      className="ch-neutral-primary-sm"
                      onClick={() => setCreateFeedOpen(true)}
                    >
                      Create feed for "{searchQuery}"
                    </button>
                  </div>
                ) : (
                  <div style={{ margin: "0 -16px" }}>
                    {filteredSearchPosts.map((post) => renderPostItem(post, false))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <>
              <div>
                <div className="ch-trending-heading-wrap" style={{ marginBottom: 6 }}>
                  <h2 className="ch-trending-heading">Trending now</h2>
                  <span className="ch-post-meta">Live topic clusters</span>
                </div>

                <div>
                  {visibleTrends.length === 0 ? (
                    <div className="ch-empty" style={{ padding: "24px 12px" }}>
                      <h3>No trending topics yet</h3>
                      <p>Include a #hashtag in a post to start a live trend.</p>
                    </div>
                  ) : (
                    visibleTrends.map((story) => (
                      <button
                        key={story.id}
                        type="button"
                        className="ch-trend-item"
                        onClick={() => {
                          setTopicSort("hottest");
                          setScreen({ kind: "hashtag", tag: story.tag });
                        }}
                      >
                        <div className="ch-trend-copy">
                          <div className="ch-trend-cat">
                            {story.category} · #{story.tag}
                          </div>
                          <h3 className="ch-trend-headline">{story.headline}</h3>
                          <p className="ch-trend-summary">{story.summary}</p>
                          <div className="ch-trend-stats ch-tabular">
                            {formatCompactCount(story.postCount)} {story.postCount === 1 ? "post" : "posts"}
                            {story.viewsCount > 0 ? ` · ${formatCompactCount(story.viewsCount)} views` : ""}
                          </div>
                        </div>
                        {story.thumbnailUrl && (
                          <img
                            src={story.thumbnailUrl}
                            alt={story.headline}
                            className="ch-trend-thumb"
                            loading="lazy"
                          />
                        )}
                      </button>
                    ))
                  )}
                </div>

                {trendingStories.length > 5 && (
                  <button
                    type="button"
                    className="ch-text-link"
                    style={{ marginTop: 4 }}
                    onClick={() => setShowAllTrends((v) => !v)}
                  >
                    {showAllTrends ? "Show fewer trends" : "Show more"}
                  </button>
                )}
              </div>

              <div>
                <div className="ch-section-row">
                  <h2 className="ch-section-heading">Follow suggestions</h2>
                  <button
                    type="button"
                    className="ch-text-link"
                    onClick={() => setScreen({ kind: "profiles" })}
                  >
                    See all profiles
                  </button>
                </div>

                <div className="ch-group-box">
                  {state.profiles.length === 0 ? (
                    <div className="ch-group-row">
                      <span className="ch-row-sub">
                        No profiles to suggest yet. Accounts will appear here as members join.
                      </span>
                    </div>
                  ) : (
                    state.profiles.slice(0, 5).map((p) => (
                      <div key={p.id} className="ch-group-row">
                        <div className="ch-group-row-main">
                          <CommAvatar
                            name={p.displayName}
                            bg={p.avatarBg}
                            ink={p.avatarInk}
                            url={p.avatarUrl}
                            size={40}
                          />
                          <div style={{ minWidth: 0 }}>
                            <span className="ch-row-title">{p.handle}</span>
                            <span className="ch-row-sub">
                              {p.displayName} · {formatCompactCount(p.followersCount)} followers
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          className={`ch-follow-btn-sm${p.isFollowed ? " is-following" : ""}`}
                          onClick={() => handleFollowProfile(p.id)}
                        >
                          {p.isFollowed ? "Following" : "Follow"}
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      );
    }

    // 4. PROFILES DIRECTORY
    if (screen.kind === "profiles") {
      const showcase = state.profiles.slice(0, 6);
      const more = state.profiles.slice(6);
      return (
        <div className="ch-hub-view">
          <div className="ch-hub-head">
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <button
                type="button"
                className="ch-icon-btn"
                onClick={() => setScreen({ kind: "timeline", feedId: "feed-for-you" })}
                aria-label="Back to timeline"
              >
                <ArrowLeft size={20} />
              </button>
              <h1 className="ch-hub-title">Profiles</h1>
            </div>
            <button
              type="button"
              className="ch-text-link"
              onClick={() => setCreateFeedOpen(true)}
            >
              Build feed from voices
            </button>
          </div>

          {state.profiles.length === 0 ? (
            <div className="ch-empty-state">
              <strong>No community profiles yet</strong>
              <span>Member profiles will appear here as people join and post.</span>
            </div>
          ) : (
            <>
              <div className="ch-profiles-grid">
                {showcase.map((p) => (
                  <div key={p.id} className="ch-profile-tile">
                    <CommAvatar
                      name={p.displayName}
                      bg={p.avatarBg}
                      ink={p.avatarInk}
                      url={p.avatarUrl}
                      size={66}
                      showQuickFollow={!p.isFollowed}
                      onQuickFollow={() => handleFollowProfile(p.id)}
                    />
                    <span className="ch-profile-tile-handle">{p.handle}</span>
                    <span className="ch-profile-tile-bio">{p.bio}</span>
                    <button
                      type="button"
                      className={`ch-follow-btn-sm${p.isFollowed ? " is-following" : ""}`}
                      style={{ height: 30, fontSize: 12, padding: "0 12px" }}
                      onClick={() => handleFollowProfile(p.id)}
                    >
                      {p.isFollowed ? "Following" : "Follow"}
                    </button>
                  </div>
                ))}
              </div>

              <div>
                <h2 className="ch-section-heading" style={{ marginBottom: 8 }}>
                  More profiles
                </h2>
                <div className="ch-group-box">
                  {(more.length > 0 ? more : state.profiles).map((p) => (
                    <div key={p.id} className="ch-group-row">
                      <div className="ch-group-row-main">
                        <CommAvatar
                          name={p.displayName}
                          bg={p.avatarBg}
                          ink={p.avatarInk}
                          url={p.avatarUrl}
                          size={42}
                        />
                        <div style={{ minWidth: 0 }}>
                          <span className="ch-row-title">{p.handle}</span>
                          <span className="ch-row-sub">{p.bio}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        className={`ch-follow-btn-sm${p.isFollowed ? " is-following" : ""}`}
                        onClick={() => handleFollowProfile(p.id)}
                      >
                        {p.isFollowed ? "Following" : "Follow"}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      );
    }

    // 5. VISUAL HASHTAG OR COMMUNITY PAGE
    if (screen.kind === "hashtag" || screen.kind === "community") {
      const isCommunity = screen.kind === "community";
      const comm = isCommunity ? communityMap.get(screen.communityId) : undefined;
      const tag = !isCommunity ? screen.tag.toLowerCase() : "";
      const trend = !isCommunity ? trendingStories.find((t) => t.tag === tag) : undefined;

      const title = isCommunity ? comm?.name || "Community" : `#${tag}`;
      const bannerColor = isCommunity ? comm?.bannerColor || "#1e3a5f" : trend?.bannerColor || "#1f2937";
      const bannerImage = isCommunity ? comm?.bannerImage : trend?.thumbnailUrl;
      const hostHandle = isCommunity ? comm?.hostHandle || "oldtime" : trend?.hostHandle || "community";
      const description = isCommunity
        ? comm?.description || ""
        : trend?.summary || `Live notes, photography, and community posts tagged #${tag}.`;
      const isFollowing = isCommunity
        ? Boolean(comm?.joined)
        : state.followedHashtags.includes(tag);

      let pagePosts = state.posts.filter((p) => {
        if (hiddenSet.has(p.id) || blockedSet.has(p.authorId)) return false;
        if (isCommunity && comm) {
          return (
            p.communityId === comm.id ||
            p.hashtags.some((h) => comm.hashtags.includes(h.toLowerCase()))
          );
        }
        return p.hashtags.some((h) => h.toLowerCase() === tag);
      });

      if (topicSort === "media") {
        pagePosts = pagePosts.filter((p) => Boolean(p.mediaUrl));
      } else if (topicSort === "latest") {
        pagePosts = [...pagePosts].sort((a, b) => b.createdAt - a.createdAt);
      } else {
        pagePosts = [...pagePosts].sort((a, b) => b.likes + b.reposts * 2 - (a.likes + a.reposts * 2));
      }

      const viewsStat = isCommunity
        ? `${formatCompactCount(comm?.membersCount || 0)} members`
        : `${formatCompactCount(trend?.viewsCount || pagePosts.reduce((s, p) => s + p.views, 0))} views`;
      const postsStat = isCommunity
        ? `${(comm?.recentPostsCount || pagePosts.length).toLocaleString()} posts`
        : `${(trend?.postCount || pagePosts.length).toLocaleString()} notes`;

      return (
        <div>
          <section className="ch-topic-hero" style={{ background: bannerColor }}>
            {bannerImage && (
              <img src={bannerImage} alt="" className="ch-topic-hero-bg" />
            )}
            <div className="ch-topic-hero-inner">
              <div className="ch-topic-nav">
                <button
                  type="button"
                  className="ch-topic-nav-btn"
                  onClick={() => setScreen({ kind: "timeline", feedId: "feed-for-you" })}
                  aria-label="Back"
                >
                  <ArrowLeft size={19} />
                </button>
                <div style={{ display: "flex", gap: 8 }}>
                  <button
                    type="button"
                    className="ch-topic-nav-btn"
                    onClick={() => setScreen({ kind: "search" })}
                    aria-label="Search"
                  >
                    <Search size={18} />
                  </button>
                  <button
                    type="button"
                    className="ch-topic-nav-btn"
                    onClick={() => handleShare(title)}
                    aria-label="Share"
                  >
                    <Share2 size={18} />
                  </button>
                </div>
              </div>

              <div className="ch-topic-title-row">
                <div>
                  <h1 className="ch-topic-title">{title}</h1>
                  <div className="ch-topic-host">Host: @{hostHandle}</div>
                  <div className="ch-topic-stats ch-tabular">
                    {viewsStat} · {postsStat}
                  </div>
                </div>
                <button
                  type="button"
                  className={`ch-topic-follow-btn${isFollowing ? " is-following" : ""}`}
                  onClick={() => {
                    if (isCommunity && comm) handleToggleCommunity(comm.id);
                    else handleToggleHashtag(tag);
                  }}
                >
                  {isCommunity
                    ? isFollowing
                      ? "Joined"
                      : "Join"
                    : isFollowing
                      ? "Following"
                      : "Follow"}
                </button>
              </div>
              <p className="ch-topic-desc">{description}</p>
            </div>
          </section>

          <div className="ch-topic-toolbar">
            <div className="ch-topic-sorts">
              {(["hottest", "latest", "media"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  className={`ch-sort-btn${topicSort === s ? " is-active" : ""}`}
                  onClick={() => setTopicSort(s)}
                >
                  {s === "hottest" ? "Hottest" : s === "latest" ? "Latest" : "Media"}
                </button>
              ))}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <button
                type="button"
                className={`ch-icon-btn${topicLayout === "masonry" ? " is-active" : ""}`}
                style={{ width: 34, height: 34, minWidth: 34, minHeight: 34 }}
                onClick={() => setTopicLayout("masonry")}
                aria-label="Masonry grid view"
                title="Masonry grid view"
              >
                <LayoutGrid size={16} />
              </button>
              <button
                type="button"
                className={`ch-icon-btn${topicLayout === "threads" ? " is-active" : ""}`}
                style={{ width: 34, height: 34, minWidth: 34, minHeight: 34 }}
                onClick={() => setTopicLayout("threads")}
                aria-label="Post list view"
                title="Post list view"
              >
                <List size={17} />
              </button>
            </div>
          </div>

          {pagePosts.length === 0 ? (
            <div className="ch-empty">
              <h3>Be the first to post in {title}</h3>
              <p>Start a post, drop a photo, or launch a poll for everyone following {title}.</p>
            </div>
          ) : topicLayout === "masonry" ? (
            <div className="ch-masonry">
              {pagePosts.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className="ch-masonry-card"
                  onClick={() => setActiveThreadId(p.id)}
                >
                  {p.mediaUrl && (
                    <img src={p.mediaUrl} alt={p.mediaCaption || ""} className="ch-masonry-img" loading="lazy" />
                  )}
                  <div className="ch-masonry-body">
                    <p className="ch-masonry-text">{p.text}</p>
                    <div className="ch-masonry-foot">
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 5, minWidth: 0 }}>
                        <CommAvatar
                          name={p.authorName}
                          bg={p.authorAvatarBg}
                          ink={p.authorAvatarInk}
                          url={p.authorAvatarUrl}
                          size={18}
                        />
                        <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {p.authorHandle}
                        </span>
                      </span>
                      <span className="ch-tabular" style={{ display: "inline-flex", alignItems: "center", gap: 3 }}>
                        <Heart size={12} fill={p.liked ? "#ff2d55" : "none"} color={p.liked ? "#ff2d55" : "currentColor"} />
                        {formatCompactCount(p.likes)}
                      </span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div>{pagePosts.map((p) => renderPostItem(p, false))}</div>
          )}

          <div className="ch-floating-post-wrap">
            <button
              type="button"
              className="ch-floating-post-btn"
              onClick={() =>
                setComposeState({
                  open: true,
                  initialTag: isCommunity ? comm?.hashtags[0] : tag,
                  initialCommunityId: isCommunity ? comm?.id || null : null,
                })
              }
            >
              <Plus size={18} strokeWidth={2.5} />
              <span>Post now</span>
            </button>
          </div>
        </div>
      );
    }

    // 6. PRIMARY TIMELINE STREAM
    return (
      <div>
        {renderFeedTabsBar()}

        {/* Signal Dial */}
        <div className="ch-signal-bar" role="region" aria-label="Signal dial">
          <div className="ch-signal-group">
            <span className="ch-signal-label">Signal</span>
            {SIGNAL_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                className={`ch-signal-btn${signalMode === m.id ? " is-active" : ""}`}
                onClick={() => setSignalMode(m.id)}
              >
                {m.label}
              </button>
            ))}
          </div>
          {activeFeed?.isAutoGenerated && (
            <span style={{ fontSize: 12, fontWeight: 600, color: "var(--ch-ink-3)", whiteSpace: "nowrap" }}>
              Auto-curated
            </span>
          )}
        </div>

        {(activeFeedId === "feed-liked" || activeFeedId === "feed-saved") && (
          <div className="ch-ghost-banner">
            <span style={{ fontWeight: 700 }}>
              {activeFeedId === "feed-liked" ? "Your Liked posts" : "Your Saved bookmarks"}
            </span>
            <button
              type="button"
              className="ch-text-link"
              onClick={() => setScreen({ kind: "timeline", feedId: "feed-for-you" })}
            >
              Back to For you
            </button>
          </div>
        )}

        {activeFeedId === "feed-ghost" && (
          <div className="ch-ghost-banner">
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Ghost size={17} />
              <span>Posts disappear after 24 hours</span>
            </div>
            <button
              type="button"
              className="ch-neutral-primary-sm"
              onClick={() => setComposeState({ open: true, initialGhost: true })}
            >
              New ghost post
            </button>
          </div>
        )}

        {/* Inline Quick Compose Bar (Clean monochrome icon, anonymous quick action) */}
        <div
          className="ch-quick-compose"
          onClick={() =>
            setComposeState({
              open: true,
              initialGhost: activeFeedId === "feed-ghost",
            })
          }
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              setComposeState({ open: true, initialGhost: activeFeedId === "feed-ghost" });
            }
          }}
        >
          <span className="ch-compose-icon-ring" aria-hidden="true">
            <PenSquare size={17} />
          </span>
          <span className="ch-quick-compose-placeholder">
            {activeFeedId === "feed-ghost"
              ? "Write a 24h post…"
              : "What's happening?"}
          </span>
          <button
            type="button"
            className="ch-anon-quick-btn"
            aria-label="Post anonymously"
            title="Post anonymously"
            onClick={(e) => {
              e.stopPropagation();
              setComposeState({
                open: true,
                initialGhost: activeFeedId === "feed-ghost",
                initialAnonymous: true,
              });
            }}
          >
            <EyeOff size={15} />
            <span>Anon</span>
          </button>
          <button
            type="button"
            className="ch-quick-compose-btn"
            onClick={(e) => {
              e.stopPropagation();
              setComposeState({ open: true, initialGhost: activeFeedId === "feed-ghost" });
            }}
          >
            Post
          </button>
        </div>

        {/* Horizontal Suggested For You Strip */}
        {activeFeedId === "feed-for-you" && suggestedProfiles.length > 0 && (
          <section className="ch-suggested-strip" aria-label="Suggested for you">
            <div className="ch-section-row">
              <h2 className="ch-section-heading">Suggested for you</h2>
              <button
                type="button"
                className="ch-text-link"
                onClick={() => setScreen({ kind: "profiles" })}
              >
                See all
              </button>
            </div>
            <div className="ch-suggested-scroll">
              {suggestedProfiles.slice(0, 7).map((p) => (
                <article key={p.id} className="ch-suggested-card">
                  <button
                    type="button"
                    className="ch-suggested-dismiss"
                    onClick={() => handleDismissProfile(p.id)}
                    aria-label={`Dismiss ${p.handle}`}
                  >
                    <X size={14} />
                  </button>
                  <CommAvatar
                    name={p.displayName}
                    bg={p.avatarBg}
                    ink={p.avatarInk}
                    url={p.avatarUrl}
                    size={54}
                  />
                  <span className="ch-suggested-name">{p.handle}</span>
                  <span className="ch-suggested-sub">
                    {p.activityHint || `${formatCompactCount(p.followersCount)} followers`}
                  </span>
                  <button
                    type="button"
                    className={`ch-follow-btn${p.isFollowed ? " is-following" : ""}`}
                    onClick={() => handleFollowProfile(p.id)}
                  >
                    {p.isFollowed ? "Following" : "Follow"}
                  </button>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Thread Stream */}
        {!stateLoaded && timelinePosts.length === 0 ? (
          <div className="ot-duo-loader" role="status" aria-label="Loading community feed">
            <span className="ot-duo-loader-stage" aria-hidden="true">
              <i className="ot-duo-dot is-a" />
              <i className="ot-duo-dot is-b" />
            </span>
          </div>
        ) : timelinePosts.length === 0 ? (
          <div className="ch-empty">
            <h3>Nothing in this view yet</h3>
            <p>
              {signalMode !== "balanced"
                ? "Try switching your Signal dial back to Balanced, or publish the first post here."
                : "Post publicly or anonymously, or create a custom feed for your favorite topics."}
            </p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
              {signalMode !== "balanced" && (
                <button
                  type="button"
                  className="ch-interest-btn"
                  onClick={() => setSignalMode("balanced")}
                >
                  Reset Signal
                </button>
              )}
              <button
                type="button"
                className="ch-neutral-primary-sm"
                onClick={() => setComposeState({ open: true })}
              >
                New Post
              </button>
              <button
                type="button"
                className="ch-interest-btn"
                onClick={() => setComposeState({ open: true, initialAnonymous: true })}
              >
                <EyeOff size={14} />
                <span>Post Anonymously</span>
              </button>
              <button
                type="button"
                className="ch-interest-btn"
                onClick={() => setCreateFeedOpen(true)}
              >
                <Plus size={14} />
                <span>Create Feed</span>
              </button>
            </div>
          </div>
        ) : (
          <div>
            {timelinePosts.map((post, idx) =>
              renderPostItem(post, activeFeedId === "feed-for-you" && idx === 1)
            )}
          </div>
        )}

        <footer className="ch-policy-footer" aria-label="Safety and legal policies">
          <a href="/guidelines" target="_blank" rel="noopener noreferrer">Community Guidelines</a>
          <span aria-hidden="true">·</span>
          <a href="/privacy" target="_blank" rel="noopener noreferrer">Privacy</a>
          <span aria-hidden="true">·</span>
          <a href="/terms" target="_blank" rel="noopener noreferrer">Terms</a>
          <span aria-hidden="true">·</span>
          <a href="/support" target="_blank" rel="noopener noreferrer">Safety & Support</a>
        </footer>
      </div>
    );
  };

  function renderFeedTabsBar() {
    return (
      <nav className="ch-feedbar" aria-label="Pinned feeds">
        {pinnedFeeds.map((f) => {
          const isActive = screen.kind === "timeline" && screen.feedId === f.id;
          return (
            <button
              key={f.id}
              type="button"
              className={`ch-feed-tab${isActive ? " is-active" : ""}`}
              onClick={() => setScreen({ kind: "timeline", feedId: f.id })}
            >
              {f.id === "feed-ghost" && <Ghost size={14} />}
              {f.isAutoGenerated && <Sparkles size={13} />}
              <span>{f.name}</span>
            </button>
          );
        })}

        <button
          type="button"
          className={`ch-feed-tab${screen.kind === "sports" ? " is-active" : ""}`}
          onClick={() => setScreen({ kind: "sports" })}
        >
          <Radio size={14} />
          <span>Live Sports</span>
        </button>

        <button
          type="button"
          className="ch-feed-tab-add"
          onClick={() => setCreateFeedOpen(true)}
          title="Create or auto-build feed"
        >
          <Plus size={13} />
          <span>New feed</span>
        </button>
      </nav>
    );
  }

  return (
    <div className="ch-root" data-theme={resolvedTheme} data-theme-pref={themePref}>
      {/* Slim Top Header preserving previous Community buttons & colors + Auto/Dark/Light switch */}
      <header className="ch-topbar">
        <div className="ch-topbar-inner">
          <div className="ch-topbar-left">
            <button
              type="button"
              className={`ch-icon-btn${screen.kind === "feeds" ? " is-active" : ""}`}
              onClick={() =>
                setScreen(
                  screen.kind === "feeds"
                    ? { kind: "timeline", feedId: "feed-for-you" }
                    : { kind: "feeds" }
                )
              }
              aria-label="Feeds and preferences"
              title="Feeds & Preferences"
            >
              <SlidersHorizontal size={19} />
            </button>

            <button
              type="button"
              className="ch-brand-btn"
              onClick={() => setScreen({ kind: "timeline", feedId: "feed-for-you" })}
            >
              <span className="ch-brand-title">Community</span>
            </button>
          </div>

          <div className="ch-topbar-right">
            <button
              type="button"
              className="ch-icon-btn is-subtle-dark"
              onClick={cycleTheme}
              aria-label={themeLabel}
              title={themeLabel}
            >
              <ThemeIcon size={18} />
            </button>

            <button
              type="button"
              className={`ch-icon-btn${screen.kind === "search" ? " is-active" : ""}`}
              onClick={() =>
                setScreen(
                  screen.kind === "search"
                    ? { kind: "timeline", feedId: "feed-for-you" }
                    : { kind: "search" }
                )
              }
              aria-label="Search and trending"
              title="Search & Trending"
            >
              <Search size={19} />
            </button>

            <button
              type="button"
              className="ch-compose-cta"
              onClick={() => setComposeState({ open: true })}
            >
              <PenSquare size={15} />
              <span>New Post</span>
            </button>
          </div>
        </div>
      </header>

      {/* Responsive 3-Column Desktop / 1-Column Mobile Workspace */}
      <div className="ch-shell">
        {/* LEFT RAIL (Desktop >= 1080px): Feeds + Popular Communities */}
        <aside className="ch-rail-left" aria-label="Feeds and communities">
          <div className="ch-card">
            <div className="ch-card-head">
              <h2 className="ch-card-title">Your Feeds</h2>
              <button
                type="button"
                className="ch-text-link"
                onClick={() => setCreateFeedOpen(true)}
              >
                + New
              </button>
            </div>
            <div className="ch-rail-nav">
              {state.feeds.map((f) => {
                const active = screen.kind === "timeline" && screen.feedId === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    className={`ch-rail-item${active ? " is-active" : ""}`}
                    onClick={() => setScreen({ kind: "timeline", feedId: f.id })}
                  >
                    <span className="ch-rail-item-left">
                      <CategoryIcon name={f.name} size={16} />
                      <span className="ch-rail-item-name">{f.name}</span>
                    </span>
                    {f.isAutoGenerated && <Sparkles size={13} />}
                  </button>
                );
              })}

              <button
                type="button"
                className={`ch-rail-item${screen.kind === "sports" ? " is-active" : ""}`}
                onClick={() => setScreen({ kind: "sports" })}
              >
                <span className="ch-rail-item-left">
                  <Trophy size={15} />
                  <span>Live Sports</span>
                </span>
              </button>

              <button
                type="button"
                className={`ch-rail-item${screen.kind === "timeline" && screen.feedId === "feed-saved" ? " is-active" : ""}`}
                onClick={() => setScreen({ kind: "timeline", feedId: "feed-saved" })}
              >
                <span className="ch-rail-item-left">
                  <Bookmark size={15} />
                  <span>Saved</span>
                </span>
              </button>

              <button
                type="button"
                className={`ch-rail-item${screen.kind === "feeds" ? " is-active" : ""}`}
                onClick={() => setScreen({ kind: "feeds" })}
              >
                <span className="ch-rail-item-left">
                  <Compass size={15} />
                  <span>Manage feeds</span>
                </span>
              </button>
            </div>
          </div>

          <div className="ch-card">
            <div className="ch-card-head">
              <h2 className="ch-card-title">Popular communities</h2>
              <button
                type="button"
                className="ch-text-link"
                onClick={() => setScreen({ kind: "feeds" })}
              >
                All
              </button>
            </div>
            <div className="ch-rail-nav">
              {state.communities.slice(0, 6).map((c) => {
                const active = screen.kind === "community" && screen.communityId === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    className={`ch-rail-item${active ? " is-active" : ""}`}
                    onClick={() => {
                      setTopicSort("hottest");
                      setScreen({ kind: "community", communityId: c.id });
                    }}
                  >
                    <span className="ch-rail-item-left">
                      {c.bannerImage ? (
                        <img src={c.bannerImage} alt="" className="ch-rail-comm-thumb" loading="lazy" />
                      ) : (
                        <CategoryIcon name={c.name} size={16} />
                      )}
                      <span className="ch-rail-item-name">{c.name}</span>
                    </span>
                    <span
                      className="ch-tabular"
                      style={{ fontSize: 11.5, opacity: active ? 0.85 : 0.6 }}
                    >
                      {formatCompactCount(c.membersCount)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        {/* CENTER STREAM */}
        <main className="ch-center">{renderCenterContent()}</main>

        {/* RIGHT RAIL (Desktop >= 1080px): Trending Now + Follow Suggestions */}
        <aside className="ch-rail-right" aria-label="Trending and suggestions">
          <div className="ch-card">
            <div className="ch-card-head">
              <h2 className="ch-trending-heading" style={{ fontSize: 16 }}>
                Trending now
              </h2>
              <button
                type="button"
                className="ch-text-link"
                onClick={() => setScreen({ kind: "search" })}
              >
                Explore
              </button>
            </div>
            <div>
              {trendingStories.length === 0 ? (
                <p style={{ fontSize: 13, color: "var(--ch-ink-3)", margin: "6px 0" }}>
                  Live trends appear as people post with #hashtags.
                </p>
              ) : (
                trendingStories.slice(0, 4).map((story) => (
                  <button
                    key={story.id}
                    type="button"
                    className="ch-trend-item"
                    style={{ padding: "10px 0" }}
                    onClick={() => {
                      setTopicSort("hottest");
                      setScreen({ kind: "hashtag", tag: story.tag });
                    }}
                  >
                    <div className="ch-trend-copy">
                      <div className="ch-trend-cat">#{story.tag}</div>
                      <div className="ch-trend-headline" style={{ fontSize: 14 }}>
                        {story.headline}
                      </div>
                      <div className="ch-trend-stats ch-tabular">
                        {formatCompactCount(story.postCount)} {story.postCount === 1 ? "post" : "posts"}
                      </div>
                    </div>
                    {story.thumbnailUrl && (
                      <img
                        src={story.thumbnailUrl}
                        alt=""
                        className="ch-trend-thumb"
                        style={{ width: 54, height: 54 }}
                        loading="lazy"
                      />
                    )}
                  </button>
                ))
              )}
            </div>
          </div>

          <div className="ch-card">
            <div className="ch-card-head">
              <h2 className="ch-card-title">Voices to follow</h2>
              <button
                type="button"
                className="ch-text-link"
                onClick={() => setScreen({ kind: "profiles" })}
              >
                See all
              </button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {state.profiles.length === 0 ? (
                <p style={{ fontSize: 13, color: "var(--ch-ink-3)", margin: "4px 0" }}>
                  Active members will appear here as people join and post.
                </p>
              ) : (
                state.profiles.slice(0, 4).map((p) => (
                  <div
                    key={p.id}
                    style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 9, minWidth: 0 }}>
                      <CommAvatar
                        name={p.displayName}
                        bg={p.avatarBg}
                        ink={p.avatarInk}
                        url={p.avatarUrl}
                        size={36}
                      />
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 13.5, fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {p.handle}
                        </div>
                        <div style={{ fontSize: 12, color: "var(--ch-ink-3)" }}>
                          {formatCompactCount(p.followersCount)} followers
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      className={`ch-follow-btn-sm${p.isFollowed ? " is-following" : ""}`}
                      style={{ height: 30, fontSize: 12, padding: "0 11px" }}
                      onClick={() => handleFollowProfile(p.id)}
                    >
                      {p.isFollowed ? "Following" : "Follow"}
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </aside>
      </div>

      {/* MODALS / SHEETS */}
      {createFeedOpen && (
        <CreateFeedSheet
          profiles={state.profiles}
          onAutoBuild={(query) => autoBuildFeedRequest(state, query)}
          onCreate={async (feedData) => {
            const { state: next, feed } = await createFeedRequest(state, feedData);
            setState(next);
            setScreen({ kind: "timeline", feedId: feed.id });
            notify(`Feed "${feed.name}" created and pinned`);
          }}
          onClose={() => setCreateFeedOpen(false)}
        />
      )}

      {composeState.open && (
        <ComposeThreadSheet
          currentUser={me}
          communities={state.communities}
          initialTag={composeState.initialTag}
          initialCommunityId={composeState.initialCommunityId}
          initialGhost={composeState.initialGhost}
          initialAnonymous={composeState.initialAnonymous}
          quotePost={composeState.quotePost}
          onSubmit={handleCreatePost}
          onClose={() => setComposeState({ open: false })}
        />
      )}

      {activeThreadPost && (
        <ThreadDetailSheet
          post={activeThreadPost}
          authorProfile={profileMap.get(activeThreadPost.authorId)}
          quotedPost={
            activeThreadPost.quotePostId ? postMap.get(activeThreadPost.quotePostId) : undefined
          }
          currentUser={me}
          onReply={handleReply}
          onLikeReply={handleLikeReply}
          onLike={handleLike}
          onRepost={handleRepost}
          onBookmark={handleBookmark}
          onFollowProfile={handleFollowProfile}
          onShare={(p) => setSharePostId(p.id)}
          onOpenMore={(p) => setOptionsPostId(p.id)}
          onOpenInsights={(p, tab = "likes") =>
            setInsightsState({ postId: p.id, initialTab: tab })
          }
          onOpenActivity={(p) => {
            setActiveThreadId(null);
            setActivityState({ postId: p.id, returnToThread: true });
          }}
          onOpenHashtag={(tag) => {
            setTopicSort("hottest");
            setScreen({ kind: "hashtag", tag });
          }}
          onNotify={notify}
          onClose={() => setActiveThreadId(null)}
        />
      )}

      {optionsPost && (
        <PostOptionsSheet
          post={optionsPost}
          isOwner={optionsPost.authorId === me.id || optionsPost.ownerId === me.id}
          isTranslating={Boolean(translatingIds[optionsPost.id])}
          hasTranslation={Boolean(translations[optionsPost.id])}
          onOpenInsights={(tab = "likes") =>
            setInsightsState({ postId: optionsPost.id, initialTab: tab })
          }
          onOpenActivity={() =>
            setActivityState({ postId: optionsPost.id, returnToThread: false })
          }
          onTranslate={() => void handleTranslatePost(optionsPost)}
          onQuote={() => setComposeState({ open: true, quotePost: optionsPost })}
          onShare={() => setSharePostId(optionsPost.id)}
          onCopyLink={() =>
            handleShare(optionsPost.isAnonymous ? "Anonymous post" : `@${optionsPost.authorHandle}'s post`)
          }
          onNotInterested={() => handleInterestSignal(optionsPost.id, "not_interested")}
          onHidePost={() => handleHidePost(optionsPost.id)}
          onBlockAuthor={() => handleBlockAuthor(optionsPost)}
          onReport={() => setReportPostId(optionsPost.id)}
          onDelete={() => handleDeletePost(optionsPost.id)}
          onClose={() => setOptionsPostId(null)}
        />
      )}

      {reportPost && (
        <ReportPostSheet
          post={reportPost}
          onSubmit={(payload) => handleReportPost(reportPost, payload)}
          onClose={() => setReportPostId(null)}
        />
      )}

      {insightsPost && insightsState && (
        <PostInsightsSheet
          post={insightsPost}
          profiles={state.profiles}
          currentUser={me}
          initialTab={insightsState.initialTab}
          onFollowProfile={handleFollowProfile}
          onOpenActivity={() => {
            const pid = insightsPost.id;
            setInsightsState(null);
            setActivityState({ postId: pid, returnToThread: false });
          }}
          onClose={() => setInsightsState(null)}
        />
      )}

      {activityPost && activityState && (
        <PostActivitySheet
          post={activityPost}
          profiles={state.profiles}
          currentUser={me}
          onFollowProfile={handleFollowProfile}
          onOpenInsights={() => {
            const pid = activityPost.id;
            setActivityState(null);
            setInsightsState({ postId: pid, initialTab: "likes" });
          }}
          onBack={() => {
            const shouldReturn = activityState.returnToThread;
            const pid = activityPost.id;
            setActivityState(null);
            if (shouldReturn) setActiveThreadId(pid);
          }}
        />
      )}

      {sharePost && (
        <PostShareSheet
          post={sharePost}
          profiles={state.profiles}
          onRepost={handleRepost}
          onNotify={notify}
          onClose={() => setSharePostId(null)}
        />
      )}
    </div>
  );
}
