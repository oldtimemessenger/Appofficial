import React, { useState } from "react";
import {
  BadgeCheck,
  EyeOff,
  Ghost,
  Info,
  Languages,
  MoreHorizontal,
  OtBookmark,
  OtComment,
  OtHeart,
  OtRepost,
  OtShare,
  Plus,
  Quote,
  ThumbsDown,
  ThumbsUp,
} from "./icons";
import type { CommPost, CommProfile, CommunityGroup } from "./types";
import { formatCompactCount, formatGhostRemaining, formatRelativeTime } from "./communityClient";

interface AvatarProps {
  name: string;
  bg: string;
  ink: string;
  url?: string;
  size?: number;
  isAnonymous?: boolean;
  showQuickFollow?: boolean;
  onQuickFollow?: (e: React.MouseEvent) => void;
}

export function CommAvatar({
  name,
  bg,
  ink,
  url,
  size = 40,
  isAnonymous = false,
  showQuickFollow,
  onQuickFollow,
}: AvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const initial = (name || "O").trim().slice(0, 1).toUpperCase();
  const safeUrl =
    !isAnonymous && url && !imgFailed && !/^oldtime-media:/i.test(url.trim()) ? url.trim() : "";
  return (
    <span className="ch-avatar-wrap" style={{ width: size, height: size }}>
      <span
        className="ch-avatar"
        style={{
          width: size,
          height: size,
          background: isAnonymous ? "#27272a" : bg,
          color: isAnonymous ? "#e4e4e7" : ink,
          fontSize: Math.max(12, Math.round(size * 0.42)),
        }}
      >
        {isAnonymous ? (
          <EyeOff size={Math.max(12, Math.round(size * 0.46))} />
        ) : safeUrl ? (
          <img
            src={safeUrl}
            alt=""
            loading="lazy"
            onError={() => setImgFailed(true)}
          />
        ) : (
          initial
        )}
      </span>
      {!isAnonymous && showQuickFollow && onQuickFollow && (
        <button
          type="button"
          className="ch-avatar-plus"
          onClick={onQuickFollow}
          aria-label={`Follow ${name}`}
          title={`Follow ${name}`}
        >
          <Plus size={12} strokeWidth={3} />
        </button>
      )}
    </span>
  );
}

