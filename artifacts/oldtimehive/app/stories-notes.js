// Stacked Notes & 20s Circular Video Notes (Snapchat-style 1 person = 1 stack)
import { renderIcon } from "./icons.js";
import { openEmojiPicker } from "./emoji.js";
import {
  parseSingleStickerToken,
  renderStickerMarkup,
  formatStickerToken,
  PEEL_STICKER_ICON_SVG,
  renderRichTextWithStickers,
  stripStickerTokensForPreview,
} from "./oldtime-stickers.js";
import { renderModernEmojiHtml } from "./modern-emoji-art.js";

const STASHED_NOTES_KEY = "oldtime_stashed_notes_v1";
const MAX_VIDEO_NOTE_SECONDS = 20;
const NOTE_REACTIONS = ["❤️", "🔥", "😂", "🙌"];
const QUICK_EMOJIS = ["😂", "😭", "😍", "💯", "😔", "🔥", "🙏", "💔"];
const AUDIENCE_OPTIONS = [
  { id: "friends", label: "Share with friends" },
  { id: "close-friends", label: "Close Friends" },
  { id: "everyone", label: "Followers & friends" },
];
const BUBBLE_THEMES = [
  { id: "classic", name: "Classic", bg: "#ffffff", fg: "#111318", border: "#e6e8f0" },
  { id: "lavender", name: "Lavender", bg: "#f5f3ff", fg: "#4c1d95", border: "#ddd6fe" },
  { id: "blush", name: "Blush", bg: "#fff1f2", fg: "#881337", border: "#fecdd3" },
  { id: "mint", name: "Mint", bg: "#ecfdf5", fg: "#065f46", border: "#a7f3d0" },
  { id: "sky", name: "Sky", bg: "#eff6ff", fg: "#1e3a8a", border: "#bfdbfe" },
  { id: "sand", name: "Sand", bg: "#fffbeb", fg: "#78350f", border: "#fde68a" },
];
const QUICK_JAMS = [
  "Espresso — Sabrina Carpenter",
  "Snooze — SZA",
  "Redbone — Childish Gambino",
  "Pink + White — Frank Ocean",
];

const SEND_ARROW_SVG = `<svg viewBox="0 0 24 24" class="navic" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2 11 13"/><path d="M22 2 15 22 11 13 2 9 22 2z"/></svg>`;
const FILTER_SLIDERS_SVG = `<svg viewBox="0 0 24 24" class="navic" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="6" x2="20" y2="6"/><circle cx="9" cy="6" r="2" fill="currentColor"/><line x1="4" y1="12" x2="20" y2="12"/><circle cx="15" cy="12" r="2" fill="currentColor"/><line x1="4" y1="18" x2="20" y2="18"/><circle cx="11" cy="18" r="2" fill="currentColor"/></svg>`;
const EMOJI_PLUS_SVG = `<svg viewBox="0 0 24 24" class="navic" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M8.5 14.5c1 1.3 2.2 2 3.5 2s2.5-.7 3.5-2"/><circle cx="9" cy="10" r="1" fill="currentColor" stroke="none"/><circle cx="15" cy="10" r="1" fill="currentColor" stroke="none"/></svg>`;
const PHOTO_ICON_SVG = `<svg viewBox="0 0 24 24" class="navic" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m21 15-4.5-4.5L7 20"/></svg>`;
const CHAT_BUBBLE_SVG = `<svg viewBox="0 0 24 24" class="navic" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>`;

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, ch => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[ch]));
}

function themeById(id) {
  return BUBBLE_THEMES.find(t => t.id === id) || BUBBLE_THEMES[0];
}

function isEmojiOnlyText(text) {
  const clean = String(text || "").trim();
  if (!clean || clean.length > 16) return false;
  return /^(?:[\p{Extended_Pictographic}\p{Emoji_Component}\u200d\ufe0f\s])+$/u.test(clean);
}

