import { icon } from "./icons.js";

const FACEPOP_STORAGE_KEY = "oldtime-facepops-v1";
const COMMENT_PHOTO_STORAGE_KEY = "oldtime-comment-attachments-v1";
const COMMENT_PHOTO_TAG_RE = /\n?\[\[photo:([^\]]+)\]\]/g;

export const FACEPOP_QUICK_EMOJIS = ["😂", "😍", "👍", "😮", "🔥", "❤️", "👏", "🙌"];

const HORIZONTAL_DOTS_SVG = `<svg class="navic" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>`;

function fallbackEsc(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function readJsonMap(key) {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function writeJsonMap(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

/* ============================================================================
   Comment photo attachment helpers (encode/decode + local fallback store)
   ============================================================================ */

export function saveLocalCommentPhoto(dataUrl) {
  const id = `local-cimg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  const map = readJsonMap(COMMENT_PHOTO_STORAGE_KEY);
  map[id] = dataUrl;
  // Cap local fallback map at 40 most recent photos to keep localStorage lean
  const keys = Object.keys(map);
  if (keys.length > 40) {
    for (const oldKey of keys.slice(0, keys.length - 40)) delete map[oldKey];
  }
  writeJsonMap(COMMENT_PHOTO_STORAGE_KEY, map);
  return id;
}

export function resolveCommentPhotoRef(ref) {
  const value = String(ref || "").trim();
  if (!value) return "";
  if (value.startsWith("local-cimg-")) {
    const map = readJsonMap(COMMENT_PHOTO_STORAGE_KEY);
    return String(map[value] || "");
  }
  return value;
}

export function encodeCommentBodyWithPhoto(bodyText, photoRef) {
  const cleanText = String(bodyText || "").trim();
  const cleanRef = String(photoRef || "").trim();
  if (!cleanRef) return cleanText;
  const tag = `[[photo:${cleanRef}]]`;
  return cleanText ? `${cleanText}\n${tag}` : tag;
}

export function extractCommentAttachment(rawBody) {
  const source = String(rawBody || "");
  let foundRef = "";
  const text = source.replace(COMMENT_PHOTO_TAG_RE, (_, ref) => {
    if (!foundRef) foundRef = String(ref || "").trim();
    return "";
  }).trim();
  if (!foundRef) return { body: source, attachment: null };
  const resolved = resolveCommentPhotoRef(foundRef);
  return {
    body: text,
    attachment: resolved ? { url: resolved, ref: foundRef } : null,
  };
}

export async function compressImageFileToDataUrl(file, { maxSize = 840, squareCrop = false, quality = 0.82 } = {}) {
  const blobUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("Could not read this image."));
      image.src = blobUrl;
    });
    const srcW = img.naturalWidth || img.width || 1;
    const srcH = img.naturalHeight || img.height || 1;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Image processing is unavailable.");
    if (squareCrop) {
      const side = Math.min(srcW, srcH);
      const sx = (srcW - side) / 2;
      const sy = (srcH - side) / 2;
      const target = Math.min(maxSize, side);
      canvas.width = target;
      canvas.height = target;
      ctx.drawImage(img, sx, sy, side, side, 0, 0, target, target);
    } else {
      const scale = Math.min(1, maxSize / Math.max(srcW, srcH));
      canvas.width = Math.max(1, Math.round(srcW * scale));
      canvas.height = Math.max(1, Math.round(srcH * scale));
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    }
    return canvas.toDataURL("image/jpeg", quality);
  } finally {
    URL.revokeObjectURL(blobUrl);
  }
}

/* ============================================================================
   Facepop storage & strip renderer
   ============================================================================ */

export function getPostFacepops(postId) {
  const key = String(postId || "").trim();
  if (!key) return [];
  const map = readJsonMap(FACEPOP_STORAGE_KEY);
  const items = Array.isArray(map[key]) ? map[key] : [];
  return [...items]
    .filter(item => item && item.id && item.photoUrl && item.emoji)
    .sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0));
}

export function savePostFacepop(postId, entry) {
  const key = String(postId || "").trim();
  if (!key || !entry?.photoUrl || !entry?.emoji) return null;
  const map = readJsonMap(FACEPOP_STORAGE_KEY);
  const existing = Array.isArray(map[key]) ? map[key] : [];
  const item = {
    id: entry.id || `fp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    postId: key,
    authorId: String(entry.authorId || ""),
    username: String(entry.username || "member").replace(/^@/, ""),
    displayName: String(entry.displayName || entry.username || "Member"),
    emoji: String(entry.emoji),
    photoUrl: String(entry.photoUrl),
    createdAt: Number(entry.createdAt) || Date.now(),
  };
  // Replace an existing Facepop from the same author with the same emoji so retakes stay tidy
  const filtered = existing.filter(prev => !(prev.authorId === item.authorId && prev.emoji === item.emoji));
  map[key] = [item, ...filtered].slice(0, 60);
  if (!writeJsonMap(FACEPOP_STORAGE_KEY, map)) {
    // Trim oldest post buckets if storage is near full
    const postKeys = Object.keys(map).filter(k => k !== key);
    while (postKeys.length > 0) {
      delete map[postKeys.shift()];
      if (writeJsonMap(FACEPOP_STORAGE_KEY, map)) break;
    }
  }
  return item;
}

export function deletePostFacepop(postId, facepopId) {
  const key = String(postId || "").trim();
  if (!key || !facepopId) return false;
  const map = readJsonMap(FACEPOP_STORAGE_KEY);
  const existing = Array.isArray(map[key]) ? map[key] : [];
  const next = existing.filter(item => String(item.id) !== String(facepopId));
  if (next.length === existing.length) return false;
  if (next.length) map[key] = next;
  else delete map[key];
  writeJsonMap(FACEPOP_STORAGE_KEY, map);
  return true;
}

function formatFacepopClock(timestamp) {
  const value = Number(timestamp);
  if (!Number.isFinite(value) || value <= 0) return "";
  try {
    return new Date(value).toLocaleTimeString([], { hour: "numeric", minute: "2-digit", second: "2-digit" });
  } catch {
    return "";
  }
}

function formatCompactCount(count) {
  if (!count) return "";
  if (count >= 1000) return `${(count / 1000).toFixed(1).replace(/\.0$/, "")}K`;
  return String(count);
}

export function renderFacepopStrip({ postId, esc = fallbackEsc, canAdd = true } = {}) {
  const items = getPostFacepops(postId);
  if (!items.length && !canAdd) return "";
  const countLabel = items.length ? `<span class="facepop-strip-count">${esc(formatCompactCount(items.length))}</span>` : "";
  const addTile = canAdd
    ? `<button type="button" class="facepop-item facepop-item-add" data-facepop-add aria-label="Add a Facepop">
        <span class="facepop-circle facepop-circle-add">${icon("camera")}</span>
        <span class="facepop-username">Facepop</span>
      </button>`
    : "";
  const tiles = items.map(item => `
    <button type="button" class="facepop-item" data-facepop-open="${esc(item.id)}" aria-label="View @${esc(item.username)}'s Facepop ${esc(item.emoji)}">
      <span class="facepop-circle">
        <img src="${esc(item.photoUrl)}" alt="" loading="lazy" decoding="async" />
        <span class="facepop-emoji-badge" aria-hidden="true">${esc(item.emoji)}</span>
      </span>
      <span class="facepop-username">${esc(item.username)}</span>
    </button>`).join("");

  return `<section class="facepop-strip" aria-label="Facepops">
    <div class="facepop-strip-head">
      <h3>Facepops</h3>
      ${countLabel}
    </div>
    <div class="facepop-strip-track" role="list">
      ${addTile}${tiles}
    </div>
  </section>`;
}

/* ============================================================================
   Facepop Capture Sheet (IMG_6431)
   ============================================================================ */

export function openFacepopCapture({
  postId,
  author = {},
  initialEmoji = "😂",
  esc = fallbackEsc,
  openEmojiPicker,
  toast = () => {},
  saveRemotely = null,
  onSaved = () => {},
} = {}) {
  document.querySelector(".facepop-overlay")?.remove();
  let selectedEmoji = String(initialEmoji || "😂");
  let facingMode = "user";
  let stream = null;
  let capturedDataUrl = "";
  let cameraAvailable = false;
  let closed = false;

  const overlay = document.createElement("div");
  overlay.className = "facepop-overlay facepop-capture-overlay";
  overlay.innerHTML = `<section class="facepop-capture-sheet" role="dialog" aria-modal="true" aria-label="Facepop">
    <header class="facepop-capture-head">
      <button type="button" class="facepop-head-btn" data-fp-close aria-label="Close Facepop">${icon("down")}</button>
      <h2>Facepop</h2>
      <button type="button" class="facepop-head-btn" data-fp-upload aria-label="Choose photo from library" title="Upload photo">${icon("image")}</button>
    </header>
    <p class="facepop-capture-sub">It's simple, just capture your own representation of the following emoji with a picture</p>
    <div class="facepop-emoji-bar" role="group" aria-label="Choose Facepop emoji">
      ${FACEPOP_QUICK_EMOJIS.map(em => `<button type="button" class="facepop-emoji-chip${em === selectedEmoji ? " is-active" : ""}" data-fp-emoji="${esc(em)}" aria-pressed="${em === selectedEmoji}">${esc(em)}</button>`).join("")}
      <button type="button" class="facepop-emoji-chip facepop-emoji-more" data-fp-more-emoji aria-label="More emojis">${icon("plus")}</button>
    </div>
    <div class="facepop-stage">
      <div class="facepop-viewfinder" data-fp-viewfinder>
        <video class="facepop-video" autoplay playsinline muted></video>
        <img class="facepop-preview-img" alt="Captured Facepop preview" hidden />
        <div class="facepop-fallback" data-fp-fallback hidden>
          <span class="facepop-fallback-ic">${icon("camera")}</span>
          <span>Tap the button below to take or choose your Facepop photo</span>
        </div>
        <span class="facepop-stage-badge" data-fp-stage-badge hidden>${esc(selectedEmoji)}</span>
      </div>
    </div>
    <div class="facepop-controls" data-fp-capture-controls>
      <button type="button" class="facepop-shutter" data-fp-shutter aria-label="Capture Facepop for ${esc(selectedEmoji)}">
        <span class="facepop-shutter-inner" data-fp-shutter-emoji>${esc(selectedEmoji)}</span>
      </button>
      <button type="button" class="facepop-upload-link" data-fp-upload-alt>Or choose a photo</button>
    </div>
    <div class="facepop-review-controls" data-fp-review-controls hidden>
      <button type="button" class="facepop-btn-secondary" data-fp-retake>Retake</button>
      <button type="button" class="facepop-btn-primary" data-fp-post>Post Facepop</button>
    </div>
    <input type="file" accept="image/*" capture="user" data-fp-file hidden />
  </section>`;

  document.body.appendChild(overlay);

  const video = overlay.querySelector(".facepop-video");
  const previewImg = overlay.querySelector(".facepop-preview-img");
  const fallbackEl = overlay.querySelector("[data-fp-fallback]");
  const stageBadge = overlay.querySelector("[data-fp-stage-badge]");
  const shutterBtn = overlay.querySelector("[data-fp-shutter]");
  const shutterEmoji = overlay.querySelector("[data-fp-shutter-emoji]");
  const captureControls = overlay.querySelector("[data-fp-capture-controls]");
  const reviewControls = overlay.querySelector("[data-fp-review-controls]");
  const fileInput = overlay.querySelector("[data-fp-file]");

  const stopStream = () => {
    if (stream) {
      stream.getTracks().forEach(track => { try { track.stop(); } catch {} });
      stream = null;
    }
    if (video) video.srcObject = null;
  };

  const close = () => {
    if (closed) return;
    closed = true;
    stopStream();
    document.removeEventListener("keydown", onKeydown);
    overlay.remove();
  };

  const onKeydown = event => {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
    }
  };
  document.addEventListener("keydown", onKeydown);

  const syncEmojiUi = () => {
    shutterEmoji.textContent = selectedEmoji;
    stageBadge.textContent = selectedEmoji;
    shutterBtn.setAttribute("aria-label", `Capture Facepop for ${selectedEmoji}`);
    overlay.querySelectorAll("[data-fp-emoji]").forEach(btn => {
      const active = btn.dataset.fpEmoji === selectedEmoji;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
  };

  const showCaptureMode = () => {
    capturedDataUrl = "";
    previewImg.hidden = true;
    previewImg.removeAttribute("src");
    stageBadge.hidden = true;
    video.hidden = !cameraAvailable;
    fallbackEl.hidden = cameraAvailable;
    captureControls.hidden = false;
    reviewControls.hidden = true;
  };

  const showReviewMode = dataUrl => {
    capturedDataUrl = dataUrl;
    previewImg.src = dataUrl;
    previewImg.hidden = false;
    stageBadge.hidden = false;
    video.hidden = true;
    fallbackEl.hidden = true;
    captureControls.hidden = true;
    reviewControls.hidden = false;
  };

  const startCamera = async () => {
    stopStream();
    cameraAvailable = false;
    if (!navigator.mediaDevices?.getUserMedia) {
      showCaptureMode();
      return;
    }
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode, width: { ideal: 720 }, height: { ideal: 720 } },
        audio: false,
      });
      if (closed) {
        mediaStream.getTracks().forEach(t => t.stop());
        return;
      }
      stream = mediaStream;
      video.srcObject = mediaStream;
      video.classList.toggle("is-mirrored", facingMode === "user");
      await video.play().catch(() => {});
      cameraAvailable = true;
      if (!capturedDataUrl) showCaptureMode();
    } catch {
      cameraAvailable = false;
      if (!capturedDataUrl) showCaptureMode();
    }
  };

  const captureFromVideo = () => {
    if (!cameraAvailable || !video.videoWidth || !video.videoHeight) {
      fileInput.click();
      return;
    }
    const side = Math.min(video.videoWidth, video.videoHeight);
    const sx = (video.videoWidth - side) / 2;
    const sy = (video.videoHeight - side) / 2;
    const target = 360;
    const canvas = document.createElement("canvas");
    canvas.width = target;
    canvas.height = target;
    const ctx = canvas.getContext("2d");
    if (!ctx) return fileInput.click();
    if (facingMode === "user") {
      ctx.translate(target, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, sx, sy, side, side, 0, 0, target, target);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.84);
    showReviewMode(dataUrl);
  };

  overlay.querySelector("[data-fp-close]").onclick = close;
  overlay.onclick = event => { if (event.target === overlay) close(); };
  overlay.querySelector("[data-fp-upload]").onclick = () => fileInput.click();
  overlay.querySelector("[data-fp-upload-alt]").onclick = () => fileInput.click();
  shutterBtn.onclick = captureFromVideo;
  fallbackEl.onclick = () => fileInput.click();

  overlay.querySelectorAll("[data-fp-emoji]").forEach(btn => {
    btn.onclick = () => {
      selectedEmoji = btn.dataset.fpEmoji || "😂";
      syncEmojiUi();
    };
  });

  overlay.querySelector("[data-fp-more-emoji]").onclick = () => {
    if (typeof openEmojiPicker !== "function") return;
    openEmojiPicker(null, emoji => {
      if (!emoji) return;
      selectedEmoji = emoji;
      syncEmojiUi();
    }, { chat: true, selectOnly: true });
  };

  fileInput.onchange = async () => {
    const file = fileInput.files?.[0];
    fileInput.value = "";
    if (!file) return;
    try {
      const dataUrl = await compressImageFileToDataUrl(file, { maxSize: 360, squareCrop: true, quality: 0.84 });
      showReviewMode(dataUrl);
    } catch (error) {
      toast(error?.message || "Could not load that photo.");
    }
  };

  overlay.querySelector("[data-fp-retake]").onclick = () => {
    showCaptureMode();
    if (!cameraAvailable) void startCamera();
  };

  const postButton = overlay.querySelector("[data-fp-post]");
  let saving = false;
  postButton.onclick = async () => {
    if (!capturedDataUrl || saving) return;
    saving = true;
    postButton.disabled = true;
    postButton.textContent = "Posting…";
    const entry = {
      authorId: author.id || "",
      username: author.username || "member",
      displayName: author.name || author.username || "Member",
      emoji: selectedEmoji,
      photoUrl: capturedDataUrl,
      createdAt: Date.now(),
    };
    try {
      const saved = typeof saveRemotely === "function"
        ? await saveRemotely(entry)
        : savePostFacepop(postId, entry);
      if (saved === false || (typeof saveRemotely !== "function" && !saved)) {
        throw new Error("Couldn’t save your Facepop.");
      }
      toast("Facepop added!");
      close();
      onSaved(saved && typeof saved === "object" ? saved : entry);
    } catch (error) {
      postButton.disabled = false;
      postButton.textContent = "Post Facepop";
      saving = false;
      toast(error?.message || "Couldn’t save your Facepop.");
    }
  };

  void startCamera();
}

