// Full-screen white "Find friends" discovery view, rich 4-photo suggested account cards,
// and the unified Oldtime QR Profile Card + real on-device QR scanner (shared with Profile Share).
import QRCode from "qrcode";
import jsQR from "jsqr";
import { parseOldtimeProfileCode } from "./profile-share.js";

const FIND_FRIENDS_ICONS = {
  back: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>`,
  qrScan: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8V6a2 2 0 0 1 2-2h2M20 8V6a2 2 0 0 0-2-2h-2M4 16v2a2 2 0 0 0 2 2h2M20 16v2a2 2 0 0 1-2 2h-2M7 12h10"/></svg>`,
  search: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>`,
  chevron: `<svg class="ot-ff-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18l6-6-6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  info: `<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12 11v5M12 8h.01" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>`,
  dots: `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="5" cy="12" r="1.7" fill="currentColor"/><circle cx="12" cy="12" r="1.7" fill="currentColor"/><circle cx="19" cy="12" r="1.7" fill="currentColor"/></svg>`,
  connectNow: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 9.5a11 11 0 0 1 15 0M7.5 12.5a6.5 6.5 0 0 1 9 0"/><circle cx="12" cy="16.5" r="2.2" fill="currentColor" stroke="none"/></svg>`,
  college: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10l9-5 9 5-9 5-9-5z"/><path d="M6 12v4.5c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5V12"/><path d="M21 10v6"/></svg>`,
  qrCode: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h2v2h-2zM18 14h2v2h-2zM14 18h2v2h-2zM18 18h2v2h-2z"/></svg>`,
  invite: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 5l7 7-7 7"/><path d="M21 12H9a5 5 0 0 0-5 5v2"/></svg>`,
  contacts: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="3.5" width="16" height="17" rx="2.5"/><circle cx="12" cy="10" r="2.5"/><path d="M8 16.5c.8-1.9 2.3-2.8 4-2.8s3.2.9 4 2.8"/></svg>`,
  copy: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`,
  share: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12"/><path d="M7 8l5-5 5 5"/><path d="M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/></svg>`,
  gallery: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="M21 15l-5-5-8 8"/></svg>`,
};

const QR_BG_THEMES = [
  { id: "violet", label: "Violet Stripes", bg: "repeating-linear-gradient(90deg, #3b1778 0px, #3b1778 28px, #5825b3 28px, #5825b3 56px, #2b0f5c 56px, #2b0f5c 84px), radial-gradient(circle at 50% 0%, rgba(11,13,18,0.85), rgba(11,13,18,0.2) 55%, rgba(88,37,179,0.5) 100%)" },
  { id: "amber", label: "Amber Glow", bg: "radial-gradient(circle at 50% 44%, #d97706 0%, #92400e 36%, #291205 72%, #070709 100%)" },
  { id: "ocean", label: "Ocean Pulse", bg: "radial-gradient(circle at 30% 25%, #0284c7 0%, #1d4ed8 42%, #0f172a 85%)" },
  { id: "emerald", label: "Emerald Silk", bg: "radial-gradient(circle at 50% 38%, #059669 0%, #065f46 42%, #06281e 76%, #050a08 100%)" },
  { id: "rose", label: "Sunset Rose", bg: "radial-gradient(circle at 50% 42%, #e11d48 0%, #881337 44%, #1f0711 82%)" },
];

const QR_SCAN_MAX_DIM = 640;
const QR_SCAN_INTERVAL_MS = 180;
const QR_USERNAME_RE = /^[A-Za-z0-9_.]{1,30}$/;

const QR_REASON_TEXT = {
  "not-oldtime": "This code isn't an Oldtime profile. It wasn't opened.",
  "not-profile": "This Oldtime link isn't a profile code.",
  invalid: "This code couldn't be read as a profile link.",
  empty: "No QR code found.",
};

function escapeQrHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, ch => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[ch]));
}

export function buildCanonicalProfileQrUrl(username) {
  const clean = String(username || "").trim().replace(/^@/, "");
  if (!clean) return "";
  const link = new URL("/", "https://www.heyoldtime.com");
  link.searchParams.set("user", clean);
  return link.href;
}

function parseUnifiedProfileQr(value) {
  const canonical = parseOldtimeProfileCode(value);
  if (canonical.ok) return canonical;
  if (typeof value !== "string") return canonical;
  const raw = value.trim();
  if (!raw || raw.length > 512) return canonical;
  try {
    const parsed = new URL(raw);
    const sameOrigin = typeof window !== "undefined" && parsed.origin === window.location.origin;
    const isOldtimeHost = parsed.hostname === "www.heyoldtime.com" || parsed.hostname === "heyoldtime.com";
    if (!sameOrigin && !isOldtimeHost) return canonical;
    const candidate = (parsed.searchParams.get("user") || parsed.searchParams.get("profile") || "").replace(/^@/, "");
    if (QR_USERNAME_RE.test(candidate)) return { ok: true, username: candidate };
  } catch {}
  return canonical;
}

