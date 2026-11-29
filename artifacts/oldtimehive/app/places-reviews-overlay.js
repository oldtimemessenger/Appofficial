import { renderInlineTranslateControl, bindInlineTranslations } from "./translation-service.js";
import { isDefaultAvatarMediaReference } from "./story-media.js";
import { renderIcon } from "./icons.js";

const HELPFUL_STORAGE_KEY = "oldtime_place_review_helpful_v1";
const LOCAL_REVIEWS_STORAGE_KEY = "oldtime_place_local_reviews_v1";

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, ch => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[ch]));
}

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

export function getHelpfulState() {
  return readJson(HELPFUL_STORAGE_KEY, {});
}

export function toggleReviewHelpful(reviewId) {
  const id = String(reviewId || "").trim();
  if (!id) return false;
  const map = getHelpfulState();
  const next = !map[id];
  if (next) map[id] = true;
  else delete map[id];
  writeJson(HELPFUL_STORAGE_KEY, map);
  return next;
}

export function getLocalReviewsForPlace(placeId) {
  const id = String(placeId || "").trim();
  if (!id) return [];
  const all = readJson(LOCAL_REVIEWS_STORAGE_KEY, {});
  return Array.isArray(all[id]) ? all[id] : [];
}

export function addLocalReviewForPlace(placeId, review) {
  const id = String(placeId || "").trim();
  if (!id || !review) return [];
  const all = readJson(LOCAL_REVIEWS_STORAGE_KEY, {});
  const existing = Array.isArray(all[id]) ? all[id] : [];
  const next = [review, ...existing.filter(r => r.id !== review.id)];
  all[id] = next;
  writeJson(LOCAL_REVIEWS_STORAGE_KEY, all);
  return next;
}

export function reviewerLevelFor(review) {
  if (review?.level) return Number(review.level);
  const seed = String(review?.author?.id || review?.author?.username || review?.id || "1");
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) hash = (hash * 31 + seed.charCodeAt(i)) % 97;
  if (hash % 5 === 0) return 3;
  if (hash % 3 === 0) return 2;
  return 1;
}

export function formatReviewDate(value) {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) return "Recently";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function renderRichReviewCard(review, { helpfulMap = getHelpfulState(), showTranslate = true } = {}) {
  const id = String(review?.id || "");
  const author = review?.author || {};
  const name = author.displayName || author.username || "Oldtime member";
  const avatarUrl = !isDefaultAvatarMediaReference(author.avatar) ? String(author.avatar || "").trim() : "";
  const initial = String(name).trim().charAt(0).toUpperCase() || "?";
  const level = reviewerLevelFor(review);
  const starsCount = Math.max(1, Math.min(5, Math.round(Number(review?.rating) || 5)));
  const starsHtml = Array.from({ length: 5 }, (_, idx) =>
    `<span style="color:${idx < starsCount ? "#ffb800" : "#e5e7eb"}">★</span>`
  ).join("");
  const dateText = formatReviewDate(review?.updatedAt || review?.createdAt);
  const body = String(review?.tip || review?.text || "").trim();
  const photos = Array.isArray(review?.photos) ? review.photos.filter(Boolean).slice(0, 3) : [];
  const isHelpful = Boolean(helpfulMap[id]);
  const baseHelpful = Number(review?.helpfulCount) || 0;
  const helpfulTotal = baseHelpful + (isHelpful ? 1 : 0);

  return `<article class="ot-review-card" data-review-card-id="${esc(id)}">
    <div class="ot-review-top">
      <div class="ot-review-avatar">
        ${avatarUrl ? `<img src="${esc(avatarUrl)}" alt="" loading="lazy" decoding="async">` : `<span>${esc(initial)}</span>`}
      </div>
      <div class="ot-review-meta">
        <div class="ot-review-author-line">
          <span>${esc(name)}</span>
          <span class="ot-review-lvl">${level >= 3 ? "◆ " : ""}Lv.${level}</span>
        </div>
        <div class="ot-review-stars-line">
          <span class="ot-review-stars" aria-label="Rated ${starsCount} out of 5">${starsHtml}</span>
          <span>· ${esc(dateText)}</span>
        </div>
      </div>
    </div>
    ${body ? `<p class="ot-review-body">${esc(body)}</p>` : ""}
    ${body && showTranslate ? `<div class="ot-review-translate-slot">${renderInlineTranslateControl({
      id: `review-${id}`,
      text: body,
      surface: "review",
      label: "Translate",
    })}</div>` : ""}
    ${photos.length ? `<div class="ot-review-photos">${photos.map(src => `<div class="ot-review-photo"><img src="${esc(src)}" alt="Review photo" loading="lazy" decoding="async"></div>`).join("")}</div>` : ""}
    <div class="ot-review-footer">
      <button type="button" class="ot-review-helpful-btn${isHelpful ? " is-helpful" : ""}" data-review-helpful="${esc(id)}" aria-pressed="${isHelpful}">
        ${renderIcon("thumbUp", { className: "places-icon navic lucide", filled: isHelpful })}
        <span>${helpfulTotal > 0 ? helpfulTotal : "Helpful"}</span>
      </button>
    </div>
  </article>`;
}

