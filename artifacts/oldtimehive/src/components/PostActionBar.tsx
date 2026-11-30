import { useEffect, useRef, useState, type FormEvent, type PointerEvent as ReactPointerEvent } from 'react';
import {
  ArrowUp,
  Check,
  CornerUpLeft,
  Heart,
  ThumbsDown,
  Trash2,
  X,
} from 'lucide-react';
import { ShareBottomSheet } from './ShareBottomSheet';

function CommentIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3.5C17.19 3.5 21.4 6.86 21.4 11C21.4 15.14 17.19 18.5 12 18.5C10.75 18.5 9.55 18.32 8.48 17.95C7.1 18.95 5.5 19.65 4.2 19.9C4.95 18.65 5.25 17.35 5.02 16.02C3.5 14.7 2.6 12.95 2.6 11C2.6 6.86 6.81 3.5 12 3.5Z" />
    </svg>
  );
}

function RepostIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3.4 9.2L6.8 5.8L10.2 9.2" />
      <path d="M6.8 5.8V16C6.8 17.2 7.8 18.2 9 18.2H13.2" />
      <path d="M20.6 14.8L17.2 18.2L13.8 14.8" />
      <path d="M17.2 18.2V8C17.2 6.8 16.2 5.8 15 5.8H10.8" />
    </svg>
  );
}

function HeartActionIcon({ className, filled = false }: { className?: string; filled?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 20.5C11.65 20.5 11.3 20.38 11 20.14C6.2 16.25 2.5 12.95 2.5 8.75C2.5 5.6 5 3.4 8.05 3.4C9.8 3.4 11.28 4.25 12 5.6C12.72 4.25 14.2 3.4 15.95 3.4C19 3.4 21.5 5.6 21.5 8.75C21.5 12.95 17.8 16.25 13 20.14C12.7 20.38 12.35 20.5 12 20.5Z" />
    </svg>
  );
}

function BookmarkActionIcon({ className, filled = false }: { className?: string; filled?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5.2 5.2C5.2 3.98 6.18 3 7.4 3H16.6C17.82 3 18.8 3.98 18.8 5.2V20.5L12 15.8L5.2 20.5V5.2Z" />
    </svg>
  );
}

function ShareActionIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M13.2 4.1L21.2 11.4L13.2 18.7V14.7C8.8 14.7 5.4 16.2 3.2 19.6C3.6 12.6 7.4 8.2 13.2 8.2V4.1Z" />
    </svg>
  );
}

export interface PostComment {
  id: string;
  author: string;
  handle: string;
  initials: string;
  avatarBg: string;
  body: string;
  timestamp: string;
  likes: number;
  liked?: boolean;
  disliked?: boolean;
  isOwn?: boolean;
}

export interface PostActionBarProps {
  postId: string;
  initialLikes?: number;
  initialComments?: number;
  initialShares?: number;
  initialLiked?: boolean;
  initialSaved?: boolean;
  initialReposted?: boolean;
  postTitle?: string;
  postUrl?: string;
  initialCommentsList?: PostComment[];
  compact?: boolean;
  onLikeChange?: (liked: boolean, count: number) => void;
  onCommentClick?: (postId: string) => void;
  onShareClick?: (postId: string) => void;
  onRepostChange?: (reposted: boolean) => void;
  onSaveChange?: (saved: boolean) => void;
}

const DEFAULT_MOCK_COMMENTS: PostComment[] = [
  {
    id: 'c-1',
    author: 'Maya Lin',
    handle: 'mayalin',
    initials: 'ML',
    avatarBg: 'bg-[#e8f1ff] text-[#0066ff]',
    body: 'That golden hour lighting is unreal — save me a cold brew before tip-off!',
    timestamp: '14m',
    likes: 12,
  },
  {
    id: 'c-2',
    author: 'Devon Brooks',
    handle: 'devonb',
    initials: 'DB',
    avatarBg: 'bg-[#fef0f3] text-[#fe2c55]',
    body: 'See you at the arena tonight, section 112 is going to be loud.',
    timestamp: '38m',
    likes: 7,
  },
  {
    id: 'c-3',
    author: 'Sofia Reyes',
    handle: 'sofiar',
    initials: 'SR',
    avatarBg: 'bg-[#ecfdf5] text-[#059669]',
    body: 'Best neighborhood coffee spot in Philly hands down.',
    timestamp: '1h',
    likes: 4,
  },
];

