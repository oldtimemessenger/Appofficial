import { useEffect, useState } from 'react';
import { Check, ChevronRight, Link2, Repeat2, Share2, X } from 'lucide-react';

export interface ShareBottomSheetProps {
  open: boolean;
  postId: string;
  postTitle?: string;
  postUrl?: string;
  reposted?: boolean;
  onClose: () => void;
  onCopyLink?: (url: string) => void;
  onExternalShare?: (url: string) => void;
  onRepostToggle?: (nextReposted: boolean) => void;
}

function buildPostUrl(postId: string, explicitUrl?: string): string {
  if (explicitUrl) return explicitUrl;
  if (typeof window !== 'undefined' && window.location?.origin) {
    return `${window.location.origin}/post/${encodeURIComponent(postId)}`;
  }
  return `https://oldtime.app/post/${encodeURIComponent(postId)}`;
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to legacy textarea copy
    }
  }
  if (typeof document !== 'undefined') {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    } catch {
      document.body.removeChild(textarea);
    }
  }
  return false;
}

export function ShareBottomSheet({
  open,
  postId,
  postTitle = 'Check out this post on Oldtime',
  postUrl,
  reposted = false,
  onClose,
  onCopyLink,
  onExternalShare,
  onRepostToggle,
}: ShareBottomSheetProps) {
  const [copied, setCopied] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const resolvedUrl = buildPostUrl(postId, postUrl);
  const sheetId = `share-sheet-${postId}`;

  useEffect(() => {
    if (!open) {
      setCopied(false);
      setStatusMessage(null);
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const handleCopy = async () => {
    const ok = await copyTextToClipboard(resolvedUrl);
    setCopied(true);
    setStatusMessage(ok ? 'Post link copied to clipboard.' : 'Ready to share — copy the link above.');
    onCopyLink?.(resolvedUrl);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleExternal = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: postTitle,
          text: postTitle,
          url: resolvedUrl,
        });
        setStatusMessage('Shared to external app.');
        onExternalShare?.(resolvedUrl);
        return;
      } catch (error) {
        if ((error as { name?: string })?.name === 'AbortError') {
          return;
        }
      }
    }

    await copyTextToClipboard(resolvedUrl);
    setCopied(true);
    setStatusMessage('Link copied — paste it into any app to share.');
    onExternalShare?.(resolvedUrl);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleRepost = () => {
    const nextReposted = !reposted;
    onRepostToggle?.(nextReposted);
    setStatusMessage(
      nextReposted
        ? 'Reposted to your followers on Oldtime.'
        : 'Removed your repost from Oldtime.'
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-[4px] transition-opacity sm:items-center sm:p-4"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        id={sheetId}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${sheetId}-title`}
        className="flex w-full max-w-md flex-col overflow-hidden rounded-t-[28px] border border-black/[0.06] bg-gradient-to-b from-white to-[#f6f7fb] text-[#111318] shadow-[0_-14px_44px_rgba(10,14,24,0.2)] sm:rounded-[28px] sm:shadow-[0_24px_60px_rgba(10,14,24,0.22)]"
      >
        {/* Grabber handle */}
        <div className="flex justify-center pt-2.5 pb-1">
          <span className="h-[4.5px] w-10 rounded-full bg-[#111318]/15" aria-hidden="true" />
        </div>

        {/* Header */}
        <header className="grid grid-cols-[36px_1fr_36px] items-center border-b border-black/[0.06] px-4 pt-0.5 pb-3">
          <span aria-hidden="true" />
          <h2
            id={`${sheetId}-title`}
            className="text-center text-[15.5px] font-bold tracking-[-0.02em] text-[#111318]"
          >
            Share post
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share sheet"
            className="inline-flex h-8 w-8 items-center justify-center justify-self-end rounded-full bg-[#eff1f6] text-[#242833] transition-colors hover:bg-[#e4e7f0] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007aff]"
          >
            <X className="h-4 w-4" strokeWidth={2.2} />
          </button>
        </header>

        {/* TikTok-inspired circular quick orb row */}
        <div className="px-4 pt-4 pb-2">
          <div className="grid grid-cols-3 gap-3" role="group" aria-label="Quick share options">
            <button
              type="button"
              onClick={handleRepost}
              aria-pressed={reposted}
              className="group flex flex-col items-center gap-2 rounded-2xl py-2 transition-colors hover:bg-black/[0.03] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007aff]"
            >
              <span
                className={`flex h-[54px] w-[54px] items-center justify-center rounded-full shadow-[0_3px_12px_rgba(15,23,42,0.08)] transition-transform duration-150 group-hover:scale-105 ${
                  reposted
                    ? 'bg-[#34c759] text-white'
                    : 'bg-[#e8f1ff] text-[#007aff]'
                }`}
              >
                {reposted ? (
                  <Check className="h-6 w-6" strokeWidth={2.3} />
                ) : (
                  <Repeat2 className="h-6 w-6" strokeWidth={2} />
                )}
              </span>
              <span className="text-xs font-semibold tracking-[-0.01em] text-[#111318]">
                {reposted ? 'Reposted' : 'Repost'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className="group flex flex-col items-center gap-2 rounded-2xl py-2 transition-colors hover:bg-black/[0.03] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007aff]"
            >
              <span
                className={`flex h-[54px] w-[54px] items-center justify-center rounded-full shadow-[0_3px_12px_rgba(15,23,42,0.08)] transition-transform duration-150 group-hover:scale-105 ${
                  copied
                    ? 'bg-[#111318] text-white'
                    : 'bg-[#eff1f6] text-[#242833]'
                }`}
              >
                {copied ? (
                  <Check className="h-6 w-6" strokeWidth={2.3} />
                ) : (
                  <Link2 className="h-6 w-6" strokeWidth={2} />
                )}
              </span>
              <span className="text-xs font-semibold tracking-[-0.01em] text-[#111318]">
                {copied ? 'Copied' : 'Copy link'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleExternal}
              className="group flex flex-col items-center gap-2 rounded-2xl py-2 transition-colors hover:bg-black/[0.03] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007aff]"
            >
              <span className="flex h-[54px] w-[54px] items-center justify-center rounded-full bg-[#ecfdf5] text-[#059669] shadow-[0_3px_12px_rgba(15,23,42,0.08)] transition-transform duration-150 group-hover:scale-105">
                <Share2 className="h-6 w-6" strokeWidth={2} />
              </span>
              <span className="text-xs font-semibold tracking-[-0.01em] text-[#111318]">
                Other apps
              </span>
            </button>
          </div>
        </div>

        {/* Clean Apple-inspired action rows */}
        <div className="px-4 py-2">
          <div className="divide-y divide-black/[0.055] overflow-hidden rounded-[18px] border border-black/[0.06] bg-white shadow-[0_2px_10px_rgba(15,23,42,0.04)]">
            <button
              type="button"
              onClick={handleRepost}
              aria-pressed={reposted}
              className="flex w-full items-center gap-3 px-3.5 py-3 text-left transition-colors hover:bg-[#f6f7fb] active:bg-[#eff1f6] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#007aff]"
            >
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] ${
                  reposted ? 'bg-[#34c759]/15 text-[#1f9d45]' : 'bg-[#e8f1ff] text-[#007aff]'
                }`}
              >
                <Repeat2 className="h-[18px] w-[18px]" strokeWidth={2} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13.5px] font-semibold text-[#111318]">
                  {reposted ? 'Remove repost' : 'Repost to followers'}
                </span>
                <span className="block truncate text-xs text-[#6c727f]">
                  {reposted
                    ? 'Undo sharing this post to your Oldtime feed'
                    : 'Share directly within Oldtime to your followers'}
                </span>
              </span>
              {reposted ? (
                <Check className="h-4 w-4 shrink-0 text-[#34c759]" strokeWidth={2.4} />
              ) : (
                <ChevronRight className="h-4 w-4 shrink-0 text-[#9aa0ac]" strokeWidth={2} />
              )}
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className="flex w-full items-center gap-3 px-3.5 py-3 text-left transition-colors hover:bg-[#f6f7fb] active:bg-[#eff1f6] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#007aff]"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#eff1f6] text-[#242833]">
                {copied ? (
                  <Check className="h-[18px] w-[18px] text-[#059669]" strokeWidth={2.2} />
                ) : (
                  <Link2 className="h-[18px] w-[18px]" strokeWidth={2} />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13.5px] font-semibold text-[#111318]">
                  {copied ? 'Link copied' : 'Copy post link'}
                </span>
                <span className="block truncate text-xs text-[#6c727f]">{resolvedUrl}</span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-[#9aa0ac]" strokeWidth={2} />
            </button>

            <button
              type="button"
              onClick={handleExternal}
              className="flex w-full items-center gap-3 px-3.5 py-3 text-left transition-colors hover:bg-[#f6f7fb] active:bg-[#eff1f6] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#007aff]"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#ecfdf5] text-[#059669]">
                <Share2 className="h-[18px] w-[18px]" strokeWidth={2} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13.5px] font-semibold text-[#111318]">
                  Share to external apps
                </span>
                <span className="block truncate text-xs text-[#6c727f]">
                  Send via Messages, Mail, AirDrop, or installed apps
                </span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-[#9aa0ac]" strokeWidth={2} />
            </button>
          </div>
        </div>

        {/* Inline confirmation banner */}
        {statusMessage && (
          <div
            role="status"
            aria-live="polite"
            className="mx-4 mt-1 flex items-center gap-2 rounded-xl bg-[#eef6ff] px-3 py-2 text-xs font-semibold text-[#0066ff]"
          >
            <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2.4} />
            <span>{statusMessage}</span>
          </div>
        )}

        {/* Cancel footer */}
        <div className="px-4 pt-2.5 pb-4">
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 w-full rounded-[15px] border border-black/[0.06] bg-white text-sm font-semibold text-[#111318] shadow-[0_1px_4px_rgba(15,23,42,0.04)] transition-colors hover:bg-[#eff1f6] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007aff]"
          >
            Cancel
          </button>
        </div>
      </section>
    </div>
  );
}

export default ShareBottomSheet;
