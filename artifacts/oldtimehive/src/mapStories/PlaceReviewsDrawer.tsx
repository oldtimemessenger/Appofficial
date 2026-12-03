import React, { useMemo, useRef, useState } from "react";
import {
  Bookmark,
  Camera,
  Flame,
  Navigation,
  Play,
  Star,
  ThumbsUp,
  VenueCategoryIcon,
  X,
} from "./icons";
import type { MapVenue, PlaceReviewItem } from "./types";
import { formatRelativeAge } from "./seedMapData";

type SheetSnap = "peek" | "half" | "full";
type DrawerTab = "stories" | "reviews";

interface PlaceReviewsDrawerProps {
  venue: MapVenue;
  isSaved: boolean;
  initialTab?: DrawerTab;
  initialSnap?: SheetSnap;
  onToggleSave: (venue: MapVenue) => void;
  onOpenStoryAt: (venue: MapVenue, storyIndex: number) => void;
  onPostHere: (venue: MapVenue, asReview: boolean) => void;
  onToggleHelpful: (venueId: string, reviewId: string) => void;
  onClose: () => void;
}

export function PlaceReviewsDrawer({
  venue,
  isSaved,
  initialTab = "reviews",
  initialSnap = "half",
  onToggleSave,
  onOpenStoryAt,
  onPostHere,
  onToggleHelpful,
  onClose,
}: PlaceReviewsDrawerProps) {
  const [snap, setSnap] = useState<SheetSnap>(initialSnap);
  const [activeTab, setActiveTab] = useState<DrawerTab>(initialTab);
  const [activeReviewModal, setActiveReviewModal] = useState<PlaceReviewItem | null>(null);
  const [dragOffsetY, setDragOffsetY] = useState(0);

  const dragStartRef = useRef<{ y: number; snap: SheetSnap } | null>(null);

  const vibeSummary = useMemo(() => {
    const base = [...venue.vibePills];
    const fromReviews = venue.reviews.flatMap((r) => r.vibeTags || []);
    for (const tag of fromReviews) {
      const normalized = tag.replace(/^#/, "");
      if (!base.some((b) => b.toLowerCase().includes(normalized.toLowerCase()))) {
        base.push(tag);
      }
    }
    return base.slice(0, 6);
  }, [venue]);

  const handleDragStart = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragStartRef.current = { y: e.clientY, snap };
    setDragOffsetY(0);
  };

  const handleDragMove = (e: React.PointerEvent) => {
    if (!dragStartRef.current) return;
    const dy = e.clientY - dragStartRef.current.y;
    setDragOffsetY(Math.max(-180, Math.min(240, dy)));
  };

  const handleDragEnd = (e: React.PointerEvent) => {
    if (!dragStartRef.current) return;
    const dy = e.clientY - dragStartRef.current.y;
    const startSnap = dragStartRef.current.snap;
    dragStartRef.current = null;
    setDragOffsetY(0);

    if (dy < -55) {
      if (startSnap === "peek") setSnap("half");
      else setSnap("full");
    } else if (dy > 65) {
      if (startSnap === "full") setSnap("half");
      else if (startSnap === "half") setSnap("peek");
      else onClose();
    }
  };

  const cycleSnap = () => {
    setSnap((prev) => (prev === "peek" ? "half" : prev === "half" ? "full" : "half"));
  };

  const openMapsDirections = () => {
    const q = encodeURIComponent(`${venue.name} ${venue.address || venue.city}`);
    const url = `https://maps.google.com/?q=${q}`;
    const a = document.createElement("a");
    a.href = url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.click();
  };

  return (
    <>
      <section
        className={`ms-place-drawer is-snap-${snap}`}
        style={
          dragOffsetY
            ? { transform: `translateY(${dragOffsetY}px)`, transition: "none" }
            : undefined
        }
        aria-label={`${venue.name} place details and reviews`}
      >
        {/* Draggable handle area */}
        <div
          className="ms-place-drag-zone"
          onPointerDown={handleDragStart}
          onPointerMove={handleDragMove}
          onPointerUp={handleDragEnd}
          onPointerCancel={handleDragEnd}
          onClick={cycleSnap}
        >
          <div className="ms-grab" />
          <div className="ms-snap-dots" aria-hidden="true">
            <span className={snap === "peek" ? "is-on" : ""} />
            <span className={snap === "half" ? "is-on" : ""} />
            <span className={snap === "full" ? "is-on" : ""} />
          </div>
        </div>

        {/* Venue Header */}
        <header className="ms-place-head">
          <div className="ms-place-head-left">
            <div className="ms-place-title-row">
              <span className="ms-place-emoji" aria-hidden="true">
                <VenueCategoryIcon category={venue.category} size={17} />
              </span>
              <h2>{venue.name}</h2>
            </div>
            <div className="ms-place-meta-row">
              <span className={`ms-open-badge ${venue.isOpen ? "is-open" : "is-closed"}`}>
                {venue.isOpen ? "Open" : "Closed"}
              </span>
              <span>{venue.category}</span>
              <span>·</span>
              <span className="ms-rating-inline ms-tabular">
                <Star size={12} fill="#fbbf24" stroke="#fbbf24" />
                {venue.rating.toFixed(1)} ({venue.reviewCount})
              </span>
              <span>·</span>
              <span className="ms-tabular">{venue.distanceLabel}</span>
            </div>
          </div>
          <button
            type="button"
            className="ms-circle-btn"
            onClick={onClose}
            aria-label="Close place drawer"
          >
            <X size={18} />
          </button>
        </header>

        {/* Quick Actions Row */}
        <div className="ms-place-actions">
          <button
            type="button"
            className="ms-place-act-btn is-primary"
            onClick={() => onPostHere(venue, true)}
          >
            <Camera size={15} />
            <span>Add Place Review</span>
          </button>
          <button
            type="button"
            className={`ms-place-act-btn ${isSaved ? "is-saved" : ""}`}
            onClick={() => onToggleSave(venue)}
          >
            <Bookmark size={15} fill={isSaved ? "currentColor" : "none"} />
            <span>{isSaved ? "Saved" : "Save"}</span>
          </button>
          <button type="button" className="ms-place-act-btn" onClick={openMapsDirections}>
            <Navigation size={15} />
            <span>Directions</span>
          </button>
        </div>

        {/* Vibe Summary Strip */}
        {snap !== "peek" && (
          <div className="ms-vibe-strip" aria-label="Aggregated vibe tags">
            {vibeSummary.map((vibe) => (
              <span key={vibe} className="ms-vibe-chip">
                {vibe}
              </span>
            ))}
          </div>
        )}

        {/* Split Tabs */}
        {snap !== "peek" && (
          <div className="ms-drawer-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "stories"}
              className={`ms-drawer-tab ${activeTab === "stories" ? "is-active" : ""}`}
              onClick={() => setActiveTab("stories")}
            >
              <Flame size={15} />
              <span>Live Stories (24h)</span>
              <strong className="ms-tab-count ms-tabular">{venue.stories.length}</strong>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "reviews"}
              className={`ms-drawer-tab ${activeTab === "reviews" ? "is-active" : ""}`}
              onClick={() => setActiveTab("reviews")}
            >
              <Star size={15} />
              <span>Reviews & Videos</span>
              <strong className="ms-tab-count ms-tabular">{venue.reviews.length}</strong>
            </button>
          </div>
        )}

        {/* Drawer Body */}
        {snap !== "peek" && (
          <div className="ms-place-body">
            {activeTab === "stories" ? (
              <div className="ms-live-stories-section">
                <div className="ms-live-stories-row">
                  {venue.stories.map((st, idx) => (
                    <button
                      key={st.id}
                      type="button"
                      className="ms-live-story-card"
                      onClick={() => onOpenStoryAt(venue, idx)}
                    >
                      <img src={st.mediaUrl} alt={st.caption || venue.name} />
                      <div className="ms-live-story-scrim" />
                      <span className="ms-live-story-age">{formatRelativeAge(st.createdAt)}</span>
                      <div className="ms-live-story-foot">
                        <span
                          className="ms-live-story-av"
                          style={{ backgroundColor: st.authorAvatarBg }}
                        >
                          {st.authorName.slice(0, 1)}
                        </span>
                        <div className="ms-live-story-meta">
                          <strong>@{st.authorHandle}</strong>
                          <span>{st.viewsCount} views</span>
                        </div>
                      </div>
                    </button>
                  ))}

                  <button
                    type="button"
                    className="ms-live-story-add"
                    onClick={() => onPostHere(venue, false)}
                  >
                    <Camera size={22} />
                    <strong>Add to Ring</strong>
                    <span>24h Story Map</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="ms-reviews-masonry">
                {venue.reviews.map((rev) => (
                  <article key={rev.id} className="ms-review-card">
                    <button
                      type="button"
                      className="ms-review-media-btn"
                      onClick={() => setActiveReviewModal(rev)}
                      aria-label={`Open review by @${rev.authorHandle}`}
                    >
                      <img src={rev.mediaUrl} alt={rev.caption} loading="lazy" />
                      <div className="ms-review-media-scrim" />

                      <div className="ms-review-top-row">
                        <span className="ms-review-stars ms-tabular">
                          <Star size={11} fill="#fbbf24" stroke="#fbbf24" />
                          {rev.rating}.0
                        </span>
                        {rev.mediaKind === "video" && (
                          <span className="ms-review-vid-badge ms-tabular">
                            <Play size={10} fill="currentColor" stroke="none" />
                            {rev.durationLabel || "0:15"}
                          </span>
                        )}
                      </div>

                      <div className="ms-review-media-caption">
                        <p>{rev.caption}</p>
                      </div>
                    </button>

                    <div className="ms-review-foot">
                      <div className="ms-review-tags">
                        {rev.vibeTags.slice(0, 2).map((tag) => (
                          <span key={tag} className="ms-review-tag">
                            {tag}
                          </span>
                        ))}
                      </div>
                      <div className="ms-review-bottom-line">
                        <span className="ms-review-author">
                          <span
                            className="ms-review-av"
                            style={{ backgroundColor: rev.authorAvatarBg }}
                          >
                            {rev.authorName.slice(0, 1)}
                          </span>
                          <span>@{rev.authorHandle}</span>
                        </span>
                        <button
                          type="button"
                          className={`ms-helpful-btn ${rev.isHelpful ? "is-helpful" : ""}`}
                          onClick={() => onToggleHelpful(venue.id, rev.id)}
                          aria-label="Mark review helpful"
                        >
                          <ThumbsUp size={12} fill={rev.isHelpful ? "currentColor" : "none"} />
                          <span className="ms-tabular">{rev.helpfulCount}</span>
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Fullscreen Vertical Review Lightbox */}
      {activeReviewModal && (
        <div
          className="ms-review-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={`Review by ${activeReviewModal.authorName}`}
          onClick={() => setActiveReviewModal(null)}
        >
          <div className="ms-review-lightbox-card" onClick={(e) => e.stopPropagation()}>
            <img src={activeReviewModal.mediaUrl} alt={activeReviewModal.caption} />
            <div className="ms-viewer-scrim-top" />
            <div className="ms-viewer-scrim-bottom" />

            <div className="ms-review-lb-head">
              <div className="ms-viewer-author">
                <span
                  className="ms-viewer-av"
                  style={{ backgroundColor: activeReviewModal.authorAvatarBg }}
                >
                  {activeReviewModal.authorName.slice(0, 1)}
                </span>
                <div className="ms-viewer-author-meta">
                  <strong>@{activeReviewModal.authorHandle}</strong>
                  <span>
                    {venue.name} · {formatRelativeAge(activeReviewModal.createdAt)}
                  </span>
                </div>
              </div>
              <button
                type="button"
                className="ms-viewer-icon-btn"
                onClick={() => setActiveReviewModal(null)}
                aria-label="Close review"
              >
                <X size={20} />
              </button>
            </div>

            <div className="ms-review-lb-foot">
              <div className="ms-review-lb-stars">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    size={16}
                    fill={i < activeReviewModal.rating ? "#fbbf24" : "none"}
                    stroke={i < activeReviewModal.rating ? "#fbbf24" : "rgba(255,255,255,0.4)"}
                  />
                ))}
                <span className="ms-tabular">{activeReviewModal.rating}.0 / 5</span>
              </div>
              <p className="ms-viewer-caption">{activeReviewModal.caption}</p>
              <div className="ms-review-tags">
                {activeReviewModal.vibeTags.map((t) => (
                  <span key={t} className="ms-review-tag is-light">
                    {t}
                  </span>
                ))}
              </div>
              <button
                type="button"
                className={`ms-helpful-cta ${activeReviewModal.isHelpful ? "is-helpful" : ""}`}
                onClick={() => {
                  onToggleHelpful(venue.id, activeReviewModal.id);
                  setActiveReviewModal((prev) =>
                    prev
                      ? {
                          ...prev,
                          isHelpful: !prev.isHelpful,
                          helpfulCount: prev.isHelpful
                            ? Math.max(0, prev.helpfulCount - 1)
                            : prev.helpfulCount + 1,
                        }
                      : null
                  );
                }}
              >
                <ThumbsUp size={15} fill={activeReviewModal.isHelpful ? "currentColor" : "none"} />
                <span>
                  {activeReviewModal.isHelpful ? "Marked Helpful" : "Helpful"} ·{" "}
                  {activeReviewModal.helpfulCount}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
