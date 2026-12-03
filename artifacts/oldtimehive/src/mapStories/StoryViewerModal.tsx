import React, { useEffect, useRef, useState } from "react";
import { ChevronRight, MapPin, Pause, Play, Send, Star, VenueCategoryIcon, X } from "./icons";
import type { MapStoryItem, MapVenue } from "./types";
import { formatRelativeAge } from "./seedMapData";

interface StoryViewerModalProps {
  venue: MapVenue;
  stories: MapStoryItem[];
  initialIndex?: number;
  onSeePlaceAndReviews: (venue: MapVenue) => void;
  onReact: (storyId: string, emoji: string) => void;
  onClose: () => void;
}

const SLIDE_DURATION_MS = 5500;
const QUICK_REACTIONS = ["🔥", "😍", "🙌", "☕", "✨"];

export function StoryViewerModal({
  venue,
  stories,
  initialIndex = 0,
  onSeePlaceAndReviews,
  onReact,
  onClose,
}: StoryViewerModalProps) {
  const [index, setIndex] = useState(Math.max(0, Math.min(initialIndex, stories.length - 1)));
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [dragY, setDragY] = useState(0);
  const [replyDraft, setReplyDraft] = useState("");
  const [burstEmoji, setBurstEmoji] = useState<string | null>(null);

  const holdTimerRef = useRef<number | null>(null);
  const isHoldingRef = useRef(false);
  const pointerStartRef = useRef<{ x: number; y: number; at: number } | null>(null);
  const elapsedRef = useRef(0);

  const story = stories[index] || stories[0];

  useEffect(() => {
    elapsedRef.current = 0;
    setProgress(0);
  }, [index, story?.id]);

  useEffect(() => {
    if (!story) return;
    let frameId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = now - lastTs;
      lastTs = now;
      if (!paused) {
        elapsedRef.current += dt;
        const pct = Math.min(1, elapsedRef.current / SLIDE_DURATION_MS);
        setProgress(pct);
        if (pct >= 1) {
          if (index < stories.length - 1) {
            setIndex((i) => i + 1);
          } else {
            onClose();
          }
          return;
        }
      }
      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [index, paused, stories.length, story, onClose]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") {
        if (index < stories.length - 1) setIndex((i) => i + 1);
        else onClose();
      } else if (e.key === "ArrowLeft") {
        if (index > 0) setIndex((i) => i - 1);
      } else if (e.key === " ") {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, stories.length, onClose]);

  if (!story) return null;

  const goPrev = () => {
    if (index > 0) setIndex((i) => i - 1);
    else {
      elapsedRef.current = 0;
      setProgress(0);
    }
  };

  const goNext = () => {
    if (index < stories.length - 1) setIndex((i) => i + 1);
    else onClose();
  };

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button, input, form")) return;
    pointerStartRef.current = { x: e.clientX, y: e.clientY, at: Date.now() };
    isHoldingRef.current = false;
    holdTimerRef.current = window.setTimeout(() => {
      isHoldingRef.current = true;
      setPaused(true);
    }, 180);
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = pointerStartRef.current;
    if (!start) return;
    const dy = e.clientY - start.y;
    if (dy > 14 && Math.abs(dy) > Math.abs(e.clientX - start.x)) {
      if (holdTimerRef.current) {
        clearTimeout(holdTimerRef.current);
        holdTimerRef.current = null;
      }
      setPaused(true);
      setDragY(Math.max(0, Math.min(220, dy)));
    }
  };

  const handleStagePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    const start = pointerStartRef.current;
    pointerStartRef.current = null;

    if (dragY > 95) {
      onClose();
      return;
    }
    if (dragY > 0) {
      setDragY(0);
      setPaused(false);
      return;
    }

    if (isHoldingRef.current) {
      isHoldingRef.current = false;
      setPaused(false);
      return;
    }

    if (!start || (e.target as HTMLElement).closest("button, input, form")) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
    if (relX < 0.33) goPrev();
    else goNext();
  };

  const fireReaction = (emoji: string) => {
    onReact(story.id, emoji);
    setBurstEmoji(emoji);
    window.setTimeout(() => setBurstEmoji(null), 850);
  };

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    const msg = replyDraft.trim();
    if (!msg) return;
    onReact(story.id, `Replied: "${msg.slice(0, 42)}"`);
    setReplyDraft("");
    setPaused(false);
  };

  return (
    <div
      className="ms-viewer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Story at ${venue.name}`}
    >
      <div
        className="ms-viewer-stage"
        style={{
          transform: dragY > 0 ? `translateY(${dragY}px) scale(${1 - dragY / 1100})` : undefined,
          borderRadius: dragY > 0 ? 24 : undefined,
        }}
        onPointerDown={handleStagePointerDown}
        onPointerMove={handleStagePointerMove}
        onPointerUp={handleStagePointerUp}
        onPointerCancel={() => {
          if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
          setDragY(0);
          setPaused(false);
        }}
      >
        {/* Full-bleed vertical story frame */}
        {story.mediaKind === "video" ? (
          <video
            src={story.mediaUrl}
            className="ms-viewer-media"
            autoPlay
            loop
            playsInline
            muted
          />
        ) : (
          <img
            src={story.mediaUrl}
            alt={story.caption || venue.name}
            className="ms-viewer-media"
            referrerPolicy="no-referrer"
          />
        )}

        {/* Measured readability scrims */}
        <div className="ms-viewer-scrim-top" aria-hidden="true" />
        <div className="ms-viewer-scrim-bottom" aria-hidden="true" />

        {/* Segmented Progress Bars */}
        <div className="ms-viewer-bars" aria-label={`Story ${index + 1} of ${stories.length}`}>
          {stories.map((s, i) => {
            const widthPct = i < index ? 100 : i === index ? Math.round(progress * 100) : 0;
            return (
              <div key={s.id} className="ms-viewer-bar-track">
                <div className="ms-viewer-bar-fill" style={{ width: `${widthPct}%` }} />
              </div>
            );
          })}
        </div>

        {/* Creator Header */}
        <header className="ms-viewer-head">
          <div className="ms-viewer-author">
            <span
              className="ms-viewer-av"
              style={{ background: story.authorAvatarBg || "#0ea5e9" }}
            >
              {story.authorAvatarUrl ? (
                <img src={story.authorAvatarUrl} alt="" referrerPolicy="no-referrer" />
              ) : (
                <span>{story.authorName.slice(0, 1).toUpperCase()}</span>
              )}
            </span>
            <div className="ms-viewer-author-meta">
              <div className="ms-viewer-author-line">
                <strong>@{story.authorHandle}</strong>
                <span className="ms-tabular">{formatRelativeAge(story.createdAt)}</span>
                {story.visibility === "friends_only" ? (
                  <span className="ms-viewer-tier-tag">Friends Only</span>
                ) : (
                  <span className="ms-viewer-tier-tag is-public">24h Map</span>
                )}
              </div>
              <button
                type="button"
                className="ms-viewer-loc-btn"
                onClick={() => onSeePlaceAndReviews(venue)}
              >
                <MapPin size={12} />
                <span>{venue.name}</span>
              </button>
            </div>
          </div>

          <div className="ms-viewer-head-actions">
            <button
              type="button"
              className="ms-viewer-icon-btn"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? "Resume story" : "Pause story"}
            >
              {paused ? <Play size={16} /> : <Pause size={16} />}
            </button>
            <button
              type="button"
              className="ms-viewer-icon-btn"
              onClick={onClose}
              aria-label="Close story viewer"
            >
              <X size={18} />
            </button>
          </div>
        </header>

        {/* Center Stickers / Overlay Text from Composer */}
        {(story.overlayText || (story.stickers && story.stickers.length > 0)) && (
          <div className="ms-viewer-center-overlays" aria-hidden="true">
            {story.overlayText && <div className="ms-viewer-overlay-text">{story.overlayText}</div>}
            {story.stickers && story.stickers.length > 0 && (
              <div className="ms-viewer-stickers">
                {story.stickers.map((st, idx) => (
                  <span key={`${st}-${idx}`}>{st}</span>
                ))}
              </div>
            )}
          </div>
        )}

        {burstEmoji && (
          <div className="ms-viewer-burst" aria-hidden="true">
            {burstEmoji}
          </div>
        )}

        {paused && (
          <div className="ms-viewer-paused-tag" aria-live="polite">
            Paused
          </div>
        )}

        {/* Bottom Caption, See Place & Reviews CTA, Quick Reply */}
        <footer className="ms-viewer-foot">
          {story.caption && <p className="ms-viewer-caption">{story.caption}</p>}

          <div className="ms-viewer-reactions-row">
            {QUICK_REACTIONS.map((em) => (
              <button
                key={em}
                type="button"
                className="ms-viewer-react-btn"
                onClick={() => fireReaction(em)}
                aria-label={`React with ${em}`}
              >
                {em}
              </button>
            ))}
          </div>

          {/* Dedicated On-Demand Trigger into TikTok-Style Place Drawer */}
          <button
            type="button"
            className="ms-viewer-place-cta"
            onClick={() => onSeePlaceAndReviews(venue)}
          >
            <div className="ms-viewer-place-cta-left">
              <span className="ms-viewer-place-emoji">
                <VenueCategoryIcon category={venue.category} size={16} />
              </span>
              <div className="ms-viewer-place-copy">
                <strong>See Place &amp; Reviews</strong>
                <span className="ms-tabular">
                  {venue.name} · <Star size={11} fill="#facc15" stroke="#facc15" /> {venue.rating.toFixed(1)} ({venue.reviewCount})
                </span>
              </div>
            </div>
            <ChevronRight size={18} />
          </button>

          <form className="ms-viewer-reply-form" onSubmit={handleSendReply}>
            <input
              type="text"
              className="ms-viewer-reply-input"
              value={replyDraft}
              onFocus={() => setPaused(true)}
              onBlur={() => {
                if (!replyDraft.trim()) setPaused(false);
              }}
              onChange={(e) => setReplyDraft(e.target.value)}
              placeholder={`Send chat to @${story.authorHandle}…`}
            />
            <button
              type="submit"
              className="ms-viewer-reply-send"
              disabled={!replyDraft.trim()}
              aria-label="Send chat reply"
            >
              <Send size={16} />
            </button>
          </form>
        </footer>
      </div>
    </div>
  );
}