export function openWriteReviewModal({
  place,
  currentUser,
  onSubmitReview,
  toast,
}) {
  document.getElementById("ot-write-review-backdrop")?.remove();
  const backdrop = document.createElement("div");
  backdrop.id = "ot-write-review-backdrop";
  backdrop.style.cssText = "position:fixed;inset:0;z-index:6200;background:rgba(0,0,0,0.48);display:flex;align-items:flex-end;justify-content:center;";
  let selectedRating = 5;
  const selectedTags = new Set();
  const TAGS = ["Food", "Atmosphere", "Service", "Coffee", "Hidden gem", "Great value"];

  const render = () => {
    backdrop.innerHTML = `<section style="width:100%;max-width:480px;background:#ffffff;color:#111318;border-radius:24px 24px 0 0;padding:14px 18px calc(22px + env(safe-area-inset-bottom, 0px));box-shadow:0 -10px 36px rgba(0,0,0,0.28);font-family:-apple-system,BlinkMacSystemFont,'SF Pro Display',system-ui,sans-serif;">
      <div style="width:38px;height:4px;border-radius:99px;background:#d1d5db;margin:0 auto 12px;"></div>
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;">
        <h2 style="margin:0;font-size:18px;font-weight:800;color:#111318;">Write a review</h2>
        <button type="button" id="ot-wr-close" style="border:0;background:#f3f4f6;color:#111318;width:32px;height:32px;border-radius:50%;font-size:16px;font-weight:700;cursor:pointer;">✕</button>
      </div>
      <p style="margin:0 0 12px;font-size:13.5px;color:#6b7280;font-weight:500;">${esc(place?.label || "This place")}</p>
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:14px;" role="radiogroup" aria-label="Star rating">
        ${[1, 2, 3, 4, 5].map(n => `<button type="button" data-wr-star="${n}" style="border:0;background:transparent;padding:2px;font-size:30px;line-height:1;cursor:pointer;color:${n <= selectedRating ? "#ffb800" : "#e5e7eb"};" aria-label="${n} stars">★</button>`).join("")}
        <span style="margin-left:6px;font-size:14px;font-weight:700;color:#374151;">${selectedRating}.0</span>
      </div>
      <textarea id="ot-wr-text" rows="4" maxlength="320" placeholder="Share your experience — food, vibe, coffee, or tips for visitors..." style="width:100%;box-sizing:border-box;border:1px solid #e5e7eb;border-radius:14px;padding:12px;font-size:14.5px;line-height:1.45;color:#111318;background:#f9fafb;outline:none;resize:none;font-family:inherit;margin-bottom:12px;"></textarea>
      <div style="display:flex;flex-wrap:wrap;gap:7px;margin-bottom:16px;">
        ${TAGS.map(t => `<button type="button" data-wr-tag="${esc(t)}" style="height:30px;padding:0 12px;border-radius:999px;border:1px solid ${selectedTags.has(t) ? "#111318" : "#e5e7eb"};background:${selectedTags.has(t) ? "#111318" : "#ffffff"};color:${selectedTags.has(t) ? "#ffffff" : "#374151"};font-size:12.5px;font-weight:600;cursor:pointer;">${esc(t)}</button>`).join("")}
      </div>
      <button type="button" id="ot-wr-submit" style="width:100%;height:46px;border:0;border-radius:999px;background:#fe2c55;color:#ffffff;font-size:15.5px;font-weight:750;cursor:pointer;">Post review</button>
    </section>`;

    const textEl = backdrop.querySelector("#ot-wr-text");
    backdrop.querySelector("#ot-wr-close").onclick = () => backdrop.remove();
    backdrop.querySelectorAll("[data-wr-star]").forEach(btn => {
      btn.onclick = () => {
        const draft = textEl?.value || "";
        selectedRating = Number(btn.dataset.wrStar) || 5;
        render();
        const nextText = backdrop.querySelector("#ot-wr-text");
        if (nextText) nextText.value = draft;
      };
    });
    backdrop.querySelectorAll("[data-wr-tag]").forEach(btn => {
      btn.onclick = () => {
        const draft = textEl?.value || "";
        const tag = btn.dataset.wrTag;
        if (selectedTags.has(tag)) selectedTags.delete(tag);
        else selectedTags.add(tag);
        render();
        const nextText = backdrop.querySelector("#ot-wr-text");
        if (nextText) nextText.value = draft;
      };
    });
    backdrop.querySelector("#ot-wr-submit").onclick = async () => {
      const tip = String(backdrop.querySelector("#ot-wr-text")?.value || "").trim();
      const submitBtn = backdrop.querySelector("#ot-wr-submit");
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Posting…";
      }
      const reviewPayload = {
        id: `rev_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        rating: selectedRating,
        tip,
        tags: [...selectedTags],
        createdAt: new Date().toISOString(),
        author: {
          id: currentUser?.id || "me",
          displayName: currentUser?.displayName || currentUser?.name || currentUser?.username || "You",
          username: currentUser?.username || "you",
          avatar: currentUser?.avatar || "",
        },
        level: 2,
        helpfulCount: 0,
      };
      addLocalReviewForPlace(place?.id, reviewPayload);
      try {
        await onSubmitReview?.({ rating: selectedRating, tip, tags: [...selectedTags], review: reviewPayload });
      } catch {}
      backdrop.remove();
      toast?.("Review published!");
    };
  };

  backdrop.onclick = event => {
    if (event.target === backdrop) backdrop.remove();
  };
  document.body.appendChild(backdrop);
  render();
}

