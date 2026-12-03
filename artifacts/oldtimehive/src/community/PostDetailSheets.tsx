import React, { useMemo, useState } from "react";
import {
  Activity,
  Ban,
  BarChart2,
  Check,
  ChevronLeft,
  CirclePlus,
  Copy,
  EyeOff,
  Flag,
  HeartOff,
  Languages,
  Link2,
  MessagesSquare,
  OtBookmark,
  OtComment,
  OtHeart,
  OtRepost,
  OtShare,
  Quote,
  Search,
  ShareUp,
  ShieldAlert,
  Trash2,
  X,
} from "./icons";
import type { CommCurrentUser, CommPost, CommProfile } from "./types";
import { formatCompactCount, formatRelativeTime } from "./communityClient";
import { CommAvatar } from "./PostCard";

/* ============================================================================
   DETERMINISTIC ENGAGEMENT PARTICIPANTS BUILDER
   Derives realistic, consistent people lists for Likes, Reposts & Activity
   from the live Community profiles + current user interactions + post replies.
   ============================================================================ */
interface ActivityEntry {
  key: string;
  profileId: string;
  kind: "like" | "repost" | "reply";
  username: string;
  displayName: string;
  avatarBg: string;
  avatarInk: string;
  avatarUrl?: string;
  followersCount: number;
  isFollowed: boolean;
  isSelf: boolean;
  createdAt: number;
  replyText?: string;
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function buildPostActivityEntries(
  post: CommPost,
  profiles: CommProfile[],
  currentUser: CommCurrentUser
): ActivityEntry[] {
  const entries: ActivityEntry[] = [];
  const seen = new Set<string>();
  const seed = hashSeed(post.id);

  // 1. Current user's own live actions appear at the top
  if (post.liked) {
    const key = `like:${currentUser.id}`;
    seen.add(key);
    entries.push({
      key,
      profileId: currentUser.id,
      kind: "like",
      username: currentUser.username,
      displayName: currentUser.displayName,
      avatarBg: "#17191c",
      avatarInk: "#ffffff",
      avatarUrl: currentUser.avatar || undefined,
      followersCount: 0,
      isFollowed: false,
      isSelf: true,
      createdAt: Date.now() - 20_000,
    });
  }
  if (post.reposted) {
    const key = `repost:${currentUser.id}`;
    seen.add(key);
    entries.push({
      key,
      profileId: currentUser.id,
      kind: "repost",
      username: currentUser.username,
      displayName: currentUser.displayName,
      avatarBg: "#17191c",
      avatarInk: "#ffffff",
      avatarUrl: currentUser.avatar || undefined,
      followersCount: 0,
      isFollowed: false,
      isSelf: true,
      createdAt: Date.now() - 15_000,
    });
  }

  // 2. Actual replies on the post
  post.replies.forEach((r) => {
    const key = `reply:${r.authorId}:${r.id}`;
    if (seen.has(key)) return;
    seen.add(key);
    const prof = profiles.find((p) => p.id === r.authorId);
    entries.push({
      key,
      profileId: r.authorId,
      kind: "reply",
      username: r.authorHandle,
      displayName: r.authorName,
      avatarBg: r.authorAvatarBg,
      avatarInk: r.authorAvatarInk,
      avatarUrl: r.authorAvatarUrl,
      followersCount: prof?.followersCount || 420,
      isFollowed: Boolean(prof?.isFollowed),
      isSelf: r.authorId === currentUser.id,
      createdAt: r.createdAt,
      replyText: r.text,
    });
  });

  // 3. Community voices who liked & reposted (deterministic order per post)
  const pool = profiles.filter((p) => p.id !== post.authorId);
  const rotated = pool.length
    ? [...pool.slice(seed % pool.length), ...pool.slice(0, seed % pool.length)]
    : [];

  const likeSampleCount = Math.min(rotated.length, Math.max(post.likes > 0 ? 1 : 0, Math.min(post.likes, 7)));
  for (let i = 0; i < likeSampleCount; i += 1) {
    const p = rotated[i];
    const key = `like:${p.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    entries.push({
      key,
      profileId: p.id,
      kind: "like",
      username: p.handle,
      displayName: p.displayName,
      avatarBg: p.avatarBg,
      avatarInk: p.avatarInk,
      avatarUrl: p.avatarUrl,
      followersCount: p.followersCount,
      isFollowed: p.isFollowed,
      isSelf: false,
      createdAt: Math.max(post.createdAt + 60_000, Date.now() - (i + 1) * 420_000),
    });
  }

  const repostSampleCount = Math.min(
    rotated.length,
    Math.max(post.reposts > 0 ? 1 : 0, Math.min(post.reposts, 5))
  );
  for (let i = 0; i < repostSampleCount; i += 1) {
    const p = rotated[(i + 2) % rotated.length];
    const key = `repost:${p.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    entries.push({
      key,
      profileId: p.id,
      kind: "repost",
      username: p.handle,
      displayName: p.displayName,
      avatarBg: p.avatarBg,
      avatarInk: p.avatarInk,
      avatarUrl: p.avatarUrl,
      followersCount: p.followersCount,
      isFollowed: p.isFollowed,
      isSelf: false,
      createdAt: Math.max(post.createdAt + 120_000, Date.now() - (i + 2) * 580_000),
    });
  }

  return entries;
}

/* ============================================================================
   1. POST OPTIONS SHEET (··· Menu — matching app/post-actions-menu.js)
   ============================================================================ */
interface PostOptionsSheetProps {
  post: CommPost;
  isOwner: boolean;
  isTranslating?: boolean;
  hasTranslation?: boolean;
  onOpenInsights: (tab?: "likes" | "views" | "reposts") => void;
  onOpenActivity: () => void;
  onTranslate: () => void;
  onQuote: () => void;
  onShare: () => void;
  onCopyLink: () => void;
  onNotInterested: () => void;
  onHidePost: () => void;
  onBlockAuthor: () => void;
  onReport: () => void;
  onDelete: () => void;
  onClose: () => void;
}

export function PostOptionsSheet({
  post,
  isOwner,
  isTranslating,
  hasTranslation,
  onOpenInsights,
  onOpenActivity,
  onTranslate,
  onQuote,
  onShare,
  onCopyLink,
  onNotInterested,
  onHidePost,
  onBlockAuthor,
  onReport,
  onDelete,
  onClose,
}: PostOptionsSheetProps) {
  return (
    <div className="ch-sheet-backdrop" onClick={onClose}>
      <div
        className="ch-sheet ch-co-sheet"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Post options"
      >
        <div className="ch-sheet-grab" aria-hidden="true" />
        <div className="ch-co-head">
          <div className="ch-co-preview">
            <CommAvatar
              name={post.isAnonymous ? "Anonymous" : post.authorName}
              bg={post.authorAvatarBg}
              ink={post.authorAvatarInk}
              url={post.isAnonymous ? undefined : post.authorAvatarUrl}
              isAnonymous={Boolean(post.isAnonymous)}
              size={34}
            />
            <div style={{ minWidth: 0 }}>
              <div className="ch-co-subtitle">
                {isOwner
                  ? post.isAnonymous
                    ? "Your anonymous post"
                    : "Your post"
                  : post.isAnonymous
                    ? "Anonymous post"
                    : `Post by @${post.authorHandle}`}
              </div>
              <div className="ch-co-snippet">{post.text}</div>
            </div>
          </div>
          <button type="button" className="ch-icon-btn" onClick={onClose} aria-label="Close menu">
            <X size={18} />
          </button>
        </div>

        <div className="ch-sheet-body" style={{ paddingTop: 6, gap: 10 }}>
          <div className="ch-co-card" role="group" aria-label="Insights and activity">
            <button
              type="button"
              className="ch-co-row"
              onClick={() => {
                onClose();
                onOpenInsights("likes");
              }}
            >
              <span className="ch-co-row-ic">
                <BarChart2 size={18} />
              </span>
              <span className="ch-co-row-label">Insights</span>
              <span className="ch-co-row-meta ch-tabular">
                {formatCompactCount(post.views)} views
              </span>
            </button>

            <button
              type="button"
              className="ch-co-row"
              onClick={() => {
                onClose();
                onOpenActivity();
              }}
            >
              <span className="ch-co-row-ic">
                <Activity size={18} />
              </span>
              <span className="ch-co-row-label">Post activity</span>
              <span className="ch-co-row-meta ch-tabular">
                {formatCompactCount(post.likes + post.reposts + post.replies.length)}
              </span>
            </button>
          </div>

          <div className="ch-co-card" role="group" aria-label="Post actions">
            <button
              type="button"
              className="ch-co-row"
              onClick={() => {
                onClose();
                onTranslate();
              }}
            >
              <span className="ch-co-row-ic">
                <Languages size={18} />
              </span>
              <span className="ch-co-row-label">
                {isTranslating
                  ? "Translating…"
                  : hasTranslation
                    ? "Hide translation"
                    : "Translate post"}
              </span>
            </button>

            <button
              type="button"
              className="ch-co-row"
              onClick={() => {
                onClose();
                onQuote();
              }}
            >
              <span className="ch-co-row-ic">
                <Quote size={18} />
              </span>
              <span className="ch-co-row-label">Quote post</span>
            </button>

            <button
              type="button"
              className="ch-co-row"
              onClick={() => {
                onClose();
                onShare();
              }}
            >
              <span className="ch-co-row-ic">
                <OtShare size={18} />
              </span>
              <span className="ch-co-row-label">Share post…</span>
            </button>

            <button
              type="button"
              className="ch-co-row"
              onClick={() => {
                onClose();
                onCopyLink();
              }}
            >
              <span className="ch-co-row-ic">
                <Copy size={18} />
              </span>
              <span className="ch-co-row-label">Copy link</span>
            </button>
          </div>

          <div className="ch-co-card" role="group" aria-label="Moderation">
            {isOwner ? (
              <button
                type="button"
                className="ch-co-row is-destructive"
                onClick={() => {
                  onClose();
                  onDelete();
                }}
              >
                <span className="ch-co-row-ic">
                  <Trash2 size={18} />
                </span>
                <span className="ch-co-row-label">Delete post</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="ch-co-row"
                  onClick={() => {
                    onClose();
                    onNotInterested();
                  }}
                >
                  <span className="ch-co-row-ic">
                    <HeartOff size={18} />
                  </span>
                  <span className="ch-co-row-label">Not interested</span>
                </button>
                <button
                  type="button"
                  className="ch-co-row"
                  onClick={() => {
                    onClose();
                    onHidePost();
                  }}
                >
                  <span className="ch-co-row-ic">
                    <EyeOff size={18} />
                  </span>
                  <span className="ch-co-row-label">Hide this post</span>
                </button>
                <button
                  type="button"
                  className="ch-co-row"
                  onClick={() => {
                    onClose();
                    onBlockAuthor();
                  }}
                >
                  <span className="ch-co-row-ic">
                    <Ban size={18} />
                  </span>
                  <span className="ch-co-row-label">
                    {post.isAnonymous ? "Block anonymous author" : `Block @${post.authorHandle}`}
                  </span>
                </button>
                <button
                  type="button"
                  className="ch-co-row is-destructive"
                  onClick={() => {
                    onClose();
                    onReport();
                  }}
                >
                  <span className="ch-co-row-ic">
                    <Flag size={18} />
                  </span>
                  <span className="ch-co-row-label">Report post</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   1B. REPORT POST SHEET (App Store / Google Play UGC Moderation Compliance)
   ============================================================================ */
const REPORT_REASONS = [
  "Harassment, bullying, or hate speech",
  "Spam, phishing, or scam",
  "Explicit, sexual, or NSFW content",
  "Violence, threats, or self-harm",
  "Illegal or dangerous goods / activity",
  "Privacy violation or impersonation",
];

interface ReportPostSheetProps {
  post: CommPost;
  onSubmit: (payload: { reason: string; details: string; blockAuthor: boolean }) => Promise<void>;
  onClose: () => void;
}

export function ReportPostSheet({ post, onSubmit, onClose }: ReportPostSheetProps) {
  const [reason, setReason] = useState(REPORT_REASONS[0]);
  const [details, setDetails] = useState("");
  const [blockAuthor, setBlockAuthor] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      await onSubmit({ reason, details: details.trim(), blockAuthor });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="ch-sheet-backdrop" onClick={onClose}>
      <div
        className="ch-sheet ch-co-sheet"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Report post"
      >
        <div className="ch-sheet-grab" aria-hidden="true" />
        <header className="ch-sheet-head">
          <button type="button" className="ch-sheet-cancel" onClick={onClose}>
            Cancel
          </button>
          <h2 className="ch-sheet-title">Report post</h2>
          <span style={{ width: 52 }} />
        </header>

        <div className="ch-sheet-body" style={{ gap: 12 }}>
          <div className="ch-moderation-note">
            <ShieldAlert size={16} />
            <span>
              Reports are reviewed within 24 hours. Reported posts are hidden from your feed immediately, and repeat violations lead to removal and account suspension.
            </span>
          </div>

          <div className="ch-report-reasons" role="radiogroup" aria-label="Reason for reporting">
            {REPORT_REASONS.map((item) => {
              const selected = reason === item;
              return (
                <button
                  key={item}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  className={`ch-report-opt${selected ? " is-selected" : ""}`}
                  onClick={() => setReason(item)}
                >
                  <span>{item}</span>
                  <span className="ch-pa-radio" aria-hidden="true" />
                </button>
              );
            })}
          </div>

          <textarea
            className="ch-textarea"
            rows={2}
            maxLength={400}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="Optional details for our moderation team…"
            style={{
              padding: "10px 12px",
              borderRadius: 12,
              border: "1px solid var(--ch-border)",
              background: "var(--ch-surface-alt)",
            }}
          />

          <label className="ch-report-block-toggle">
            <input
              type="checkbox"
              checked={blockAuthor}
              onChange={(e) => setBlockAuthor(e.target.checked)}
            />
            <span>
              Also block {post.isAnonymous ? "this anonymous author" : `@${post.authorHandle}`} from my feed
            </span>
          </label>
        </div>

        <footer className="ch-sheet-foot" style={{ justifyContent: "space-between", gap: 10 }}>
          <a
            href="/guidelines"
            target="_blank"
            rel="noopener noreferrer"
            className="ch-text-link"
            style={{ fontSize: 12.5 }}
          >
            Community Guidelines
          </a>
          <button
            type="button"
            className="ch-primary-btn"
            style={{ width: "auto", padding: "0 18px" }}
            disabled={submitting}
            onClick={() => void handleSubmit()}
          >
            {submitting ? "Submitting…" : "Submit report"}
          </button>
        </footer>
      </div>
    </div>
  );
}

/* ============================================================================
   2. POST INSIGHTS SHEET (Likes, Views & Reposts — matching post-engagement-sheet.js)
   ============================================================================ */
interface PostInsightsSheetProps {
  post: CommPost;
  profiles: CommProfile[];
  currentUser: CommCurrentUser;
  initialTab?: "likes" | "views" | "reposts";
  onFollowProfile: (profileId: string) => void;
  onOpenActivity: () => void;
  onClose: () => void;
}

export function PostInsightsSheet({
  post,
  profiles,
  currentUser,
  initialTab = "likes",
  onFollowProfile,
  onOpenActivity,
  onClose,
}: PostInsightsSheetProps) {
  const [tab, setTab] = useState<"likes" | "views" | "reposts">(initialTab);
  const [query, setQuery] = useState("");

  const allEntries = useMemo(
    () => buildPostActivityEntries(post, profiles, currentUser),
    [post, profiles, currentUser]
  );

  const visiblePeople = useMemo(() => {
    const kind = tab === "reposts" ? "repost" : "like";
    const list = allEntries.filter((item) => item.kind === kind);
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (item) =>
        item.displayName.toLowerCase().includes(q) ||
        item.username.toLowerCase().includes(q)
    );
  }, [allEntries, tab, query]);

  const totalInteractions =
    post.likes + post.replies.length + post.reposts + (post.bookmarked ? 1 : 0);
  const engagementRate =
    post.views > 0 ? ((totalInteractions / post.views) * 100).toFixed(1) : "0.0";

  return (
    <div className="ch-sheet-backdrop" onClick={onClose}>
      <div
        className="ch-sheet ch-eng-sheet"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={tab === "reposts" ? "Reposts" : "Likes and views"}
      >
        <div className="ch-sheet-grab" aria-hidden="true" />
        <header className="ch-sheet-head">
          <h2 className="ch-sheet-title">
            {tab === "reposts" ? "Reposts" : "Likes and views"}
          </h2>
          <button
            type="button"
            className="ch-icon-btn"
            onClick={onClose}
            aria-label="Close insights"
          >
            <X size={18} />
          </button>
        </header>

        {/* 3 Metric Tabs (Likes | Views | Reposts) */}
        <div className="ch-eng-metrics" role="tablist" aria-label="Post engagement">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "likes"}
            className={`ch-eng-metric${tab === "likes" ? " is-selected" : ""}`}
            onClick={() => {
              setTab("likes");
              setQuery("");
            }}
          >
            <span className="ch-eng-metric-val ch-tabular">
              <OtHeart size={18} fill={tab === "likes" ? "currentColor" : "none"} />
              <b>{post.likes.toLocaleString()}</b>
            </span>
            <span className="ch-eng-metric-lbl">Likes</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={tab === "views"}
            className={`ch-eng-metric${tab === "views" ? " is-selected" : ""}`}
            onClick={() => {
              setTab("views");
              setQuery("");
            }}
          >
            <span className="ch-eng-metric-val ch-tabular">
              <BarChart2 size={18} />
              <b>{post.views.toLocaleString()}</b>
            </span>
            <span className="ch-eng-metric-lbl">Views</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={tab === "reposts"}
            className={`ch-eng-metric${tab === "reposts" ? " is-selected" : ""}`}
            onClick={() => {
              setTab("reposts");
              setQuery("");
            }}
          >
            <span className="ch-eng-metric-val ch-tabular">
              <OtRepost size={18} />
              <b>{post.reposts.toLocaleString()}</b>
            </span>
            <span className="ch-eng-metric-lbl">Reposts</span>
          </button>
        </div>

        <div className="ch-sheet-body" style={{ minHeight: 280 }}>
          {tab === "views" ? (
            <div className="ch-eng-views-wrap">
              <div className="ch-eng-view-summary">
                <b className="ch-tabular">{post.views.toLocaleString()} views</b>
                <p>Viewer names aren’t available; only the total is shown.</p>
              </div>

              <div className="ch-eng-breakdown">
                <div className="ch-eng-breakdown-head">
                  <h3>Engagement</h3>
                  <span className="ch-post-meta ch-tabular">{engagementRate}% rate</span>
                </div>
                <div className="ch-eng-stat-grid">
                  <div className="ch-eng-stat-cell">
                    <OtHeart size={17} />
                    <b className="ch-tabular">{post.likes.toLocaleString()}</b>
                    <span>Likes</span>
                  </div>
                  <div className="ch-eng-stat-cell">
                    <OtComment size={17} />
                    <b className="ch-tabular">{post.replies.length.toLocaleString()}</b>
                    <span>Replies</span>
                  </div>
                  <div className="ch-eng-stat-cell">
                    <OtRepost size={17} />
                    <b className="ch-tabular">{post.reposts.toLocaleString()}</b>
                    <span>Reposts</span>
                  </div>
                  <div className="ch-eng-stat-cell">
                    <OtBookmark size={17} />
                    <b className="ch-tabular">
                      {(Math.max(0, Math.round(post.likes * 0.14)) + (post.bookmarked ? 1 : 0)).toLocaleString()}
                    </b>
                    <span>Saves</span>
                  </div>
                </div>
                <div className="ch-eng-total-row">
                  <span>Total interactions</span>
                  <b className="ch-tabular">{totalInteractions.toLocaleString()}</b>
                </div>
              </div>

              <button
                type="button"
                className="ch-eng-activity-link"
                onClick={() => {
                  onClose();
                  onOpenActivity();
                }}
              >
                <span>Open full post activity</span>
                <Activity size={16} />
              </button>
            </div>
          ) : (
            <>
              <div className="ch-eng-list-head">
                <h3>{tab === "reposts" ? "Reposted by" : "Liked by"}</h3>
                <button
                  type="button"
                  className="ch-text-link"
                  onClick={() => {
                    onClose();
                    onOpenActivity();
                  }}
                >
                  All activity
                </button>
              </div>

              <div className="ch-search-box" style={{ height: 40 }}>
                <Search size={16} style={{ color: "var(--ch-ink-3)", flexShrink: 0 }} />
                <input
                  type="search"
                  className="ch-search-input"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={`Search people who ${tab === "reposts" ? "reposted" : "liked"} this post`}
                />
                {query && (
                  <button
                    type="button"
                    className="ch-icon-btn"
                    style={{ width: 28, height: 28, minWidth: 28, minHeight: 28 }}
                    onClick={() => setQuery("")}
                    aria-label="Clear search"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              {visiblePeople.length === 0 ? (
                <div className="ch-empty" style={{ padding: "28px 12px" }}>
                  <p>
                    {query
                      ? "No people match your search."
                      : tab === "reposts"
                        ? "No reposts yet."
                        : "No likes yet."}
                  </p>
                </div>
              ) : (
                <div className="ch-group-box">
                  {visiblePeople.map((person) => (
                    <div key={person.key} className="ch-group-row">
                      <div className="ch-group-row-main">
                        <CommAvatar
                          name={person.displayName}
                          bg={person.avatarBg}
                          ink={person.avatarInk}
                          url={person.avatarUrl}
                          size={38}
                        />
                        <div style={{ minWidth: 0 }}>
                          <span className="ch-row-title">{person.displayName}</span>
                          <span className="ch-row-sub">@{person.username}</span>
                        </div>
                      </div>
                      {!person.isSelf && (
                        <button
                          type="button"
                          className={`ch-follow-btn-sm${person.isFollowed ? " is-following" : ""}`}
                          onClick={() => onFollowProfile(person.profileId)}
                        >
                          {person.isFollowed ? "Following" : "Follow"}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   3. POST ACTIVITY SHEET (matching openPostActivitySheet in app/app.js)
   ============================================================================ */
interface PostActivitySheetProps {
  post: CommPost;
  profiles: CommProfile[];
  currentUser: CommCurrentUser;
  onFollowProfile: (profileId: string) => void;
  onOpenInsights: () => void;
  onBack: () => void;
}

export function PostActivitySheet({
  post,
  profiles,
  currentUser,
  onFollowProfile,
  onOpenInsights,
  onBack,
}: PostActivitySheetProps) {
  const [sortMode, setSortMode] = useState<"default" | "recent">("default");
  const [sortModalOpen, setSortModalOpen] = useState(false);
  const [filterKind, setFilterKind] = useState<"all" | "like" | "repost" | "reply">("all");

  const entries = useMemo(() => {
    const raw = buildPostActivityEntries(post, profiles, currentUser);
    const filtered = filterKind === "all" ? raw : raw.filter((e) => e.kind === filterKind);
    const copy = [...filtered];
    if (sortMode === "recent") {
      copy.sort((a, b) => b.createdAt - a.createdAt);
    } else {
      copy.sort((a, b) => b.followersCount - a.followersCount);
    }
    return copy;
  }, [post, profiles, currentUser, sortMode, filterKind]);

  return (
    <div className="ch-sheet-backdrop" onClick={onBack}>
      <div
        className="ch-sheet ch-pa-sheet"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Post activity"
      >
        <header className="ch-sheet-head">
          <button
            type="button"
            className="ch-icon-btn"
            onClick={onBack}
            aria-label="Back"
          >
            <ChevronLeft size={21} />
          </button>
          <h2 className="ch-sheet-title">Post activity</h2>
          <button
            type="button"
            className="ch-sheet-cancel"
            style={{ color: "var(--ch-ink)", fontWeight: 700 }}
            onClick={() => setSortModalOpen(true)}
          >
            Sort
          </button>
        </header>

        <div className="ch-sheet-body" style={{ minHeight: 340 }}>
          {/* Quoted Post Preview Card */}
          <article className="ch-pa-quote">
            <div className="ch-pa-quote-head">
              <CommAvatar
                name={post.authorName}
                bg={post.authorAvatarBg}
                ink={post.authorAvatarInk}
                url={post.authorAvatarUrl}
                size={24}
              />
              <b>{post.authorHandle}</b>
              <span className="ch-post-meta ch-tabular">{formatRelativeTime(post.createdAt)}</span>
              <button
                type="button"
                className="ch-text-link"
                style={{ marginLeft: "auto", fontSize: 12 }}
                onClick={onOpenInsights}
              >
                Insights
              </button>
            </div>
            <p className="ch-pa-quote-text">{post.text}</p>
          </article>

          {/* Activity Filter Chips */}
          <div className="ch-chip-row">
            {(
              [
                { id: "all", label: "All" },
                { id: "like", label: `Likes (${formatCompactCount(post.likes)})` },
                { id: "repost", label: `Reposts (${formatCompactCount(post.reposts)})` },
                { id: "reply", label: `Replies (${formatCompactCount(post.replies.length)})` },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                className={`ch-action-chip ch-tabular${filterKind === f.id ? " is-selected" : ""}`}
                onClick={() => setFilterKind(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Activity Rows */}
          {entries.length === 0 ? (
            <div className="ch-empty" style={{ padding: "32px 12px" }}>
              <p>No post activity yet. Likes, reposts, and replies will show up here.</p>
            </div>
          ) : (
            <div className="ch-pa-list">
              {entries.map((item) => (
                <div key={item.key} className="ch-pa-row">
                  <div className="ch-pa-person">
                    <span className="ch-pa-av-wrap">
                      <CommAvatar
                        name={item.displayName}
                        bg={item.avatarBg}
                        ink={item.avatarInk}
                        url={item.avatarUrl}
                        size={40}
                      />
                      <span
                        className={`ch-pa-badge ${
                          item.kind === "repost"
                            ? "is-repost"
                            : item.kind === "reply"
                              ? "is-reply"
                              : "is-like"
                        }`}
                        aria-hidden="true"
                      >
                        {item.kind === "repost" ? (
                          <OtRepost size={10} strokeWidth={2.4} />
                        ) : item.kind === "reply" ? (
                          <OtComment size={10} strokeWidth={2.2} />
                        ) : (
                          <OtHeart size={10} fill="currentColor" strokeWidth={2} />
                        )}
                      </span>
                    </span>
                    <div className="ch-pa-copy">
                      <div className="ch-pa-top">
                        <b>{item.username}</b>
                        <span className="ch-post-meta ch-tabular">
                          {formatRelativeTime(item.createdAt)}
                        </span>
                      </div>
                      {item.displayName.toLowerCase() !== item.username.toLowerCase() && (
                        <span className="ch-pa-sub">{item.displayName}</span>
                      )}
                      {item.replyText ? (
                        <span className="ch-pa-reply-snippet">“{item.replyText}”</span>
                      ) : item.followersCount > 0 ? (
                        <span className="ch-pa-followers ch-tabular">
                          {formatCompactCount(item.followersCount)} followers
                        </span>
                      ) : null}
                    </div>
                  </div>
                  {!item.isSelf && (
                    <button
                      type="button"
                      className={`ch-follow-btn-sm${item.isFollowed ? " is-following" : ""}`}
                      onClick={() => onFollowProfile(item.profileId)}
                    >
                      {item.isFollowed ? "Following" : "Follow"}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Sort Radio Sheet Overlay (Default vs Most recent) */}
        {sortModalOpen && (
          <div className="ch-pa-sort-overlay" onClick={() => setSortModalOpen(false)}>
            <div
              className="ch-pa-sort-sheet"
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label="Sort post activity"
            >
              <div className="ch-sheet-grab" aria-hidden="true" />
              <div className="ch-co-card" role="radiogroup" aria-label="Sort order">
                <button
                  type="button"
                  role="radio"
                  aria-checked={sortMode === "default"}
                  className={`ch-pa-sort-opt${sortMode === "default" ? " is-selected" : ""}`}
                  onClick={() => {
                    setSortMode("default");
                    setSortModalOpen(false);
                  }}
                >
                  <span>Default</span>
                  <span className="ch-pa-radio" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={sortMode === "recent"}
                  className={`ch-pa-sort-opt${sortMode === "recent" ? " is-selected" : ""}`}
                  onClick={() => {
                    setSortMode("recent");
                    setSortModalOpen(false);
                  }}
                >
                  <span>Most recent</span>
                  <span className="ch-pa-radio" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
   4. POST SHARE SHEET (matching renderShareSheet in app/saved-sheets.js)
   ============================================================================ */
interface PostShareSheetProps {
  post: CommPost;
  profiles: CommProfile[];
  onRepost: (postId: string) => void;
  onNotify: (msg: string) => void;
  onClose: () => void;
}

export function PostShareSheet({
  post,
  profiles,
  onRepost,
  onNotify,
  onClose,
}: PostShareSheetProps) {
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [note, setNote] = useState("");

  const filteredPeople = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return profiles;
    return profiles.filter(
      (p) =>
        p.displayName.toLowerCase().includes(q) || p.handle.toLowerCase().includes(q)
    );
  }, [profiles, search]);

  const toggleRecipient = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const buildShareUrl = () => {
    try {
      const url = new URL(window.location.href);
      url.hash = `post=${encodeURIComponent(post.id)}`;
      return url.toString();
    } catch {
      return `https://oldtimehive.pages.dev/#post=${encodeURIComponent(post.id)}`;
    }
  };

  const copyLink = () => {
    const url = buildShareUrl();
    try {
      void navigator.clipboard?.writeText(url);
    } catch {
      // Optional in sandboxed iframe
    }
    onNotify("Link copied");
    onClose();
  };

  const handleNativeShare = async () => {
    const url = buildShareUrl();
    const shareText = `@${post.authorHandle}: ${post.text.slice(0, 140)}`;
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: `Post by @${post.authorHandle}`,
          text: shareText,
          url,
        });
        onClose();
        return;
      } catch {
        // User dismissed or unsupported — fall back to copy
      }
    }
    copyLink();
  };

  const handleCopyQuote = () => {
    const url = buildShareUrl();
    const shareText = `@${post.authorHandle}: ${post.text.slice(0, 140)} ${url}`;
    try {
      void navigator.clipboard?.writeText(shareText);
    } catch {
      // Ignore clipboard fallback
    }
    onNotify("Post text & link copied");
    onClose();
  };

  const handleSendToSelected = () => {
    if (!selectedIds.length) return;
    const names = selectedIds
      .map((id) => profiles.find((p) => p.id === id)?.handle)
      .filter(Boolean);
    const summary =
      names.length === 1
        ? `Sent post to @${names[0]}`
        : `Sent post to ${names.length} people`;
    onNotify(note.trim() ? `${summary} with a note` : summary);
    onClose();
  };

  return (
    <div className="ch-sheet-backdrop" onClick={onClose}>
      <div
        className="ch-sheet ch-share-sheet"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Share post"
      >
        <div className="ch-sheet-grab" aria-hidden="true" />

        {/* Top Search + Close */}
        <div className="ch-share-top">
          <div className="ch-search-box" style={{ flex: 1, height: 40 }}>
            <Search size={16} style={{ color: "var(--ch-ink-3)", flexShrink: 0 }} />
            <input
              type="search"
              className="ch-search-input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search"
              aria-label="Search people to share with"
            />
          </div>
          <button
            type="button"
            className="ch-icon-btn"
            onClick={onClose}
            aria-label="Close share sheet"
          >
            <X size={18} />
          </button>
        </div>

        <div className="ch-sheet-body" style={{ paddingTop: 4, gap: 14 }}>
          {/* Community Text Snapshot Card (exact Oldtime preview) */}
          <div className="ch-share-snapshot">
            <div className="ch-share-snap-head">
              <CommAvatar
                name={post.authorName}
                bg={post.authorAvatarBg}
                ink={post.authorAvatarInk}
                url={post.authorAvatarUrl}
                size={34}
              />
              <div style={{ minWidth: 0 }}>
                <div className="ch-row-title" style={{ fontSize: 13.5 }}>
                  {post.authorName}
                </div>
                <div className="ch-post-meta ch-tabular">
                  @{post.authorHandle} · {formatRelativeTime(post.createdAt)}
                </div>
              </div>
            </div>
            <p className="ch-share-snap-copy">{post.text}</p>
            <div className="ch-share-snap-metrics ch-tabular">
              <span className={post.liked ? "is-liked" : ""}>
                <OtHeart size={13} fill={post.liked ? "currentColor" : "none"} />
                <b>{formatCompactCount(post.likes)}</b>
              </span>
              <span className={post.reposted ? "is-reposted" : ""}>
                <OtRepost size={13} />
                <b>{formatCompactCount(post.reposts)}</b>
              </span>
              <span>
                <OtComment size={13} />
                <b>{formatCompactCount(post.replies.length)}</b>
              </span>
              <span>
                <BarChart2 size={13} />
                <b>{formatCompactCount(post.views)}</b>
              </span>
              <span className={post.bookmarked ? "is-saved" : ""}>
                <OtBookmark size={13} fill={post.bookmarked ? "currentColor" : "none"} />
              </span>
            </div>
          </div>

          {/* People Grid */}
          <div className="ch-share-people-grid" aria-label="People to share with">
            {filteredPeople.slice(0, 8).map((person) => {
              const selected = selectedIds.includes(person.id);
              return (
                <button
                  key={person.id}
                  type="button"
                  className={`ch-share-person${selected ? " is-selected" : ""}`}
                  onClick={() => toggleRecipient(person.id)}
                  aria-pressed={selected}
                >
                  <span className="ch-share-face">
                    <CommAvatar
                      name={person.displayName}
                      bg={person.avatarBg}
                      ink={person.avatarInk}
                      url={person.avatarUrl}
                      size={54}
                    />
                    {selected && (
                      <span className="ch-share-check" aria-hidden="true">
                        <Check size={12} strokeWidth={3} />
                      </span>
                    )}
                  </span>
                  <span className="ch-share-name">{person.displayName.split(" ")[0]}</span>
                </button>
              );
            })}
          </div>

          {selectedIds.length > 0 && (
            <div className="ch-share-compose">
              <input
                type="text"
                className="ch-input-pill"
                style={{ borderRadius: 999 }}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSendToSelected();
                }}
                placeholder="Write a message..."
              />
              <button
                type="button"
                className="ch-neutral-primary-sm"
                style={{ height: 38, padding: "0 18px" }}
                onClick={handleSendToSelected}
              >
                Send
              </button>
            </div>
          )}
        </div>

        {/* Bottom Share Action Dock (Oldtime circular orbs) */}
        <div className="ch-share-dock" role="group" aria-label="Share actions">
          <button
            type="button"
            className="ch-share-orb-btn"
            onClick={() => {
              onNotify("Added post card to your Story");
              onClose();
            }}
          >
            <span className="ch-share-orb">
              <CirclePlus size={21} />
            </span>
            <span>Add to story</span>
          </button>

          <button type="button" className="ch-share-orb-btn" onClick={copyLink}>
            <span className="ch-share-orb">
              <Link2 size={21} />
            </span>
            <span>Copy link</span>
          </button>

          <button type="button" className="ch-share-orb-btn" onClick={handleCopyQuote}>
            <span className="ch-share-orb">
              <OtComment size={21} />
            </span>
            <span>Copy quote</span>
          </button>

          <button
            type="button"
            className="ch-share-orb-btn"
            onClick={() => {
              if (selectedIds.length > 0) {
                handleSendToSelected();
              } else {
                onNotify("Pick someone above to send directly in Messages");
              }
            }}
          >
            <span className="ch-share-orb is-messages">
              <MessagesSquare size={20} />
            </span>
            <span>Messages</span>
          </button>

          <button
            type="button"
            className="ch-share-orb-btn"
            onClick={() => void handleNativeShare()}
          >
            <span className="ch-share-orb">
              <ShareUp size={20} />
            </span>
            <span>Share to...</span>
          </button>

          <button
            type="button"
            className={`ch-share-orb-btn${post.reposted ? " is-active" : ""}`}
            onClick={() => {
              onRepost(post.id);
              onClose();
            }}
          >
            <span className="ch-share-orb">
              <OtRepost size={20} />
            </span>
            <span>{post.reposted ? "Reposted" : "Repost"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
