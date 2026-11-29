/* ============================================================================
   OFFICIAL HOME & FULL-SCREEN VIDEO ACTION RAIL + FACEPOPS ANIMATIONS
   Strictly scoped to Home feed and non-Community full-screen media viewers.
   Outline icon family matches official app icon specification.
   ============================================================================ */

const FACEPOPS_STORAGE_KEY = "oldtime_facepops_v1";

export const FACEPOP_OPTIONS = [
  { id: "thumbsup", emoji: "👍", label: "Thumbs up" },
  { id: "wow", emoji: "😮", label: "Surprised" },
  { id: "fire", emoji: "🔥", label: "Fire" },
  { id: "laugh", emoji: "😂", label: "Haha" },
  { id: "love", emoji: "🥰", label: "Love" },
  { id: "cool", emoji: "😎", label: "Cool" },
];

export const OFFICIAL_VIDEO_ICONS = {
  heart: `<svg viewBox="0 0 24 24" class="navic ot-vid-ic ot-vid-ic-heart" data-official-icon="heart" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 20.65c-.32 0-.64-.12-.89-.34C6.14 15.86 2.5 12.66 2.5 8.4c0-2.96 2.3-5.15 5.18-5.15 1.72 0 3.32.83 4.32 2.13 1-1.3 2.6-2.13 4.32-2.13 2.88 0 5.18 2.19 5.18 5.15 0 4.26-3.64 7.46-8.61 11.91-.25.22-.57.34-.89.34Z"/></svg>`,
  comment: `<svg viewBox="0 0 24 24" class="navic ot-vid-ic ot-vid-ic-comment" data-official-icon="comment" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 3.25a8.75 8.75 0 0 1 8.75 8.5c0 4.69-3.92 8.5-8.75 8.5-1.36 0-2.66-.3-3.82-.85l-3.98 1.25 1.18-3.62A8.33 8.33 0 0 1 3.25 11.75c0-4.69 3.92-8.5 8.75-8.5Z"/></svg>`,
  bookmark: `<svg viewBox="0 0 24 24" class="navic ot-vid-ic ot-vid-ic-bookmark" data-official-icon="bookmark" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 3.5h12a1.75 1.75 0 0 1 1.75 1.75v15.4c0 .58-.65.92-1.13.59L12 16.65l-6.62 4.59c-.48.33-1.13-.01-1.13-.59V5.25A1.75 1.75 0 0 1 6 3.5Z"/></svg>`,
  share: `<svg viewBox="0 0 24 24" class="navic ot-vid-ic ot-vid-ic-share" data-official-icon="share" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M13.85 4.25 21 10.85l-7.15 6.6v-3.8c-5.15 0-8.45 1.75-10.85 5.6.95-5.65 4.15-10.35 10.85-11.2V4.25Z"/></svg>`,
  camera: `<svg viewBox="0 0 24 24" class="navic ot-vid-ic ot-vid-ic-camera" data-official-icon="camera" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4.25 7.75h2.4l1.35-2.1a1.5 1.5 0 0 1 1.26-.7h5.48a1.5 1.5 0 0 1 1.26.7l1.35 2.1h2.4A2.25 2.25 0 0 1 22 10v8.25a2.25 2.25 0 0 1-2.25 2.25H4.25A2.25 2.25 0 0 1 2 18.25V10a2.25 2.25 0 0 1 2.25-2.25Z"/><circle cx="12" cy="14" r="3.4"/></svg>`,
  moreDots: `<svg viewBox="0 0 24 24" class="navic ot-vid-ic ot-vid-ic-more" data-official-icon="more" aria-hidden="true" focusable="false"><circle cx="5.5" cy="12" r="1.85" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.85" fill="currentColor" stroke="none"/><circle cx="18.5" cy="12" r="1.85" fill="currentColor" stroke="none"/></svg>`,
};

let facepopStoreCache = null;

function readFacepopStore() {
  if (facepopStoreCache) return facepopStoreCache;
  try {
    const raw = window.localStorage?.getItem(FACEPOPS_STORAGE_KEY);
    facepopStoreCache = raw ? JSON.parse(raw) : {};
  } catch {
    facepopStoreCache = {};
  }
  return facepopStoreCache;
}