export function renderRichText(
  text: string,
  onOpenHashtag: (tag: string) => void
): React.ReactNode[] {
  const tokens = text.split(/(#[a-zA-Z0-9_]{2,32})/g);
  return tokens.map((part, idx) => {
    if (part.startsWith("#") && part.length > 2) {
      const clean = part.slice(1).toLowerCase();
      return (
        <button
          key={`${clean}-${idx}`}
          type="button"
          className="ch-inline-tag"
          onClick={(e) => {
            e.stopPropagation();
            onOpenHashtag(clean);
          }}
        >
          {part}
        </button>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

interface PostCardProps {
  post: CommPost;
  authorProfile?: CommProfile;
  quotedPost?: CommPost;
  community?: CommunityGroup;
  translatedText?: string;
  showInterestPrompt?: boolean;
  onOpenThread: (post: CommPost) => void;
  onOpenHashtag: (tag: string) => void;
  onOpenCommunity: (communityId: string) => void;
  onLike: (postId: string) => void;
  onRepost: (postId: string) => void;
  onQuote: (post: CommPost) => void;
  onBookmark: (postId: string) => void;
  onVote: (postId: string, optionId: string) => void;
  onFollowProfile: (profileId: string) => void;
  onInterestSignal: (postId: string, value: "interested" | "not_interested") => void;
  onShare: (post: CommPost) => void;
  onOpenMore: (post: CommPost) => void;
}

export function PostCard({
  post,
  authorProfile,
  quotedPost,
  community,
  translatedText,
  showInterestPrompt,
  onOpenThread,
  onOpenHashtag,
  onOpenCommunity,
  onLike,
  onRepost,
  onQuote,
  onBookmark,
  onVote,
  onFollowProfile,
  onInterestSignal,
  onShare,
  onOpenMore,
}: PostCardProps) {
  const [threadExpanded, setThreadExpanded] = useState(false);
  const [repostMenuOpen, setRepostMenuOpen] = useState(false);

  const hasThread = Boolean(post.threadParts && post.threadParts.length > 0);
  const isAnon = Boolean(post.isAnonymous);
  const canQuickFollow = Boolean(!isAnon && authorProfile && !authorProfile.isFollowed);

  const totalPollVotes = post.poll
    ? post.poll.options.reduce((sum, opt) => sum + opt.votes, 0)
    : 0;

  return (
    <>
      <article className="ch-post">
        <div className="ch-post-grid">
          <div className="ch-post-rail-col">
            <CommAvatar
              name={isAnon ? "Anonymous" : post.authorName}
              bg={post.authorAvatarBg}
              ink={post.authorAvatarInk}
              url={isAnon ? undefined : post.authorAvatarUrl}
              isAnonymous={isAnon}
              size={40}
              showQuickFollow={canQuickFollow}
              onQuickFollow={(e) => {
                e.stopPropagation();
                if (authorProfile) onFollowProfile(authorProfile.id);
              }}
            />
            {(hasThread || post.replies.length > 0) && (
              <span className="ch-thread-rail" aria-hidden="true" />
            )}
          </div>

          <div style={{ minWidth: 0 }}>
            <header className="ch-post-head">
              <div className="ch-post-author-row">
                <button
                  type="button"
                  className="ch-author-name"
                  onClick={() => onOpenThread(post)}
                >
                  <span>{isAnon ? "Anonymous" : post.authorHandle}</span>
                  {!isAnon && post.authorVerified && (
                    <span className="ch-verified" aria-label="Verified">
                      <BadgeCheck size={15} />
                    </span>
                  )}
                </button>
                <span className="ch-post-meta ch-tabular">· {formatRelativeTime(post.createdAt)}</span>
                {community && (
                  <>
                    <span className="ch-post-meta">·</span>
                    <button
                      type="button"
                      className="ch-post-comm-link"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenCommunity(community.id);
                      }}
                    >
                      {community.name}
                    </button>
                  </>
                )}
              </div>

              {post.isGhost && (
                <span className="ch-ghost-meta ch-tabular" title="Disappearing 24-hour Ghost post">
                  <Ghost size={14} />
                  <span>{formatGhostRemaining(post.expiresAt)}</span>
                </span>
              )}
            </header>

            <div className="ch-post-body" onClick={() => onOpenThread(post)}>
              {renderRichText(post.text, onOpenHashtag)}
            </div>

            {translatedText && (
              <div className="ch-translated-box">
                <div className="ch-translated-label">
                  <Languages size={13} />
                  <span>Translated</span>
                </div>
                <p>{translatedText}</p>
              </div>
            )}

            {hasThread && (
              <div>
                {threadExpanded ? (
                  <div className="ch-thread-parts">
                    {post.threadParts!.map((part, i) => (
                      <div key={i} className="ch-thread-part">
                        {renderRichText(part, onOpenHashtag)}
                      </div>
                    ))}
                  </div>
                ) : null}
                <button
                  type="button"
                  className="ch-thread-count-btn"
                  onClick={() => setThreadExpanded((v) => !v)}
                >
                  {threadExpanded
                    ? "Show less"
                    : `View full post (${post.threadParts!.length + 1} parts)`}
                </button>
              </div>
            )}

            {post.mediaUrl && (
              <div
                className="ch-post-media"
                onClick={() => onOpenThread(post)}
                style={{ cursor: "pointer" }}
              >
                <img src={post.mediaUrl} alt={post.mediaCaption || "Post media"} loading="lazy" />
                {post.mediaCaption && (
                  <div className="ch-post-media-caption">{post.mediaCaption}</div>
                )}
              </div>
            )}

            {post.poll && (
              <div className="ch-poll">
                {post.poll.options.map((opt) => {
                  const hasVoted = Boolean(post.poll?.votedOptionId);
                  const pct =
                    hasVoted && totalPollVotes > 0
                      ? Math.round((opt.votes / totalPollVotes) * 100)
                      : 0;
                  const isChosen = post.poll?.votedOptionId === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      className={`ch-poll-opt${isChosen ? " is-voted" : ""}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onVote(post.id, opt.id);
                      }}
                    >
                      {hasVoted && <span className="ch-poll-fill" style={{ width: `${pct}%` }} />}
                      <span className="ch-poll-opt-text">{opt.label}</span>
                      {hasVoted && <span className="ch-poll-opt-pct ch-tabular">{pct}%</span>}
                    </button>
                  );
                })}
                <span className="ch-poll-foot ch-tabular">
                  {totalPollVotes.toLocaleString()} votes · Live community poll
                </span>
              </div>
            )}

            {quotedPost && (
              <div
                className="ch-quote-card"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenThread(quotedPost);
                }}
              >
                <div className="ch-quote-head">
                  <CommAvatar
                    name={quotedPost.authorName}
                    bg={quotedPost.authorAvatarBg}
                    ink={quotedPost.authorAvatarInk}
                    url={quotedPost.authorAvatarUrl}
                    size={20}
                  />
                  <strong>{quotedPost.authorHandle}</strong>
                  <span className="ch-post-meta ch-tabular">
                    · {formatRelativeTime(quotedPost.createdAt)}
                  </span>
                </div>
                <div className="ch-quote-text">{quotedPost.text}</div>
              </div>
            )}

            {post.contextNote && (
              <div className="ch-context-note">
                <Info
                  size={15}
                  style={{ flexShrink: 0, marginTop: 2, color: "var(--ch-ink-3)" }}
                />
                <span>{post.contextNote}</span>
              </div>
            )}

            {/* Exact Oldtime + Bluesky Post Action Row:
                Left (evenly distributed): Reply | Repost | Like
                Right (utility cluster):   Bookmark | Share | More (···) */}
            <div className="ch-actions" style={{ position: "relative" }} aria-label="Post actions">
              <div className="ch-actions-primary">
                <button
                  type="button"
                  className="ch-act-btn ch-tabular"
                  onClick={() => onOpenThread(post)}
                  aria-label="Reply"
                >
                  <OtComment size={18} />
                  {post.replies.length > 0 && (
                    <span>{formatCompactCount(post.replies.length)}</span>
                  )}
                </button>

                <button
                  type="button"
                  className={`ch-act-btn ch-tabular${post.reposted ? " is-reposted" : ""}`}
                  onClick={() => setRepostMenuOpen((v) => !v)}
                  aria-label="Repost or Quote"
                  aria-pressed={post.reposted}
                >
                  <OtRepost size={19} />
                  {post.reposts > 0 && <span>{formatCompactCount(post.reposts)}</span>}
                </button>

                <button
                  type="button"
                  className={`ch-act-btn ch-tabular${post.liked ? " is-liked" : ""}`}
                  onClick={() => onLike(post.id)}
                  aria-label={post.liked ? "Unlike" : "Like"}
                  aria-pressed={post.liked}
                >
                  <OtHeart size={18} fill={post.liked ? "currentColor" : "none"} />
                  {post.likes > 0 && <span>{formatCompactCount(post.likes)}</span>}
                </button>
              </div>

              {repostMenuOpen && (
                <div className="ch-popover-menu">
                  <button
                    type="button"
                    className="ch-rail-item"
                    style={{ padding: "8px 10px", fontSize: 13 }}
                    onClick={() => {
                      setRepostMenuOpen(false);
                      onRepost(post.id);
                    }}
                  >
                    <span className="ch-rail-item-left">
                      <OtRepost size={15} />
                      <span>{post.reposted ? "Undo repost" : "Repost"}</span>
                    </span>
                  </button>
                  <button
                    type="button"
                    className="ch-rail-item"
                    style={{ padding: "8px 10px", fontSize: 13 }}
                    onClick={() => {
                      setRepostMenuOpen(false);
                      onQuote(post);
                    }}
                  >
                    <span className="ch-rail-item-left">
                      <Quote size={15} />
                      <span>Quote post</span>
                    </span>
                  </button>
                </div>
              )}

              <div className="ch-actions-utility">
                <button
                  type="button"
                  className={`ch-act-btn ch-act-icon-only${post.bookmarked ? " is-saved" : ""}`}
                  onClick={() => onBookmark(post.id)}
                  aria-label={post.bookmarked ? "Remove bookmark" : "Save post"}
                  aria-pressed={post.bookmarked}
                >
                  <OtBookmark size={18} fill={post.bookmarked ? "currentColor" : "none"} />
                </button>

                <button
                  type="button"
                  className="ch-act-btn ch-act-icon-only"
                  onClick={() => onShare(post)}
                  aria-label="Share post"
                >
                  <OtShare size={18} />
                </button>

                <button
                  type="button"
                  className="ch-act-btn ch-act-icon-only"
                  onClick={() => onOpenMore(post)}
                  aria-label="More post options"
                >
                  <MoreHorizontal size={18} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </article>

      {showInterestPrompt && !post.interestSignal && (
        <div className="ch-interest-card" role="region" aria-label="Feed feedback">
          <span className="ch-interest-copy">Interested in posts like this?</span>
          <div className="ch-interest-actions">
            <button
              type="button"
              className="ch-interest-btn"
              onClick={() => onInterestSignal(post.id, "interested")}
            >
              <ThumbsUp size={14} />
              <span>Interested</span>
            </button>
            <button
              type="button"
              className="ch-interest-btn"
              onClick={() => onInterestSignal(post.id, "not_interested")}
            >
              <ThumbsDown size={14} />
              <span>Not interested</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
}