function readNotesStore() {
  try {
    const raw = localStorage.getItem(STASHED_NOTES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeNotesStore(items) {
  try {
    localStorage.setItem(STASHED_NOTES_KEY, JSON.stringify(items.slice(0, 60)));
    return true;
  } catch {
    return false;
  }
}

function noteAge(ts) {
  const value = Number(ts);
  if (!Number.isFinite(value) || value <= 0) return "Now";
  const mins = Math.floor(Math.max(0, Date.now() - value) / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  return `${Math.floor(hrs / 24)}d`;
}

function formatDuration(sec) {
  const s = Math.max(0, Math.min(MAX_VIDEO_NOTE_SECONDS, Math.round(Number(sec) || 0)));
  return `0:${String(s).padStart(2, "0")}`;
}

export function getStashedNotes(realProfileNotes = [], me = null) {
  const stored = readNotesStore().filter(n => n && n.id && (Date.now() - (Number(n.createdAt) || 0) < 48 * 3600 * 1000));
  const merged = [...stored];
  const seenAuthorText = new Set(stored.map(item => `${item.authorId}:${String(item.text || "").trim()}`));

  for (const n of Array.isArray(realProfileNotes) ? realProfileNotes : []) {
    if (!n?.text) continue;
    const key = `${n.id}:${String(n.text).trim()}`;
    if (seenAuthorText.has(key)) continue;
    seenAuthorText.add(key);
    merged.push({
      id: `profile-note-${n.id}`,
      kind: "text",
      authorId: String(n.id),
      name: n.id === me?.id ? "You" : (n.name || n.username || "Friend"),
      username: n.username || "",
      avatar: n.person?.avatar || "",
      text: n.text,
      mood: "",
      track: "",
      location: "",
      photoUrl: "",
      theme: "classic",
      audience: "friends",
      createdAt: Date.now() - 14 * 60000,
      reactions: { "❤️": 2, "🔥": 1 },
      replies: [],
      myReaction: "",
      person: n.person || null,
    });
  }

  return merged.sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0));
}

/** Group active notes strictly ONE stack per person (Snapchat-style stacking). */
export function groupNotesByAuthor(items = [], me = null) {
  const myId = String(me?.id || "");
  const map = new Map();
  for (const item of Array.isArray(items) ? items : []) {
    const authorId = String(item?.authorId || "");
    if (!authorId) continue;
    let stack = map.get(authorId);
    if (!stack) {
      const isMine = Boolean(myId && authorId === myId);
      stack = {
        authorId,
        isMine,
        name: isMine ? "You" : String(item.name || item.username || "Friend"),
        username: String(item.username || ""),
        avatar: String(item.avatar || ""),
        person: item.person || (isMine ? me : null),
        notes: [],
      };
      map.set(authorId, stack);
    }
    if (!stack.person && item.person) stack.person = item.person;
    if (!stack.avatar && item.avatar) stack.avatar = item.avatar;
    stack.notes.push(item);
  }

  return [...map.values()]
    .map(stack => {
      // Chronological inside the viewer (oldest -> newest), newest first for preview
      const chronological = [...stack.notes].sort((a, b) => (Number(a.createdAt) || 0) - (Number(b.createdAt) || 0));
      const newestFirst = [...chronological].reverse();
      const latest = newestFirst[0];
      return {
        ...stack,
        notes: chronological,
        newestFirst,
        latest,
        count: chronological.length,
        latestAt: Number(latest?.createdAt) || 0,
      };
    })
    .sort((a, b) => Number(b.isMine) - Number(a.isMine) || b.latestAt - a.latestAt);
}

export function saveStashedNote(entry) {
  const existing = readNotesStore();
  const facepop = entry.facepop && entry.facepop.photoUrl
    ? {
        photoUrl: String(entry.facepop.photoUrl),
        emoji: String(entry.facepop.emoji || "😂"),
      }
    : null;
  const note = {
    id: entry.id || `sn-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    kind: entry.kind === "video" || entry.videoUrl || entry.videoMediaRef
      ? "video"
      : facepop
        ? "facepop"
        : entry.photoUrl
          ? "photo"
          : "text",
    authorId: String(entry.authorId || "me"),
    name: String(entry.name || "You"),
    username: String(entry.username || ""),
    avatar: String(entry.avatar || ""),
    text: String(entry.text || "").slice(0, 140),
    mood: String(entry.mood || "").slice(0, 8),
    track: String(entry.track || "").slice(0, 64),
    location: String(entry.location || "").slice(0, 64),
    photoUrl: entry.photoUrl ? String(entry.photoUrl) : "",
    facepop,
    theme: String(entry.theme || "classic"),
    audience: String(entry.audience || "friends"),
    videoUrl: entry.videoUrl ? String(entry.videoUrl) : "",
    videoMediaRef: entry.videoMediaRef ? String(entry.videoMediaRef) : "",
    durationSec: Math.min(MAX_VIDEO_NOTE_SECONDS, Math.max(1, Number(entry.durationSec) || 8)),
    createdAt: Number(entry.createdAt) || Date.now(),
    reactions: entry.reactions || {},
    replies: Array.isArray(entry.replies) ? entry.replies : [],
    myReaction: "",
  };
  // Always place newest note at the top; if updating same id, replace in place.
  const next = [note, ...existing.filter(x => x.id !== note.id)];
  writeNotesStore(next);
  return note;
}

export function clearUserStashedNotes(authorId) {
  const target = String(authorId || "").trim();
  if (!target) return;
  const existing = readNotesStore();
  const next = existing.filter(item => String(item?.authorId || "") !== target);
  writeNotesStore(next);
}

export function getLatestUserNote(authorId) {
  const target = String(authorId || "").trim();
  if (!target) return null;
  const cutoff = Date.now() - 48 * 3600 * 1000;
  const stored = readNotesStore()
    .filter(n => n && n.id && String(n.authorId || "") === target && (Number(n.createdAt) || 0) >= cutoff)
    .sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0));
  return stored[0] || null;
}

export function toggleStashedNoteReaction(noteId, emoji) {
  const existing = readNotesStore();
  const hit = existing.find(item => item.id === noteId);
  if (hit) {
    hit.reactions = hit.reactions && typeof hit.reactions === "object" ? hit.reactions : {};
    if (hit.myReaction === emoji) {
      hit.reactions[emoji] = Math.max(0, (Number(hit.reactions[emoji]) || 1) - 1);
      if (!hit.reactions[emoji]) delete hit.reactions[emoji];
      hit.myReaction = "";
    } else {
      if (hit.myReaction && hit.reactions[hit.myReaction]) {
        hit.reactions[hit.myReaction] = Math.max(0, Number(hit.reactions[hit.myReaction]) - 1);
        if (!hit.reactions[hit.myReaction]) delete hit.reactions[hit.myReaction];
      }
      hit.reactions[emoji] = (Number(hit.reactions[emoji]) || 0) + 1;
      hit.myReaction = emoji;
    }
    writeNotesStore(existing);
    return hit;
  }
  return null;
}

export function appendStashedNoteReply(noteId, reply) {
  const existing = readNotesStore();
  const hit = existing.find(item => item.id === noteId);
  if (hit) {
    hit.replies = Array.isArray(hit.replies) ? hit.replies : [];
    hit.replies.push({
      id: `nr-${Date.now().toString(36)}`,
      author: String(reply.author || "You"),
      text: String(reply.text || "").slice(0, 160),
      createdAt: Date.now(),
    });
    writeNotesStore(existing);
    return hit;
  }
  return null;
}

export function deleteStashedNote(noteId) {
  const existing = readNotesStore();
  const next = existing.filter(item => item.id !== noteId);
  writeNotesStore(next);
}

function renderWaveBars() {
  const heights = [34, 68, 92, 52, 84, 100, 62, 40, 86, 56, 74, 42, 64, 90, 48];
  return `<span class="ot-note-wave" aria-hidden="true">${heights.map((h, i) => `<i style="height:${h}%;animation-delay:${i * 75}ms"></i>`).join("")}</span>`;
}

function renderAvatarHtml(item, avatarMarkup) {
  if (item?.person && typeof avatarMarkup === "function") return avatarMarkup(item.person);
  if (item?.avatar) return `<img src="${esc(item.avatar)}" alt="" loading="lazy" />`;
  const initial = String(item?.name || item?.username || "O").trim().slice(0, 1).toUpperCase() || "O";
  return `<span class="ot-note-av-initial">${esc(initial)}</span>`;
}

function noteSnippet(note) {
  if (!note) return "Note...";
  if (note.text) {
    const clean = stripStickerTokensForPreview(note.text);
    return clean.length > 34 ? `${clean.slice(0, 32)}…` : clean;
  }
  if (note.facepop?.photoUrl) return `${note.facepop.emoji || "😂"} Facepop`;
  if (note.kind === "video") return "🎥 20s note";
  if (note.photoUrl) return "📷 Photo";
  if (note.track) return `🎵 ${note.track.slice(0, 22)}`;
  return "Note";
}

function renderThoughtCloudContent(note, escFn) {
  const stk = parseSingleStickerToken(note?.text);
  if (stk) return renderStickerMarkup(stk, { size: "cloud", decorative: true });
  return `<span class="ot-note-thought-text">${escFn(note ? noteSnippet(note) : "Note...")}</span>`;
}

function resizeImageFileToDataUrl(file, maxDim = 960) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => resolve(String(reader.result || ""));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        const ctx = c.getContext("2d");
        if (!ctx) return resolve(String(reader.result || ""));
        ctx.drawImage(img, 0, 0, w, h);
        try { resolve(c.toDataURL("image/jpeg", 0.82)); }
        catch { resolve(String(reader.result || "")); }
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  });
}

let notesFilterMode = "all"; // "all" | "video" | "photo"
let showAllOwnNotes = false;

export function renderStashedNotesMarkup({
  notes = [],
  me = null,
  avatarMarkup = null,
  escFn = esc,
} = {}) {
  const items = getStashedNotes(notes, me);
  const stacks = groupNotesByAuthor(items, me);
  const myStack = stacks.find(s => s.isMine) || null;
  const friendStacks = stacks.filter(s => !s.isMine);
  const filteredFriendStacks = friendStacks.filter(stack => {
    if (notesFilterMode === "video") return stack.notes.some(n => n.kind === "video");
    if (notesFilterMode === "photo") return stack.notes.some(n => Boolean(n.photoUrl));
    return true;
  });

  const myLatest = myStack?.latest || null;
  const myCount = myStack?.count || 0;
  const myAvatar = me
    ? (typeof avatarMarkup === "function" ? avatarMarkup(me) : `<span class="ot-note-av-initial">${escFn((me.name || me.username || "Y").slice(0, 1).toUpperCase())}</span>`)
    : `<span class="ot-note-av-initial">Y</span>`;

  // 1. Top Snapchat-style Stacked Avatar & Floating Speech-Bubble Strip (1 Person = 1 Stack) + Circular Places Map Tile
  let savedPlaceCount = 0;
  try {
    const rawSaved = localStorage.getItem("oldtime_places_saved_v2");
    const parsed = rawSaved ? JSON.parse(rawSaved) : [];
    if (Array.isArray(parsed)) savedPlaceCount = parsed.length;
  } catch {}
  const mapCloudMarkup = savedPlaceCount > 0
    ? `<span class="ot-map-cloud-bm" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.4L5 21V4a1 1 0 0 1 1-1Z"/></svg></span><span class="ot-note-thought-text">${savedPlaceCount} recent ${savedPlaceCount === 1 ? "save" : "saves"}</span>`
    : `<span class="ot-note-thought-text">Nearby places</span>`;
  const mapTile = `
      <div class="ot-note-bubble-item is-map-tile" role="listitem">
        <button type="button" class="ot-note-bubble-hit ot-note-map-hit" data-stories-map aria-label="Open Places Map">
          <span class="ot-note-thought-cloud is-map-cloud">
            ${mapCloudMarkup}
          </span>
          <span class="ot-note-map-orb" aria-hidden="true">
            <span class="ot-note-map-orb-cards"><i></i><b></b></span>
          </span>
        </button>
        <span class="ot-note-bubble-name">Map</span>
      </div>`;

  const myLatestSticker = parseSingleStickerToken(myLatest?.text);
  const bubbleStrip = `
    <div class="ot-notes-bubbles" role="list" aria-label="Active note stacks">
      <div class="ot-note-bubble-item is-mine" role="listitem">
        <button type="button" class="ot-note-bubble-hit" ${myStack ? `data-note-stack-open="${escFn(myStack.authorId)}"` : `data-inline-note-focus`} aria-label="${myStack ? `View your ${myCount} stacked ${myCount === 1 ? "note" : "notes"}` : "Leave a note"}">
          <span class="ot-note-thought-cloud${myLatestSticker ? " is-sticker" : isEmojiOnlyText(myLatest?.text) ? " is-emoji" : ""}">
            ${renderThoughtCloudContent(myLatest, escFn)}
          </span>
          <span class="ot-note-bubble-ring${myLatest?.kind === "video" ? " is-video" : " has-note"}">
            <span class="ot-note-bubble-av">${myAvatar}</span>
          </span>
        </button>
        <button type="button" class="ot-note-bubble-plus" data-stashed-note-compose="text" aria-label="Add a note to your stack" title="Add note">+</button>
        <span class="ot-note-bubble-name">Your note</span>
      </div>

      ${mapTile}

      ${friendStacks.slice(0, 14).map(stack => {
        const latest = stack.latest;
        const latestSticker = parseSingleStickerToken(latest?.text);
        const firstName = stack.name.split(/\s+/)[0] || "Friend";
        return `
        <div class="ot-note-bubble-item" role="listitem">
          <button type="button" class="ot-note-bubble-hit" data-note-stack-open="${escFn(stack.authorId)}" aria-label="${escFn(stack.name)}'s ${stack.count} ${stack.count === 1 ? "note" : "notes"}">
            <span class="ot-note-thought-cloud${latestSticker ? " is-sticker" : isEmojiOnlyText(latest?.text) ? " is-emoji" : ""}">
              ${renderThoughtCloudContent(latest, escFn)}
            </span>
            <span class="ot-note-bubble-ring${latest?.kind === "video" ? " is-video" : " has-note"}">
              <span class="ot-note-bubble-av">${renderAvatarHtml(stack, avatarMarkup)}</span>
              ${latest?.kind === "video" ? `<span class="ot-note-video-dot" aria-hidden="true">${renderIcon("play", { filled: true })}</span>` : ""}
            </span>
          </button>
          <span class="ot-note-bubble-name">${escFn(firstName)}</span>
        </div>`;
      }).join("")}
    </div>
  `;

  // 2. Inline Quick Note Composer Card (Clean Light Surface — Matches User Visual!)
  const inlineComposer = `
    <form class="ot-note-inline-composer" id="ot-inline-note-form" autocomplete="off">
      <div class="ot-nic-top">
        <span class="ot-nic-avatar-wrap" aria-hidden="true">
          <span class="ot-nic-avatar">${myAvatar}</span>
          <span class="ot-nic-plus">+</span>
        </span>
        <input type="text" id="ot-inline-note-input" class="ot-nic-input" maxlength="140" placeholder="What's on your mind?" aria-label="What's on your mind?" />
      </div>
      <div class="ot-nic-attach-preview" id="ot-inline-note-preview" hidden></div>
      <div class="ot-nic-actions">
        <div class="ot-nic-tools">
          <button type="button" class="ot-nic-tool-btn is-aa" data-stashed-note-compose="text" aria-label="Style note with colors, music, or location" title="Full note composer">Aa</button>
          <button type="button" class="ot-nic-tool-btn is-sticker" id="ot-inline-note-sticker-btn" aria-label="Add sticker or emoji to note" title="Stickers &amp; Emojis">${PEEL_STICKER_ICON_SVG}</button>
          <button type="button" class="ot-nic-tool-btn" id="ot-inline-note-photo-btn" aria-label="Add photo to note" title="Add photo">${PHOTO_ICON_SVG}</button>
          <input type="file" id="ot-inline-note-photo-file" accept="image/*" hidden />
          <button type="button" class="ot-nic-tool-btn is-vid" data-stashed-note-compose="video" aria-label="Record 20-second circular video note" title="20s Video Note">
            ${renderIcon("video")}
            <span>20s</span>
          </button>
        </div>
        <button type="submit" class="ot-nic-send" id="ot-inline-note-send" aria-label="Share note">${SEND_ARROW_SVG}</button>
      </div>
    </form>
  `;

  // 3. "Your Notes" Stack Section (Shows your active stack cards with emoji reaction counts)
  const ownNotesList = myStack ? (showAllOwnNotes ? myStack.newestFirst : myStack.newestFirst.slice(0, 3)) : [];
  const yourNotesSection = myStack ? `
    <section class="ot-notes-section" aria-label="Your Notes">
      <div class="ot-notes-sec-head">
        <h2>Your Notes${myCount > 1 ? ` <span class="ot-notes-sec-count">· ${myCount}</span>` : ""}</h2>
        <button type="button" class="ot-notes-see-all" ${myCount > 3 ? `data-notes-toggle-own` : `data-note-stack-open="${escFn(myStack.authorId)}"`}>
          ${myCount > 3 ? (showAllOwnNotes ? "Show less" : `See All (${myCount})`) : "View stack"} <span aria-hidden="true">›</span>
        </button>
      </div>
      <div class="ot-own-notes-list">
        ${ownNotesList.map(item => {
          const itemSticker = parseSingleStickerToken(item.text);
          const emojiBig = !itemSticker && isEmojiOnlyText(item.text);
          const reactions = NOTE_REACTIONS.slice(0, 3).map(em => {
            const cnt = Number(item.reactions?.[em] || 0);
            const active = item.myReaction === em;
            return `<button type="button" class="ot-note-react-chip${active ? " is-active" : ""}" data-stashed-react="${escFn(item.id)}" data-react-emoji="${escFn(em)}" aria-pressed="${active}">
              <span>${renderModernEmojiHtml(em)}</span>${cnt > 0 ? `<b>${cnt}</b>` : ""}
            </button>`;
          }).join("");

          return `<article class="ot-own-note-card" data-note-stack-open="${escFn(myStack.authorId)}" data-note-focus-id="${escFn(item.id)}">
            <div class="ot-own-note-head">
              <span class="ot-own-note-av">${myAvatar}</span>
              <span class="ot-own-note-meta"><b>You</b> <span>· ${escFn(noteAge(item.createdAt))}</span></span>
              ${String(item.id).startsWith("sn-") ? `<button type="button" class="ot-own-note-del" data-stashed-delete="${escFn(item.id)}" aria-label="Delete note">${renderIcon("close")}</button>` : ""}
            </div>
            ${item.kind === "video" ? `
              <div class="ot-own-note-video-row">
                <span class="ot-vnote-inline-badge">${renderIcon("play", { filled: true })}<span>Video note · ${formatDuration(item.durationSec)}</span></span>
              </div>
            ` : ""}
            ${item.photoUrl ? `<img class="ot-own-note-photo" src="${escFn(item.photoUrl)}" alt="" loading="lazy" />` : ""}
            ${item.track ? `<div class="ot-own-note-submeta">${renderIcon("music")}<span>${escFn(item.track)}</span></div>` : ""}
            ${item.text ? `<p class="ot-own-note-body${itemSticker ? " is-sticker-note" : emojiBig ? " is-emoji-big" : ""}">${item.mood ? `${escFn(item.mood)} ` : ""}${renderRichTextWithStickers(item.text, escFn, { singleSize: "note", inlineSize: "inline", blockClass: "ot-note-sticker-block" })}</p>` : ""}
            ${item.location ? `<div class="ot-own-note-submeta is-loc">${renderIcon("location")}<span>${escFn(item.location)}</span></div>` : ""}
            <div class="ot-own-note-reactions" role="group" aria-label="Note reactions">
              ${reactions}
              <button type="button" class="ot-note-react-chip is-add" data-note-stack-open="${escFn(myStack.authorId)}" data-note-focus-id="${escFn(item.id)}" aria-label="More reactions">${EMOJI_PLUS_SVG}<b>+</b></button>
            </div>
          </article>`;
        }).join("")}
      </div>
    </section>
  ` : "";

  // 4. "Recent Notes" Stacked List (1 Person = 1 Stack, Snapchat-style!)
  const filterLabel = notesFilterMode === "video" ? "Video" : notesFilterMode === "photo" ? "Photos" : "All";
  const recentNotesSection = `
    <section class="ot-notes-section" aria-label="Recent Notes">
      <div class="ot-notes-sec-head">
        <h2>Recent Notes</h2>
        <button type="button" class="ot-notes-filter-btn${notesFilterMode !== "all" ? " is-filtered" : ""}" id="ot-notes-filter-cycle" aria-label="Filter notes (currently ${filterLabel})" title="Filter: ${filterLabel}">
          ${notesFilterMode !== "all" ? `<span>${filterLabel}</span>` : ""}
          ${FILTER_SLIDERS_SVG}
        </button>
      </div>
      ${filteredFriendStacks.length ? `
        <div class="ot-recent-notes-list" role="list">
          ${filteredFriendStacks.map(stack => {
            const latest = stack.latest;
            const stacked = stack.count > 1;
            const liked = latest?.myReaction === "❤️";
            const latestSticker = parseSingleStickerToken(latest?.text);
            const emojiBig = !latestSticker && isEmojiOnlyText(latest?.text);
            return `<div class="ot-recent-note-row${stacked ? " is-stacked" : ""}" role="listitem" data-note-stack-open="${escFn(stack.authorId)}">
              <button type="button" class="ot-rn-avatar-wrap" data-stories-note-profile="${escFn(stack.authorId)}" aria-label="View ${escFn(stack.name)}'s profile">
                <span class="ot-rn-ring${latest?.kind === "video" ? " is-video" : ""}">
                  <span class="ot-rn-av">${renderAvatarHtml(stack, avatarMarkup)}</span>
                </span>
              </button>
              <div class="ot-rn-main">
                <div class="ot-rn-meta">
                  <b>${escFn(stack.name)}</b>
                  <span>· ${escFn(noteAge(latest?.createdAt))}</span>
                </div>
                <div class="ot-rn-bubble-stack">
                  <div class="ot-rn-bubble${latestSticker ? " is-sticker" : emojiBig ? " is-emoji" : ""}">
                    ${latest?.photoUrl ? `<img class="ot-rn-thumb" src="${escFn(latest.photoUrl)}" alt="" loading="lazy" />` : ""}
                    ${latest?.kind === "video" ? `<span class="ot-rn-vid-tag">${renderIcon("play", { filled: true })}<span>${formatDuration(latest.durationSec)}</span></span>` : ""}
                    <span class="ot-rn-text">${latest?.text ? renderRichTextWithStickers(latest.text, escFn, { singleSize: "sm", inlineSize: "inline", blockClass: "ot-note-sticker-block" }) : escFn(latest?.kind === "video" ? "Video note" : latest?.photoUrl ? "Shared a photo" : "")}</span>
                  </div>
                </div>
              </div>
              <div class="ot-rn-actions">
                <button type="button" class="ot-rn-icon-btn${liked ? " is-liked" : ""}" data-stashed-react="${escFn(latest?.id || "")}" data-react-emoji="❤️" aria-label="Like ${escFn(stack.name)}'s note" aria-pressed="${liked}">
                  ${renderIcon("heart", { filled: liked })}
                </button>
                <button type="button" class="ot-rn-icon-btn" data-note-stack-open="${escFn(stack.authorId)}" data-note-focus-reply="true" aria-label="Reply to ${escFn(stack.name)}'s notes">
                  ${CHAT_BUBBLE_SVG}
                </button>
              </div>
            </div>`;
          }).join("")}
        </div>
      ` : `
        <div class="ot-stashed-empty">
          <p>${notesFilterMode === "all" ? "No friends have posted a note yet. Drop a quick thought above to start." : `No ${filterLabel.toLowerCase()} notes right now.`}</p>
        </div>
      `}
    </section>
  `;

  const goOnAirBanner = `
    <div class="ot-notes-air-banner">
      <button type="button" class="ot-notes-air-btn" data-go-on-air aria-label="Go On Air with Live Audio Room">
        <span class="ot-notes-air-circle">${renderIcon("mic")}</span>
        <span class="ot-notes-air-copy">
          <b>Go On Air</b>
          <span>Start a live audio room &amp; invite friends</span>
        </span>
        <span class="ot-notes-air-arrow">›</span>
      </button>
    </div>
  `;

  return `
    <div class="ot-stashed-notes-wrap">
      ${goOnAirBanner}
      ${bubbleStrip}
      ${inlineComposer}
      ${yourNotesSection}
      ${recentNotesSection}
    </div>
  `;
}

// ============================================================================
// SNAPCHAT-STYLE STACKED NOTES VIEWER (Segmented Progress Bars + Multi-Note Stack)
// ============================================================================
export function openNoteStackViewer(allStacks, initialAuthorId, {
  initialNoteId = null,
  focusReply = false,
  me = null,
  avatarMarkup = null,
  onLeaveNew = () => {},
  onDelete = () => {},
  onReact = () => {},
  onSendReply = () => {},
  onOpenProfile = null,
  toast = () => {},
} = {}) {
  const stacks = (Array.isArray(allStacks) ? allStacks : []).filter(s => s?.notes?.length);
  if (!stacks.length) return;
  document.getElementById("ot-ig-note-sheet-overlay")?.remove();

  let stackIdx = Math.max(0, stacks.findIndex(s => String(s.authorId) === String(initialAuthorId)));
  let noteIdx = 0;
  if (initialNoteId) {
    const found = stacks[stackIdx].notes.findIndex(n => String(n.id) === String(initialNoteId));
    if (found >= 0) noteIdx = found;
  }

  const overlay = document.createElement("div");
  overlay.id = "ot-ig-note-sheet-overlay";
  overlay.className = "ot-ig-sheet-backdrop";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");

  const close = () => {
    window.removeEventListener("keydown", onKey);
    overlay.remove();
  };

  const stepNote = dir => {
    const currStack = stacks[stackIdx];
    if (!currStack) return close();
    const nextIdx = noteIdx + dir;
    if (nextIdx >= 0 && nextIdx < currStack.notes.length) {
      noteIdx = nextIdx;
      renderViewer();
      return;
    }
    const nextStackIdx = stackIdx + (dir > 0 ? 1 : -1);
    if (nextStackIdx >= 0 && nextStackIdx < stacks.length) {
      stackIdx = nextStackIdx;
      noteIdx = dir > 0 ? 0 : stacks[stackIdx].notes.length - 1;
      renderViewer();
      return;
    }
    if (dir > 0) close();
  };

  const onKey = e => {
    if (e.key === "Escape") return close();
    if (document.activeElement?.matches("input, textarea")) return;
    if (e.key === "ArrowRight") stepNote(1);
    else if (e.key === "ArrowLeft") stepNote(-1);
  };
  window.addEventListener("keydown", onKey);

  const renderViewer = (shouldFocusReply = false) => {
    const stack = stacks[stackIdx];
    const note = stack?.notes?.[noteIdx];
    if (!stack || !note) return close();

    const isMine = Boolean(me?.id && String(stack.authorId) === String(me.id));
    const th = themeById(note.theme);
    const handle = stack.username || stack.name || "friend";
    const total = stack.notes.length;
    const liked = note.myReaction === "❤️";
    const replies = Array.isArray(note.replies) ? note.replies : [];
    const r = 46;
    const circ = (2 * Math.PI * r).toFixed(2);
    const emojiBig = isEmojiOnlyText(note.text);

    overlay.setAttribute("aria-label", `${stack.name}'s notes (${noteIdx + 1} of ${total})`);
    overlay.innerHTML = `
      <section class="ot-note-stack-viewer">
        <div class="ot-nsv-progress" role="group" aria-label="Note ${noteIdx + 1} of ${total}">
          ${stack.notes.map((_, idx) => `<span class="ot-nsv-seg${idx < noteIdx ? " is-done" : idx === noteIdx ? " is-active" : ""}"><i></i></span>`).join("")}
        </div>

        <header class="ot-nsv-head">
          <button type="button" class="ot-nsv-author" data-ig-author>
            <span class="ot-nsv-av">${renderAvatarHtml(stack, avatarMarkup)}</span>
            <span class="ot-nsv-author-copy">
              <strong>${esc(isMine ? "Your notes" : stack.name)}</strong>
              <span>${esc(noteAge(note.createdAt))}${total > 1 ? ` · ${noteIdx + 1} of ${total}` : ""}</span>
            </span>
          </button>
          <div class="ot-nsv-head-actions">
            ${isMine ? `<button type="button" class="ot-nsv-add-btn" id="ot-nsv-add-stack" aria-label="Add another note">+ Add</button>` : ""}
            <button type="button" class="ot-nsv-close" id="ot-nsv-close" aria-label="Close">${renderIcon("close")}</button>
          </div>
        </header>

        <div class="ot-nsv-stage" id="ot-nsv-stage">
          <button type="button" class="ot-nsv-nav is-prev" id="ot-nsv-prev" aria-label="Previous note" ${stackIdx === 0 && noteIdx === 0 ? "disabled" : ""}>‹</button>

          <div class="ot-nsv-card" style="background:${esc(th.bg)};color:${esc(th.fg)};border-color:${esc(th.border)}">
            ${note.kind === "video" ? `
              <button type="button" class="ot-ig-sheet-vnote-btn is-lg" id="ot-ig-sheet-vnote-toggle" aria-label="Play video note">
                <svg class="ot-ig-sheet-vring" viewBox="0 0 100 100" aria-hidden="true">
                  <circle class="ot-vnote-ring-track" cx="50" cy="50" r="${r}" />
                  <circle class="ot-vnote-ring-progress" id="ot-ig-sheet-ring" cx="50" cy="50" r="${r}" stroke-dasharray="${circ}" stroke-dashoffset="${circ}" />
                </svg>
                <span class="ot-ig-sheet-vmedia is-lg">
                  ${note.videoUrl
                    ? `<video id="ot-ig-sheet-video" src="${esc(note.videoUrl)}" playsinline autoplay loop></video>`
                    : renderAvatarHtml(stack, avatarMarkup)}
                </span>
              </button>
            ` : ""}
            ${note.photoUrl ? `<img class="ot-nsv-photo" src="${esc(note.photoUrl)}" alt="" />` : ""}
            ${note.track ? `<div class="ot-ig-sheet-meta-pill">${renderIcon("music")}<span>${esc(note.track)}</span></div>` : ""}
            ${note.text ? `<p class="ot-nsv-text${parseSingleStickerToken(note.text) ? " is-sticker-note" : emojiBig ? " is-emoji-big" : ""}">${note.mood ? `<span>${esc(note.mood)} </span>` : ""}${renderRichTextWithStickers(note.text, esc, { singleSize: "viewer", inlineSize: "inline", blockClass: "ot-note-sticker-block" })}</p>` : ""}
            ${note.location ? `<div class="ot-ig-sheet-meta-pill is-loc">${renderIcon("location")}<span>${esc(note.location)}</span></div>` : ""}
          </div>

          <button type="button" class="ot-nsv-nav is-next" id="ot-nsv-next" aria-label="Next note">›</button>
        </div>

        ${replies.length ? `
          <div class="ot-ig-sheet-replies">
            ${replies.slice(-2).map(rep => `<div class="ot-ig-sheet-reply-item"><b>${esc(rep.author)}</b><span>${renderRichTextWithStickers(rep.text, esc, { singleSize: "sm", inlineSize: "inline" })}</span></div>`).join("")}
          </div>
        ` : ""}

        <div class="ot-nsv-react-row" role="group" aria-label="Reactions">
          ${QUICK_EMOJIS.slice(0, 6).map(em => {
            const cnt = Number(note.reactions?.[em] || 0);
            const active = note.myReaction === em;
            return `<button type="button" class="ot-nsv-react-pill${active ? " is-picked" : ""}" data-ig-react="${esc(em)}">
              <span>${renderModernEmojiHtml(em)}</span>${cnt > 0 ? `<b>${cnt}</b>` : ""}
            </button>`;
          }).join("")}
        </div>

        ${isMine ? `
          <div class="ot-ig-sheet-owner-actions">
            <button type="button" class="ot-ig-owner-btn is-primary" id="ot-ig-leave-new">Add to stack</button>
            <button type="button" class="ot-ig-owner-btn is-danger" id="ot-ig-delete-mine">Delete note</button>
          </div>
        ` : `
          <form class="ot-ig-reply-bar" id="ot-ig-reply-form">
            <div class="ot-ig-reply-pill">
              <input type="text" id="ot-ig-reply-input" maxlength="160" placeholder="Reply to ${esc(handle)}..." autocomplete="off" />
              <div class="ot-ig-reply-inline-emojis">
                <button type="button" data-ig-quick-send="😂" aria-label="Send laughing reaction">${renderModernEmojiHtml("😂")}</button>
                <button type="button" data-ig-quick-send="🔥" aria-label="Send fire reaction">${renderModernEmojiHtml("🔥")}</button>
                <button type="button" data-ig-quick-send="😍" aria-label="Send heart eyes reaction">${renderModernEmojiHtml("😍")}</button>
              </div>
            </div>
            <button type="button" class="ot-ig-heart-btn${liked ? " is-liked" : ""}" id="ot-ig-heart-btn" aria-label="Like note" aria-pressed="${liked}">
              ${renderIcon("heart", { filled: liked })}
            </button>
          </form>
        `}
      </section>
    `;

    overlay.onclick = e => { if (e.target === overlay) close(); };
    overlay.querySelector("#ot-nsv-close").onclick = close;
    overlay.querySelector("#ot-nsv-prev").onclick = () => stepNote(-1);
    overlay.querySelector("#ot-nsv-next").onclick = () => stepNote(1);

    const addTop = overlay.querySelector("#ot-nsv-add-stack");
    if (addTop) addTop.onclick = () => { close(); onLeaveNew(); };

    overlay.querySelectorAll("[data-ig-author]").forEach(btn => {
      btn.onclick = () => {
        if (!isMine && stack.authorId && typeof onOpenProfile === "function") {
          close();
          onOpenProfile(stack.authorId);
        }
      };
    });

    const vEl = overlay.querySelector("#ot-ig-sheet-video");
    const vBtn = overlay.querySelector("#ot-ig-sheet-vnote-toggle");
    const vRing = overlay.querySelector("#ot-ig-sheet-ring");
    if (vEl && vBtn) {
      const cap = Math.min(MAX_VIDEO_NOTE_SECONDS, Number(note.durationSec) || MAX_VIDEO_NOTE_SECONDS);
      vEl.ontimeupdate = () => {
        const curr = Math.min(cap, Number(vEl.currentTime) || 0);
        if (curr >= MAX_VIDEO_NOTE_SECONDS) vEl.currentTime = 0;
        if (vRing) vRing.style.strokeDashoffset = String((2 * Math.PI * r * (1 - curr / cap)).toFixed(2));
      };
      vBtn.onclick = () => {
        if (vEl.paused) void vEl.play().catch(() => {});
        else vEl.pause();
      };
    }

    overlay.querySelectorAll("[data-ig-react]").forEach(btn => {
      btn.onclick = () => {
        const em = btn.dataset.igReact;
        const prev = note.myReaction;
        note.reactions = note.reactions && typeof note.reactions === "object" ? note.reactions : {};
        if (prev === em) {
          note.reactions[em] = Math.max(0, (Number(note.reactions[em]) || 1) - 1);
          if (!note.reactions[em]) delete note.reactions[em];
          note.myReaction = "";
        } else {
          if (prev && note.reactions[prev]) {
            note.reactions[prev] = Math.max(0, Number(note.reactions[prev]) - 1);
            if (!note.reactions[prev]) delete note.reactions[prev];
          }
          note.reactions[em] = (Number(note.reactions[em]) || 0) + 1;
          note.myReaction = em;
        }
        onReact(note.id, em);
        renderViewer();
      };
    });

    if (isMine) {
      overlay.querySelector("#ot-ig-leave-new").onclick = () => { close(); onLeaveNew(); };
      overlay.querySelector("#ot-ig-delete-mine").onclick = () => {
        const removedId = note.id;
        stack.notes.splice(noteIdx, 1);
        onDelete(removedId);
        if (!stack.notes.length) {
          close();
        } else {
          noteIdx = Math.min(noteIdx, stack.notes.length - 1);
          renderViewer();
        }
      };
    } else {
      overlay.querySelectorAll("[data-ig-quick-send]").forEach(btn => {
        btn.onclick = () => {
          const em = btn.dataset.igQuickSend;
          onReact(note.id, em);
          onSendReply(note, em);
          toast(`Sent ${em} to ${stack.name}`);
          close();
        };
      });

      const heartBtn = overlay.querySelector("#ot-ig-heart-btn");
      if (heartBtn) {
        heartBtn.onclick = () => {
          const em = "❤️";
          const wasLiked = note.myReaction === em;
          note.reactions = note.reactions && typeof note.reactions === "object" ? note.reactions : {};
          if (wasLiked) {
            note.reactions[em] = Math.max(0, (Number(note.reactions[em]) || 1) - 1);
            note.myReaction = "";
          } else {
            note.reactions[em] = (Number(note.reactions[em]) || 0) + 1;
            note.myReaction = em;
          }
          onReact(note.id, em);
          renderViewer();
        };
      }

      const form = overlay.querySelector("#ot-ig-reply-form");
      const input = overlay.querySelector("#ot-ig-reply-input");
      if (form && input) {
        if (shouldFocusReply) requestAnimationFrame(() => input.focus());
        form.onsubmit = e => {
          e.preventDefault();
          const msg = input.value.trim();
          if (!msg) return;
          appendStashedNoteReply(note.id, { author: me?.name || me?.username || "You", text: msg });
          note.replies = [...(note.replies || []), { author: me?.name || "You", text: msg }];
          onSendReply(note, msg);
          toast(`Reply sent to ${stack.name}`);
          close();
        };
      }
    }
  };

  document.body.appendChild(overlay);
  renderViewer(focusReply);
}

// Preserve backwards-compatible single-note export
export function openNoteDetailSheet(note, options = {}) {
  if (!note) return;
  openNoteStackViewer([{
    authorId: String(note.authorId || "friend"),
    isMine: Boolean(options?.me?.id && String(note.authorId) === String(options.me.id)),
    name: note.name || note.username || "Friend",
    username: note.username || "",
    avatar: note.avatar || "",
    person: note.person || null,
    notes: [note],
    latest: note,
    count: 1,
  }], note.authorId, { ...options, initialNoteId: note.id });
}

// ============================================================================
// FULL-SCREEN NOTE COMPOSER (Bubble Colors, Music, Location, Photo, 20s Video)
// ============================================================================
export function openStashedNoteComposer({
  initialMode = "text",
  me = null,
  avatarMarkup = null,
  openVideoNoteCamera = null,
  openPlacePicker = null,
  onPosted = () => {},
  toast = () => {},
} = {}) {
  document.getElementById("ot-note-composer-overlay")?.remove();
  let textDraft = "";
  let trackDraft = "";
  let locationDraft = "";
  let photoDraft = "";
  let themeIdx = 0;
  let audienceIdx = 0;
  let activeTray = "";
  let videoNote = null;

  const overlay = document.createElement("div");
  overlay.id = "ot-note-composer-overlay";
  overlay.className = "ot-ig-composer-overlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", "New Note");

  const close = () => overlay.remove();

  const launchStoryCameraForVideoNote = () => {
    if (typeof openVideoNoteCamera === "function") {
      overlay.style.visibility = "hidden";
      openVideoNoteCamera({
        onCaptured: payload => {
          overlay.style.visibility = "";
          if (payload?.videoUrl) {
            videoNote = {
              videoUrl: payload.videoUrl,
              durationSec: Math.min(MAX_VIDEO_NOTE_SECONDS, Math.max(1, Number(payload.durationSec) || 8)),
            };
            photoDraft = "";
            render();
          } else if (payload?.photoUrl) {
            photoDraft = payload.photoUrl;
            videoNote = null;
            render();
          }
        },
        onClose: () => {
          overlay.style.visibility = "";
        },
      });
    } else {
      toast("Story camera is ready on the Stories page.");
    }
  };

  const render = () => {
    const theme = BUBBLE_THEMES[themeIdx] || BUBBLE_THEMES[0];
    const audience = AUDIENCE_OPTIONS[audienceIdx] || AUDIENCE_OPTIONS[0];
    const canShare = Boolean(textDraft.trim() || trackDraft.trim() || locationDraft.trim() || photoDraft || videoNote?.videoUrl);
    const myAv = me
      ? (typeof avatarMarkup === "function" ? avatarMarkup(me) : renderAvatarHtml(me))
      : `<span class="ot-note-av-initial">Y</span>`;

    overlay.innerHTML = `
      <section class="ot-ig-composer-stage">
        <header class="ot-ig-composer-top">
          <button type="button" class="ot-ig-close-circle" data-igc-close aria-label="Close">${renderIcon("close")}</button>
          <span class="ot-ig-composer-title">${videoNote ? "Video Note · 20s" : "New note"}</span>
          ${videoNote || photoDraft
            ? `<button type="button" class="ot-ig-clear-video" id="ot-igc-clear-media">Remove</button>`
            : `<span style="width:42px"></span>`}
        </header>

        <div class="ot-ig-composer-center">
          <div class="ot-ig-bubble-wrap">
            <div class="ot-ig-thought-editor" style="background:${esc(theme.bg)};color:${esc(theme.fg)};border-color:${esc(theme.border)}">
              <textarea id="ot-igc-input" rows="2" maxlength="140" placeholder="${videoNote ? "Add a caption..." : "What's on your mind?"}">${esc(textDraft)}</textarea>
              ${photoDraft ? `<img class="ot-igc-photo-preview" src="${esc(photoDraft)}" alt="" />` : ""}
              ${trackDraft ? `<span class="ot-ig-inline-chip is-music">${renderIcon("music")}<span>${esc(trackDraft)}</span><button type="button" data-igc-clear-track aria-label="Remove song">×</button></span>` : ""}
              ${locationDraft ? `<span class="ot-ig-inline-chip is-loc">${renderIcon("location")}<span>${esc(locationDraft)}</span><button type="button" data-igc-clear-loc aria-label="Remove location">×</button></span>` : ""}
            </div>
            <span class="ot-ig-thought-dot is-lg" style="background:${esc(theme.bg)};border-color:${esc(theme.border)}" aria-hidden="true"></span>
            <span class="ot-ig-thought-dot is-sm" style="background:${esc(theme.bg)};border-color:${esc(theme.border)}" aria-hidden="true"></span>
          </div>

          <div class="ot-ig-avatar-stage">
            <button type="button" class="ot-ig-avatar-circle${videoNote ? " has-video" : ""}" id="ot-igc-camera-main" aria-label="Record 20s circular video note">
              ${videoNote?.videoUrl
                ? `<video class="ot-ig-avatar-video" src="${esc(videoNote.videoUrl)}" playsinline autoplay loop muted></video>`
                : myAv}
            </button>
            <button type="button" class="ot-ig-avatar-badge is-camera" id="ot-igc-camera-badge" aria-label="Record 20s video note" title="Record 20s video note">
              ${renderIcon("camera")}
            </button>
            <button type="button" class="ot-ig-avatar-badge is-palette" id="ot-igc-palette-badge" aria-label="Change note bubble color" title="Bubble style">
              <span class="ot-ig-palette-dot" style="background:${esc(theme.fg === "#111318" ? "#7c3aed" : theme.fg)}"></span>
            </button>
          </div>
          ${videoNote ? `<span class="ot-ig-video-pill">Circular video note · ${formatDuration(videoNote.durationSec)} / 0:20</span>` : ""}

          <div class="ot-ig-tool-row" role="group" aria-label="Note attachments">
            <button type="button" class="ot-ig-tool-tile is-sticker" id="ot-igc-sticker-btn" aria-label="Add sticker or emoji" title="Stickers &amp; Emojis">
              ${PEEL_STICKER_ICON_SVG}
            </button>
            <button type="button" class="ot-ig-tool-tile is-music${activeTray === "music" || trackDraft ? " is-active" : ""}" id="ot-igc-music-btn" aria-label="Add music">
              ${renderIcon("music")}
            </button>
            <button type="button" class="ot-ig-tool-tile is-location${activeTray === "location" || locationDraft ? " is-active" : ""}" id="ot-igc-loc-btn" aria-label="Tag location">
              ${renderIcon("location")}
            </button>
            <button type="button" class="ot-ig-tool-tile${photoDraft ? " is-active" : ""}" id="ot-igc-photo-tile" aria-label="Attach photo">
              ${PHOTO_ICON_SVG}
            </button>
            <input type="file" id="ot-igc-photo-input" accept="image/*" hidden />
            <button type="button" class="ot-ig-tool-tile is-camera${videoNote ? " is-active" : ""}" id="ot-igc-cam-tile" aria-label="Record 20s video note">
              ${renderIcon("video")}
            </button>
          </div>

          ${activeTray === "music" ? `
            <div class="ot-ig-tray-card">
              <input type="text" id="ot-igc-track-input" maxlength="60" placeholder="Song title — Artist" value="${esc(trackDraft)}" />
              <div class="ot-ig-tray-picks">
                ${QUICK_JAMS.map(jam => `<button type="button" class="ot-ig-tray-pick" data-igc-pick-jam="${esc(jam)}">${esc(jam)}</button>`).join("")}
              </div>
            </div>
          ` : ""}
          ${activeTray === "location" ? `
            <div class="ot-ig-tray-card">
              <div class="ot-ig-tray-loc-row">
                <input type="text" id="ot-igc-loc-input" maxlength="60" placeholder="Add a place or neighborhood..." value="${esc(locationDraft)}" />
                ${typeof openPlacePicker === "function" ? `<button type="button" class="ot-ig-tray-map-btn" id="ot-igc-open-map-picker">Map</button>` : ""}
              </div>
            </div>
          ` : ""}
        </div>

        <footer class="ot-ig-composer-foot">
          <div class="ot-ig-emoji-strip is-composer" role="group" aria-label="Quick emojis">
            ${QUICK_EMOJIS.map(em => `<button type="button" class="ot-ig-emoji-btn" data-igc-emoji="${esc(em)}">${renderModernEmojiHtml(em)}</button>`).join("")}
          </div>
          <div class="ot-ig-share-row">
            <button type="button" class="ot-ig-audience-btn" id="ot-igc-audience">
              ${renderIcon("officialFriendsGroup")}
              <span>${esc(audience.label)}</span>
              <span class="ot-ig-chev" aria-hidden="true">›</span>
            </button>
            <button type="button" class="ot-ig-share-btn" id="ot-igc-share" ${canShare ? "" : "disabled"}>Share</button>
          </div>
        </footer>
      </section>
    `;

    overlay.querySelector("[data-igc-close]").onclick = close;
    const clearMedia = overlay.querySelector("#ot-igc-clear-media");
    if (clearMedia) clearMedia.onclick = () => { videoNote = null; photoDraft = ""; render(); };

    const ta = overlay.querySelector("#ot-igc-input");
    const shareBtn = overlay.querySelector("#ot-igc-share");
    const syncShareState = () => {
      const ready = Boolean(textDraft.trim() || trackDraft.trim() || locationDraft.trim() || photoDraft || videoNote?.videoUrl);
      if (shareBtn) shareBtn.disabled = !ready;
    };
    ta.oninput = () => { textDraft = ta.value; syncShareState(); };

    overlay.querySelector("[data-igc-clear-track]")?.addEventListener("click", () => { trackDraft = ""; render(); });
    overlay.querySelector("[data-igc-clear-loc]")?.addEventListener("click", () => { locationDraft = ""; render(); });

    overlay.querySelector("#ot-igc-camera-main").onclick = launchStoryCameraForVideoNote;
    overlay.querySelector("#ot-igc-camera-badge").onclick = launchStoryCameraForVideoNote;
    overlay.querySelector("#ot-igc-cam-tile").onclick = launchStoryCameraForVideoNote;

    const photoTile = overlay.querySelector("#ot-igc-photo-tile");
    const photoInput = overlay.querySelector("#ot-igc-photo-input");
    if (photoTile && photoInput) {
      photoTile.onclick = () => photoInput.click();
      photoInput.onchange = async () => {
        const file = photoInput.files?.[0];
        if (!file) return;
        try {
          photoDraft = await resizeImageFileToDataUrl(file);
          videoNote = null;
          render();
        } catch {
          toast("Could not load image.");
        }
      };
    }

    overlay.querySelector("#ot-igc-palette-badge").onclick = () => {
      themeIdx = (themeIdx + 1) % BUBBLE_THEMES.length;
      render();
    };

    overlay.querySelector("#ot-igc-sticker-btn")?.addEventListener("click", () => {
      openEmojiPicker(ta, value => {
        textDraft = value;
        syncShareState();
      }, {
        chat: true,
        defaultTab: "stickers",
        onSticker: sticker => {
          textDraft = formatStickerToken(sticker);
          if (ta) ta.value = textDraft;
          syncShareState();
          shareBtn?.click();
        },
      });
    });

    overlay.querySelector("#ot-igc-music-btn").onclick = () => {
      activeTray = activeTray === "music" ? "" : "music";
      render();
      if (activeTray === "music") requestAnimationFrame(() => overlay.querySelector("#ot-igc-track-input")?.focus());
    };

    overlay.querySelector("#ot-igc-loc-btn").onclick = () => {
      if (typeof openPlacePicker === "function" && activeTray !== "location") {
        overlay.style.visibility = "hidden";
        openPlacePicker({
          eyebrow: "TAG NOTE LOCATION",
          heading: "Add a place to your note",
          confirmLabel: "Use place",
          onSelect: place => {
            overlay.style.visibility = "";
            if (place?.label) { locationDraft = place.label; activeTray = ""; render(); }
          },
          onClose: () => { overlay.style.visibility = ""; },
          toast,
        });
        return;
      }
      activeTray = activeTray === "location" ? "" : "location";
      render();
      if (activeTray === "location") requestAnimationFrame(() => overlay.querySelector("#ot-igc-loc-input")?.focus());
    };

    const trackIn = overlay.querySelector("#ot-igc-track-input");
    if (trackIn) trackIn.oninput = () => { trackDraft = trackIn.value; syncShareState(); };
    overlay.querySelectorAll("[data-igc-pick-jam]").forEach(btn => {
      btn.onclick = () => { trackDraft = btn.dataset.igcPickJam; activeTray = ""; render(); };
    });

    const locIn = overlay.querySelector("#ot-igc-loc-input");
    if (locIn) locIn.oninput = () => { locationDraft = locIn.value; syncShareState(); };
    const mapPickerBtn = overlay.querySelector("#ot-igc-open-map-picker");
    if (mapPickerBtn && typeof openPlacePicker === "function") {
      mapPickerBtn.onclick = () => {
        overlay.style.visibility = "hidden";
        openPlacePicker({
          eyebrow: "TAG NOTE LOCATION",
          heading: "Add a place to your note",
          confirmLabel: "Use place",
          onSelect: place => {
            overlay.style.visibility = "";
            if (place?.label) { locationDraft = place.label; activeTray = ""; render(); }
          },
          onClose: () => { overlay.style.visibility = ""; },
          toast,
        });
      };
    }

    overlay.querySelectorAll("[data-igc-emoji]").forEach(btn => {
      btn.onclick = () => {
        const em = btn.dataset.igcEmoji;
        textDraft = textDraft ? `${textDraft.trimEnd()} ${em}` : em;
        ta.value = textDraft;
        syncShareState();
        ta.focus();
      };
    });

    overlay.querySelector("#ot-igc-audience").onclick = () => {
      audienceIdx = (audienceIdx + 1) % AUDIENCE_OPTIONS.length;
      render();
    };

    shareBtn.onclick = () => {
      const cleanText = textDraft.trim();
      const isVideo = Boolean(videoNote?.videoUrl);
      if (!isVideo && !photoDraft && !cleanText && !trackDraft.trim() && !locationDraft.trim()) return;
      const saved = saveStashedNote({
        kind: isVideo ? "video" : photoDraft ? "photo" : "text",
        authorId: me?.id || "me",
        name: me?.name || me?.username || "You",
        username: me?.username || "",
        avatar: me?.avatar || "",
        text: cleanText || (trackDraft.trim() ? `Listening to ${trackDraft.trim()}` : locationDraft.trim() ? `At ${locationDraft.trim()}` : ""),
        track: trackDraft.trim(),
        location: locationDraft.trim(),
        photoUrl: photoDraft,
        theme: theme.id,
        audience: audience.id,
        videoUrl: isVideo ? videoNote.videoUrl : "",
        durationSec: isVideo ? videoNote.durationSec : 8,
      });
      close();
      onPosted(saved);
    };
  };

  document.body.appendChild(overlay);
  render();
  if (initialMode === "video") {
    launchStoryCameraForVideoNote();
  } else {
    requestAnimationFrame(() => overlay.querySelector("#ot-igc-input")?.focus());
  }
}

export function bindStashedNotesInteractions(root, {
  notes = [],
  me = null,
  avatarMarkup = null,
  openVideoNoteCamera = null,
  openPlacePicker = null,
  onSyncProfileNote = null,
  onSendNoteReply = null,
  onOpenProfile = null,
  onChanged = () => {},
  toast = () => {},
} = {}) {
  if (!root) return;
  const allItems = getStashedNotes(notes, me);
  const allStacks = groupNotesByAuthor(allItems, me);

  const openComposer = (mode = "text") => {
    openStashedNoteComposer({
      initialMode: mode,
      me,
      avatarMarkup,
      openVideoNoteCamera,
      openPlacePicker,
      onPosted: async note => {
        if (note.kind === "text" && note.text && typeof onSyncProfileNote === "function") {
          try { await onSyncProfileNote(note.text); } catch {}
        }
        toast(note.kind === "video" ? "Video note added to your stack" : "Note added to your stack");
        onChanged();
      },
      toast,
    });
  };

  // Inline Quick Note Composer (Text + optional Photo -> 1-tap Send into stack!)
  let inlinePhotoDataUrl = "";
  const inlineForm = root.querySelector("#ot-inline-note-form");
  const inlineInput = root.querySelector("#ot-inline-note-input");
  const inlinePhotoBtn = root.querySelector("#ot-inline-note-photo-btn");
  const inlinePhotoFile = root.querySelector("#ot-inline-note-photo-file");
  const inlinePreview = root.querySelector("#ot-inline-note-preview");

  const renderInlinePreview = () => {
    if (!inlinePreview) return;
    if (!inlinePhotoDataUrl) {
      inlinePreview.hidden = true;
      inlinePreview.innerHTML = "";
      return;
    }
    inlinePreview.hidden = false;
    inlinePreview.innerHTML = `<div class="ot-nic-preview-chip"><img src="${esc(inlinePhotoDataUrl)}" alt="" /><button type="button" id="ot-nic-preview-rm" aria-label="Remove photo">×</button></div>`;
    inlinePreview.querySelector("#ot-nic-preview-rm")?.addEventListener("click", () => {
      inlinePhotoDataUrl = "";
      if (inlinePhotoFile) inlinePhotoFile.value = "";
      renderInlinePreview();
    });
  };

  if (inlinePhotoBtn && inlinePhotoFile) {
    inlinePhotoBtn.onclick = () => inlinePhotoFile.click();
    inlinePhotoFile.onchange = async () => {
      const file = inlinePhotoFile.files?.[0];
      if (!file) return;
      try {
        inlinePhotoDataUrl = await resizeImageFileToDataUrl(file);
        renderInlinePreview();
      } catch {
        toast("Could not attach photo.");
      }
    };
  }

  const inlineStickerBtn = root.querySelector("#ot-inline-note-sticker-btn");
  if (inlineStickerBtn && inlineInput) {
    inlineStickerBtn.onclick = () => {
      openEmojiPicker(inlineInput, () => {}, {
        chat: true,
        defaultTab: "stickers",
        onSticker: async sticker => {
          const token = formatStickerToken(sticker);
          saveStashedNote({
            kind: "text",
            authorId: me?.id || "me",
            name: me?.name || me?.username || "You",
            username: me?.username || "",
            avatar: me?.avatar || "",
            text: token,
            theme: "classic",
            audience: "friends",
          });
          if (typeof onSyncProfileNote === "function") {
            try { await onSyncProfileNote(token); } catch {}
          }
          toast("Sticker note added to your stack");
          onChanged();
        },
      });
    };
  }

  if (inlineForm && inlineInput) {
    inlineForm.onsubmit = async event => {
      event.preventDefault();
      const clean = inlineInput.value.trim();
      if (!clean && !inlinePhotoDataUrl) {
        inlineInput.focus();
        return;
      }
      const saved = saveStashedNote({
        kind: inlinePhotoDataUrl ? "photo" : "text",
        authorId: me?.id || "me",
        name: me?.name || me?.username || "You",
        username: me?.username || "",
        avatar: me?.avatar || "",
        text: clean,
        photoUrl: inlinePhotoDataUrl,
        theme: "classic",
        audience: "friends",
      });
      inlineInput.value = "";
      inlinePhotoDataUrl = "";
      renderInlinePreview();
      if (saved.text && typeof onSyncProfileNote === "function") {
        try { await onSyncProfileNote(saved.text); } catch {}
      }
      toast("Note added to your stack");
      onChanged();
    };
  }

  root.querySelectorAll("[data-inline-note-focus]").forEach(btn => {
    btn.onclick = () => inlineInput?.focus();
  });

  root.querySelectorAll("[data-stashed-note-compose]").forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation();
      openComposer(btn.dataset.stashedNoteCompose === "video" ? "video" : "text");
    };
  });

  root.querySelectorAll("[data-notes-toggle-own]").forEach(btn => {
    btn.onclick = () => {
      showAllOwnNotes = !showAllOwnNotes;
      onChanged();
    };
  });

  const filterBtn = root.querySelector("#ot-notes-filter-cycle");
  if (filterBtn) {
    filterBtn.onclick = () => {
      notesFilterMode = notesFilterMode === "all" ? "video" : notesFilterMode === "video" ? "photo" : "all";
      onChanged();
    };
  }

  // Open Snapchat-style Stacked Notes Viewer (1 person = 1 stack)
  root.querySelectorAll("[data-note-stack-open]").forEach(el => {
    el.onclick = event => {
      if (event.target.closest("[data-stashed-react],[data-stashed-delete],[data-stories-note-profile],[data-stashed-note-compose]")) return;
      const authorId = el.dataset.noteStackOpen;
      const focusId = el.dataset.noteFocusId || null;
      const focusReply = el.dataset.noteFocusReply === "true";
      openNoteStackViewer(allStacks, authorId, {
        initialNoteId: focusId,
        focusReply,
        me,
        avatarMarkup,
        onLeaveNew: () => openComposer("text"),
        onDelete: noteId => {
          deleteStashedNote(noteId);
          toast("Note deleted");
          onChanged();
        },
        onReact: (noteId, emoji) => {
          toggleStashedNoteReaction(noteId, emoji);
          onChanged();
        },
        onSendReply: (targetNote, message) => {
          if (typeof onSendNoteReply === "function") onSendNoteReply(targetNote, message);
        },
        onOpenProfile,
        toast,
      });
    };
  });

  root.querySelectorAll("[data-stashed-react]").forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation();
      const noteId = btn.dataset.stashedReact;
      const emoji = btn.dataset.reactEmoji;
      const updated = toggleStashedNoteReaction(noteId, emoji);
      if (updated) {
        onChanged();
      } else {
        const wasOn = btn.classList.contains("is-active") || btn.classList.contains("is-liked");
        btn.classList.toggle("is-active", !wasOn);
        btn.classList.toggle("is-liked", !wasOn);
        btn.setAttribute("aria-pressed", String(!wasOn));
      }
    };
  });

  root.querySelectorAll("[data-stashed-delete]").forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation();
      deleteStashedNote(btn.dataset.stashedDelete);
      toast("Note removed");
      onChanged();
    };
  });
}