function writeFacepopStore(store) {
  facepopStoreCache = store;
  try {
    window.localStorage?.setItem(FACEPOPS_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors
  }
}

export function getPostFacepopsState(postId, baseCount = 2) {
  const store = readFacepopStore();
  const entry = store[String(postId)] || null;
  const userPops = Array.isArray(entry?.pops) ? entry.pops : [];
  const count = Math.max(Number(baseCount) || 0, 2) + userPops.length;
  const topLeft = userPops[0] || "👍";
  const topRight = userPops[1] || "😮";
  return { count, topLeft, topRight, userPops };
}

export function addPostFacepop(postId, emoji) {
  const key = String(postId);
  const store = readFacepopStore();
  const prev = store[key]?.pops || [];
  const nextPops = [emoji, ...prev].slice(0, 12);
  store[key] = { pops: nextPops };
  writeFacepopStore(store);
  return getPostFacepopsState(postId);
}

export function renderFacepopsStack({ postId, baseCount = 2, avatars = [], esc }) {
  const state = getPostFacepopsState(postId, baseCount);
  const avatarA = avatars[0] || "";
  const avatarB = avatars[1] || "";

  const orb3 = avatarA
    ? `<img src="${esc(avatarA)}" alt="" loading="lazy" decoding="async" />`
    : `<span class="ot-fp-face" aria-hidden="true">🧑🏽</span>`;
  const orb4 = avatarB
    ? `<img src="${esc(avatarB)}" alt="" loading="lazy" decoding="async" />`
    : `<span class="ot-fp-face" aria-hidden="true">😎</span>`;

  return `<button type="button" class="ot-fp-trigger" data-facepops-open="${esc(postId)}" data-facepops-base="${Number(baseCount) || 2}" aria-label="Facepops reactions, ${state.count}">
    <span class="ot-fp-cluster" aria-hidden="true">
      <span class="ot-fp-orb ot-fp-orb-1">
        <span class="ot-fp-glyph" data-fp-slot="0">${esc(state.topLeft)}</span>
        <span class="ot-fp-pip">✨</span>
      </span>
      <span class="ot-fp-orb ot-fp-orb-2">
        <span class="ot-fp-glyph" data-fp-slot="1">${esc(state.topRight)}</span>
        <span class="ot-fp-pip">🔥</span>
      </span>
      <span class="ot-fp-orb ot-fp-orb-3">${orb3}</span>
      <span class="ot-fp-orb ot-fp-orb-4">
        ${orb4}
        <span class="ot-fp-pip">⚡</span>
      </span>
    </span>
    <span class="ot-fp-count act-count" data-facepops-count="${esc(postId)}">${state.count}</span>
  </button>`;
}

export function renderSoundTile({ postId, avatarHtml = "", label = "Open sound and remix options", esc }) {
  const inner = avatarHtml || `<span class="ot-sound-tile-fallback" aria-hidden="true">♪</span>`;
  return `<button type="button" class="ot-sound-tile" data-audio-open="${esc(postId)}" aria-label="${esc(label)}" title="Use sound, remix, or save audio">
    <span class="ot-sound-tile-art">${inner}</span>
    <span class="ot-sound-tile-eq" aria-hidden="true">
      <span></span><span></span><span></span>
    </span>
  </button>`;
}

export function spawnFacepopBurst(anchorEl, emoji) {
  const clip = anchorEl?.closest(".clip") || document.body;
  if (!clip) return;
  const host = document.createElement("div");
  host.className = "ot-fp-burst-layer";
  host.setAttribute("aria-hidden", "true");
  const offsets = [
    { dx: -14, delay: 0, scale: 1.08, rot: -10 },
    { dx: 8, delay: 70, scale: 0.92, rot: 12 },
    { dx: -4, delay: 140, scale: 1.16, rot: -6 },
    { dx: 14, delay: 200, scale: 0.86, rot: 16 },
  ];
  offsets.forEach(({ dx, delay, scale, rot }) => {
    const bubble = document.createElement("span");
    bubble.className = "ot-fp-burst-bubble";
    bubble.textContent = emoji;
    bubble.style.setProperty("--fp-dx", `${dx}px`);
    bubble.style.setProperty("--fp-delay", `${delay}ms`);
    bubble.style.setProperty("--fp-scale", String(scale));
    bubble.style.setProperty("--fp-rot", `${rot}deg`);
    host.append(bubble);
  });
  clip.append(host);
  window.setTimeout(() => host.remove(), 1200);
}

let activeFacepopsMenu = null;

export function closeFacepopsPicker() {
  if (!activeFacepopsMenu) return;
  const { node, cleanup } = activeFacepopsMenu;
  activeFacepopsMenu = null;
  cleanup();
  node.remove();
}

export function openFacepopsPicker({ trigger, postId }) {
  if (!trigger || !postId) return;
  const alreadyForSame = activeFacepopsMenu?.postId === String(postId) && activeFacepopsMenu?.trigger === trigger;
  closeFacepopsPicker();
  if (alreadyForSame) return;

  const rail = trigger.closest(".home-reference-rail, .ot-video-official-rail");
  if (!rail) return;

  const popover = document.createElement("div");
  popover.className = "ot-fp-popover";
  popover.setAttribute("role", "menu");
  popover.setAttribute("aria-label", "Send a Facepop reaction");
  popover.innerHTML = FACEPOP_OPTIONS.map(option =>
    `<button type="button" class="ot-fp-choice" data-fp-emoji="${option.emoji}" aria-label="${option.label}">${option.emoji}</button>`
  ).join("");

  rail.append(popover);

  const onOutsideClick = event => {
    if (!popover.contains(event.target) && !trigger.contains(event.target)) {
      closeFacepopsPicker();
    }
  };
  const onKeydown = event => {
    if (event.key === "Escape") closeFacepopsPicker();
  };

  window.setTimeout(() => {
    document.addEventListener("pointerdown", onOutsideClick, true);
    document.addEventListener("keydown", onKeydown);
  }, 0);

  const cleanup = () => {
    document.removeEventListener("pointerdown", onOutsideClick, true);
    document.removeEventListener("keydown", onKeydown);
  };

  activeFacepopsMenu = { postId: String(postId), trigger, node: popover, cleanup };

  popover.addEventListener("click", event => {
    event.stopPropagation();
    const choice = event.target.closest("[data-fp-emoji]");
    if (!choice) return;
    const emoji = choice.dataset.fpEmoji;
    const baseCount = Number(trigger.dataset.facepopsBase) || 2;
    const next = addPostFacepop(postId, emoji);
    const total = Math.max(baseCount, 2) + next.userPops.length;

    document.querySelectorAll(`[data-facepops-open="${CSS.escape(String(postId))}"]`).forEach(btn => {
      const slot0 = btn.querySelector('[data-fp-slot="0"]');
      const slot1 = btn.querySelector('[data-fp-slot="1"]');
      const countEl = btn.querySelector("[data-facepops-count]");
      if (slot0) slot0.textContent = next.topLeft;
      if (slot1) slot1.textContent = next.topRight;
      if (countEl) countEl.textContent = String(total);
      btn.classList.remove("is-popped");
      void btn.offsetWidth;
      btn.classList.add("is-popped");
    });

    spawnFacepopBurst(trigger, emoji);
    closeFacepopsPicker();
  });
}