// Dedicated All Reviews Full-Screen Overlay matching IMG_6657_301cc690.png
export function openAllReviewsOverlay({
  place,
  reviews = [],
  currentUser = null,
  onSubmitReview,
  onReviewsChanged,
  toast,
}) {
  document.getElementById("ot-all-reviews-overlay")?.remove();
  const overlay = document.createElement("div");
  overlay.id = "ot-all-reviews-overlay";
  overlay.className = "ot-all-reviews-overlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", `Reviews for ${place?.label || "Place"}`);

  let activeTab = "oldtime"; // "oldtime" | "top"
  let activeFilter = "all";  // "all" | "recent" | "images" | "negative"

  const mergeReviews = () => {
    const local = getLocalReviewsForPlace(place?.id);
    const seen = new Set();
    const out = [];
    for (const r of [...local, ...(Array.isArray(reviews) ? reviews : [])]) {
      if (!r?.id || seen.has(r.id)) continue;
      seen.add(r.id);
      out.push(r);
    }
    return out;
  };

  const render = () => {
    const all = mergeReviews();
    const withImagesCount = all.filter(r => Array.isArray(r.photos) && r.photos.length > 0).length;
    const negativeCount = all.filter(r => Number(r.rating) <= 3).length;

    let filtered = [...all];
    if (activeFilter === "images") filtered = filtered.filter(r => Array.isArray(r.photos) && r.photos.length > 0);
    else if (activeFilter === "negative") filtered = filtered.filter(r => Number(r.rating) <= 3);

    if (activeFilter === "recent") {
      filtered.sort((a, b) => new Date(b.updatedAt || b.createdAt || 0).getTime() - new Date(a.updatedAt || a.createdAt || 0).getTime());
    } else if (activeTab === "top") {
      filtered.sort((a, b) => (Number(b.rating) || 0) - (Number(a.rating) || 0) || (Number(b.helpfulCount) || 0) - (Number(a.helpfulCount) || 0));
    }

    const userAvatar = !isDefaultAvatarMediaReference(currentUser?.avatar) ? String(currentUser?.avatar || "").trim() : "";
    const userInitial = String(currentUser?.displayName || currentUser?.username || "Y").trim().charAt(0).toUpperCase() || "Y";
    const helpfulMap = getHelpfulState();

    overlay.innerHTML = `
      <header class="ot-ar-header">
        <button type="button" class="ot-pd-icon-btn" id="ot-ar-back" aria-label="Back">
          ${renderIcon("back", { className: "places-icon navic lucide" })}
        </button>
        <h1>${esc(place?.label || "Reviews")}</h1>
        <button type="button" class="ot-pd-icon-btn" id="ot-ar-compose" aria-label="Write a review">
          ${renderIcon("edit", { className: "places-icon navic lucide" })}
        </button>
        <button type="button" class="ot-pd-icon-btn" id="ot-ar-info" aria-label="About reviews">
          ${renderIcon("info", { className: "places-icon navic lucide" })}
        </button>
      </header>
      <div class="ot-ar-tabs" role="tablist">
        <button type="button" role="tab" class="ot-ar-tab${activeTab === "oldtime" ? " is-active" : ""}" data-ar-tab="oldtime" aria-selected="${activeTab === "oldtime"}">Oldtime</button>
        <button type="button" role="tab" class="ot-ar-tab${activeTab === "top" ? " is-active" : ""}" data-ar-tab="top" aria-selected="${activeTab === "top"}">Top Rated</button>
      </div>
      <div class="ot-ar-filters" role="group" aria-label="Filter reviews">
        <button type="button" class="ot-ar-chip${activeFilter === "all" ? " is-active" : ""}" data-ar-filter="all">All</button>
        <button type="button" class="ot-ar-chip${activeFilter === "recent" ? " is-active" : ""}" data-ar-filter="recent">Recent</button>
        <button type="button" class="ot-ar-chip${activeFilter === "images" ? " is-active" : ""}" data-ar-filter="images">With images ${withImagesCount}</button>
        <button type="button" class="ot-ar-chip${activeFilter === "negative" ? " is-active" : ""}" data-ar-filter="negative">😞 Negative ${negativeCount}</button>
      </div>
      <div class="ot-ar-scroll">
        ${filtered.length
          ? filtered.map(r => renderRichReviewCard(r, { helpfulMap, showTranslate: true })).join("")
          : `<div style="padding:44px 16px;text-align:center;color:#6b7280;">
              <strong style="display:block;font-size:16px;color:#111318;margin-bottom:6px;">No matching reviews yet</strong>
              <p style="margin:0;font-size:14px;">Be the first to share a tip for ${esc(place?.label || "this place")}.</p>
            </div>`}
      </div>
      <div class="ot-ar-bottom-prompt">
        <div class="ot-ar-prompt-avatar">
          ${userAvatar ? `<img src="${esc(userAvatar)}" alt="">` : `<span>${esc(userInitial)}</span>`}
        </div>
        <div class="ot-ar-prompt-copy">You're 1 review away from becoming a Local Explorer!</div>
        <button type="button" class="ot-ar-write-btn" id="ot-ar-write-cta">Write</button>
      </div>
    `;

    overlay.querySelector("#ot-ar-back").onclick = () => overlay.remove();
    const launchWriter = () => openWriteReviewModal({
      place,
      currentUser,
      toast,
      onSubmitReview: async payload => {
        await onSubmitReview?.(payload);
        onReviewsChanged?.();
        render();
      },
    });
    overlay.querySelector("#ot-ar-compose").onclick = launchWriter;
    overlay.querySelector("#ot-ar-write-cta").onclick = launchWriter;
    overlay.querySelector("#ot-ar-info").onclick = () => {
      toast?.("Reviews come from verified Oldtime visitors. Tap Helpful on tips you trust.");
    };

    overlay.querySelectorAll("[data-ar-tab]").forEach(btn => {
      btn.onclick = () => {
        activeTab = btn.dataset.arTab;
        render();
      };
    });
    overlay.querySelectorAll("[data-ar-filter]").forEach(btn => {
      btn.onclick = () => {
        activeFilter = btn.dataset.arFilter;
        render();
      };
    });
    overlay.querySelectorAll("[data-review-helpful]").forEach(btn => {
      btn.onclick = () => {
        toggleReviewHelpful(btn.dataset.reviewHelpful);
        onReviewsChanged?.();
        render();
      };
    });

    bindInlineTranslations(overlay, { esc, toast });
  };

  document.body.appendChild(overlay);
  render();
}