async function copyQrLinkText(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {}
  try {
    const ta = document.createElement("textarea");
    ta.readOnly = true;
    ta.className = "ot-qr-offscreen";
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

export function openUnifiedQrStage({
  user = {},
  url,
  mediaSource,
  shareExternally,
  toast,
  onScanProfile,
  initialMode = "code",
  onClose,
} = {}) {
  document.getElementById("ot-unified-qr-stage")?.remove();

  const notify = typeof toast === "function" ? toast : () => {};
  const handle = String(user.username || "").trim().replace(/^@/, "") || "member";
  const displayName = String(user.displayName || user.name || handle || "Oldtime member");
  const profileUrl = typeof url === "string" && url.trim()
    ? url.trim()
    : buildCanonicalProfileQrUrl(handle);

  const stage = document.createElement("div");
  stage.id = "ot-unified-qr-stage";
  stage.className = "ot-qr-stage";
  stage.setAttribute("role", "dialog");
  stage.setAttribute("aria-modal", "true");
  stage.setAttribute("aria-label", "Profile QR code");
  document.body.appendChild(stage);

  const fileInput = document.createElement("input");
  fileInput.type = "file";
  fileInput.accept = "image/*";
  fileInput.className = "ot-qr-offscreen";
  fileInput.tabIndex = -1;
  fileInput.setAttribute("aria-hidden", "true");
  document.body.appendChild(fileInput);

  const work = document.createElement("canvas");
  const wctx = work.getContext("2d", { willReadFrequently: true });

  let closed = false;
  let mode = initialMode === "scan" ? "scan" : "code";
  let qrThemeIdx = 0;
  let stream = null;
  let video = null;
  let timer = 0;
  let camToken = 0;
  let detector = null;
  let busy = false;
  let cachedQrSvg = "";

  if ("BarcodeDetector" in window) {
    Promise.resolve(window.BarcodeDetector.getSupportedFormats?.() ?? ["qr_code"])
      .then(formats => {
        if (formats.includes("qr_code") && !closed) {
          detector = new window.BarcodeDetector({ formats: ["qr_code"] });
        }
      })
      .catch(() => {});
  }

  function stopCamera() {
    camToken += 1;
    if (timer) {
      clearTimeout(timer);
      timer = 0;
    }
    if (stream) {
      for (const track of stream.getTracks()) track.stop();
      stream = null;
    }
    if (video) {
      try { video.pause(); } catch {}
      video.srcObject = null;
      video = null;
    }
  }

  function wipeCanvas() {
    work.width = 1;
    work.height = 1;
  }

  function grabFrame(source, w, h) {
    const scale = Math.min(1, QR_SCAN_MAX_DIM / Math.max(w, h));
    const cw = Math.max(1, Math.round(w * scale));
    const ch = Math.max(1, Math.round(h * scale));
    work.width = cw;
    work.height = ch;
    wctx.drawImage(source, 0, 0, cw, ch);
    return wctx.getImageData(0, 0, cw, ch);
  }

  async function decodeSource(source, w, h) {
    if (detector) {
      try {
        const codes = await detector.detect(source);
        if (codes?.[0]?.rawValue) return codes[0].rawValue;
      } catch {}
    }
    const img = grabFrame(source, w, h);
    const res = jsQR(img.data, img.width, img.height, { inversionAttempts: "attemptBoth" });
    wipeCanvas();
    return res?.data || "";
  }

  async function handleDecodedText(text, statusEl) {
    const parsed = parseUnifiedProfileQr(text);
    if (!parsed.ok) {
      if (statusEl) {
        statusEl.textContent = QR_REASON_TEXT[parsed.reason] || QR_REASON_TEXT.invalid;
        statusEl.dataset.tone = "warn";
      }
      return false;
    }
    stopCamera();
    if (statusEl) {
      statusEl.textContent = `Opening @${parsed.username}…`;
      statusEl.dataset.tone = "ok";
    }
    if (typeof onScanProfile !== "function") {
      notify(`Scanned @${parsed.username}`);
      close();
      return true;
    }
    busy = true;
    try {
      await onScanProfile(parsed.username);
      close();
    } catch {
      if (closed) return true;
      if (statusEl) {
        statusEl.textContent = "Couldn't open that profile. Try again.";
        statusEl.dataset.tone = "warn";
      }
    } finally {
      busy = false;
    }
    return true;
  }

  function resetCameraUi() {
    const vf = stage.querySelector("[data-ot-qr-vf]");
    if (!vf) return;
    vf.querySelector("video")?.remove();
    if (!vf.querySelector(".ot-qr-vf-idle")) {
      const idle = document.createElement("div");
      idle.className = "ot-qr-vf-idle";
      idle.innerHTML = `${FIND_FRIENDS_ICONS.qrScan}<p>Point your camera at an Oldtime profile QR code.</p>`;
      vf.prepend(idle);
    }
    const camBtn = stage.querySelector("[data-ot-qr-camera]");
    if (camBtn) {
      camBtn.dataset.cameraState = "idle";
      camBtn.classList.remove("is-active");
      const label = camBtn.querySelector("span");
      if (label) label.textContent = "Start camera";
    }
  }

  async function startCamera() {
    const statusEl = stage.querySelector("[data-ot-qr-status]");
    const vf = stage.querySelector("[data-ot-qr-vf]");
    const camBtn = stage.querySelector("[data-ot-qr-camera]");
    if (!statusEl || !vf) return;
    stopCamera();
    const token = ++camToken;
    if (!navigator.mediaDevices?.getUserMedia) {
      statusEl.textContent = "Camera isn't available here. Choose a photo instead.";
      statusEl.dataset.tone = "warn";
      return;
    }
    statusEl.textContent = "Requesting camera…";
    delete statusEl.dataset.tone;
    let nextStream;
    try {
      nextStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
    } catch (err) {
      if (closed || token !== camToken) return;
      const denied = err && (err.name === "NotAllowedError" || err.name === "SecurityError");
      statusEl.textContent = denied
        ? "Camera access was blocked. Allow it in your browser settings or choose a photo."
        : "Couldn't start the camera. Retry or choose a photo.";
      statusEl.dataset.tone = "warn";
      if (camBtn?.querySelector("span")) camBtn.querySelector("span").textContent = "Retry camera";
      return;
    }
    if (closed || token !== camToken || mode !== "scan") {
      nextStream.getTracks().forEach(t => t.stop());
      return;
    }
    stream = nextStream;
    video = document.createElement("video");
    video.className = "ot-qr-video";
    video.playsInline = true;
    video.muted = true;
    video.autoplay = true;
    video.setAttribute("aria-hidden", "true");
    video.srcObject = nextStream;
    vf.querySelector(".ot-qr-vf-idle")?.remove();
    vf.prepend(video);
    if (camBtn) {
      camBtn.dataset.cameraState = "live";
      camBtn.classList.add("is-active");
      const label = camBtn.querySelector("span");
      if (label) label.textContent = "Stop camera";
    }
    try { await video.play(); } catch {}
    if (closed || token !== camToken) return;
    statusEl.textContent = "Looking for an Oldtime code…";
    const tick = async () => {
      if (closed || token !== camToken || !video) return;
      if (video.readyState >= 2 && video.videoWidth) {
        const text = await decodeSource(video, video.videoWidth, video.videoHeight);
        if (closed || token !== camToken) return;
        if (text && (await handleDecodedText(text, statusEl))) return;
      }
      if (!closed && token === camToken) {
        timer = setTimeout(tick, QR_SCAN_INTERVAL_MS);
      }
    };
    timer = setTimeout(tick, QR_SCAN_INTERVAL_MS);
  }

  async function scanImageFile(file) {
    const statusEl = stage.querySelector("[data-ot-qr-status]");
    if (!file || !statusEl) return;
    if (!/^image\//.test(file.type || "")) {
      statusEl.textContent = "Choose an image file.";
      statusEl.dataset.tone = "warn";
      return;
    }
    statusEl.textContent = "Reading photo…";
    delete statusEl.dataset.tone;
    let bitmap = null;
    let objUrl = "";
    try {
      let src;
      let w;
      let h;
      if (typeof createImageBitmap === "function") {
        bitmap = await createImageBitmap(file);
        src = bitmap;
        w = bitmap.width;
        h = bitmap.height;
      } else {
        objUrl = URL.createObjectURL(file);
        src = await new Promise((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = reject;
          img.src = objUrl;
        });
        w = src.naturalWidth;
        h = src.naturalHeight;
      }
      if (closed) return;
      let text = await decodeSource(src, w, h);
      if (!text && Math.max(w, h) > QR_SCAN_MAX_DIM) {
        const side = Math.min(w, h);
        const c = document.createElement("canvas");
        const d = Math.min(side, 1024);
        c.width = d;
        c.height = d;
        const cx = c.getContext("2d", { willReadFrequently: true });
        cx.drawImage(src, (w - side) / 2, (h - side) / 2, side, side, 0, 0, d, d);
        const data = cx.getImageData(0, 0, d, d);
        text = jsQR(data.data, d, d, { inversionAttempts: "attemptBoth" })?.data || "";
        c.width = 1;
        c.height = 1;
      }
      if (closed) return;
      if (!text) {
        statusEl.textContent = "No QR code found in that photo.";
        statusEl.dataset.tone = "warn";
        return;
      }
      await handleDecodedText(text, statusEl);
    } catch {
      if (!closed) {
        statusEl.textContent = "Couldn't read that photo.";
        statusEl.dataset.tone = "warn";
      }
    } finally {
      bitmap?.close?.();
      if (objUrl) URL.revokeObjectURL(objUrl);
      fileInput.value = "";
    }
  }

  function renderAvatarHtml() {
    const fallback = `<span>${escapeQrHtml(displayName.trim().slice(0, 1).toUpperCase() || "O")}</span>`;
    if (!user.avatar) return fallback;
    if (typeof mediaSource === "function") {
      return `<img ${mediaSource(user.avatar)} alt="" />`;
    }
    return `<img src="${escapeQrHtml(user.avatar)}" alt="" />`;
  }

  function paintQrMatrix() {
    const matrixEl = stage.querySelector("[data-ot-qr-matrix]");
    if (!matrixEl) return;
    if (!profileUrl) {
      matrixEl.innerHTML = `<p class="ot-qr-matrix-err">Profile link unavailable.</p>`;
      return;
    }
    if (cachedQrSvg) {
      matrixEl.innerHTML = cachedQrSvg;
      return;
    }
    QRCode.toString(profileUrl, {
      type: "svg",
      errorCorrectionLevel: "M",
      margin: 1,
      color: { dark: "#111318", light: "#ffffff" },
    })
      .then(svg => {
        if (closed) return;
        cachedQrSvg = svg;
        const box = stage.querySelector("[data-ot-qr-matrix]");
        if (mode !== "code" || !box || !box.isConnected) return;
        box.innerHTML = svg;
        const svgEl = box.querySelector("svg");
        svgEl?.setAttribute("role", "img");
        svgEl?.setAttribute("aria-label", `QR code for @${handle}`);
      })
      .catch(() => {
        const box = stage.querySelector("[data-ot-qr-matrix]");
        if (box && box.isConnected) {
          box.innerHTML = `<p class="ot-qr-matrix-err">Couldn't draw the code. Use Copy link instead.</p>`;
        }
      });
  }

  function renderStage() {
    const theme = QR_BG_THEMES[qrThemeIdx % QR_BG_THEMES.length];
    stage.style.background = theme.bg;
    stage.setAttribute("aria-label", mode === "scan" ? "Scan QR code" : `QR code for @${handle}`);

    if (mode === "scan") {
      stage.innerHTML = `
        <header class="ot-qr-topbar">
          <button type="button" class="ot-qr-top-btn" data-ot-qr-back aria-label="Back">${FIND_FRIENDS_ICONS.back}</button>
          <span class="ot-qr-topbar-title">Scan QR code</span>
          <button type="button" class="ot-qr-top-btn" data-ot-qr-toggle-mode aria-label="Show my QR code" title="My QR code">${FIND_FRIENDS_ICONS.qrCode}</button>
        </header>
        <div class="ot-qr-center">
          <div class="ot-qr-scan-panel">
            <div class="ot-qr-viewfinder" data-ot-qr-vf>
              <div class="ot-qr-vf-idle">
                ${FIND_FRIENDS_ICONS.qrScan}
                <p>Point your camera at an Oldtime profile QR code.</p>
              </div>
              <span class="ot-qr-corner tl"></span>
              <span class="ot-qr-corner tr"></span>
              <span class="ot-qr-corner bl"></span>
              <span class="ot-qr-corner br"></span>
            </div>
            <p class="ot-qr-status" role="status" aria-live="polite" data-ot-qr-status></p>
            <div class="ot-qr-actions">
              <button type="button" class="ot-qr-pill-btn" data-ot-qr-camera data-camera-state="idle">
                ${FIND_FRIENDS_ICONS.qrScan}
                <span>Start camera</span>
              </button>
              <button type="button" class="ot-qr-pill-btn" data-ot-qr-gallery>
                ${FIND_FRIENDS_ICONS.gallery}
                <span>From photos</span>
              </button>
            </div>
          </div>
        </div>
        <p class="ot-qr-hint">Scan any Oldtime profile barcode on this device</p>
      `;
    } else {
      stage.innerHTML = `
        <header class="ot-qr-topbar">
          <button type="button" class="ot-qr-top-btn" data-ot-qr-back aria-label="Close">${FIND_FRIENDS_ICONS.back}</button>
          <button type="button" class="ot-qr-top-btn" data-ot-qr-toggle-mode aria-label="Scan QR code" title="Scan QR code">${FIND_FRIENDS_ICONS.qrScan}</button>
        </header>
        <div class="ot-qr-center">
          <div class="ot-qr-card-wrap">
            <div class="ot-qr-avatar">${renderAvatarHtml()}</div>
            <div class="ot-qr-card">
              <h2 class="ot-qr-name">${escapeQrHtml(displayName)}</h2>
              <p class="ot-qr-handle">@${escapeQrHtml(handle)}</p>
              <div class="ot-qr-matrix" data-ot-qr-matrix>
                <div class="ot-qr-matrix-skeleton" aria-hidden="true"></div>
              </div>
              <div class="ot-qr-brand">Oldtime</div>
            </div>
          </div>
          <div class="ot-qr-actions">
            <button type="button" class="ot-qr-pill-btn" data-ot-qr-copy>
              ${FIND_FRIENDS_ICONS.copy}
              <span>Copy link</span>
            </button>
            <button type="button" class="ot-qr-pill-btn" data-ot-qr-share>
              ${FIND_FRIENDS_ICONS.share}
              <span>Share link</span>
            </button>
          </div>
        </div>
        <p class="ot-qr-hint">Tap background to change style</p>
      `;

      const avatarImg = stage.querySelector(".ot-qr-avatar img");
      if (avatarImg) {
        avatarImg.addEventListener("error", () => {
          if (avatarImg.parentElement) {
            avatarImg.parentElement.innerHTML = `<span>${escapeQrHtml(displayName.trim().slice(0, 1).toUpperCase() || "O")}</span>`;
          }
        }, { once: true });
      }
      if (typeof mediaSource === "function") {
        void import("./local-media.js").then(({ hydrateLocalMedia }) => hydrateLocalMedia(stage)).catch(() => {});
      }
      paintQrMatrix();
    }

    stage.querySelector("[data-ot-qr-back]")?.addEventListener("click", () => {
      if (mode === "scan" && initialMode !== "scan") {
        stopCamera();
        mode = "code";
        renderStage();
      } else {
        close();
      }
    });

    stage.querySelector("[data-ot-qr-toggle-mode]")?.addEventListener("click", () => {
      stopCamera();
      mode = mode === "code" ? "scan" : "code";
      renderStage();
    });

    stage.querySelector("[data-ot-qr-copy]")?.addEventListener("click", async () => {
      if (!profileUrl) return notify("Profile link unavailable");
      const ok = await copyQrLinkText(profileUrl);
      notify(ok ? "Profile link copied" : "Link ready to share");
    });

    stage.querySelector("[data-ot-qr-share]")?.addEventListener("click", async event => {
      const btn = event.currentTarget;
      if (!profileUrl) return notify("Profile link unavailable");
      btn.disabled = true;
      try {
        if (typeof shareExternally === "function") {
          const result = await shareExternally({
            title: `@${handle} on Oldtime`,
            text: `Check out @${handle} on Oldtime.`,
            url: profileUrl,
          });
          if (result === "cancelled") return;
          if (result === "failed") {
            notify("Couldn't share this profile");
            return;
          }
          notify(result === "shared" ? "Profile shared" : "Profile link copied");
          return;
        }
        if (navigator.share) {
          try {
            await navigator.share({ title: `@${handle} on Oldtime`, url: profileUrl });
            return;
          } catch {}
        }
        const ok = await copyQrLinkText(profileUrl);
        notify(ok ? "Profile link copied" : "Profile link ready to share");
      } finally {
        btn.disabled = false;
      }
    });

    stage.querySelector("[data-ot-qr-camera]")?.addEventListener("click", event => {
      const btn = event.currentTarget;
      if (btn.dataset.cameraState === "live") {
        stopCamera();
        resetCameraUi();
        const s = stage.querySelector("[data-ot-qr-status]");
        if (s) {
          s.textContent = "Camera stopped.";
          delete s.dataset.tone;
        }
      } else {
        void startCamera();
      }
    });

    stage.querySelector("[data-ot-qr-gallery]")?.addEventListener("click", () => {
      stopCamera();
      resetCameraUi();
      fileInput.click();
    });
  }

  const onStageClick = event => {
    if (mode !== "code") return;
    if (event.target.closest("button, .ot-qr-card")) return;
    qrThemeIdx = (qrThemeIdx + 1) % QR_BG_THEMES.length;
    stage.style.background = QR_BG_THEMES[qrThemeIdx].bg;
  };

  const onKeyDown = event => {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      close();
    }
  };

  const onVisibility = () => {
    if (document.hidden && stream) {
      stopCamera();
      resetCameraUi();
      const s = stage.querySelector("[data-ot-qr-status]");
      if (s) s.textContent = "Camera paused.";
    }
  };

  const onFileChange = () => {
    void scanImageFile(fileInput.files?.[0]);
  };

  function close() {
    if (closed) return;
    closed = true;
    stopCamera();
    wipeCanvas();
    stage.removeEventListener("click", onStageClick);
    document.removeEventListener("keydown", onKeyDown, true);
    document.removeEventListener("visibilitychange", onVisibility);
    fileInput.removeEventListener("change", onFileChange);
    stage.remove();
    fileInput.remove();
    onClose?.();
  }

  stage.addEventListener("click", onStageClick);
  document.addEventListener("keydown", onKeyDown, true);
  document.addEventListener("visibilitychange", onVisibility);
  fileInput.addEventListener("change", onFileChange);

  renderStage();

  close.isBusy = () => busy;
  return close;
}

function userPreviewPosts(userId, api) {
  const db = api.db?.() || {};
  const allPosts = Array.isArray(db.posts) ? db.posts : [];
  return allPosts
    .filter(p => {
      if (!p || p.archivedAt != null) return false;
      const authorId = typeof p.author === "object" ? p.author?.id : p.author;
      return String(authorId || p.authorId || "") === String(userId);
    })
    .sort((a, b) => Number(b.created || b.createdAt || 0) - Number(a.created || a.createdAt || 0))
    .slice(0, 4);
}

function firstPostMedia(post) {
  if (post.profileCoverUri) return { url: post.profileCoverUri, isVideo: false };
  if (Array.isArray(post.mediaPosters) && post.mediaPosters[0]) {
    return { url: post.mediaPosters[0], isVideo: false };
  }
  const mediaList = Array.isArray(post.media)
    ? post.media
    : typeof post.media === "string" && post.media
      ? [post.media]
      : [];
  const first = mediaList[0] || "";
  if (!first) return { url: "", isVideo: false };
  const isVideo = post.kind === "video" || /\.(mp4|mov|webm|m4v)(\?|$)/i.test(String(first));
  return { url: first, isVideo };
}

function isRecentPost(post) {
  const ts = Number(post.created || post.createdAt || 0);
  if (!ts) return false;
  const ms = ts < 1_000_000_000_000 ? ts * 1000 : ts;
  return Date.now() - ms <= 7 * 24 * 60 * 60 * 1000;
}

export function openFindFriendsScreen({
  api,
  me,
  esc,
  mediaSource,
  dismissedSet,
  onFollow,
  onProfile,
  onOpenPost,
  onScanProfile,
  shareExternally,
  toast,
  onClose,
}) {
  document.getElementById("ot-find-friends-overlay")?.remove();
  const root = document.createElement("div");
  root.id = "ot-find-friends-overlay";
  root.className = "ot-ff-overlay";
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-modal", "true");
  root.setAttribute("aria-label", "Find friends");
  document.body.appendChild(root);

  let query = "";
  let activeFilter = null; // { kind: "nearby" | "college" | "contacts", label: string }
  let activeModal = null;  // "college" | "contacts" | null
  let closeQrStage = null;

  const close = () => {
    closeQrStage?.();
    closeQrStage = null;
    root.remove();
    onClose?.();
  };

  const resolveScannedProfile = async username => {
    if (typeof onScanProfile === "function") {
      close();
      await onScanProfile(username);
      return;
    }
    const clean = String(username || "").trim().replace(/^@/, "");
    const own = api.me?.();
    let person = own?.username?.toLowerCase() === clean.toLowerCase() ? own : api.user?.(clean);
    if (!person && typeof api.searchCloudUsers === "function") {
      const matches = await api.searchCloudUsers(clean);
      const exact = matches.find(p => p.username?.toLowerCase() === clean.toLowerCase());
      if (exact) person = api.user?.(exact.localId || exact.id);
    }
    if (!person) throw new Error("Profile not found");
    close();
    onProfile?.(person.id);
  };

  const openQrFlow = (initialMode = "code") => {
    const currentMe = api.me?.() || me || {};
    closeQrStage?.();
    closeQrStage = openUnifiedQrStage({
      user: currentMe,
      url: buildCanonicalProfileQrUrl(currentMe.username || "member"),
      mediaSource,
      shareExternally,
      toast,
      initialMode,
      onScanProfile: resolveScannedProfile,
      onClose: () => {
        closeQrStage = null;
      },
    });
  };

  const getSuggestedUsers = () => {
    const currentMe = api.me?.() || me || {};
    const db = api.db?.() || {};
    const users = Array.isArray(db.users) ? db.users : [];
    const blocked = new Set(Array.isArray(currentMe.blocked) ? currentMe.blocked.map(String) : []);
    const q = query.trim().toLowerCase();

    return users.filter(u => {
      if (!u || String(u.id) === String(currentMe.id)) return false;
      if (blocked.has(String(u.id))) return false;
      if (dismissedSet?.has(String(u.id))) return false;
      if (q) {
        const hay = `${u.name || ""} ${u.username || ""} ${u.bio || ""} ${u.city || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (activeFilter?.kind === "college" && activeFilter.school) {
        const schoolKey = activeFilter.school.toLowerCase();
        const hay = `${u.bio || ""} ${u.city || ""} ${u.name || ""}`.toLowerCase();
        if (!hay.includes(schoolKey) && users.length > 8) return false;
      }
      return true;
    });
  };

  const subtitleFor = (user, currentMe) => {
    const myFollowing = new Set(Array.isArray(currentMe?.following) ? currentMe.following.map(String) : []);
    const theirFollowers = Array.isArray(user.followers) ? user.followers.map(String) : [];
    const mutual = theirFollowers.find(id => myFollowing.has(id));
    if (mutual) {
      const mUser = api.user?.(mutual);
      if (mUser) return `Followed by ${mUser.name || mUser.username}`;
    }
    if (user.city && currentMe?.city && user.city.toLowerCase() === currentMe.city.toLowerCase()) {
      return `Nearby in ${user.city}`;
    }
    if (user.bio && user.bio.trim()) return user.bio.trim();
    return `Suggested for you`;
  };

  const renderModal = () => {
    if (!activeModal) return "";
    if (activeModal === "college") {
      const schools = ["Miami Dade College", "FIU", "University of Miami", "UCLA", "NYU", "UT Austin"];
      return `<div class="ot-ff-modal-backdrop" data-ff-modal-backdrop>
        <section class="ot-ff-modal" role="dialog" aria-modal="true" aria-label="My college">
          <div class="ot-collab-sheet-handle" aria-hidden="true"></div>
          <h2 style="margin:0;font-size:18px;font-weight:700">Connect with your schoolmates</h2>
          <p style="margin:0;font-size:13.5px;color:#6b7280">Enter your college or university to discover classmates on Oldtime.</p>
          <input type="text" class="ot-ff-college-input" id="ot-ff-school-input" placeholder="Search your college or university" value="${esc(activeFilter?.school || "")}" />
          <div class="ot-ff-college-chips">
            ${schools.map(s => `<button type="button" class="ot-ff-college-chip" data-ff-pick-school="${esc(s)}">${esc(s)}</button>`).join("")}
          </div>
          <div class="ot-ff-modal-actions">
            <button type="button" class="ot-ff-modal-btn is-secondary" data-ff-modal-close>Cancel</button>
            <button type="button" class="ot-ff-modal-btn is-primary" id="ot-ff-school-save">Find classmates</button>
          </div>
        </section>
      </div>`;
    }
    if (activeModal === "contacts") {
      return `<div class="ot-ff-modal-backdrop" data-ff-modal-backdrop>
        <section class="ot-ff-modal" role="dialog" aria-modal="true" aria-label="Find contacts">
          <div class="ot-collab-sheet-handle" aria-hidden="true"></div>
          <h2 style="margin:0;font-size:18px;font-weight:700">Find contacts</h2>
          <p style="margin:0;font-size:13.5px;color:#6b7280">Search by name, phone number, or email to quickly connect with people you know.</p>
          <input type="text" class="ot-ff-college-input" id="ot-ff-contact-input" placeholder="Enter name, email, or @username" />
          <div class="ot-ff-modal-actions">
            <button type="button" class="ot-ff-modal-btn is-secondary" data-ff-modal-close>Cancel</button>
            <button type="button" class="ot-ff-modal-btn is-primary" id="ot-ff-contact-go">Search contacts</button>
          </div>
        </section>
      </div>`;
    }
    return "";
  };

  const render = () => {
    const currentMe = api.me?.() || me || {};
    const followingIds = new Set(Array.isArray(currentMe.following) ? currentMe.following.map(String) : []);
    const pendingRequests = new Set(
      (Array.isArray(api.db?.().requests) ? api.db().requests : [])
        .filter(r => String(r.from) === String(currentMe.id))
        .map(r => String(r.to)),
    );
    const suggested = getSuggestedUsers();
    const focusedInput = root.querySelector("#ot-ff-search-input");
    const hadFocus = document.activeElement === focusedInput;
    const caretPos = hadFocus ? focusedInput.selectionStart : null;

    root.innerHTML = `
      <header class="ot-ff-header">
        <button type="button" class="ot-ff-icon-btn" id="ot-ff-back" aria-label="Back">${FIND_FRIENDS_ICONS.back}</button>
        <h1>Find friends</h1>
        <button type="button" class="ot-ff-icon-btn" id="ot-ff-qr-top" aria-label="Show or scan QR code">${FIND_FRIENDS_ICONS.qrScan}</button>
      </header>
      <div class="ot-ff-scroll">
        <div class="ot-ff-search-wrap">
          ${FIND_FRIENDS_ICONS.search}
          <input type="search" id="ot-ff-search-input" value="${esc(query)}" placeholder="Search by name or username" aria-label="Search by name or username" autocomplete="off" />
          ${query ? `<button type="button" class="ot-ff-search-clear" id="ot-ff-search-clear" aria-label="Clear search">×</button>` : ""}
        </div>

        ${!query && !activeFilter ? `<div class="ot-ff-actions">
          <button type="button" class="ot-ff-action-row" data-ff-action="connect">
            <span class="ot-ff-action-orb is-purple">${FIND_FRIENDS_ICONS.connectNow}</span>
            <span class="ot-ff-action-copy"><b>Connect Now</b><small>Find friends around you.</small></span>
            ${FIND_FRIENDS_ICONS.chevron}
          </button>
          <button type="button" class="ot-ff-action-row" data-ff-action="college">
            <span class="ot-ff-action-orb is-pink">${FIND_FRIENDS_ICONS.college}</span>
            <span class="ot-ff-action-copy"><b>My college</b><small>Connect with your schoolmates.</small></span>
            ${FIND_FRIENDS_ICONS.chevron}
          </button>
          <button type="button" class="ot-ff-action-row" data-ff-action="qr">
            <span class="ot-ff-action-orb is-orange">${FIND_FRIENDS_ICONS.qrCode}</span>
            <span class="ot-ff-action-copy"><b>Use QR code</b><small>Show or scan each other's QR codes.</small></span>
            ${FIND_FRIENDS_ICONS.chevron}
          </button>
          <button type="button" class="ot-ff-action-row" data-ff-action="invite">
            <span class="ot-ff-action-orb is-amber">${FIND_FRIENDS_ICONS.invite}</span>
            <span class="ot-ff-action-copy"><b>Invite friends</b><small>Share your profile to connect.</small></span>
            ${FIND_FRIENDS_ICONS.chevron}
          </button>
          <button type="button" class="ot-ff-action-row" data-ff-action="contacts">
            <span class="ot-ff-action-orb is-green">${FIND_FRIENDS_ICONS.contacts}</span>
            <span class="ot-ff-action-copy"><b>Find contacts</b><small>Sync or find contacts.</small></span>
            ${FIND_FRIENDS_ICONS.chevron}
          </button>
        </div>` : ""}

        ${activeFilter ? `<div class="ot-ff-filter-banner">
          <span>Showing: <b>${esc(activeFilter.label)}</b></span>
          <button type="button" id="ot-ff-clear-filter">Show all</button>
        </div>` : ""}

        <div class="ot-ff-section-head">
          <h2>${query ? `Results (${suggested.length})` : "Suggested accounts"}</h2>
          <button type="button" class="ot-ff-info-btn" id="ot-ff-info" aria-label="About suggested accounts">${FIND_FRIENDS_ICONS.info}</button>
        </div>

        <div class="ot-ff-suggested-list">
          ${suggested.length ? suggested.map(user => {
            const isFollowing = followingIds.has(String(user.id));
            const isRequested = pendingRequests.has(String(user.id));
            const followLabel = isFollowing ? "Following" : isRequested ? "Requested" : "Follow";
            const posts = userPreviewPosts(user.id, api);
            const avatarHtml = user.avatar
              ? `<img ${mediaSource(user.avatar)} alt="" loading="lazy" decoding="async" />`
              : `<span>${esc((user.name || user.username || "O").trim().slice(0, 1).toUpperCase())}</span>`;
            const thumbsHtml = posts.length
              ? `<div class="ot-ff-thumbs">
                  ${posts.map(post => {
                    const m = firstPostMedia(post);
                    const fresh = isRecentPost(post);
                    const inner = m.url
                      ? (m.isVideo
                          ? `<video ${mediaSource(m.url)} muted playsinline preload="metadata"></video>`
                          : `<img ${mediaSource(m.url)} alt="" loading="lazy" decoding="async" />`)
                      : `<span class="ot-ff-thumb-text">${esc(String(post.caption || post.text || "Post").slice(0, 46))}</span>`;
                    return `<button type="button" class="ot-ff-thumb" data-ff-open-post="${esc(post.id)}" data-ff-open-user="${esc(user.id)}" aria-label="Open post by ${esc(user.name || user.username)}">
                      ${inner}
                      ${fresh ? `<span class="ot-ff-thumb-new">New</span>` : ""}
                    </button>`;
                  }).join("")}
                </div>`
              : "";
            return `<article class="ot-ff-card" data-ff-card="${esc(user.id)}">
              <div class="ot-ff-card-top">
                <button type="button" class="ot-ff-card-person" data-ff-profile="${esc(user.id)}">
                  <span class="ot-ff-card-avatar">${avatarHtml}</span>
                  <span class="ot-ff-card-meta">
                    <span class="ot-ff-card-name">${esc(user.name || user.username)}</span>
                    <span class="ot-ff-card-handle">@${esc(user.username || "member")}</span>
                    <span class="ot-ff-card-reason">${esc(subtitleFor(user, currentMe))}</span>
                  </span>
                </button>
                <button type="button" class="ot-ff-card-more" data-ff-more="${esc(user.id)}" aria-label="More options for ${esc(user.name || user.username)}">${FIND_FRIENDS_ICONS.dots}</button>
              </div>
              ${thumbsHtml}
              <div class="ot-ff-card-buttons">
                <button type="button" class="ot-ff-btn-remove" data-ff-remove="${esc(user.id)}">Remove</button>
                <button type="button" class="ot-ff-btn-follow${isFollowing || isRequested ? " is-following" : ""}" data-ff-follow="${esc(user.id)}" aria-pressed="${isFollowing}">${esc(followLabel)}</button>
              </div>
            </article>`;
          }).join("") : `<div class="ot-ff-empty">No matching accounts found right now.</div>`}
        </div>
      </div>
      ${renderModal()}
    `;

    // Hydrate any local media inside thumbnails/avatars
    void import("./local-media.js").then(({ hydrateLocalMedia }) => hydrateLocalMedia(root)).catch(() => {});

    const searchInput = root.querySelector("#ot-ff-search-input");
    if (searchInput) {
      if (hadFocus) {
        searchInput.focus();
        if (caretPos != null) searchInput.setSelectionRange(caretPos, caretPos);
      }
      searchInput.oninput = event => {
        query = event.target.value;
        render();
      };
    }

    root.querySelector("#ot-ff-search-clear")?.addEventListener("click", () => {
      query = "";
      render();
      root.querySelector("#ot-ff-search-input")?.focus();
    });

    root.querySelector("#ot-ff-back").onclick = close;
    root.querySelector("#ot-ff-qr-top").onclick = () => openQrFlow("code");
    root.querySelector("#ot-ff-info")?.addEventListener("click", () => {
      toast?.("Suggested accounts are based on mutual connections, location, and shared interests.");
    });
    root.querySelector("#ot-ff-clear-filter")?.addEventListener("click", () => {
      activeFilter = null;
      render();
    });

    root.querySelectorAll("[data-ff-action]").forEach(btn => {
      btn.onclick = async () => {
        const action = btn.dataset.ffAction;
        if (action === "connect") {
          activeFilter = { kind: "nearby", label: `Connect Now · People near ${currentMe.city || "you"}` };
          toast?.("Showing people around you");
          render();
        } else if (action === "college") {
          activeModal = "college";
          render();
        } else if (action === "qr") {
          openQrFlow("code");
        } else if (action === "invite") {
          const shareUrl = buildCanonicalProfileQrUrl(currentMe.username || "member");
          const shareText = `Join me on Oldtime! Follow @${currentMe.username || "member"}`;
          if (navigator.share) {
            try {
              await navigator.share({ title: "Join me on Oldtime", text: shareText, url: shareUrl });
              return;
            } catch {}
          }
          const ok = await copyQrLinkText(shareUrl);
          toast?.(ok ? "Invite link copied to clipboard" : `Share your link: @${currentMe.username || "member"}`);
        } else if (action === "contacts") {
          activeModal = "contacts";
          render();
        }
      };
    });

    root.querySelectorAll("[data-ff-profile]").forEach(btn => {
      btn.onclick = () => {
        const uid = btn.dataset.ffProfile;
        close();
        onProfile?.(uid);
      };
    });

    root.querySelectorAll("[data-ff-open-post]").forEach(btn => {
      btn.onclick = () => {
        const pid = btn.dataset.ffOpenPost;
        const uid = btn.dataset.ffOpenUser;
        close();
        if (typeof onOpenPost === "function") onOpenPost(pid, uid);
        else onProfile?.(uid);
      };
    });

    root.querySelectorAll("[data-ff-remove]").forEach(btn => {
      btn.onclick = () => {
        const uid = String(btn.dataset.ffRemove);
        dismissedSet?.add(uid);
        render();
      };
    });

    root.querySelectorAll("[data-ff-more]").forEach(btn => {
      btn.onclick = () => {
        const uid = String(btn.dataset.ffMore);
        dismissedSet?.add(uid);
        toast?.("We'll show fewer suggestions like this");
        render();
      };
    });

    root.querySelectorAll("[data-ff-follow]").forEach(btn => {
      btn.onclick = async () => {
        const uid = btn.dataset.ffFollow;
        btn.disabled = true;
        try {
          await onFollow?.(uid);
          render();
        } catch (err) {
          toast?.(err?.message || "Could not update follow status.");
          btn.disabled = false;
        }
      };
    });

    // Sub-modal handlers
    root.querySelector("[data-ff-modal-backdrop]")?.addEventListener("click", event => {
      if (event.target.hasAttribute("data-ff-modal-backdrop")) {
        activeModal = null;
        render();
      }
    });
    root.querySelectorAll("[data-ff-modal-close]").forEach(btn => {
      btn.onclick = () => { activeModal = null; render(); };
    });
    root.querySelectorAll("[data-ff-pick-school]").forEach(chip => {
      chip.onclick = () => {
        const input = root.querySelector("#ot-ff-school-input");
        if (input) input.value = chip.dataset.ffPickSchool;
      };
    });
    root.querySelector("#ot-ff-school-save")?.addEventListener("click", () => {
      const school = String(root.querySelector("#ot-ff-school-input")?.value || "").trim();
      if (!school) return toast?.("Enter your school name first");
      activeModal = null;
      activeFilter = { kind: "college", school, label: `My college · ${school}` };
      toast?.(`Showing classmates for ${school}`);
      render();
    });
    root.querySelector("#ot-ff-contact-go")?.addEventListener("click", () => {
      const val = String(root.querySelector("#ot-ff-contact-input")?.value || "").trim();
      activeModal = null;
      if (val) query = val;
      else activeFilter = { kind: "contacts", label: "Synced contacts" };
      toast?.("Contacts checked");
      render();
    });
  };

  render();
}