const QUICK_REACTIONS = ['❤️', '🔥', '😂', '👏', '🙌'];

export function PostActionBar({
  postId,
  initialLikes = 0,
  initialComments = 0,
  initialShares = 0,
  initialLiked = false,
  initialSaved = false,
  initialReposted = false,
  postTitle,
  postUrl,
  initialCommentsList,
  compact = false,
  onLikeChange,
  onCommentClick,
  onShareClick,
  onRepostChange,
  onSaveChange,
}: PostActionBarProps) {
  const [liked, setLiked] = useState(initialLiked);
  const [likeCount, setLikeCount] = useState(initialLikes);
  const [saved, setSaved] = useState(initialSaved);
  const [shareCount, setShareCount] = useState(initialShares);
  const [reposted, setReposted] = useState(initialReposted);
  const [sharedRecently, setSharedRecently] = useState(false);
  const [isShareSheetOpen, setIsShareSheetOpen] = useState(false);

  const [isCommentPanelOpen, setIsCommentPanelOpen] = useState(false);
  const [comments, setComments] = useState<PostComment[]>(
    () => initialCommentsList ?? DEFAULT_MOCK_COMMENTS
  );
  const [extraCountOffset] = useState(() =>
    Math.max(0, initialComments - (initialCommentsList ?? DEFAULT_MOCK_COMMENTS).length)
  );
  const [draft, setDraft] = useState('');
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [isCommentsExpanded, setIsCommentsExpanded] = useState(false);
  const [sheetDragOffset, setSheetDragOffset] = useState(0);
  const [sheetDragHeight, setSheetDragHeight] = useState<number | null>(null);
  const [isSheetDragging, setIsSheetDragging] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const commentButtonRef = useRef<HTMLButtonElement>(null);
  const shareButtonRef = useRef<HTMLButtonElement>(null);
  const commentSheetRef = useRef<HTMLElement>(null);
  const dragStateRef = useRef<{
    pointerId: number;
    startY: number;
    startHeight: number;
    startTime: number;
    wasExpanded: boolean;
  } | null>(null);

  const totalCommentCount = comments.length + extraCountOffset;

  useEffect(() => {
    if (!isCommentPanelOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsCommentPanelOpen(false);
        commentButtonRef.current?.focus();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isCommentPanelOpen]);

  const handleLike = () => {
    const nextLiked = !liked;
    const nextCount = Math.max(0, likeCount + (nextLiked ? 1 : -1));
    setLiked(nextLiked);
    setLikeCount(nextCount);
    onLikeChange?.(nextLiked, nextCount);
  };

  const handleCommentButtonClick = () => {
    setIsCommentPanelOpen((prev) => !prev);
    onCommentClick?.(postId);
  };

  const handleCloseComments = () => {
    setIsCommentPanelOpen(false);
    setIsCommentsExpanded(false);
    setSheetDragOffset(0);
    setSheetDragHeight(null);
    setIsSheetDragging(false);
    dragStateRef.current = null;
    commentButtonRef.current?.focus();
  };

  const handleCommentSheetPointerDown = (event: ReactPointerEvent<HTMLElement>) => {
    if (event.button !== 0 && event.pointerType !== 'touch') return;
    if ((event.target as HTMLElement)?.closest?.('button, a, input, textarea')) return;
    const panel = commentSheetRef.current;
    if (!panel) return;
    const rect = panel.getBoundingClientRect();
    dragStateRef.current = {
      pointerId: event.pointerId,
      startY: event.clientY,
      startHeight: rect.height,
      startTime: Date.now(),
      wasExpanded: isCommentsExpanded,
    };
    setIsSheetDragging(true);
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Ignore pointer capture errors
    }
  };

  const handleCommentSheetPointerMove = (event: ReactPointerEvent<HTMLElement>) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const deltaY = event.clientY - drag.startY;
    const maxH = Math.min(window.innerHeight * 0.92, 780);
    const defaultH = Math.min(window.innerHeight * 0.62, 540);
    if (deltaY < 0) {
      const targetH = Math.min(maxH, drag.startHeight - deltaY);
      setSheetDragOffset(0);
      setSheetDragHeight(targetH);
    } else if (drag.wasExpanded) {
      const shrinkH = drag.startHeight - deltaY;
      if (shrinkH >= defaultH) {
        setSheetDragOffset(0);
        setSheetDragHeight(shrinkH);
      } else {
        setSheetDragHeight(defaultH);
        setSheetDragOffset(defaultH - shrinkH);
      }
    } else {
      setSheetDragHeight(null);
      setSheetDragOffset(deltaY);
    }
  };

  const handleCommentSheetPointerEnd = (event: ReactPointerEvent<HTMLElement>) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragStateRef.current = null;
    const deltaY = event.clientY - drag.startY;
    const velocityY = deltaY / Math.max(16, Date.now() - drag.startTime);
    setIsSheetDragging(false);
    setSheetDragOffset(0);
    setSheetDragHeight(null);

    if (deltaY <= -56 || velocityY <= -0.55) {
      setIsCommentsExpanded(true);
    } else if (drag.wasExpanded && (deltaY >= 220 || velocityY >= 1.25)) {
      handleCloseComments();
    } else if (drag.wasExpanded && (deltaY >= 68 || velocityY >= 0.45)) {
      setIsCommentsExpanded(false);
    } else if (deltaY >= 72 || velocityY >= 0.5) {
      handleCloseComments();
    }
  };

  const handleShare = () => {
    setIsShareSheetOpen(true);
    onShareClick?.(postId);
  };

  const handleCloseShareSheet = () => {
    setIsShareSheetOpen(false);
    shareButtonRef.current?.focus();
  };

  const markSharedActivity = () => {
    setSharedRecently(true);
    setShareCount((prev) => prev + 1);
    window.setTimeout(() => setSharedRecently(false), 1800);
  };

  const handleRepostToggle = (nextReposted: boolean) => {
    setReposted(nextReposted);
    setShareCount((prev) => Math.max(0, prev + (nextReposted ? 1 : -1)));
    if (nextReposted) {
      setSharedRecently(true);
      window.setTimeout(() => setSharedRecently(false), 1800);
    }
    onRepostChange?.(nextReposted);
  };

  const handleSave = () => {
    const nextSaved = !saved;
    setSaved(nextSaved);
    onSaveChange?.(nextSaved);
  };

  const handleToggleCommentLike = (commentId: string) => {
    setComments((prev) =>
      prev.map((item) => {
        if (item.id !== commentId) return item;
        const nextLiked = !item.liked;
        return {
          ...item,
          liked: nextLiked,
          disliked: nextLiked ? false : item.disliked,
          likes: Math.max(0, item.likes + (nextLiked ? 1 : -1)),
        };
      })
    );
  };

  const handleToggleCommentDislike = (commentId: string) => {
    setComments((prev) =>
      prev.map((item) => {
        if (item.id !== commentId) return item;
        const nextDisliked = !item.disliked;
        return {
          ...item,
          disliked: nextDisliked,
          liked: nextDisliked ? false : item.liked,
          likes: nextDisliked && item.liked ? Math.max(0, item.likes - 1) : item.likes,
        };
      })
    );
  };

  const handleReplyToComment = (handle: string) => {
    setReplyingTo(handle);
    setDraft((prev) => (prev.startsWith(`@${handle} `) ? prev : `@${handle} ${prev}`));
    inputRef.current?.focus();
  };

  const handleDeleteComment = (commentId: string) => {
    setComments((prev) => prev.filter((item) => item.id !== commentId));
  };

  const handleQuickReaction = (emoji: string) => {
    setDraft((prev) => (prev ? `${prev} ${emoji}` : emoji));
    inputRef.current?.focus();
  };

  const handleSubmitComment = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;

    const newComment: PostComment = {
      id: `c-${Date.now()}`,
      author: 'Krysti',
      handle: 'kiki',
      initials: 'KR',
      avatarBg: 'bg-[#111318] text-white',
      body: trimmed,
      timestamp: 'Just now',
      likes: 0,
      isOwn: true,
    };

    setComments((prev) => [newComment, ...prev]);
    setDraft('');
    setReplyingTo(null);
  };

  const iconClass = compact ? 'h-[18px] w-[18px]' : 'h-5 w-5';
  const buttonHeight = compact ? 'min-h-9 px-2.5 text-xs' : 'min-h-11 px-3 text-[13.5px]';
  const panelId = `comments-panel-${postId}`;

  return (
    <>
      <div
        className="-mx-1.5 flex items-center justify-between gap-1 border-t border-black/[0.06] pt-1.5"
        role="group"
        aria-label="Post actions"
      >
        <div className="flex items-center gap-1">
          <button
            ref={commentButtonRef}
            type="button"
            onClick={handleCommentButtonClick}
            aria-expanded={isCommentPanelOpen}
            aria-controls={panelId}
            aria-label={`Comments (${totalCommentCount})`}
            className={`group inline-flex ${buttonHeight} items-center gap-1.5 rounded-xl font-semibold tabular-nums transition-all duration-150 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007aff] ${
              isCommentPanelOpen
                ? 'bg-[#007aff]/10 text-[#007aff] hover:bg-[#007aff]/15'
                : 'text-[#6c727f] hover:bg-[#eff1f6] hover:text-[#111318] active:bg-[#e5e8f0]'
            }`}
          >
            <CommentIcon
              className={`${iconClass} transition-transform duration-150 group-hover:scale-105 ${
                isCommentPanelOpen ? 'text-[#007aff]' : ''
              }`}
            />
            <span>{totalCommentCount > 0 ? totalCommentCount.toLocaleString() : 'Comment'}</span>
          </button>

          <button
            type="button"
            onClick={() => handleRepostToggle(!reposted)}
            aria-pressed={reposted}
            aria-label={reposted ? 'Undo repost' : 'Repost'}
            className={`group inline-flex ${buttonHeight} items-center gap-1.5 rounded-xl font-semibold tabular-nums transition-all duration-150 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007aff] ${
              reposted
                ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100/80'
                : 'text-[#6c727f] hover:bg-[#eff1f6] hover:text-[#111318] active:bg-[#e5e8f0]'
            }`}
          >
            <RepostIcon
              className={`${iconClass} transition-transform duration-150 group-hover:scale-105 ${
                reposted ? 'text-emerald-600' : ''
              }`}
            />
            <span>Repost</span>
          </button>

          <button
            type="button"
            onClick={handleLike}
            aria-pressed={liked}
            aria-label={liked ? `Unlike post (${likeCount} likes)` : `Like post (${likeCount} likes)`}
            className={`group inline-flex ${buttonHeight} items-center gap-1.5 rounded-xl font-semibold tabular-nums transition-all duration-150 active:scale-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007aff] ${
              liked
                ? 'bg-[#fe2c55]/10 text-[#fe2c55] hover:bg-[#fe2c55]/15 active:bg-[#fe2c55]/20'
                : 'text-[#6c727f] hover:bg-[#eff1f6] hover:text-[#111318] active:bg-[#e5e8f0]'
            }`}
          >
            <HeartActionIcon
              filled={liked}
              className={`${iconClass} transition-transform duration-150 group-hover:scale-110 group-active:scale-95 ${
                liked ? 'text-[#fe2c55]' : ''
              }`}
            />
            <span>{likeCount > 0 ? likeCount.toLocaleString() : 'Like'}</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            aria-pressed={saved}
            aria-label={saved ? 'Remove from saved' : 'Save post'}
            className={`inline-flex ${compact ? 'h-9 w-9' : 'h-11 w-11'} items-center justify-center rounded-xl transition-all duration-150 active:scale-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007aff] ${
              saved
                ? 'bg-[#111318]/[0.08] text-[#111318] hover:bg-[#111318]/[0.12]'
                : 'text-[#6c727f] hover:bg-[#eff1f6] hover:text-[#111318] active:bg-[#e5e8f0]'
            }`}
          >
            <BookmarkActionIcon
              filled={saved}
              className={`${iconClass} ${saved ? 'text-[#111318]' : ''}`}
            />
          </button>
        </div>

        <button
          ref={shareButtonRef}
          type="button"
          onClick={handleShare}
          aria-expanded={isShareSheetOpen}
          aria-controls={`share-sheet-${postId}`}
          aria-label={sharedRecently ? 'Post shared' : `Share post (${shareCount})`}
          className={`group inline-flex ${buttonHeight} items-center gap-1.5 rounded-xl font-semibold tabular-nums transition-all duration-150 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007aff] ${
            sharedRecently
              ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100/80'
              : isShareSheetOpen
                ? 'bg-[#007aff]/10 text-[#007aff] hover:bg-[#007aff]/15'
                : 'text-[#6c727f] hover:bg-[#eff1f6] hover:text-[#111318] active:bg-[#e5e8f0]'
          }`}
        >
          {sharedRecently ? (
            <Check className={iconClass} strokeWidth={2} />
          ) : (
            <ShareActionIcon
              className={`${iconClass} transition-transform duration-150 group-hover:scale-105`}
            />
          )}
          <span>
            {sharedRecently ? 'Shared' : shareCount > 0 ? shareCount.toLocaleString() : 'Share'}
          </span>
        </button>
      </div>

      {isCommentPanelOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-[4px] transition-opacity sm:items-center sm:p-4"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget) handleCloseComments();
          }}
        >
          <section
            ref={commentSheetRef}
            id={panelId}
            role="dialog"
            aria-modal="true"
            aria-labelledby={`${panelId}-title`}
            style={{
              height:
                sheetDragHeight !== null
                  ? `${Math.round(sheetDragHeight)}px`
                  : isCommentsExpanded
                    ? 'min(92dvh, 780px)'
                    : 'min(62dvh, 540px)',
              transform: sheetDragOffset > 0 ? `translateY(${Math.round(sheetDragOffset)}px)` : undefined,
            }}
            className={`flex max-h-[94dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[28px] border border-black/[0.06] bg-white text-[#111318] shadow-[0_-14px_44px_rgba(10,14,24,0.2)] sm:rounded-[28px] sm:shadow-[0_24px_60px_rgba(10,14,24,0.22)] ${
              isSheetDragging ? 'transition-none select-none' : 'transition-[height,transform] duration-200 ease-out'
            }`}
          >
            {/* Single Grabber + Draggable Header */}
            <div
              onPointerDown={handleCommentSheetPointerDown}
              onPointerMove={handleCommentSheetPointerMove}
              onPointerUp={handleCommentSheetPointerEnd}
              onPointerCancel={handleCommentSheetPointerEnd}
              className="cursor-grab touch-none select-none bg-white active:cursor-grabbing"
            >
              <div className="flex justify-center pt-2.5 pb-1">
                <span className="h-[4px] w-10 rounded-full bg-[#111318]/18" aria-hidden="true" />
              </div>

              <header className="grid grid-cols-[36px_1fr_36px] items-center border-b border-black/[0.065] px-4 pt-0.5 pb-3">
                <span aria-hidden="true" />
                <div className="flex items-baseline justify-center gap-1.5">
                  <h2
                    id={`${panelId}-title`}
                    className="text-[15.5px] font-bold tracking-[-0.02em] text-[#111318]"
                  >
                    Comments
                  </h2>
                  <span className="text-xs font-semibold tabular-nums text-[#6c727f]">
                    {totalCommentCount.toLocaleString()}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleCloseComments}
                  aria-label="Close comments"
                  className="inline-flex h-8 w-8 items-center justify-center justify-self-end rounded-full bg-[#eff1f6] text-[#242833] transition-colors hover:bg-[#e4e7f0] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007aff]"
                >
                  <X className="h-4 w-4" strokeWidth={2.2} />
                </button>
              </header>
            </div>

            {/* Comment List */}
            <div className="flex-1 overflow-y-auto bg-white px-4 py-2">
              {comments.length === 0 ? (
                <div className="py-10 text-center text-sm text-[#6c727f]">
                  No comments yet. Start the conversation.
                </div>
              ) : (
                <ul className="divide-y divide-black/[0.055]">
                  {comments.map((comment) => (
                    <li key={comment.id} className="flex items-start gap-3 py-3">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold tracking-[-0.01em] ${comment.avatarBg}`}
                        aria-hidden="true"
                      >
                        {comment.initials}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline gap-1.5">
                          <span className="truncate text-[13.5px] font-semibold text-[#111318]">
                            {comment.author}
                          </span>
                          <span className="text-[11.5px] font-medium text-[#7c828f]">
                            @{comment.handle} · {comment.timestamp}
                          </span>
                        </div>

                        <p className="mt-1 text-[14px] leading-[1.45] text-[#1c2029]">
                          {comment.body}
                        </p>

                        <div className="mt-2 flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => handleReplyToComment(comment.handle)}
                            className="inline-flex min-h-7 items-center gap-1 text-xs font-semibold text-[#5d6472] transition-colors hover:text-[#111318] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007aff]"
                          >
                            <CornerUpLeft className="h-3.5 w-3.5" strokeWidth={1.9} />
                            <span>Reply</span>
                          </button>

                          {comment.isOwn && (
                            <button
                              type="button"
                              onClick={() => handleDeleteComment(comment.id)}
                              className="inline-flex min-h-7 items-center gap-1 text-xs font-semibold text-[#5d6472] transition-colors hover:text-[#fe2c55] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007aff]"
                            >
                              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.9} />
                              <span>Delete</span>
                            </button>
                          )}

                          <div className="ml-auto flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleToggleCommentLike(comment.id)}
                              aria-pressed={Boolean(comment.liked)}
                              aria-label={
                                comment.liked ? 'Unlike comment' : 'Like comment'
                              }
                              className={`inline-flex min-h-7 items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums transition-all active:scale-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007aff] ${
                                comment.liked
                                  ? 'bg-[#fe2c55]/10 text-[#fe2c55]'
                                  : 'text-[#6c727f] hover:bg-[#f2f4f8] hover:text-[#111318]'
                              }`}
                            >
                              <Heart
                                className={`h-4 w-4 ${
                                  comment.liked ? 'fill-[#fe2c55] text-[#fe2c55]' : ''
                                }`}
                                strokeWidth={1.85}
                              />
                              {comment.likes > 0 && <span>{comment.likes}</span>}
                            </button>

                            <button
                              type="button"
                              onClick={() => handleToggleCommentDislike(comment.id)}
                              aria-pressed={Boolean(comment.disliked)}
                              aria-label={
                                comment.disliked ? 'Remove dislike' : 'Dislike comment'
                              }
                              className={`inline-flex h-7 w-7 items-center justify-center rounded-full transition-all active:scale-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007aff] ${
                                comment.disliked
                                  ? 'bg-[#eceef4] text-[#111318]'
                                  : 'text-[#6c727f] hover:bg-[#f2f4f8] hover:text-[#111318]'
                              }`}
                            >
                              <ThumbsDown
                                className={`h-4 w-4 ${
                                  comment.disliked ? 'fill-[#111318] text-[#111318]' : ''
                                }`}
                                strokeWidth={1.85}
                              />
                            </button>
                          </div>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Quick Reactions Row */}
            <div className="flex items-center justify-between border-t border-black/[0.06] bg-white px-4 py-2">
              {QUICK_REACTIONS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => handleQuickReaction(emoji)}
                  aria-label={`Insert ${emoji} reaction`}
                  className="inline-flex h-8 w-10 items-center justify-center rounded-full text-base transition-transform hover:bg-[#f2f4f8] active:scale-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007aff]"
                >
                  {emoji}
                </button>
              ))}
            </div>

            {/* Apple-Inspired Pill Composer */}
            <form
              onSubmit={handleSubmitComment}
              className="border-t border-black/[0.05] bg-white px-4 pt-2 pb-4"
            >
              {replyingTo && (
                <div className="mb-2 flex items-center justify-between rounded-xl bg-[#f2f4f8] px-3 py-1.5 text-xs text-[#5d6472]">
                  <span>
                    Replying to <strong className="font-semibold text-[#111318]">@{replyingTo}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setReplyingTo(null)}
                    aria-label="Cancel reply"
                    className="rounded-full p-0.5 text-[#6c727f] hover:text-[#111318]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              <div className="flex items-center gap-2 rounded-full border border-black/[0.08] bg-[#f2f4f8] py-1 pr-1.5 pl-4 transition-all focus-within:border-[#007aff] focus-within:bg-white focus-within:ring-3 focus-within:ring-[#007aff]/15">
                <input
                  ref={inputRef}
                  type="text"
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  placeholder="Add a comment…"
                  aria-label="Add a comment"
                  maxLength={400}
                  className="min-h-9 w-full bg-transparent text-sm text-[#111318] placeholder:text-[#7c828f] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!draft.trim()}
                  aria-label="Post comment"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#fe2c55] text-white shadow-[0_3px_10px_rgba(254,44,85,0.28)] transition-all hover:bg-[#e9244b] active:scale-90 disabled:cursor-not-allowed disabled:bg-[#d1d5df] disabled:shadow-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007aff]"
                >
                  <ArrowUp className="h-4 w-4" strokeWidth={2.4} />
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
      <ShareBottomSheet
        open={isShareSheetOpen}
        postId={postId}
        postTitle={postTitle}
        postUrl={postUrl}
        reposted={reposted}
        onClose={handleCloseShareSheet}
        onCopyLink={markSharedActivity}
        onExternalShare={markSharedActivity}
        onRepostToggle={handleRepostToggle}
      />
    </>
  );
}

export default PostActionBar;