/* ============================================================================
   Facepop Viewer Sheet + Three-Dots Menu (IMG_6429)
   ============================================================================ */

export function openFacepopViewer({
  postId,
  startId = "",
  meId = "",
  esc = fallbackEsc,
  toast = () => {},
  onNavigateProfile = () => {},
  onRetake = () => {},
  onAddNew = () => {},
  onDeleted = () => {},
} = {}) {
  document.querySelector(".facepop-overlay")?.remove();
  let items = getPostFacepops(postId);
  if (!items.length) return;
  let activeIndex = Math.max(0, items.findIndex(item => String(item.id) === String(startId)));
  let menuLayer = null;

  const overlay = document.createElement("div");
  overlay.className = "facepop-overlay facepop-viewer-overlay";
  document.body.appendChild(overlay);

  const closeMenu = () => {
    menuLayer?.remove();
    menuLayer = null;
  };

  const close = () => {
    closeMenu();
    document.removeEventListener("keydown", onKeydown);
    overlay.remove();
  };

  const onKeydown = event => {
    if (event.key === "Escape") {
      event.preventDefault();
      if (menuLayer) closeMenu();
      else close();
    }
  };
  document.addEventListener("keydown", onKeydown);

  const openOptionsMenu = current => {
    closeMenu();
    const isMine = Boolean(meId && String(current.authorId) === String(meId));
    menuLayer = document.createElement("div");
    menuLayer.className = "facepop-menu-backdrop";
    menuLayer.innerHTML = `<section class="facepop-menu-sheet" role="dialog" aria-modal="true" aria-label="Facepop options">
      <div class="facepop-menu-grab" aria-hidden="true"></div>
      <div class="facepop-menu-group">
        ${isMine
          ? `<button type="button" class="facepop-menu-row" data-fpm-retake><span class="facepop-menu-ic">${icon("camera")}</span><span>Retake Facepop</span></button>
             <button type="button" class="facepop-menu-row" data-fpm-download><span class="facepop-menu-ic">${icon("download")}</span><span>Save photo</span></button>
             <button type="button" class="facepop-menu-row is-destructive" data-fpm-delete><span class="facepop-menu-ic">${icon("trash")}</span><span>Delete Facepop</span></button>`
          : `<button type="button" class="facepop-menu-row" data-fpm-profile><span class="facepop-menu-ic">${icon("user")}</span><span>View profile</span></button>
             <button type="button" class="facepop-menu-row" data-fpm-add><span class="facepop-menu-ic">${icon("camera")}</span><span>Add your Facepop</span></button>
             <button type="button" class="facepop-menu-row is-destructive" data-fpm-report><span class="facepop-menu-ic">${icon("circleAlert")}</span><span>Report Facepop</span></button>`}
      </div>
      <button type="button" class="facepop-menu-cancel" data-fpm-cancel>Cancel</button>
    </section>`;
    overlay.appendChild(menuLayer);
    menuLayer.onclick = e => { if (e.target === menuLayer) closeMenu(); };
    menuLayer.querySelector("[data-fpm-cancel]").onclick = closeMenu;

    menuLayer.querySelector("[data-fpm-retake]")?.addEventListener("click", () => {
      close();
      onRetake(current.emoji);
    });
    menuLayer.querySelector("[data-fpm-add]")?.addEventListener("click", () => {
      close();
      onAddNew(current.emoji);
    });
    menuLayer.querySelector("[data-fpm-profile]")?.addEventListener("click", () => {
      close();
      if (current.authorId) onNavigateProfile(current.authorId);
    });
    menuLayer.querySelector("[data-fpm-download]")?.addEventListener("click", () => {
      try {
        const link = document.createElement("a");
        link.href = current.photoUrl;
        link.download = `facepop-${current.username || "oldtime"}.jpg`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        toast("Facepop saved.");
      } catch {
        toast("Couldn’t save this photo.");
      }
      closeMenu();
    });
    menuLayer.querySelector("[data-fpm-delete]")?.addEventListener("click", () => {
      deletePostFacepop(postId, current.id);
      toast("Facepop deleted.");
      closeMenu();
      items = getPostFacepops(postId);
      onDeleted();
      if (!items.length) {
        close();
      } else {
        activeIndex = Math.min(activeIndex, items.length - 1);
        renderViewer();
      }
    });
    menuLayer.querySelector("[data-fpm-report]")?.addEventListener("click", () => {
      toast("Facepop reported for review.");
      closeMenu();
    });
  };

  const renderViewer = () => {
    const current = items[activeIndex] || items[0];
    if (!current) return close();
    overlay.innerHTML = `<section class="facepop-viewer-sheet" role="dialog" aria-modal="true" aria-label="Facepops">
      <div class="facepop-viewer-grab" aria-hidden="true"></div>
      <header class="facepop-viewer-head">
        <span class="facepop-viewer-spacer" aria-hidden="true"></span>
        <h2>Facepops</h2>
        <button type="button" class="facepop-viewer-more" data-fpv-more aria-label="Facepop options">${HORIZONTAL_DOTS_SVG}</button>
      </header>
      <div class="facepop-viewer-hero">
        <div class="facepop-viewer-circle">
          <img src="${esc(current.photoUrl)}" alt="${esc(current.username)}'s Facepop" />
          <span class="facepop-viewer-badge" aria-hidden="true">${esc(current.emoji)}</span>
        </div>
        <b class="facepop-viewer-user">${esc(current.username)}</b>
        <time class="facepop-viewer-time">${esc(formatFacepopClock(current.createdAt))}</time>
      </div>
      <div class="facepop-viewer-rail" role="tablist" aria-label="All Facepops">
        ${items.map((item, idx) => `
          <button type="button" class="facepop-viewer-thumb${idx === activeIndex ? " is-active" : ""}" data-fpv-idx="${idx}" role="tab" aria-selected="${idx === activeIndex}" aria-label="${esc(item.username)} ${esc(item.emoji)}">
            <span class="facepop-viewer-thumb-circle">
              <img src="${esc(item.photoUrl)}" alt="" loading="lazy" />
              <span class="facepop-viewer-thumb-badge" aria-hidden="true">${esc(item.emoji)}</span>
            </span>
            <span class="facepop-viewer-dot" aria-hidden="true"></span>
          </button>`).join("")}
      </div>
    </section>`;

    overlay.onclick = event => { if (event.target === overlay) close(); };
    overlay.querySelector("[data-fpv-more]").onclick = () => openOptionsMenu(current);
    overlay.querySelectorAll("[data-fpv-idx]").forEach(btn => {
      btn.onclick = () => {
        activeIndex = Number(btn.dataset.fpvIdx) || 0;
        renderViewer();
      };
    });
    const activeThumb = overlay.querySelector(".facepop-viewer-thumb.is-active");
    activeThumb?.scrollIntoView?.({ block: "nearest", inline: "center", behavior: "smooth" });
  };

  renderViewer();
}
