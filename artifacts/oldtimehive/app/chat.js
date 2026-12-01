import { api, mutate, notify } from "./store.js";
import { conversationUnreadCount } from "./inbox-unread.js";
import { isPlainEmojiMessage } from "./chat-emoji.js";
import { reconcileChildren } from "./keyed-ui.js";
import { isStoryActive } from "./story-lifecycle.js";
import { openVoiceNote, voiceBody, bindVoice, placeCall, joinActiveCall, currentCall, onCallChange } from "./comms/index.js";
import { messageIcons as ic } from "./icons.js";
import { openEmojiPicker, closeEmojiPicker } from "./emoji.js";
import {
  parseSingleStickerToken,
  renderStickerMarkup,
  formatStickerToken,
  stripStickerTokensForPreview,
  getStickerByKey,
  PEEL_STICKER_ICON_SVG,
  renderRichTextWithStickers,
} from "./oldtime-stickers.js";
import { renderModernEmojiHtml } from "./modern-emoji-art.js";
import { isGroupMembers, inboxLoadState } from "./inbox-helpers.js";
import { renderSharedMessage } from "./shared-content.js";
import { toggleMessageSaved, messageIsSaved } from "./message-saves.js";
import "./message-saves.css";
import { areConsecutiveMessages } from "./chat-message-groups.js";
import { matchesChatThread, shouldScrollChatToBottom } from "./chat-scroll.js";
import { getChatTransport, installChatTransport, submitChatMessage, typingNames, acknowledgedStatus } from "./chat-transport.js";
import { subscribeChatUpdates } from "./comms/signaling.js";
import { openChatSettings } from "./chat-settings.js";
import { bindMentionAutocomplete, renderMentionText } from "./mention-autocomplete.js";
import { encodeSharedCoordinates, isLocationRequest, LOCATION_REQUEST_BODY, mountChatLocationMaps, parseSharedCoordinates } from "./chat-location.js";
import { REDNOTE_GROUP_CATEGORIES, getDiscoverableGroups, publishDiscoverableGroup, getJoinRequestMap, setJoinRequestState, categoryLabelFor } from "./rednote-groups.js";
import "./chat-story-console.css";
import "./chat-inbox-console.css";
import "./chat-conversation-refinement.css";
import "./chat-reference-refinement.css";
import { PACE_ICON_SVG } from "./pace-icon.js";
import { parseRunChatCard, summarizeRunChatCard, PACE_SPORTS, formatScheduleWhen } from "./pace-store.js";
import { joinRunSessionFromCard } from "./pace-social.js";

const REACTS = ["❤️", "😂", "😮", "😢", "😡", "👍"];
let ui = { reply: null, screen: "thread", q: "", call: null, filter: "all", inboxTab: "inbox", groupsView: "mine", plazaCategory: "all", inboxUnreadOnly: false, inboxQuery: "", inboxSearchOpen: false, dismissedSuggested: new Set(), pendingLocation: null };
let pendingBottomChatId = null;
let expiryTimer = null;
let stopMentionAutocomplete = () => {};
let stopChatSync = () => {}, typingTimer = null, lastTyping = 0;
let stopCallUiSync = () => {};
const stateSyncs = new Map();
const stateTimers = new Map();
let activeChatView = null;
// Timer/subscription cleanup must not discard the identity of the thread
// whose saved reading position should survive a visit to its details.
let lastThreadView = null;
let dismissMessageQuickActions = () => {};
let chatUpdateQueue = Promise.resolve();
function refreshActiveChat(update) {
  const view = activeChatView;
  if (!view || view.owner !== api.cloudAccountId()) return;
  if (update.conversationId && view.conversationId && update.conversationId !== view.conversationId) return;
  chatUpdateQueue = chatUpdateQueue.catch(() => {}).then(async () => {
    if (!activeChatView || view.owner !== api.cloudAccountId()) return;
    const id = update.conversationId || view.conversationId;
    if (!id || !convo(id)) await api.refreshCloudChats({ force: true });
    const ids = id ? [id] : api.db().convos.filter(room => room.cloudBacked).slice(0, 20).map(room => room.id);
    await Promise.all(ids.map(async roomId => {
      const room = convo(roomId);
      if (room && !room.legacyArchive) await api.ensureCloudChat(room);
      return api.refreshCloudChatMessages(roomId, { force: true });
    }));
    const current = activeChatView;
    if (current && current.owner === api.cloudAccountId() &&
      (!current.conversationId || current.conversationId === id)) current.ctx.render();
  }).catch(() => {
    if (activeChatView === view) view.ctx.toast("Messages could not refresh. Check your connection and reopen the chat.");
  });
}
subscribeChatUpdates(refreshActiveChat);

function cloudChatState(conversationId) {
  const room = convo(conversationId);
  const me = api.me();
  if (!room || !me) return null;
  const reactions = {};
  const pollVotes = {};
  for (const message of room.messages || []) {
    const selected = Object.entries(message.reactions || {})
      .filter(([, userIds]) => userIds.includes(me.id))
      .map(([emoji]) => emoji);
    if (selected.length) reactions[message.id] = selected;
    const vote = Object.entries(message.poll?.votes || {}).find(([, userIds]) => userIds.includes(me.id));
    if (vote) pollVotes[message.id] = Number(vote[0]);
  }
  return {
    draft: room.draft || "",
    pinnedIds: room.pinnedIds || [],
    savedMessageIds: (room.messages || []).filter(message => messageIsSaved(message, me.id)).map(message => message.id),
    hiddenMessageIds: (room.messages || []).filter(message => message.hiddenFor?.includes(me.id)).map(message => message.id),
    keptMessageIds: (room.messages || []).filter(message => message.kept).map(message => message.id),
    disappear: room.disappear || "off",
    mutedUntil: Number(room.mutedUntil || 0),
    wallpaper: room.wallpaper || "",
    locked: !!room.locked,
    shareReceipts: api.db().settings?.readReceipts !== false,
    reactions,
    pollVotes,
  };
}

function syncCloudChatState(conversationId, ctx) {
  if (api.authMode() !== "cloud") return Promise.resolve();
  const room = convo(conversationId);
  const state = cloudChatState(conversationId);
  if (!room?.cloudBacked || !state) return Promise.resolve();
  const previous = stateSyncs.get(conversationId) || Promise.resolve();
  const next = previous.catch(() => {}).then(() => api.updateCloudChatState(conversationId, state));
  stateSyncs.set(conversationId, next);
  return next.catch(error => {
    stateSyncs.delete(conversationId);
    if (ctx?.toast) ctx.toast("Chat settings could not be synced. Try again when connected.");
    else console.error("Cloud chat state sync failed", error);
  }).finally(() => {
    if (stateSyncs.get(conversationId) === next) stateSyncs.delete(conversationId);
  });
}

function scheduleCloudChatStateSync(conversationId, ctx) {
  clearTimeout(stateTimers.get(conversationId));
  stateTimers.set(conversationId, setTimeout(() => {
    stateTimers.delete(conversationId);
    void syncCloudChatState(conversationId, ctx);
  }, 450));
}
installChatTransport({
  isReady: () => api.authMode() === "cloud",
  async send({ conversationId, message }) {
    const conversation = api.db().convos.find(item => item.id === conversationId);
    if (!conversation) throw new Error("Conversation is unavailable.");
    await api.ensureCloudChat(conversation);
    await api.sendCloudChatMessage(conversationId, message);
    return { accepted: true };
  },
});
export function closeChatTimers() { activeChatView = null; closeMessageQuickActions(); clearTimeout(expiryTimer); clearTimeout(typingTimer); stopChatSync(); stopChatSync = () => {}; }

export function ensureConvo(ids) {
  const me = api.me();
  const members = [...new Set([me.id, ...ids.filter(id => id !== me.id)])];
  if (members.some(id => !api.user(id) || api.blocked(me.id, id))) throw new Error("Contact unavailable");
  let c = api.db().convos.find(x => !x.legacyArchive &&
    x.members.length === members.length && members.every(id => x.members.includes(id)));
  if (!c) {
    c = blankConvo(members);
    mutate(db => db.convos.unshift(c));
  }
  if (api.authMode() === "cloud" && !c.cloudBacked) mutate(db => {
    const room = db.convos.find(item => item.id === c.id);
    if (room) room.cloudPending = true;
  });
  ready(c.id);
  return c.id;
}

function blankConvo(members, title) {
  return { id: "cv" + crypto.randomUUID(), members, title: title || "", messages: [], draft: "", cloudPending: api.authMode() === "cloud", pinnedIds: [], disappear: "off", mutedUntil: 0, wallpaper: "", locked: false, group: members.length > 2 ? groupMeta(title || "Group", members[0]) : null };
}
function groupMeta(name, admin, extra = {}) {
  return {
    name,
    description: extra.description || "",
    notice: extra.notice || "",
    discoverable: Boolean(extra.discoverable),
    category: extra.category || "local",
    joinMode: extra.joinMode === "approval" ? "approval" : "open",
    tags: Array.isArray(extra.tags) ? extra.tags : [],
    plazaId: extra.plazaId || "",
    hostId: admin,
    admins: [admin],
    permissions: { send: "everyone", info: "admins", add: "admins", pin: "admins", calls: "everyone", polls: "everyone", all: "admins" },
    invite: "join-" + Date.now(),
    approval: extra.joinMode === "approval",
    requests: [],
    tagsMap: {},
    history: "off",
  };
}
function ready(id) {
  const room = convo(id), state = api.db(), now = Date.now();
  if (!room) return;
  if (state.saved && state.settings && state.kept && room.draft !== undefined &&
    room.pinnedIds && room.disappear && room.mutedUntil !== undefined && room.wallpaper !== undefined &&
    !(room.members.length > 2 && !room.group) && room.messages.every(message =>
      !(message.expiresAt && message.expiresAt <= now) && message.kind && message.status && message.reactions && message.editHistory)) return;
  mutate(db => {
    db.saved = db.saved || [];
    db.settings = db.settings || { readReceipts: true, lastSeen: "everyone" };
    const c = db.convos.find(x => x.id === id);
    if (!c) return;
    c.draft = c.draft || "";
    c.pinnedIds = c.pinnedIds || [];
    c.disappear = c.disappear || "off";
    db.kept = db.kept || [];
    const now = Date.now();
    c.messages = c.messages.filter(m => !(m.expiresAt && m.expiresAt <= now));
    c.mutedUntil = c.mutedUntil || 0;
    c.wallpaper = c.wallpaper || "";
    if (c.members.length > 2 && !c.group) c.group = groupMeta(c.title || "Group", c.members[0]);
    c.messages.forEach(m => {
      m.kind = m.kind || "text";
      m.status = m.status || (m.read ? "read" : "delivered");
      m.reactions = m.reactions || {};
      m.editHistory = m.editHistory || [];
    });
  });
}
const clock = (t) => new Date(t || Date.now()).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
const day = (t) => new Date(t).toDateString() === new Date().toDateString() ? "Today" : new Date(t).toLocaleDateString();
function messageDateTime(t) {
  const timestamp = new Date(t || Date.now());
  const today = new Date();
  const midnight = date => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const dayAge = Math.round((midnight(today) - midnight(timestamp)) / 86400000);
  const label = dayAge === 0 ? "Today" : dayAge === 1 ? "Yesterday" : dayAge > 1 && dayAge < 7
    ? timestamp.toLocaleDateString([], { weekday: "long" })
    : timestamp.toLocaleDateString([], { month: "short", day: "numeric" });
  return `${label} ${clock(timestamp.getTime())}`.toUpperCase();
}
function messageDayLabel(t) {
  const timestamp = new Date(t || Date.now());
  const today = new Date();
  const midnight = date => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const dayAge = Math.round((midnight(today) - midnight(timestamp)) / 86400000);
  if (dayAge === 0) return "Today";
  if (dayAge === 1) return "Yesterday";
  return timestamp.toLocaleDateString([], { weekday: "long", month: "short", day: "numeric" });
}
function convo(id) { return api.db().convos.find(c => c.id === id); }
function nameOf(c, me) {
  if (c.group) return c.group.name || c.title || "Group";
  return c.title || c.members.filter(id => id !== me.id).map(id => api.user(id)?.name).filter(Boolean).join(", ") || "Chat";
}
function preview(m) {
  if (!m) return "New chat";
  if (m.kind === "shared-post") return m.body || (m.sharedCommentId ? "Shared a comment" : "Shared a post");
  if (m.kind === "photo") return "Photo";
  if (m.kind === "video") return "Video";
  if (m.kind === "voice") return "Voice message";
  if (m.kind === "file") return m.fileName || "Document";
  if (m.kind === "poll") return "Poll";
  if (m.kind === "location") return isLocationRequest(m.body) ? "Location request" : "Location";
  if (m.kind === "contact") return "Contact";
  if (m.kind === "call") return m.body || "Call";
  if (m.kind === "gif") return "GIF";
  if (m.kind === "sticker") {
    const stk = parseSingleStickerToken(m.body);
    return stk ? `Sticker · ${stk.label}` : "Sticker";
  }
  const runCard = parseRunChatCard(m.body);
  if (runCard) return summarizeRunChatCard(runCard);
  return stripStickerTokensForPreview(m.body || "");
}
function receiptText(m, me) {
  if (m.author !== me.id) return "";
  if (m.status === "read") return "Read";
  if (m.status === "delivered") return "Delivered";
  if (m.status === "failed") return "Not sent";
  return "";
}
function ttl(mode) {
  if (mode === "10 seconds") return 10e3;
  if (mode === "24 hours") return 864e5;
  if (mode === "after view") return 8e3;
  return 0;
}
function mute(ctx, id) {
  const options = ["1 hour", "8 hours", "1 day", "1 week", "Unmute"];
  menu(ctx, options, label => {
    const duration = { "1 hour": 36e5, "8 hours": 8 * 36e5, "1 day": 864e5, "1 week": 7 * 864e5 }[label] || 0;
    mutate(db => { const chat = db.convos.find(item => item.id === id); if (chat) chat.mutedUntil = duration ? Date.now() + duration : 0; });
    void syncCloudChatState(id, ctx);
    ctx.toast(duration ? `Muted for ${label}` : "Chat unmuted");
    ctx.render();
  });
}
function disappear(ctx, id) {
  menu(ctx, ["Off", "10 seconds", "24 hours", "After view"], label => {
    const mode = label === "After view" ? "after view" : label === "Off" ? "off" : label;
    mutate(db => { const chat = db.convos.find(item => item.id === id); if (chat) chat.disappear = mode; });
    void syncCloudChatState(id, ctx);
    ctx.toast(mode === "off" ? "Disappearing messages turned off" : `Disappearing messages: ${label}`);
    ctx.render();
  });
}
export function logCall(id, label) {
  pushMsg(id, { kind: "call", body: label });
}
export function sendStoryDirectReply(recipientId, storyId, text) {
  const body = String(text || "").trim();
  if (!body) throw new Error("Write a reply first.");
  const cid = ensureConvo([recipientId]);
  pushMsg(cid, { kind: "text", body, storyReplyId: storyId });
  return cid;
}
export function sendDirectRunCard(recipientId, bodyText) {
  const body = String(bodyText || "").trim();
  if (!recipientId || !body) return "";
  const cid = ensureConvo([recipientId]);
  pushMsg(cid, { kind: "text", body });
  return cid;
}
export async function sendDirectMediaMessage(recipientId, { kind = "photo", file = null, blob = null, dataUrl = "", caption = "", fileName = "" } = {}) {
  if (!recipientId) throw new Error("Choose a friend first.");
  const cid = ensureConvo([recipientId]);
  const { putLocalMedia } = await import("./local-media.js");
  const uploadFile = file || blob;
  const media = uploadFile
    ? await putLocalMedia(uploadFile, undefined, undefined, { scope: "message" })
    : dataUrl;
  const isVideo = kind === "video" || String(uploadFile?.type || "").startsWith("video/");
  pushMsg(cid, {
    kind: isVideo ? "video" : "photo",
    media,
    body: caption || (isVideo ? "3D Flyover Video" : "New Heights Activity"),
    fileName: fileName || file?.name || (isVideo ? "new-heights-flyover.webm" : "new-heights-card.png"),
    fileSize: uploadFile ? `${Math.ceil(uploadFile.size / 1024)} KB` : "",
  });
  return cid;
}
function pushMsg(id, msg, ownerId = api.me()?.id) {
  const me = api.me();
  const current = convo(id);
  if (!me) throw new Error("Sign in again to send messages.");
  if (!current?.members.includes(me.id) || me.id !== ownerId) throw new Error("Chat unavailable. Reopen the conversation and try again.");
  if (current.members.some(uid => api.blocked(me.id, uid))) throw new Error("You can no longer message this account.");
  if (current.legacyArchive) throw new Error("This private archive is read-only.");
  if (current.group?.permissions?.send === "admins" && !(current.group.admins || []).includes(me.id)) {
    throw new Error("Only group admins can send messages in this group.");
  }
  msg.id = msg.id || "m" + crypto.randomUUID();
  msg.kind = msg.kind || "text";
  msg.created = Date.now();
  msg.author = msg.author || api.me().id;
  msg.status = getChatTransport() ? "sending" : "queued";
  msg.reactions = msg.reactions || {};
  msg.editHistory = msg.editHistory || [];
  msg.kept = false;
  const mode = convo(id)?.disappear || "off";
  if (mode !== "off" && mode !== "after view") msg.expiresAt = Date.now() + ttl(mode);
  if (msg.kind && msg.kind !== "text") { msg.fileSize = msg.fileSize || ""; msg.body = msg.body || msg.kind; }
  mutate(db => {
    const c = db.convos.find(x => x.id === id);
    if (!c) throw new Error("Chat unavailable. Reopen the conversation and try again.");
    c.messages.push(msg);
    c.draft = "";
  });
  pendingBottomChatId = id;
  void syncCloudChatState(id);
  void deliverMessage(id, msg);
}
async function deliverMessage(id, message) {
  const owner = api.me()?.id;
  let status;
  try { status = await submitChatMessage(id, message); } catch { status = "failed"; }
  if (api.me()?.id !== owner) return;
  mutate(db => {
    const target = db.convos.find(room => room.id === id && room.members.includes(owner))?.messages.find(item => item.id === message.id);
    if (target) {
      status = acknowledgedStatus(target.status, status);
      target.status = status;
      if (status === "sent" && api.authMode() === "cloud") target.cloudSynced = true;
    }
  });
  if (status === "sent" && api.authMode() === "cloud") void syncCloudChatState(id);
  const bubble = [...document.querySelectorAll("[data-msg]")].find(el => el.dataset.msg === message.id);
  const label = bubble?.closest(".message-row")?.querySelector(".message-status") || bubble?.querySelector(".message-status");
  if (label) label.textContent = receiptText({ ...message, status }, api.me());
}
function wireThreadStatus(ctx, c, me) {
  stopChatSync(); stopChatSync = () => {};
  const transport = getChatTransport(), box = ctx.$("#msgs");
  if (!transport || !box) return;
  const label = document.createElement("div"); label.className = "chat-typing-status"; label.setAttribute("role", "status"); label.hidden = true; box.before(label);
  const active = () => api.me()?.id === me.id && ctx.$("#msgs")?.dataset.convo === c.id;
  const cleanup = transport.subscribe?.({ conversationId: c.id,
    onTyping: peers => {
      if (!active()) return;
      const names = typingNames(peers, c, me.id, id => api.blocked(me.id, id) ? null : api.user(id));
      label.textContent = names.length ? `${names.join(", ")} ${names.length === 1 ? "is" : "are"} typing…` : ""; label.hidden = !names.length;
      clearTimeout(typingTimer); typingTimer = setTimeout(() => { label.hidden = true; }, 8000);
    },
    onReceipt: receipt => {
      if (!active() || !c.members.includes(receipt?.userId) || receipt.userId === me.id || !["read", "delivered"].includes(receipt.status)) return;
      mutate(db => {
        const message = db.convos.find(room => room.id === c.id)?.messages.find(item => item.id === receipt.messageId && item.author === me.id);
        if (!message) return;
        message.receipts = { ...message.receipts, [receipt.userId]: message.receipts?.[receipt.userId] === "read" ? "read" : receipt.status };
        const others = c.members.filter(id => id !== me.id);
        message.status = others.every(id => message.receipts[id] === "read") ? "read" : others.every(id => ["read", "delivered"].includes(message.receipts[id])) ? "delivered" : "sent";
        const bubble = [...ctx.app.querySelectorAll("[data-msg]")].find(el => el.dataset.msg === message.id);
        const status = bubble?.closest(".message-row")?.querySelector(".message-status") || bubble?.querySelector(".message-status");
        if (status) status.textContent = receiptText(message, me);
      });
    },
    onError: () => { if (active()) ctx.toast("Chat connection unavailable"); }
  });
  stopChatSync = () => { if (typeof cleanup === "function") cleanup(); clearTimeout(typingTimer); label.remove(); };
  if (!ui.markingUnread) Promise.resolve(transport.markRead?.({ conversationId: c.id, shareReceipts: api.db().settings?.readReceipts !== false })).catch(() => {});
}

let menuCleanup = null;
function showInboxSettings(ctx, returnScreen = ui.screen === "settings" ? "list" : ui.screen) {
  menuCleanup?.();
  ui.screen = "settings";
  openChatSettings(ctx, {
    onBack: () => { ui.screen = returnScreen; ctx.render(); },
    onSaved: () => saved(ctx),
    onNewMessage: () => { ui.screen = "list"; ctx.render(); pick(ctx, false); },
    onNewGroup: () => { ui.screen = "list"; ctx.render(); pick(ctx, true); },
  });
}
export function openChatList(ctx) {
  if (ui.screen === "settings") return showInboxSettings(ctx);
  const previousMenu = ui.screen === "list" ? ctx.$("#chat-more-menu") : null;
  const previousList = previousMenu ? {
    menuOpen: !previousMenu.hidden,
    scrollTop: ctx.$(".chat-list-body")?.scrollTop || 0,
  } : null;
  menuCleanup?.();
  ui.screen = "list";
  const inboxOwner = api.cloudAccountId();
  let inboxError = false;
  const pendingInbox = () => {
    const phase = inboxLoadState({cloud:api.authMode() === "cloud",ready:api.cloudChatsReady(),hasRows:false,error:inboxError});
    if (phase === "ready") return emptyInboxState();
    if (phase === "error") return `<div class="chat-inbox-status" role="status"><p>Conversations couldn’t be loaded.</p><button type="button" id="inbox-retry">Try again</button></div>`;
    return `<p class="chat-inbox-status" role="status" aria-live="polite">Loading conversations…</p>`;
  };
  if (api.authMode() === "cloud") {
    void api.refreshCloudChats().then(changed => {
      if (api.cloudAccountId() !== inboxOwner) return;
      const migration = api.legacyChatMigrationStatus?.();
      if (migration?.pending && ui.screen === "list") {
        ctx.toast?.(`${migration.pending} older chat${migration.pending === 1 ? "" : "s"} could not be verified in the cloud; the originals were kept.`);
      }
      if (changed && ui.screen === "list") refreshActiveChat({ conversationId: null });
    }).catch(error => {
      if (ui.screen !== "list" || api.authMode() !== "cloud" || api.cloudAccountId() !== inboxOwner) return;
      inboxError = true;
      if (!api.cloudChatsReady() && ctx.$("#crows") && !ctx.$("#crows").querySelector("[data-inbox-row]")) renderRows();
      ctx.toast?.(error?.message || "Messages could not be refreshed. Try again.");
    });
  }
  const me = api.me();
  api.db().convos.filter(c => c.members.includes(me.id)).forEach(c => ready(c.id));
  const allVisibleConvos = api.db().convos.filter(c => c.members.includes(me.id) && !c.locked &&
    (c.legacyArchive || !c.members.some(id => api.blocked(me.id, id))))
    .sort((a, b) => (b.messages.at(-1)?.created || 0) - (a.messages.at(-1)?.created || 0));
  const locked = api.db().convos.filter(c => c.members.includes(me.id) && c.locked && !c.members.some(id => api.blocked(me.id, id)));
  const meFollowing = new Set(me.following || []);
  const meFollowers = new Set(me.followers || []);
  const isRequestConvo = c => {
    if (c.group || c.legacyArchive) return false;
    const otherId = c.members.find(id => id !== me.id);
    if (!otherId) return false;
    const iSent = (c.messages || []).some(m => m.author === me.id);
    return !iSent && !meFollowing.has(otherId);
  };
  const isGroupConvo = c => Boolean(c && (c.group || isGroupMembers(c.members)));
  const getFilteredConvos = () => {
    const q = (ui.inboxQuery || "").trim().toLowerCase();
    return allVisibleConvos.filter(c => {
      const req = isRequestConvo(c);
      const grp = isGroupConvo(c);
      if (ui.inboxTab === "requests" && !req) return false;
      if (ui.inboxTab === "groups" && !grp) return false;
      if (ui.inboxTab === "inbox" && req) return false;
      if (ui.inboxUnreadOnly && !unreadCount(c, me)) return false;
      if (q) {
        const title = nameOf(c, me).toLowerCase();
        const other = c.members.filter(id => id !== me.id).map(api.user).filter(Boolean);
        const handleMatch = other.some(u => String(u.username || "").toLowerCase().includes(q));
        const msgMatch = (c.messages || []).some(m => String(m.body || "").toLowerCase().includes(q));
        if (!title.includes(q) && !handleMatch && !msgMatch) return false;
      }
      return true;
    });
  };
  const getSuggestedUsers = () => {
    const q = (ui.inboxQuery || "").trim().toLowerCase();
    const existingDmIds = new Set(
      allVisibleConvos
        .filter(c => !c.group && !c.legacyArchive && (c.messages || []).length > 0)
        .map(c => c.members.find(id => id !== me.id))
        .filter(Boolean)
    );
    return (api.db().users || [])
      .filter(u => u && u.id !== me.id && !api.blocked(me.id, u.id) && !ui.dismissedSuggested.has(String(u.id)))
      .filter(u => !q || String(u.name || "").toLowerCase().includes(q) || String(u.username || "").toLowerCase().includes(q))
      .sort((a, b) => {
        const aMutual = meFollowing.has(a.id) && meFollowers.has(a.id) ? 1 : 0;
        const bMutual = meFollowing.has(b.id) && meFollowers.has(b.id) ? 1 : 0;
        const aNew = existingDmIds.has(a.id) ? 0 : 1;
        const bNew = existingDmIds.has(b.id) ? 0 : 1;
        return bNew - aNew || bMutual - aMutual || String(a.username || a.name || "").localeCompare(String(b.username || b.name || ""));
      })
      .slice(0, 6);
  };
  const renderSuggestedMarkup = () => {
    const people = getSuggestedUsers();
    if (!people.length) return "";
    return `<section class="chat-suggested-section" aria-label="Suggested people">
      <h2 class="chat-suggested-title">Suggested</h2>
      <ul class="chat-suggested-list">
        ${people.map(person => {
          const mutual = meFollowing.has(person.id) && meFollowers.has(person.id);
          const followsMe = meFollowers.has(person.id);
          const sub = mutual ? "You follow each other" : followsMe ? "Follows you" : person.name && person.username && person.name !== person.username ? person.name : "Suggested for you";
          const label = person.username || person.name || "member";
          const initial = String(label).trim().slice(0, 1).toUpperCase() || "O";
          return `<li class="chat-suggested-row" data-suggested-row="${ctxEsc(person.id)}">
            <button type="button" class="chat-suggested-person" data-inbox-profile="${ctxEsc(person.id)}">
              <span class="chat-suggested-avatar">
                <span class="chat-avatar-initial" aria-hidden="true">${ctxEsc(initial)}</span>
                <img ${mediaSource({ media: person.avatar || person.avatarUrl || "", author: person.id })} alt="" loading="lazy" decoding="async" />
              </span>
              <span class="chat-suggested-copy">
                <b>${ctxEsc(label)}</b>
                <small>${ctxEsc(sub)}</small>
              </span>
            </button>
            <button type="button" class="chat-suggested-msg-btn" data-suggested-message="${ctxEsc(person.id)}">Message</button>
            <button type="button" class="chat-suggested-dismiss" data-suggested-dismiss="${ctxEsc(person.id)}" aria-label="Dismiss ${ctxEsc(label)}">${ic.close}</button>
          </li>`;
        }).join("")}
      </ul>
    </section>`;
  };
  ui.inboxUnreadOnly = false;
  const requestCount = allVisibleConvos.filter(isRequestConvo).length;
  const groupUnreadCount = allVisibleConvos.filter(isGroupConvo).reduce((sum, c) => sum + unreadCount(c, me), 0);
  const searchOpen = Boolean(ui.inboxSearchOpen || (ui.inboxQuery || "").trim());
  const rows = getFilteredConvos();
  ctx.shell(`<section class="screen on light chat-list-screen chat-threads-inbox" data-chat-view="inbox"><div class="scroll page">
    <div class="chat-list-heading chat-threads-heading">
      <div class="chat-list-topline">
        <h1 class="chat-title">Messages</h1>
        <div class="chat-inbox-top-actions" role="toolbar" aria-label="Message controls">
          <div class="chat-inbox-tab-icons" role="tablist" aria-label="Message folders">
            <button type="button" role="tab" class="chat-top-icon-btn${ui.inboxTab === "inbox" ? " is-on" : ""}" data-inbox-tab="inbox" aria-selected="${ui.inboxTab === "inbox"}" aria-label="Inbox" title="Inbox">
              ${ic.inbox}
            </button>
            <button type="button" role="tab" class="chat-top-icon-btn${ui.inboxTab === "groups" ? " is-on" : ""}" data-inbox-tab="groups" aria-selected="${ui.inboxTab === "groups"}" aria-label="Group chats${groupUnreadCount ? ` (${groupUnreadCount} unread)` : ""}" title="Group chats">
              ${ic.officialFriendsGroup}
              ${groupUnreadCount ? `<span class="chat-top-icon-badge" aria-hidden="true">${groupUnreadCount > 9 ? "9+" : groupUnreadCount}</span>` : ""}
            </button>
            <button type="button" role="tab" class="chat-top-icon-btn${ui.inboxTab === "requests" ? " is-on" : ""}" data-inbox-tab="requests" aria-selected="${ui.inboxTab === "requests"}" aria-label="Requests${requestCount ? ` (${requestCount})` : ""}" title="Requests">
              ${ic.mail}
              ${requestCount ? `<span class="chat-top-icon-badge" aria-hidden="true">${requestCount > 9 ? "9+" : requestCount}</span>` : ""}
            </button>
          </div>
          <span class="chat-top-actions-sep" aria-hidden="true"></span>
          <button type="button" class="chat-top-icon-btn chat-pace-top-btn" id="chat-inbox-pace-open" aria-label="Open New Heights" title="New Heights · 3D Routes">${PACE_ICON_SVG}</button>
          <button type="button" class="chat-top-icon-btn${searchOpen ? " is-on" : ""}" id="chat-inbox-search-toggle" aria-label="Search messages" aria-expanded="${searchOpen}" aria-controls="chat-inbox-search-bar" title="Search">${ic.search}</button>
          <button type="button" class="chat-list-picker-trigger chat-top-icon-btn" id="chat-list-picker-toggle" aria-label="New message" aria-expanded="false" title="New message">${ic.messagePlus}</button>
        </div>
      </div>
      <div class="chat-inbox-search-bar" id="chat-inbox-search-bar"${searchOpen ? "" : " hidden"}>
        <label class="chat-inbox-search-pill">
          <span class="chat-inbox-search-icon" aria-hidden="true">${ic.search}</span>
          <input type="search" id="chat-inbox-search" placeholder="Search messages" autocomplete="off" value="${ctxEsc(ui.inboxQuery || "")}" aria-label="Search messages" />
          <button type="button" class="chat-inbox-search-close" id="chat-inbox-search-close" aria-label="Close search">${ic.close}</button>
        </label>
      </div>
    </div>
    <div class="chat-list-body">
      <div class="chat-groups-quick-bar rn-groups-bar" id="chat-groups-quick-bar"${ui.inboxTab === "groups" ? "" : " hidden"}>
        <div class="rn-groups-bar-top">
          <div class="rn-groups-seg" role="tablist" aria-label="Group chat views">
            <button type="button" role="tab" class="rn-groups-subtab${ui.groupsView === "mine" ? " is-active" : ""}" data-rn-groups-view="mine" aria-selected="${ui.groupsView === "mine"}">My Groups</button>
            <button type="button" role="tab" class="rn-groups-subtab${ui.groupsView === "plaza" ? " is-active" : ""}" data-rn-groups-view="plaza" aria-selected="${ui.groupsView === "plaza"}">Discover Plaza</button>
          </div>
          <button type="button" class="chat-groups-quick-btn" id="chat-groups-create-btn">
            ${ic.officialFriendsGroup}
            <span>New group</span>
          </button>
        </div>
        <div class="rn-plaza-cats" id="rn-plaza-cats"${ui.groupsView === "plaza" ? "" : " hidden"}>
          ${REDNOTE_GROUP_CATEGORIES.map(cat => `<button type="button" class="rn-plaza-cat${ui.plazaCategory === cat.id ? " is-active" : ""}" data-rn-cat="${ctxEsc(cat.id)}">${ctxEsc(cat.label)}</button>`).join("")}
        </div>
      </div>
      <div class="chat-options">
        <button type="button" class="chat-options-backdrop" id="chat-options-backdrop" aria-label="Close message actions" hidden></button>
        <div class="chat-options-menu chat-compose-menu-redesign" id="chat-more-menu" role="dialog" aria-modal="true" aria-label="Message actions" hidden>
          <div class="chat-filter-sheet-heading"><h2>New message</h2><button type="button" class="chat-filter-close" id="close-chat-filter" aria-label="Close message actions">${ic.close}</button></div>
          <div class="chat-picker-actions" aria-label="Message actions">
            <button type="button" class="chat-picker-action" id="newchat" aria-label="New message">
              <span class="chat-picker-icon" aria-hidden="true">${ic.messages}</span>
              <span class="chat-picker-copy"><b>Direct message</b><small>Message someone one-on-one</small></span>
              <span class="chat-picker-chev" aria-hidden="true">${ic.chevronRight}</span>
            </button>
            <button type="button" class="chat-picker-action" id="newgroup" aria-label="New group">
              <span class="chat-picker-icon" aria-hidden="true">${ic.officialFriendsGroup}</span>
              <span class="chat-picker-copy"><b>New group chat</b><small>Create a private or discoverable group</small></span>
              <span class="chat-picker-chev" aria-hidden="true">${ic.chevronRight}</span>
            </button>
            <button type="button" class="chat-picker-action" id="chat-more" aria-label="Message settings">
              <span class="chat-picker-icon" aria-hidden="true">${ic.chatPrivacy}</span>
              <span class="chat-picker-copy"><b>Message settings</b><small>Privacy, requests, and receipts</small></span>
              <span class="chat-picker-chev" aria-hidden="true">${ic.chevronRight}</span>
            </button>
          </div>
        </div>
      </div>
      ${locked.map(c => `<button class="listbtn" data-unlock="${c.id}">Show hidden chat · ${ctxEsc(nameOf(c, me))}</button>`).join("")}
      <div id="crows">${rows.map(c => row(c, me)).join("") || pendingInbox()}</div>
      <div id="rn-plaza-host"${ui.inboxTab === "groups" && ui.groupsView === "plaza" ? "" : " hidden"}></div>
      <div id="chat-suggested-host">${renderSuggestedMarkup()}</div>
    </div>
  </div></section>`, "light");
  void import("./local-media.js").then(({ hydrateLocalMedia }) => hydrateLocalMedia(ctx.app)).catch(() => {});
  ctx.$("#newchat").onclick = () => { setMenu(false); pick(ctx, false); };
  if (ctx.$("#chat-inbox-pace-open")) ctx.$("#chat-inbox-pace-open").onclick = () => ctx.openPace?.();
  if (ctx.$("#newgroup")) ctx.$("#newgroup").onclick = () => { setMenu(false); pick(ctx, true); };
  if (ctx.$("#chat-groups-create-btn")) ctx.$("#chat-groups-create-btn").onclick = () => pick(ctx, true);
  const joinOrOpenPlazaGroup = (entry) => {
    const existing = api.db().convos.find(c =>
      c.members?.includes(me.id) &&
      (c.id === entry.convoId || c.group?.plazaId === entry.id)
    );
    if (existing) {
      ui.screen = "thread";
      ctx.setChat(existing.id);
      return;
    }
    if (entry.joinMode === "approval") {
      const reqMap = getJoinRequestMap();
      if (reqMap[entry.id]?.status === "pending") {
        setJoinRequestState(entry.id, null);
        ctx.toast("Join request withdrawn");
        renderPlaza();
        return;
      }
      setJoinRequestState(entry.id, "pending");
      ctx.toast(`Request sent to ${entry.hostName}`);
      renderPlaza();
      return;
    }
    const now = Date.now();
    const otherUsers = (api.db().users || []).filter(u => u.id !== me.id).slice(0, 2);
    const memberIds = [me.id, ...otherUsers.map(u => u.id)];
    const created = blankConvo(memberIds, entry.name);
    created.group = groupMeta(entry.name, otherUsers[0]?.id || me.id, {
      description: entry.description || "",
      notice: entry.notice || "",
      discoverable: true,
      category: entry.category || "local",
      joinMode: entry.joinMode || "open",
      tags: entry.tags || [],
      plazaId: entry.id,
    });
    created.messages.push({
      id: "m" + crypto.randomUUID(),
      kind: "system",
      body: `You joined ${entry.name} from Group Plaza`,
      created: now - 45000,
      author: me.id,
      status: "read",
      reactions: {},
      editHistory: [],
    });
    (entry.sampleMessages || []).forEach((sample, idx) => {
      const authorId = otherUsers[idx % Math.max(1, otherUsers.length)]?.id || me.id;
      created.messages.push({
        id: "m" + crypto.randomUUID(),
        kind: "text",
        body: sample.body,
        senderName: sample.sender,
        senderRole: sample.role || "",
        created: now - (30000 - idx * 8000),
        author: authorId === me.id ? `plaza-host-${entry.id}` : authorId,
        status: "read",
        reactions: {},
        editHistory: [],
      });
    });
    mutate(db => db.convos.unshift(created));
    ctx.toast(`Joined ${entry.name}`);
    ui.screen = "thread";
    ctx.setChat(created.id);
  };
  const renderPlaza = () => {
    const host = ctx.$("#rn-plaza-host");
    const catsEl = ctx.$("#rn-plaza-cats");
    if (catsEl) catsEl.hidden = !(ui.inboxTab === "groups" && ui.groupsView === "plaza");
    if (!host) return;
    const showingPlaza = ui.inboxTab === "groups" && ui.groupsView === "plaza";
    host.hidden = !showingPlaza;
    if (!showingPlaza) return;
    const q = (ui.inboxQuery || "").trim().toLowerCase();
    const reqMap = getJoinRequestMap();
    const myConvos = api.db().convos.filter(c => c.members?.includes(me.id));
    const list = getDiscoverableGroups().filter(g => {
      if (ui.plazaCategory !== "all" && g.category !== ui.plazaCategory) return false;
      if (!q) return true;
      return `${g.name} ${g.description} ${g.notice} ${(g.tags || []).join(" ")} ${g.hostName}`.toLowerCase().includes(q);
    });
    host.innerHTML = `<div class="rn-plaza-wrap">
      <div class="rn-plaza-banner">
        <div class="rn-plaza-banner-copy">
          <b>Group Chat Plaza</b>
          <span>Discover public circles, local clubs, and interest chats to join.</span>
        </div>
      </div>
      ${list.length ? `<div class="rn-plaza-grid">${list.map(g => {
        const joined = myConvos.some(c => c.id === g.convoId || c.group?.plazaId === g.id);
        const pending = !joined && reqMap[g.id]?.status === "pending";
        const ctaLabel = joined ? "Open" : pending ? "Requested" : g.joinMode === "approval" ? "Request" : "Join";
        const ctaClass = joined ? "is-open" : pending ? "is-pending" : g.joinMode === "approval" ? "is-approval" : "is-join";
        return `<article class="rn-plaza-card" data-rn-card="${ctxEsc(g.id)}">
          <div class="rn-plaza-head">
            <div class="rn-plaza-avatar" style="background:${ctxEsc(g.accent || "linear-gradient(135deg,#111318,#334155)")}">
              <span>${ctxEsc((g.initials?.[0] || g.name.charAt(0) || "G").toUpperCase())}</span>
            </div>
            <div class="rn-plaza-title-wrap">
              <h3>${ctxEsc(g.name)}</h3>
              <p class="rn-plaza-meta">${ctxEsc(categoryLabelFor(g.category))} · ${g.memberCount}/${g.maxMembers} · ${g.joinMode === "approval" ? "Host approval" : "Open join"}</p>
            </div>
            <button type="button" class="rn-plaza-join-btn ${ctaClass}" data-rn-join="${ctxEsc(g.id)}">${ctaLabel}</button>
          </div>
          ${g.notice ? `<div class="rn-plaza-notice"><b>Notice</b><span>${ctxEsc(g.notice)}</span></div>` : ""}
          <div class="rn-plaza-foot">
            <span class="rn-plaza-host">Hosted by ${ctxEsc(g.hostName)}</span>
            <span class="rn-plaza-tags">${(g.tags || []).slice(0, 3).map(t => `#${ctxEsc(t)}`).join(" ")}</span>
          </div>
        </article>`;
      }).join("")}</div>` : `<div class="chat-inbox-empty">No discoverable groups match this filter yet. Tap New group to launch one!</div>`}
    </div>`;
    host.querySelectorAll("[data-rn-join]").forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const found = getDiscoverableGroups().find(x => x.id === btn.dataset.rnJoin);
        if (found) joinOrOpenPlazaGroup(found);
      };
    });
    host.querySelectorAll("[data-rn-card]").forEach(card => {
      card.onclick = () => {
        const found = getDiscoverableGroups().find(x => x.id === card.dataset.rnCard);
        if (found) joinOrOpenPlazaGroup(found);
      };
    });
  };
  ctx.app.querySelectorAll("[data-rn-groups-view]").forEach(btn => {
    btn.onclick = () => {
      ui.groupsView = btn.dataset.rnGroupsView === "plaza" ? "plaza" : "mine";
      ctx.app.querySelectorAll("[data-rn-groups-view]").forEach(el => {
        const active = el.dataset.rnGroupsView === ui.groupsView;
        el.classList.toggle("is-active", active);
        el.setAttribute("aria-selected", String(active));
      });
      renderRows();
    };
  });
  ctx.app.querySelectorAll("[data-rn-cat]").forEach(btn => {
    btn.onclick = () => {
      ui.plazaCategory = btn.dataset.rnCat || "all";
      ctx.app.querySelectorAll("[data-rn-cat]").forEach(el => {
        el.classList.toggle("is-active", el.dataset.rnCat === ui.plazaCategory);
      });
      renderPlaza();
    };
  });
  const bindSuggested = () => {
    const host = ctx.$("#chat-suggested-host");
    if (!host) return;
    host.querySelectorAll("[data-suggested-message]").forEach(btn => {
      btn.onclick = () => {
        const uid = btn.dataset.suggestedMessage;
        if (!uid) return;
        const cid = ensureConvo([uid]);
        ui.screen = "thread";
        ctx.setChat(cid);
      };
    });
    host.querySelectorAll("[data-suggested-dismiss]").forEach(btn => {
      btn.onclick = () => {
        ui.dismissedSuggested.add(String(btn.dataset.suggestedDismiss));
        host.innerHTML = renderSuggestedMarkup();
        bindSuggested();
      };
    });
    host.querySelectorAll("[data-inbox-profile]").forEach(btn => {
      btn.onclick = () => ctx.openProfile(btn.dataset.inboxProfile);
    });
  };
  const renderRows = () => {
    const filtered = getFilteredConvos();
    const hasSearch = Boolean((ui.inboxQuery || "").trim() || ui.inboxUnreadOnly);
    const groupsQuickBar = ctx.$("#chat-groups-quick-bar");
    if (groupsQuickBar) groupsQuickBar.hidden = ui.inboxTab !== "groups";
    const showingPlaza = ui.inboxTab === "groups" && ui.groupsView === "plaza";
    const crowsEl = ctx.$("#crows");
    if (crowsEl) crowsEl.hidden = showingPlaza;
    renderPlaza();
    if (!showingPlaza) {
      const emptyMarkup = !allVisibleConvos.length && !hasSearch && ui.inboxTab === "inbox"
        ? pendingInbox()
        : emptyInboxState(hasSearch, ui.inboxTab);
      reconcileChildren(crowsEl, filtered.map(conversation => row(conversation, me)).join("") || emptyMarkup);
      const emptyNewChat = ctx.$("#empty-newchat");
      const emptyNewGroup = ctx.$("#empty-newgroup");
      const emptyOpenPlaza = ctx.$("#empty-open-plaza");
      const retry = ctx.$("#inbox-retry");
      if (retry) retry.onclick = () => {
        inboxError = false;
        const refresh = api.refreshCloudChats({force:true});
        renderRows();
        void refresh.then(() => refreshActiveChat({conversationId:null})).catch(() => {
          if (api.cloudAccountId() !== inboxOwner) return;
          inboxError = true;
          if (!api.cloudChatsReady() && ctx.$("#crows") && !ctx.$("#crows").querySelector("[data-inbox-row]")) renderRows();
        });
      };
      if (emptyNewChat) emptyNewChat.onclick = () => pick(ctx, false);
      if (emptyNewGroup) emptyNewGroup.onclick = () => pick(ctx, true);
      if (emptyOpenPlaza) emptyOpenPlaza.onclick = () => {
        ui.groupsView = "plaza";
        ctx.app.querySelectorAll("[data-rn-groups-view]").forEach(el => {
          const active = el.dataset.rnGroupsView === "plaza";
          el.classList.toggle("is-active", active);
          el.setAttribute("aria-selected", String(active));
        });
        renderRows();
      };
      bindRows(ctx);
    }
    const host = ctx.$("#chat-suggested-host");
    if (host) {
      host.hidden = ui.inboxTab === "groups";
      host.innerHTML = ui.inboxTab === "groups" ? "" : renderSuggestedMarkup();
      if (ui.inboxTab !== "groups") {
        bindSuggested();
        void import("./local-media.js").then(({ hydrateLocalMedia }) => hydrateLocalMedia(host)).catch(() => {});
      }
    }
  };
  const searchBar = ctx.$("#chat-inbox-search-bar");
  const searchToggle = ctx.$("#chat-inbox-search-toggle");
  const searchClose = ctx.$("#chat-inbox-search-close");
  const searchInput = ctx.$("#chat-inbox-search");
  const setSearchOpen = (open, focusBack = false) => {
    ui.inboxSearchOpen = open;
    if (searchBar) searchBar.hidden = !open;
    if (searchToggle) {
      searchToggle.classList.toggle("is-on", open);
      searchToggle.setAttribute("aria-expanded", String(open));
    }
    if (open) {
      searchInput?.focus();
    } else {
      if (ui.inboxQuery) {
        ui.inboxQuery = "";
        if (searchInput) searchInput.value = "";
        renderRows();
      }
      if (focusBack) searchToggle?.focus();
    }
  };
  if (searchToggle) {
    searchToggle.onclick = () => setSearchOpen(Boolean(searchBar?.hidden));
  }
  if (searchClose) {
    searchClose.onclick = () => setSearchOpen(false, true);
  }
  if (searchInput) {
    searchInput.oninput = event => {
      ui.inboxQuery = event.currentTarget.value;
      renderRows();
    };
    searchInput.onkeydown = event => {
      if (event.key === "Escape") {
        event.preventDefault();
        setSearchOpen(false, true);
      }
    };
  }
  ctx.app.querySelectorAll("[data-inbox-tab]").forEach(btn => {
    btn.onclick = () => {
      const rawTab = btn.dataset.inboxTab;
      const next = rawTab === "requests" ? "requests" : rawTab === "groups" ? "groups" : "inbox";
      if (ui.inboxTab === next) return;
      ui.inboxTab = next;
      ctx.app.querySelectorAll("[data-inbox-tab]").forEach(item => {
        const active = item.dataset.inboxTab === ui.inboxTab;
        item.classList.toggle("is-on", active);
        item.setAttribute("aria-selected", String(active));
      });
      renderRows();
    };
  });
  menuCleanup?.();
  const pickerButton = ctx.$("#chat-list-picker-toggle");
  const settingsButton = ctx.$("#chat-more"), closeFilter = ctx.$("#close-chat-filter");
  const menu = ctx.$("#chat-more-menu"), backdrop = ctx.$("#chat-options-backdrop");
  const menuHome = menu.parentElement;
  const sheetHost = ctx.$(".sheet");
  let returnFocus = pickerButton;
  const setMenu = (open, focusButton = false) => {
    if (!sheetHost || !menu || !backdrop) return;
    if (open) {
      // Remove any previously open compose/picker panel so two sheets never render side-by-side.
      sheetHost.querySelectorAll(":scope > .panel").forEach(panel => panel.remove());
      sheetHost.onclick = null;
      sheetHost.classList.add("chat-compose-sheet");
      if (menu.parentElement !== sheetHost) sheetHost.append(backdrop, menu);
    }
    menu.hidden = !open;
    backdrop.hidden = !open;
    sheetHost.classList.toggle("on", open);
    ctx.app.classList.toggle("chat-actions-open", open);
    ctx.$(".chat-list-screen")?.classList.toggle("actions-open", open);
    pickerButton.setAttribute("aria-expanded", String(open));
    if (open) menu.querySelector("#newchat")?.focus();
    else {
      sheetHost.classList.remove("chat-compose-sheet");
      if (menu.parentElement === sheetHost && menuHome?.isConnected) menuHome.append(backdrop, menu);
      if (focusButton) returnFocus?.focus();
    }
  };
  const outside = e => {
    if (!menu.hidden && !menu.contains(e.target) && !pickerButton.contains(e.target)) setMenu(false);
  };
  const esc = e => {
    if (e.key !== "Escape") return;
    if (!menu.hidden) { e.preventDefault(); setMenu(false, true); }
  };
  document.addEventListener("pointerdown", outside);
  document.addEventListener("keydown", esc);
  menuCleanup = () => {
    if (!menu.hidden) setMenu(false);
    document.removeEventListener("pointerdown", outside);
    document.removeEventListener("keydown", esc);
    menuCleanup = null;
  };
  pickerButton.onclick = event => {
    event.preventDefault();
    event.stopPropagation();
    const composeOpen = Boolean(sheetHost?.classList.contains("on") && sheetHost.querySelector(".chat-compose-panel"));
    if (composeOpen) {
      sheetHost.classList.remove("on", "chat-compose-sheet");
      sheetHost.innerHTML = "";
      sheetHost.onclick = null;
      return;
    }
    setMenu(menu.hidden);
  };
  settingsButton.onclick = () => { setMenu(false); showInboxSettings(ctx, "list"); };
  closeFilter.onclick = () => setMenu(false, true);
  backdrop.onclick = () => setMenu(false, true);
  menu.onkeydown = e => {
    const items = [...menu.querySelectorAll("button:not(:disabled)")].filter(button => !button.closest("[hidden]")), i = items.indexOf(document.activeElement);
    if (e.key === "ArrowDown") { e.preventDefault(); items[(i + 1) % items.length].focus(); }
    if (e.key === "ArrowUp") { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
  };
  ctx.app.querySelectorAll("[data-unlock]").forEach(b => b.onclick = () => { mutate(db => { db.convos.find(x => x.id === b.dataset.unlock).locked = false; }); ui.screen = "thread"; ctx.setChat(b.dataset.unlock); });
  renderRows();
  if (previousList) {
    if (previousList.menuOpen) setMenu(true);
    const body = ctx.$(".chat-list-body");
    if (body) body.scrollTop = previousList.scrollTop;
  }
  activeChatView = { ctx, conversationId: null, owner: api.cloudAccountId() };
}

function unreadCount(c, me) {
  return conversationUnreadCount(c, me);
}
function emptyInboxState(hasConversations = false, tab = "inbox") {
  if (tab === "requests" || tab === true) {
    return `<div class="chat-inbox-empty chat-threads-empty">
      <span class="chat-inbox-empty-icon" aria-hidden="true">${ic.mail}</span>
      <h3>No message requests</h3>
      <p>Messages from people you don’t follow yet will appear here.</p>
    </div>`;
  }
  if (tab === "groups") {
    if (hasConversations) return `<p class="chat-inbox-empty">No group chats match your search.</p>`;
    return `<div class="chat-inbox-empty chat-threads-empty">
      <span class="chat-inbox-empty-icon" aria-hidden="true">${ic.officialFriendsGroup}</span>
      <h3>No group chats yet</h3>
      <p>Create your own circle or browse public interest groups in Discover Plaza.</p>
      <div class="chat-inbox-empty-actions">
        <button type="button" class="chat-inbox-empty-cta" id="empty-open-plaza"><span>Explore Plaza</span></button>
        <button type="button" class="chat-inbox-empty-cta is-secondary" id="empty-newgroup">${ic.officialFriendsGroup}<span>New group</span></button>
      </div>
    </div>`;
  }
  if (hasConversations) return `<p class="chat-inbox-empty">No conversations match your filter.</p>`;
  return `<div class="chat-inbox-empty chat-threads-empty">
    <span class="chat-inbox-empty-icon" aria-hidden="true">${ic.messages}</span>
    <h3>Keep it real in direct messages</h3>
    <p>Start a side conversation, create a group chat, or share posts. Your chats will show up here.</p>
    <div class="chat-inbox-empty-actions">
      <button type="button" class="chat-inbox-empty-cta" id="empty-newchat"><span>Send a message</span></button>
      <button type="button" class="chat-inbox-empty-cta is-secondary" id="empty-newgroup">${ic.officialFriendsGroup}<span>New group</span></button>
    </div>
  </div>`;
}

function renderGroupAvatarCluster(members, fallbackLabel = "G") {
  const list = members.slice(0, 2);
  if (list.length < 2) {
    const person = list[0];
    const initial = String(person?.name || person?.username || fallbackLabel).trim().slice(0, 1).toUpperCase() || "G";
    return `<span class="chat-avatar-initial" aria-hidden="true">${ctxEsc(initial)}</span>${person?.avatar || person?.avatarUrl ? `<img ${mediaSource({ media: person.avatar || person.avatarUrl, author: person.id })} alt="" />` : ""}`;
  }
  return `<span class="chat-group-avatar-cluster" aria-hidden="true">${list.map((person, index) => {
    const initial = String(person?.name || person?.username || "M").trim().slice(0, 1).toUpperCase();
    const photo = person?.avatar || person?.avatarUrl || "";
    return `<span class="chat-group-avatar-slot is-slot-${index}"><span class="chat-group-avatar-initial">${ctxEsc(initial)}</span>${photo ? `<img ${mediaSource({ media: photo, author: person.id })} alt="" loading="lazy" decoding="async" />` : ""}</span>`;
  }).join("")}</span>`;
}

function row(c, me, query = "", match = null) {
  const visible = c.messages.filter(m => !m.hiddenFor?.includes(me.id));
  const last = visible.at(-1);
  const unread = unreadCount(c, me);
  const isGroup = Boolean(c.group || isGroupMembers(c.members));
  const matchedMessage = match?.message || null;
  const shownMessage = matchedMessage || last;
  const time = shownMessage ? inboxTime(shownMessage.created) : "";
  let text = c.legacyArchive
    ? `Private archive · ${last ? preview(last) : c.draft ? "Unsent draft" : "No messages"}`
    : c.draft ? `Draft: ${c.draft}` : "";
  if (c.legacyArchive) {
    if (matchedMessage) text = match.text;
  } else if (matchedMessage) text = match.text;
  else if (!c.draft && unread) text = `${unread} new message${unread === 1 ? "" : "s"}`;
  else if (!c.draft && last?.kind === "system") text = last.body || "Group created";
  else if (!c.draft && isGroup && last) {
    const senderName = last.author === me.id
      ? "You"
      : String(api.user(last.author)?.name || api.user(last.author)?.username || "Member").split(/\s+/)[0];
    text = `${senderName}: ${preview(last)}`;
  } else if (!c.draft && last?.author === me.id) {
    const state = last.status === "read" ? "Seen" : "Sent";
    text = time === "now" ? `${state} just now` : `${state} ${time} ago`;
  } else if (!c.draft) text = preview(last);
  const others = c.members.filter(id => id !== me.id).map(api.user).filter(Boolean);
  const storyPerson = others[0];
  const conversationName = nameOf(c, me);
  const storyName = storyPerson?.name || storyPerson?.username || conversationName;
  const muted = c.mutedUntil > Date.now();
  const hasStory = Boolean(!isGroup && storyPerson && api.stories().some(story =>
    story.author === storyPerson.id &&
    isStoryActive(story) &&
    api.canSeeStory(story)
  ));
  const age = matchedMessage || (last && (unread || last.author !== me.id || isGroup)) ? ` · ${time}` : "";
  const avatarInner = isGroup
    ? renderGroupAvatarCluster(others.length ? others : [me], conversationName)
    : `<span class="chat-avatar-initial" aria-hidden="true">${ctxEsc((storyName || conversationName || "O").trim().slice(0, 1).toUpperCase())}</span><img ${mediaSource({ media: storyPerson?.avatar || storyPerson?.avatarUrl || "", author: storyPerson?.id })} alt="${ctxEsc(storyName)}" />`;
  return `<div class="chat-inbox-row${isGroup ? " is-group-row" : ""}" data-inbox-row="${ctxEsc(c.id)}">
    <button type="button" class="chat-inbox-avatar${isGroup ? " is-group-avatar" : ""}${hasStory ? " has-story" : ""}" ${hasStory
      ? `data-inbox-story="${ctxEsc(storyPerson.id)}" aria-label="View ${ctxEsc(storyName)}'s story"`
      : storyPerson && !isGroup
        ? `data-inbox-profile="${ctxEsc(storyPerson.id)}" aria-label="Open ${ctxEsc(storyName)}'s profile"`
        : `data-cv="${ctxEsc(c.id)}" aria-label="Open group chat ${ctxEsc(conversationName)}"`}>
      ${avatarInner}
    </button>
    <button type="button" class="chat-inbox-main" data-cv="${ctxEsc(c.id)}"${matchedMessage ? ` data-cv-msg="${ctxEsc(matchedMessage.id)}"` : ""}>
      <span class="chat-inbox-copy">
        <b class="chat-inbox-title-row"><span>${ctxEsc(conversationName)}</span>${isGroup ? `<span class="chat-inbox-group-pill" aria-label="${c.members.length} members">${c.members.length}</span>` : ""}</b>
        <span class="chat-inbox-preview ${unread ? "is-unread" : ""}">${ctxEsc(text)}${age ? `<span class="chat-inbox-age">${ctxEsc(age)}</span>` : ""}${muted ? `<span class="chat-inbox-muted"> · Muted</span>` : ""}</span>
      </span>
      ${unread ? `<span class="chat-inbox-unread-dot" aria-label="${unread} unread messages"></span>` : ""}
    </button>
  </div>`;
}
function inboxTime(timestamp) {
  const elapsed = Math.max(0, Date.now() - (timestamp || Date.now()));
  if (elapsed < 60_000) return "now";
  if (elapsed < 3_600_000) return `${Math.floor(elapsed / 60_000)}m`;
  if (elapsed < 86_400_000) return `${Math.floor(elapsed / 3_600_000)}h`;
  return `${Math.floor(elapsed / 86_400_000)}d`;
}
function bindRows(ctx) {
  ctx.app.querySelectorAll("[data-cv]").forEach(b => b.onclick = () => {
    ui.screen = "thread"; ctx.setChat(b.dataset.cv);
    const target = b.dataset.cvMsg;
    if (target) setTimeout(() => { const el = [...document.querySelectorAll("[data-msg]")].find(x => x.dataset.msg === target); el?.scrollIntoView?.({ block: "center" }); }, 0);
  });
  ctx.app.querySelectorAll("[data-inbox-row]").forEach(row => row.onclick = event => {
    if (event.target.closest("button")) return;
    ui.screen = "thread";
    ctx.setChat(row.dataset.inboxRow);
  });
  ctx.app.querySelectorAll("[data-inbox-story]").forEach(button => button.onclick = event => {
    event.stopPropagation();
    if (typeof ctx.openStory !== "function") return ctx.toast("Story viewer is unavailable.");
    ctx.openStory(button.dataset.inboxStory);
  });
  ctx.app.querySelectorAll("[data-inbox-profile]").forEach(button => button.onclick = event => {
    event.stopPropagation();
    ctx.openProfile(button.dataset.inboxProfile);
  });
}
function ctxEsc(s = "") { return String(s).replace(/&/g, "&" + "amp;").replace(/</g, "&" + "lt;").replace(/>/g, "&" + "gt;").replace(/"/g, "&" + "quot;"); }

export function openThread(id, ctx) {
  stopMentionAutocomplete();
  stopMentionAutocomplete = () => {};
  const allowed = convo(id);
  if (!allowed?.members.includes(api.me()?.id) || (!allowed.legacyArchive && allowed.members.some(uid => api.blocked(api.me().id, uid)))) { ui.screen = "list"; ctx.setChat(null); ctx.toast("Chat unavailable"); return; }
  const previousMessages = ctx.$("#msgs");
  const sameThreadVisible = previousMessages?.dataset.convo === id;
  const returningToSavedThread = !sameThreadVisible &&
    matchesChatThread(lastThreadView, api.me()?.id, id);
  const wasAtBottom = sameThreadVisible &&
    previousMessages.scrollHeight - previousMessages.clientHeight - previousMessages.scrollTop <= 64;
  const requestedBottom = pendingBottomChatId === id;
  if (requestedBottom) pendingBottomChatId = null;
  ready(id);
  if (api.authMode() === "cloud" && !allowed.legacyArchive) {
    void api.ensureCloudChat(allowed).then(() => api.refreshCloudChatMessages(id)).then(changed => {
      if (ui.screen === "thread" && !ui.markingUnread && ctx.$("#msgs")?.dataset.convo === id) {
        void api.markCloudChatRead(id, api.db().settings?.readReceipts !== false).catch(() => {});
      }
      if (changed && ui.screen === "thread" && ctx.$("#msgs")?.dataset.convo === id) ctx.render();
    }).catch(error => {
      if (ui.screen !== "thread" || ctx.$("#msgs")?.dataset.convo !== id || api.authMode() !== "cloud") return;
      ctx.toast?.(error?.message || "Chat history could not be refreshed. Try again.");
    });
  }
  if (ui.screen === "info") return info(ctx, id);
  if (ui.screen === "search") return search(ctx, id);
  if (ui.screen === "media") return media(ctx, id);
  if (ui.screen === "group") return group(ctx, id);
  const c = convo(id);
  const me = api.me();
  const ownerId = me.id;
  if (c.legacyArchive) ui.reply = null;
  const other = api.user(c.members.find(x => x !== me.id)) || me;
  const emptyChatName = c.group ? nameOf(c, me) : other.name || other.username || "Contact";
  const emptyChatFollowing = !c.group && (me.following || []).includes(other.id);
  const emptyChatRequested = !c.group && (api.db().requests || []).some(request => request.from === me.id && request.to === other.id);
  const emptyChatFollowLabel = emptyChatFollowing ? "Following" : emptyChatRequested ? "Requested" : "Follow";
  const emptyChatDate = Number(c.createdAt) > 0
    ? new Date(Number(c.createdAt)).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })
    : "";
  if (!c.legacyArchive && c.messages.some(m => m.author !== me.id && !m.kept && !m.read)) mutate(db => db.convos.find(x => x.id === id).messages.forEach(m => { if (m.author !== me.id && !m.kept) { m.read = true; if (db.settings.readReceipts !== false) m.status = "read"; if ((db.convos.find(x => x.id === id).disappear === "after view") && !m.expiresAt) m.expiresAt = Date.now() + 8000; } }));
  const pin = c.messages.find(m => (c.pinnedIds || []).includes(m.id));
  const presence = c.group ? c.members.length + " participants" : "";
  const threadMessageMarkup = messages(c, me);
  const firstMessagePrompt = !threadMessageMarkup && !c.legacyArchive
    ? `<section class="chat-empty-intro ${c.group ? "is-group" : "is-contact"}" aria-label="Start this conversation">
        <div class="chat-empty-profile">
          ${c.group
            ? `<div class="group-avatar-stack chat-empty-group-avatar">${c.members.slice(0, 3).map((memberId, index) => { const member = api.user(memberId); return member ? `<img class="stack-${index}" ${mediaSource({media:member.avatar || "", author:member.id})} alt="" />` : ""; }).join("")}</div>`
            : `<span class="chat-empty-avatar"><span class="chat-avatar-initial" aria-hidden="true">${ctxEsc((emptyChatName || "O").trim().slice(0,1).toUpperCase())}</span><img ${mediaSource({media:other.avatar || "", author:other.id})} alt="" /></span>`}
          <h2 class="chat-empty-name">${ctxEsc(emptyChatName)}</h2>
          ${c.group
            ? `<p class="chat-empty-handle">${presence} · Group conversation</p>`
            : `<p class="chat-empty-handle">@${ctxEsc(other.username)}</p>
               <button type="button" id="empty-chat-follow" class="chat-empty-follow ${emptyChatFollowing ? "following" : ""}" aria-pressed="${emptyChatFollowing}">${emptyChatFollowLabel}</button>`}
        </div>
        <div class="chat-empty-greeting"><span>Say hi by sending a sticker</span><button type="button" id="send-hi-sticker" class="chat-hello-sticker is-ot-sticker" aria-label="Send waving sticker">${renderStickerMarkup(getStickerByKey("oldtime/wave"), { size: "md", decorative: true }) || `<span class="emoji">${renderModernEmojiHtml("👋")}</span>`}</button></div>
        ${emptyChatDate ? `<p class="chat-empty-date">${ctxEsc(emptyChatDate)}</p>` : ""}
      </section>`
    : "";
  const totalOtherUnread = api.db().convos
    .filter(item => item.id !== id && item.members.includes(me.id) && !item.locked)
    .reduce((sum, item) => sum + unreadCount(item, me), 0);
  const pendingLoc = ui.pendingLocation && ui.pendingLocation.convoId === id ? ui.pendingLocation : null;
  const pendingLocationCard = pendingLoc
    ? pendingLoc.kind === "request"
      ? `<div class="chat-compose-loc-card is-request">
          <button type="button" class="chat-compose-loc-close" id="chat-clear-loc" aria-label="Remove location request">${ic.close}</button>
          <span class="chat-compose-loc-beacon" aria-hidden="true"><span></span></span>
          <b>Request</b>
          <small>Location</small>
        </div>`
      : `<div class="chat-compose-loc-card is-share">
          <button type="button" class="chat-compose-loc-close" id="chat-clear-loc" aria-label="Remove shared location">${ic.close}</button>
          ${pendingLoc.loading
            ? `<div class="chat-compose-loc-loading"><span class="chat-compose-loc-beacon" aria-hidden="true"><span></span></span><b>Locating…</b></div>`
            : `<div class="chat-location-map-canvas chat-compose-loc-map" data-chat-location-map data-latitude="${pendingLoc.latitude}" data-longitude="${pendingLoc.longitude}" role="img" aria-label="Preview of your location to share"><span>Loading map…</span></div>`}
        </div>`
    : "";
  const activeThreadCall = (() => {
    const active = currentCall();
    if (!active || active.convoId !== id || active.phase === "ended") return null;
    return active;
  })();
  const liveJoinHeaderButton = !c.legacyArchive && activeThreadCall
    ? `<button type="button" id="chat-join-call" class="chat-header-join-call" aria-label="Join active ${activeThreadCall.video ? "video" : "audio"} call">
        ${activeThreadCall.video
          ? `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="6" width="13.5" height="12" rx="2.8"/><path d="M17 10.2l4.5-2.7v9L17 13.8z"/></svg>`
          : `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 10.8a15.2 15.2 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.24c1.12.37 2.33.57 3.6.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1C10.6 21 3 13.4 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.27.2 2.48.57 3.6a1 1 0 0 1-.25 1l-2.22 2.2z"/></svg>`}
        <span>Join</span>
      </button>`
    : "";
  const liveCallInlineCard = !c.legacyArchive && activeThreadCall
    ? `<div class="chat-call-card chat-call-card-live" role="region" aria-label="Active call">
        <div class="chat-call-card-head">
          <span class="chat-call-card-icon is-ongoing" aria-hidden="true">
            ${activeThreadCall.video
              ? `<svg viewBox="0 0 24 24"><rect x="2.5" y="6" width="13.5" height="12" rx="2.8"/><path d="M17 10.2l4.5-2.7v9L17 13.8z"/></svg>`
              : `<svg viewBox="0 0 24 24"><path d="M6.6 10.8a15.2 15.2 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.24c1.12.37 2.33.57 3.6.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1C10.6 21 3 13.4 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.27.2 2.48.57 3.6a1 1 0 0 1-.25 1l-2.22 2.2z"/></svg>`}
          </span>
          <span class="chat-call-card-copy">
            <b>${activeThreadCall.video ? "Video call" : "Audio call"}</b>
            <small>${activeThreadCall.phase === "incoming" ? "Incoming call" : "Ongoing call"}</small>
          </span>
        </div>
        <button type="button" class="chat-call-card-cta" data-chat-join-call="true">Join</button>
      </div>`
    : "";
  ctx.shell(`<section class="screen on conversation-screen chat-liquid-thread" data-chat-view="thread" data-convo="${ctxEsc(id)}">
    <div class="chat-header chat-liquid-header">
      <button id="back" class="chat-back chat-glass-pill" aria-label="Back to chats">
        <span class="chat-back-chevron" aria-hidden="true">${ic.back}</span>
        ${totalOtherUnread > 0 ? `<span class="chat-back-unread-pill">${totalOtherUnread > 999 ? "999+" : totalOtherUnread}</span>` : ""}
      </button>
      <button id="info" class="chat-identity chat-liquid-identity" aria-label="${c.legacyArchive ? "Archived conversation" : "Open chat details"}"${c.legacyArchive ? " disabled" : ""}>
        <span class="chat-avatar-wrap${c.group ? " is-group-avatar-wrap" : ""}"${c.group ? "" : ` data-live-avatar-user-id="${ctxEsc(other.cloudAccountId || other.id)}"`}>
          ${c.group
            ? renderGroupAvatarCluster(c.members.filter(x => x !== me.id).map(api.user).filter(Boolean), nameOf(c, me))
            : `<span class="chat-avatar-initial" aria-hidden="true">${ctxEsc((other.name || other.username || "O").trim().slice(0, 1).toUpperCase())}</span><img class="chat-avatar" ${mediaSource({media:other.avatar, author:other.id})} alt="${ctxEsc(other.name || other.username || "Profile photo")}" />`}
        </span>
        <span class="chat-identity-copy chat-glass-name-pill"><b><span class="chat-identity-name">${ctxEsc(c.group ? nameOf(c, me) : (other.name || other.username))}</span>${other.verified && !c.group ? `<span class="verified" aria-label="Verified">${ic.check}</span>` : ""}<span class="chat-name-chevron" aria-hidden="true">›</span></b><span class="chat-subtitle">${c.legacyArchive ? "Private archive" : c.group ? presence : "@" + ctxEsc(other.username)}</span></span>
      </button>
      ${!c.legacyArchive ? `<div class="chat-actions chat-liquid-actions" aria-label="Chat actions">
        <button type="button" id="chat-thread-pace-open" class="chat-action chat-glass-circle chat-pace-top-btn" aria-label="Open New Heights" title="New Heights · Share 3D route">${PACE_ICON_SVG}</button>
        ${liveJoinHeaderButton || (c.group
          ? `<button type="button" id="chat-header-add-members" class="chat-action chat-glass-circle" aria-label="Add people to group" title="Add people">${ic.officialFriendsGroup}</button>`
          : c.members.length === 2
            ? `<button type="button" id="fcall" class="chat-action chat-action--video chat-glass-circle" aria-label="Start video call" title="Video call">${ic.videoCall}</button>`
            : "")}
        <details class="post-actions-menu chat-thread-actions-menu" data-post-actions-menu>
          <summary id="chat-more" class="chat-action chat-glass-circle chat-glass-more" aria-label="More chat actions" title="More">${ic.more}</summary>
          <div class="post-actions-menu-items tk-sheet-tray" role="menu" aria-label="Chat actions">
            <div class="tk-sheet-grab" aria-hidden="true"></div>
            <div class="tk-sheet-head">
              <span class="tk-sheet-title">${c.group ? "Group options" : "Chat options"}</span>
              <button type="button" class="tk-sheet-close" data-post-menu-close aria-label="Close menu">${ic.close}</button>
            </div>
            <div class="post-actions-menu-group tk-action-row" role="group" aria-label="Chat actions">
              ${!c.group && c.members.length === 2 ? `<button type="button" id="vcall" role="menuitem" class="tk-action-tile"><span class="tk-action-orb tk-orb-neutral" aria-hidden="true">${ic.phone}</span><span class="tk-action-label">Voice call</span></button>` : ""}
              ${c.group ? `<button type="button" role="menuitem" class="tk-action-tile" data-chat-thread-add-people><span class="tk-action-orb tk-orb-blue" aria-hidden="true">${ic.officialFriendsGroup}</span><span class="tk-action-label">Add people</span></button>` : ""}
              <button type="button" role="menuitem" class="tk-action-tile" data-chat-thread-details><span class="tk-action-orb tk-orb-neutral" aria-hidden="true">${ic.info}</span><span class="tk-action-label">Details</span></button>
              <button type="button" role="menuitem" class="tk-action-tile" data-chat-thread-mute><span class="tk-action-orb tk-orb-neutral" aria-hidden="true">${ic.mute}</span><span class="tk-action-label">${c.mutedUntil > Date.now() ? "Unmute" : "Mute"}</span></button>
              ${!c.group
                ? `<button type="button" class="tk-action-tile is-destructive" role="menuitem" data-chat-thread-block><span class="tk-action-orb tk-orb-danger" aria-hidden="true">${ic.blocked}</span><span class="tk-action-label">Block</span></button>`
                : `<button type="button" class="tk-action-tile is-destructive" role="menuitem" data-chat-thread-leave><span class="tk-action-orb tk-orb-danger" aria-hidden="true">${ic.logout}</span><span class="tk-action-label">Leave</span></button>`}
            </div>
            <button type="button" class="tk-sheet-cancel" data-post-menu-close>Cancel</button>
          </div>
        </details>
      </div>` : `<span class="chat-liquid-spacer" aria-hidden="true"></span>`}
    </div>
    ${c.group && (c.group.notice || c.group.description) ? `<button type="button" class="rn-thread-notice-banner" id="rn-thread-notice-btn">
      <span class="rn-notice-label">Group Notice</span>
      <span class="rn-notice-text">${ctxEsc(c.group.notice || c.group.description)}</span>
    </button>` : ""}
    ${pin ? `<button class="pinbar" id="pinjump">${ic.pin}<span>Pinned · ${ctxEsc(preview(pin))}</span></button>` : ""}
     ${c.legacyArchive && c.draft ? `<aside class="chat-archive-draft"><b>Unsent draft</b><span>${ctxEsc(c.draft)}</span></aside>` : ""}
    <div class="scroll conversation-messages" id="msgs" data-convo="${id}" data-scroll-preserve="chat-thread">${threadMessageMarkup}${liveCallInlineCard}${firstMessagePrompt}</div>
    ${ui.reply ? `<div class="replybar">${ic.reply}<span>Reply · ${ctxEsc(preview(c.messages.find(m => m.id === ui.reply) || {}))}</span><button id="clearrep" aria-label="Cancel reply">${ic.close}</button></div>` : ""}
     ${c.legacyArchive
        ? `<aside class="chat-archive-notice" role="note"><b>Private archive</b><span>This old conversation is saved to your account and is visible only to you. It is read-only.</span><button type="button" class="chat-archive-new" id="new-chat-from-archive">Start a new chat</button></aside>`
         : `<form id="send" class="composer chat-composer chat-liquid-composer${pendingLoc ? " has-pending-attachment" : ""}">
            <button type="button" id="chat-add" aria-label="Open message actions" aria-expanded="false" aria-controls="chat-compose-tools">${ic.plus}</button>
            <div id="chat-compose-tools" class="chat-compose-tools" hidden>
              <button type="button" id="attach">${ic.image}<span>Photos and attachments</span></button>
              <button type="button" id="chat-tool-pace">${PACE_ICON_SVG}<span>New Heights · 3D Route</span></button>
              <button type="button" id="chat-tool-share-location">${ic.location}<span>Share location</span></button>
              <button type="button" id="chat-tool-request-location">${ic.locationRequest || ic.location}<span>Request location</span></button>
              <button type="button" id="emoji">${PEEL_STICKER_ICON_SVG}<span>Stickers &amp; Emojis</span></button>
              <button type="button" id="chat-compose-settings">${ic.gear}<span>Message settings</span></button>
            </div>
            <div class="chat-compose-shell${pendingLoc ? " has-card" : ""}">
              ${pendingLocationCard}
              <div class="chat-compose-input-row">
                <textarea id="msg" rows="1" aria-label="Message" placeholder="${pendingLoc ? "Add comment or Send" : "Message"}">${ctxEsc(c.draft || "")}</textarea>
                <button type="button" id="chat-sticker-btn" aria-label="Stickers and emojis" title="Stickers &amp; Emojis">${PEEL_STICKER_ICON_SVG}</button>
                <button type="button" id="mic" aria-label="Record voice note">${ic.mic}</button>
                <button type="submit" aria-label="Send message">${ic.sendUp}</button>
              </div>
            </div>
          </form>`}
  </section>`, "light", { hideNav: true });
  void import("./local-media.js").then(({ hydrateLocalMedia }) => hydrateLocalMedia(ctx.app)).catch(() => {});
  mountChatLocationMaps(ctx.$("#msgs"));
  if (pendingLoc && !pendingLoc.loading) mountChatLocationMaps(ctx.$("#send"));
  ctx.$("#back").onclick = () => { ui.screen = "list"; ui.reply = null; ui.pendingLocation = null; ctx.setChat(null); };
  if (!c.legacyArchive && ctx.$("#send-hi-sticker")) ctx.$("#send-hi-sticker").onclick = () => {
    try { pushMsg(id, { kind: "sticker", body: formatStickerToken("oldtime/wave") || "👋" }, ownerId); ctx.render(); }
    catch (error) { ctx.toast(error.message || "Sticker could not be sent. Try again."); }
  };
  if (!c.legacyArchive && ctx.$("#empty-chat-follow")) ctx.$("#empty-chat-follow").onclick = () => toggleContactFollow(ctx, other, me);
  if (!c.legacyArchive) ctx.$("#info").onclick = () => { ui.screen = "info"; ctx.render(); };
   if (!c.legacyArchive) {
     const threadActions = ctx.$(".chat-thread-actions-menu");
     const searchAction = threadActions?.querySelector("[data-chat-thread-search]");
     const addPeopleAction = threadActions?.querySelector("[data-chat-thread-add-people]");
     const infoAction = threadActions?.querySelector("[data-chat-thread-details],[data-chat-thread-info]");
     const muteAction = threadActions?.querySelector("[data-chat-thread-mute]");
     const blockAction = threadActions?.querySelector("[data-chat-thread-block]");
     const leaveAction = threadActions?.querySelector("[data-chat-thread-leave]");
     const headerAddMembers = ctx.$("#chat-header-add-members");
     if (headerAddMembers) headerAddMembers.onclick = () => pick(ctx, true, { existingId: id });
     const noticeBtn = ctx.$("#rn-thread-notice-btn");
     if (noticeBtn) noticeBtn.onclick = () => noticeBtn.classList.toggle("is-expanded");
     ctx.app.querySelectorAll("[data-group-sender-profile]").forEach(btn => {
       btn.onclick = event => {
         event.stopPropagation();
         ctx.openProfile?.(btn.dataset.groupSenderProfile);
       };
     });
     threadActions?.addEventListener("click", event => {
       if (event.target === threadActions && threadActions.open) {
         event.preventDefault();
         threadActions.open = false;
       }
     });
     threadActions?.querySelectorAll("[data-post-menu-close]").forEach(closeBtn => {
       closeBtn.onclick = event => {
         event.preventDefault();
         event.stopPropagation();
         threadActions.open = false;
       };
     });
     if (searchAction) searchAction.onclick = event => {
       event.preventDefault();
       event.stopPropagation();
       threadActions.open = false;
       ui.screen = "search";
       ctx.render();
     };
     if (addPeopleAction) addPeopleAction.onclick = event => {
       event.preventDefault();
       event.stopPropagation();
       threadActions.open = false;
       pick(ctx, true, { existingId: id });
     };
     if (infoAction) infoAction.onclick = event => {
       event.preventDefault();
       event.stopPropagation();
       threadActions.open = false;
       ui.screen = "info";
       ctx.render();
     };
     if (muteAction) muteAction.onclick = event => {
       event.preventDefault();
       event.stopPropagation();
       threadActions.open = false;
       mute(ctx, id);
     };
     if (blockAction) blockAction.onclick = event => {
       event.preventDefault();
       event.stopPropagation();
       threadActions.open = false;
       void blockContact(ctx, other, me);
     };
     if (leaveAction) leaveAction.onclick = event => {
       event.preventDefault();
       event.stopPropagation();
       threadActions.open = false;
       leaveGroupChat(ctx, id);
     };
   }
  if (!c.legacyArchive && !c.group && c.members.length === 2) {
    if (ctx.$("#fcall")) ctx.$("#fcall").onclick = () => placeCall(ctx, id, true);
    if (ctx.$("#vcall")) ctx.$("#vcall").onclick = () => {
      const threadActions = ctx.$(".chat-thread-actions-menu");
      if (threadActions) threadActions.open = false;
      placeCall(ctx, id, false);
    };
  }
  const handleJoinActiveCall = event => {
    event?.stopPropagation?.();
    if (!joinActiveCall(id)) placeCall(ctx, id, true);
  };
  if (ctx.$("#chat-join-call")) ctx.$("#chat-join-call").onclick = handleJoinActiveCall;
  ctx.app.querySelectorAll("[data-chat-join-call]").forEach(btn => { btn.onclick = handleJoinActiveCall; });
  ctx.app.querySelectorAll("[data-call-back]").forEach(btn => {
    btn.onclick = event => {
      event.stopPropagation();
      placeCall(ctx, id, btn.dataset.callBack === "video");
    };
  });
  stopCallUiSync();
  let lastCallKey = activeThreadCall ? `${activeThreadCall.id}:${activeThreadCall.phase}:${activeThreadCall.minimized}` : "";
  stopCallUiSync = onCallChange(() => {
    if (activeChatView?.conversationId !== id) {
      stopCallUiSync();
      return;
    }
    const live = currentCall();
    const nextKey = live && live.convoId === id && live.phase !== "ended"
      ? `${live.id}:${live.phase}:${live.minimized}`
      : "";
    if (nextKey !== lastCallKey) {
      lastCallKey = nextKey;
      ctx.render();
    }
  });
  if (ctx.$("#pinjump")) ctx.$("#pinjump").onclick = () => jump(c.pinnedIds[0]);
  if (ctx.$("#clearrep")) ctx.$("#clearrep").onclick = () => { ui.reply = null; ctx.render(); };
  if (ctx.$("#chat-clear-loc")) ctx.$("#chat-clear-loc").onclick = () => { ui.pendingLocation = null; ctx.render(); };
  if (c.legacyArchive) {
    ctx.$("#new-chat-from-archive").onclick = () => pick(ctx, false, {
      initialId: other?.cloudAccountId ? other.id : "",
      initialQuery: other?.username || "",
    });
  } else {
    const sendStickerToThread = sticker => {
      try {
        pushMsg(id, { kind: "sticker", body: formatStickerToken(sticker), replyTo: ui.reply }, ownerId);
        ui.reply = null;
        ctx.render();
      } catch (error) {
        ctx.toast(error.message || "Sticker could not be sent. Try again.");
      }
    };
    ctx.$("#emoji").onclick = () => openEmojiPicker(ctx.$("#msg"), () => {}, { chat: true, defaultTab: "emojis", onSticker: sendStickerToThread });
    if (ctx.$("#chat-sticker-btn")) {
      ctx.$("#chat-sticker-btn").onclick = () => openEmojiPicker(ctx.$("#msg"), () => {}, { chat: true, defaultTab: "stickers", onSticker: sendStickerToThread });
    }
  }
  if (!c.legacyArchive) {
    const add = ctx.$("#chat-add"), tools = ctx.$("#chat-compose-tools");
    add.onclick = () => {
      tools.hidden = !tools.hidden;
      add.setAttribute("aria-expanded", String(!tools.hidden));
    };
    tools.onclick = () => { tools.hidden = true; add.setAttribute("aria-expanded", "false"); };
    ctx.$("#send").onkeydown = event => {
      if (event.key === "Escape") { tools.hidden = true; add.setAttribute("aria-expanded", "false"); add.focus({ preventScroll: true }); }
    };
    ctx.$("#attach").onclick = () => attach(ctx, id);
    const openThreadPace = () => {
      const targetName = c.group ? nameOf(c, me) : (other.name || other.username || "Chat");
      ctx.openPace?.({
        chatTargetLabel: targetName,
        onShareToChat: async ({ caption, file, blob, dataUrl, mediaType = "photo" }) => {
          const { putLocalMedia } = await import("./local-media.js");
          const uploadFile = file || blob;
          const isVideo = mediaType === "video" || String(uploadFile?.type || "").startsWith("video/");
          const media = uploadFile
            ? await putLocalMedia(uploadFile, undefined, undefined, { scope: "message" })
            : dataUrl;
          pushMsg(
            id,
            {
              kind: isVideo ? "video" : "photo",
              media,
              body: caption,
              fileName: file?.name || (isVideo ? "new-heights-flyover.webm" : "new-heights-card.png"),
              fileSize: uploadFile ? `${Math.ceil(uploadFile.size / 1024)} KB` : "",
            },
            ownerId
          );
          ctx.render();
          ctx.toast(isVideo ? `3D Flyover video sent to ${targetName}` : `Activity card sent to ${targetName}`);
        },
      });
    };
    if (ctx.$("#chat-thread-pace-open")) ctx.$("#chat-thread-pace-open").onclick = openThreadPace;
    if (ctx.$("#chat-tool-pace")) ctx.$("#chat-tool-pace").onclick = openThreadPace;
    ctx.$("#chat-tool-request-location").onclick = () => {
      ui.pendingLocation = { convoId: id, kind: "request" };
      ctx.render();
      requestAnimationFrame(() => ctx.$("#msg")?.focus({ preventScroll: true }));
    };
    ctx.$("#chat-tool-share-location").onclick = () => {
      if (!navigator.geolocation) {
        openLocationShareSheet(ctx, id);
        return;
      }
      ui.pendingLocation = { convoId: id, kind: "share", loading: true };
      ctx.render();
      try {
        navigator.geolocation.getCurrentPosition(
          position => {
            if (ui.pendingLocation?.convoId !== id || ui.pendingLocation?.kind !== "share") return;
            try {
              const coords = encodeSharedCoordinates(position.coords.latitude, position.coords.longitude);
              const parsed = parseSharedCoordinates(coords);
              ui.pendingLocation = { convoId: id, kind: "share", loading: false, coords, latitude: parsed.latitude, longitude: parsed.longitude };
              ctx.render();
              requestAnimationFrame(() => ctx.$("#msg")?.focus({ preventScroll: true }));
            } catch {
              ui.pendingLocation = null;
              ctx.toast("Couldn’t read your location coordinates.");
              ctx.render();
            }
          },
          () => {
            if (ui.pendingLocation?.convoId !== id) return;
            ui.pendingLocation = null;
            ctx.render();
            openLocationShareSheet(ctx, id);
          },
          { enableHighAccuracy: true, maximumAge: 60000, timeout: 10000 }
        );
      } catch {
        ui.pendingLocation = null;
        openLocationShareSheet(ctx, id);
      }
    };
    ctx.$("#mic").onclick = () => openVoiceNote(ctx, id, pushMsg);
    ctx.$("#chat-compose-settings").onclick = event => {
      event.stopPropagation();
      tools.hidden = true;
      add.setAttribute("aria-expanded", "false");
      showInboxSettings(ctx, "thread");
    };
  }
  const messageInput = ctx.$("#msg");
  const resizeMessageInput = () => {
    if (!messageInput) return;
    const hasPendingReady = Boolean(pendingLoc && !pendingLoc.loading);
    const hasText = Boolean(messageInput.value.trim()) || hasPendingReady;
    ctx.$("#mic").hidden = hasText;
    ctx.$("#send [type=submit]").hidden = !hasText;
    messageInput.style.height = "auto";
    messageInput.style.height = `${Math.min(messageInput.scrollHeight, 112)}px`;
    messageInput.style.overflowY = messageInput.scrollHeight > 112 ? "auto" : "hidden";
  };
  if (messageInput) {
    resizeMessageInput();
    messageInput.onkeydown = e => {
      if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        e.currentTarget.form?.requestSubmit();
      }
    };
  }
  if (messageInput && !c.legacyArchive && api.authMode() === "cloud") {
    stopMentionAutocomplete = bindMentionAutocomplete(messageInput, {
      api: {
        authMode: () => api.authMode(),
        searchCloudMentionUsers: query => api.searchCloudChatMentionUsers(id, query),
      },
    });
  }
  if (!c.legacyArchive) ctx.$("#msg").oninput = (e) => {
    resizeMessageInput();
    const value = e.target.value;
    const current = convo(id);
    if (current && api.me()?.id === ownerId) {
      mutate(db => {
        const room = db.convos.find(x => x.id === id);
        if (room) room.draft = value;
      });
      scheduleCloudChatStateSync(id, ctx);
    }
    const transport = getChatTransport();
    if (transport?.typing && Date.now() - lastTyping > 1500) { lastTyping = Date.now(); Promise.resolve(transport.typing({ conversationId: id, typing: !!value.trim() })).catch(() => {}); }
  };
  if (!c.legacyArchive) ctx.$("#send").onsubmit = (e) => {
    e.preventDefault();
    const bodyText = ctx.$("#msg").value.trim();
    const activeLoc = ui.pendingLocation && ui.pendingLocation.convoId === id && !ui.pendingLocation.loading ? ui.pendingLocation : null;
    if (!bodyText && !activeLoc) return;
    try {
      if (activeLoc?.kind === "request") {
        pushMsg(id, { kind: "location", body: LOCATION_REQUEST_BODY }, ownerId);
      } else if (activeLoc?.kind === "share" && activeLoc.coords) {
        pushMsg(id, { kind: "location", body: activeLoc.coords }, ownerId);
      }
      if (bodyText) {
        pushMsg(id, { kind: "text", body: bodyText, replyTo: ui.reply }, ownerId);
      }
      ctx.$("#msg").value = "";
      ui.reply = null;
      ui.pendingLocation = null;
      ctx.render();
    } catch (error) {
      ctx.toast(error.message || "Message could not be sent. Try again.");
    }
  };
  ctx.app.querySelectorAll("[data-msg]").forEach(b => {
    let holdTimer = 0;
    let pointer = null;
    let suppressClickUntil = 0;
    const clearHold = () => { clearTimeout(holdTimer); holdTimer = 0; };
    const interactiveTarget = target => target?.closest?.("a,button,video,input,textarea,[data-react-msg]");
    b.onpointerdown = event => {
      if (event.pointerType === "mouse" || interactiveTarget(event.target)) return;
      clearHold();
      pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, held: false };
      holdTimer = setTimeout(() => {
        if (!pointer || pointer.id !== event.pointerId) return;
        pointer.held = true;
        suppressClickUntil = Date.now() + 700;
        openMessageQuickActions(ctx, id, b.dataset.msg);
      }, 440);
    };
    b.onpointermove = event => {
      if (!pointer || pointer.id !== event.pointerId) return;
      const dx = event.clientX - pointer.x;
      const dy = event.clientY - pointer.y;
      if (Math.abs(dx) >= 58 && Math.abs(dx) > Math.abs(dy) * 1.25) {
        clearHold();
        suppressClickUntil = Date.now() + 700;
        pointer = null;
        closeMessageQuickActions();
        beginMessageReply(ctx, id, b.dataset.msg);
        return;
      }
      if (Math.abs(dy) > 14 || Math.abs(dx) > 14) clearHold();
    };
    b.onpointerup = event => {
      if (pointer?.id === event.pointerId && pointer.held) suppressClickUntil = Date.now() + 700;
      clearHold();
      pointer = null;
    };
    b.onpointercancel = () => { clearHold(); pointer = null; };
    b.oncontextmenu = event => {
      if (c.legacyArchive) return;
      event.preventDefault();
      suppressClickUntil = Date.now() + 700;
      openMessageQuickActions(ctx, id, b.dataset.msg);
    };
    b.onclick = event => {
      if (event.target.closest(".chat-location-card,[data-location-options],.chat-nh-run-card,[data-nh-join-card]") || interactiveTarget(event.target)) return;
      if (Date.now() < suppressClickUntil) { event.preventDefault(); return; }
      onMessage(ctx, id, b.dataset.msg);
    };
    b.onkeydown = event => {
      if (event.target === b && (event.key === "Enter" || event.key === " ")) {
        event.preventDefault();
        onMessage(ctx, id, b.dataset.msg);
      }
    };
  });
  ctx.app.querySelectorAll("[data-location-options]").forEach(button => {
    button.onclick = event => {
      event.stopPropagation();
      onMessage(ctx, id, button.dataset.locationOptions);
    };
  });
  ctx.app.querySelectorAll("[data-open-chat-location]").forEach(button => {
    button.onclick = event => {
      event.stopPropagation();
      openSharedLocationMap(ctx, button.dataset.latitude, button.dataset.longitude);
    };
  });
  ctx.app.querySelectorAll("[data-location-request]").forEach(button => {
    button.onclick = event => {
      event.stopPropagation();
      const request = convo(id)?.messages.find(message => message.id === button.dataset.locationRequest);
      const authorId = request?.author?.id || request?.author;
      if (!request || request.kind !== "location" || !isLocationRequest(request.body) || authorId === api.me()?.id) return;
      openLocationShareSheet(ctx, id);
    };
  });
  ctx.app.querySelectorAll("[data-mention-handle]").forEach(link => {
    link.onclick = event => {
      event.stopPropagation();
      const handle = String(link.dataset.mentionHandle || "").toLowerCase();
      const memberId = c.members.find(memberId => api.user(memberId)?.username?.toLowerCase() === handle);
      if (memberId) ctx.openProfile?.(memberId);
    };
  });
  ctx.app.querySelectorAll("[data-react-msg]").forEach(b => b.onclick = e => {
    e.stopPropagation();
    react(id, b.dataset.reactMsg, b.dataset.reactEmoji, ctx);
    ctx.render();
  });
  ctx.app.querySelectorAll(".message-media, .message-file").forEach(el => el.onclick = e => e.stopPropagation());
  ctx.app.querySelectorAll("[data-chat-shared-post]").forEach(button => button.onclick = event => {
    event.stopPropagation();
    const post = api.post(button.dataset.chatSharedPost);
    if (!post || !api.canSeePost(post)) return ctx.toast("Post unavailable");
    ctx.openSharedPost?.(post.id, button.dataset.chatSharedComment || "");
  });
  ctx.app.querySelectorAll("[data-nh-join-card]").forEach(button => {
    button.onclick = event => {
      event.stopPropagation();
      const cardKind = button.dataset.nhKind || "live";
      const sport = button.dataset.nhSport || "run";
      const runId = button.dataset.nhRunId || "";
      const authorId = button.dataset.nhAuthorId || "";
      if (cardKind === "schedule") {
        ctx.openPace?.({ initialTab: "squad", sport });
        return;
      }
      const friendUser = authorId && authorId !== me.id
        ? { ...(api.user(authorId) || { id: authorId, name: button.dataset.nhHostName || "Runner" }), convoId: id }
        : null;
      const session = joinRunSessionFromCard({ runId, sport, friend: friendUser });
      ctx.openPace?.({ initialTab: "map", sport, autoStartWithSession: session });
    };
  });
  bindVoice(ctx.app);
   ctx.app.querySelectorAll("[data-vote]").forEach(b => b.onclick = (e) => { e.stopPropagation(); const [mid, i] = b.dataset.vote.split(":"); vote(id, mid, +i, ctx); ctx.render(); });
   ctx.app.querySelectorAll("[data-retry]").forEach(button => {
     const retryMessage = event => {
       event.stopPropagation();
       const message = convo(id)?.messages.find(item => item.id === button.dataset.retry);
       if (!message || message.status !== "failed") return;
       mutate(db => {
         const retrying = db.convos.find(item => item.id === id)?.messages.find(item => item.id === button.dataset.retry);
         if (retrying) retrying.status = "sending";
       });
       ctx.render();
       void deliverMessage(id, message).then(() => { if (ctx.$("#msgs")?.dataset.convo === id) ctx.render(); });
     };
     button.onclick = retryMessage;
   });
  if (!c.legacyArchive) wireThreadStatus(ctx, c, me);
  lastThreadView = { ownerId: me.id, conversationId: id };
  activeChatView = { ctx, conversationId: id, owner: api.cloudAccountId() };
  const box = ctx.$("#msgs");
  const scrollRestored = document.querySelector(".screen.on")?.dataset.scrollRestored === "true";
  if (box && shouldScrollChatToBottom({
    requested: requestedBottom,
    sameThreadVisible,
    returningToSavedThread,
    wasAtBottom,
    scrollRestored,
  })) {
    box.scrollTop = box.scrollHeight;
  }
  const nextExpiry = Math.min(...c.messages.filter(m => m.expiresAt).map(m => m.expiresAt));
  if (Number.isFinite(nextExpiry)) expiryTimer = setTimeout(() => { if (ctx.$("#msgs")?.dataset.convo === id) ctx.render(); }, Math.max(1, nextExpiry - Date.now() + 20));
}
function messages(c, me) {
  let lastDay = "", unread = false;
  const visible = c.messages.filter(m => !m.hiddenFor?.includes(me.id));
  return visible.map((m, index) => {
    const bits = [];
    const d = day(m.created);
    const previous = visible[index - 1];
    const next = visible[index + 1];
    const startsCluster = !areConsecutiveMessages(previous, m);
    const endsCluster = !areConsecutiveMessages(m, next);
    if (d !== lastDay) {
      lastDay = d;
      bits.push(`<div class="datesep chat-group-time" data-date-key="${ctxEsc(d)}">${ctxEsc(messageDayLabel(m.created))}</div>`);
    }
    if (m.kind === "system") {
      bits.push(bubble(m, c, me));
      return bits.join("");
    }
    if (!unread && m.author !== me.id && m.status !== "read" && !m.read) { unread = true; bits.push(`<div class="datesep">Unread</div>`); }
    bits.push(bubble(m, c, me, { startsCluster, endsCluster }));
    return bits.join("");
  }).join("");
}
function bubble(m, c, me, cluster = {}) {
  if (m.kind === "system") return `<div class="datesep">${ctxEsc(m.body || "")}</div>`;
  const mine = m.author === me.id;
  const clusterPosition = cluster.startsCluster && cluster.endsCluster ? "single" : cluster.startsCluster ? "start" : cluster.endsCluster ? "end" : "middle";
  const reply = m.replyTo ? c.messages.find(x => x.id === m.replyTo) : null;
  const renderReactionGlyph = token => {
    const stk = parseSingleStickerToken(token);
    if (stk) {
      return {
        html: renderStickerMarkup(stk, { size: "reaction", animated: false }),
        label: stk.label || "Sticker",
        isSticker: true,
      };
    }
    return { html: renderModernEmojiHtml(token), label: token, isSticker: false };
  };
  const reacts = Object.entries(m.reactions || {}).filter(([, ids]) => ids.length).map(([e, ids]) => {
    const rg = renderReactionGlyph(e);
    const cls = `reaction-chip${ids.includes(me.id) ? " mine" : ""}${rg.isSticker ? " is-sticker-reaction" : ""}`;
    return c.legacyArchive
      ? `<span class="${cls}" aria-label="${ctxEsc(rg.label)}, ${ids.length} ${ids.length === 1 ? "reaction" : "reactions"}">${rg.html}<span>${ids.length}</span></span>`
      : `<button type="button" class="${cls}" data-react-msg="${ctxEsc(m.id)}" data-react-emoji="${ctxEsc(e)}" aria-label="React with ${ctxEsc(rg.label)}, ${ids.length} ${ids.length === 1 ? "reaction" : "reactions"}">${rg.html}<span>${ids.length}</span></button>`;
  }).join("");
  const saved = messageIsSaved(m, me.id);
  const flags = [m.edited ? "edited" : "", m.forwarded ? "Forwarded" : "", saved ? "Saved" : "", (c.pinnedIds || []).includes(m.id) ? "Pinned" : ""].filter(Boolean).join(" · ");
  const status = cluster.endsCluster ? receiptText(m, me) : "";
  const time = cluster.endsCluster ? `<span class="message-time">${clock(m.created)}</span>` : "";
  const receipt = cluster.endsCluster && mine ? `<span class="message-status">${status}</span>` : "";
  const footer = `${time}${receipt}`;
  const metadata = flags || footer ? `<div class="meta-line"><span class="message-flags">${flags}</span>${footer ? `<span class="message-footer">${footer}</span>` : ""}</div>` : "";
   const messageRow = `data-message-key="${ctxEsc(m.id)}" class="message-row ${mine ? "mine" : "theirs"} cluster-${clusterPosition}${c.group && !mine ? " is-group-incoming" : ""}"`;
   const shareableLocation = m.kind === "location" && parseSharedCoordinates(m.body);
   const locationRequest = m.kind === "location" && isLocationRequest(m.body);
   const locationCard = Boolean(shareableLocation || locationRequest);
   const messageOptions = c.legacyArchive ? `aria-label="Archived message"` : `data-msg="${ctxEsc(m.id)}" role="${locationCard ? "group" : "button"}"${locationCard ? "" : ` tabindex="0"`} aria-label="${locationCard ? (locationRequest ? "Location request message" : "Shared location message") : "Message options"}"`;
   const isFramelessMedia = !m.expired && !m.viewOnce && Boolean(m.media) && ["photo", "gif", "video"].includes(m.kind);
   const isStickerBubble = !m.expired && Boolean(parseSingleStickerToken(m.body));
   const isCallCard = m.kind === "call";
   const sender = c.group && !mine ? api.user(m.author) : null;
   const senderLabel = sender ? (sender.name || sender.username || "Member") : (m.senderName || "");
   const senderRole = c.group && !mine
     ? (m.senderRole || (c.group.hostId === m.author ? "Host" : (c.group.admins || []).includes(m.author) ? "Admin" : ""))
     : "";
   const showGroupSenderName = Boolean(c.group && !mine && cluster.startsCluster && senderLabel);
   const groupSenderAvatar = c.group && !mine
     ? (cluster.endsCluster && (sender || m.senderName)
       ? `<button type="button" class="chat-group-sender-avatar" ${sender ? `data-group-sender-profile="${ctxEsc(sender.id)}"` : ""} aria-label="View ${ctxEsc(senderLabel)}'s profile"><span class="chat-group-avatar-initial" aria-hidden="true">${ctxEsc(senderLabel.trim().slice(0, 1).toUpperCase())}</span>${sender && (sender.avatar || sender.avatarUrl) ? `<img ${mediaSource({ media: sender.avatar || sender.avatarUrl, author: sender.id })} alt="" loading="lazy" decoding="async" />` : ""}</button>`
       : `<span class="chat-group-sender-spacer" aria-hidden="true"></span>`)
     : "";
   const bubbleMarkup = `<div class="bubble-msg ${mine ? "mine" : "theirs"} cluster-${clusterPosition}${isPlainEmojiMessage(m) ? " plain-emoji-message" : ""}${isStickerBubble ? " ot-sticker-bubble" : ""}${isFramelessMedia ? " is-media-bubble" : ""}${isCallCard ? " is-call-bubble" : ""}" ${messageOptions}>${reply ? `<div class="quote">${ctxEsc(preview(reply))}</div>` : ""}<div class="message-body">${body(m, c.legacyArchive, mine)}</div>${reacts ? `<div class="reacts">${reacts}</div>` : ""}${!c.legacyArchive && m.status === "failed" ? `<button type="button" class="sub message-retry" data-retry="${m.id}" aria-label="Retry sending message">Not sent · Retry</button>` : ""}</div>`;
   if (c.group && !mine) {
     return `<div ${messageRow}>${showGroupSenderName ? `<span class="chat-group-sender-name">${ctxEsc(senderLabel)}${senderRole ? ` <em class="rn-role-badge">${ctxEsc(senderRole)}</em>` : ""}</span>` : ""}<div class="chat-group-msg-wrap">${groupSenderAvatar}<div class="chat-group-msg-col">${bubbleMarkup}${metadata}</div></div></div>`;
   }
   return `<div ${messageRow}>${bubbleMarkup}${metadata}</div>`;
}
function renderChatCallCard(m, readOnly = false) {
  const raw = String(m.body || "Call").trim();
  const lower = raw.toLowerCase();
  const isAudio = lower.includes("voice") || lower.includes("audio");
  const isVideo = !isAudio;
  const isMissed = lower.includes("missed") || lower.includes("no answer") || lower.includes("declined") || lower.includes("busy");
  const isOngoing = lower.includes("ongoing") || lower.includes("started") || lower.includes("ringing");
  const timeStr = m.created
    ? new Date(m.created).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
    : "";
  const durationMatch = raw.match(/\b(\d+:\d{2})\b/);
  const subtitle = isMissed
    ? timeStr
    : [durationMatch?.[1], timeStr].filter(Boolean).join(" · ");
  const title = isMissed
    ? (isVideo ? "Missed video call" : "Missed audio call")
    : isOngoing
      ? (isVideo ? "Video call" : "Audio call")
      : (isVideo ? "Video call ended" : "Audio call ended");
  const iconClass = isMissed ? "is-missed" : isOngoing ? "is-ongoing" : "is-ended";
  const videoSvg = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="6" width="13.5" height="12" rx="2.8"/><path d="M17 10.2l4.5-2.7v9L17 13.8z"/></svg>`;
  const videoOffSvg = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><path d="M10.6 6H13.5A2.5 2.5 0 0 1 16 8.5v2.3l4.5-2.7v8.2l-3.6-2.2M14.5 18H5.3A2.8 2.8 0 0 1 2.5 15.2V8.8c0-.9.4-1.7 1.1-2.2"/></svg>`;
  const phoneSvg = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 10.8a15.2 15.2 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.24c1.12.37 2.33.57 3.6.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1C10.6 21 3 13.4 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.27.2 2.48.57 3.6a1 1 0 0 1-.25 1l-2.22 2.2z"/></svg>`;
  const iconSvg = isVideo ? (isMissed ? videoOffSvg : videoSvg) : phoneSvg;
  const ctaMarkup = !readOnly && isMissed
    ? `<button type="button" class="chat-call-card-cta" data-call-back="${isVideo ? "video" : "audio"}">Call back</button>`
    : !readOnly && isOngoing
      ? `<button type="button" class="chat-call-card-cta" data-chat-join-call="true">Join</button>`
      : "";
  return `<div class="chat-call-card">
    <div class="chat-call-card-head">
      <span class="chat-call-card-icon ${iconClass}" aria-hidden="true">${iconSvg}</span>
      <span class="chat-call-card-copy">
        <b>${ctxEsc(title)}</b>
        ${subtitle ? `<small>${ctxEsc(subtitle)}</small>` : ""}
      </span>
    </div>
    ${ctaMarkup}
  </div>`;
}
function body(m, readOnly = false, mine = false) {
  const text = String(m.body || "").replace(/\r\n?/g, "\n").trim();
  if (m.expired) return "This photo has expired.";
  if (m.kind === "shared-post") return renderSharedMessage(m, ctxEsc);
  if (m.kind === "photo" || m.kind === "gif") return m.viewOnce ? "Photo · View once" : m.media ? `<img class="message-media" ${mediaSource(m)} alt="${ctxEsc(m.caption || "Shared photo")}" />${m.caption ? `<div class="message-media-caption">${ctxEsc(m.caption)}</div>` : ""}` : "Photo unavailable";
  if (m.kind === "video") return m.media ? `<video class="message-media" ${mediaSource(m)} controls playsinline preload="none"></video>` : "Video unavailable";
  if (m.kind === "voice") return voiceBody(m);
  if (m.kind === "file") return m.media ? `<a class="message-file" ${mediaSource(m, "href")} download="${ctxEsc(m.fileName || "download")}">${ctxEsc(m.fileName || "File")}</a> · ${ctxEsc(m.fileSize || "")}` : "File unavailable";
  const singleSticker = parseSingleStickerToken(text);
  if (singleSticker) return renderStickerMarkup(singleSticker, { size: "lg" });
  if (m.kind === "sticker") {
    return `<span class="${isPlainEmojiMessage(m) ? "emoji" : "greeting-text"}">${isPlainEmojiMessage(m) ? renderModernEmojiHtml(text) : ctxEsc(m.body || "")}</span>`;
  }
  if (m.kind === "location") {
    if (isLocationRequest(text)) {
      const action = !readOnly && !mine
        ? `<button type="button" class="chat-location-request-action" data-location-request="${ctxEsc(m.id)}">Share once</button>`
        : "";
      const options = readOnly ? "" : `<button type="button" class="chat-location-options" data-location-options="${ctxEsc(m.id)}" aria-label="Location message options">${ic.menu}</button>`;
      const sender = api.user(m.author) || (mine ? api.me() : null);
      return `<div class="chat-location-message chat-location-request"><div class="chat-location-card chat-location-request-card">${locationAvatar(sender)}<span class="chat-location-copy"><b>${mine ? "Location requested" : "They asked for your location"}</b><small>${mine ? "Waiting for their choice" : "Only shared if you choose"}</small></span>${action}</div>${options}</div>`;
    }
    const location = parseSharedCoordinates(m.body);
    if (!location) return "Location · " + ctxEsc(m.body || "Shared place");
    const sender = api.user(m.author) || (mine ? api.me() : null);
    return `<div class="chat-location-message"><article class="chat-location-card"><button type="button" class="chat-location-map-link" data-open-chat-location="true" data-latitude="${location.latitude}" data-longitude="${location.longitude}" aria-label="View shared location in Oldtime"><div class="chat-location-map-canvas" data-chat-location-map data-latitude="${location.latitude}" data-longitude="${location.longitude}" role="img" aria-label="Map preview of shared location"><span>Loading map…</span></div><span class="chat-location-map-open">View map <span aria-hidden="true">↗</span></span></button><div class="chat-location-card-footer">${locationAvatar(sender)}<span class="chat-location-copy"><b>Shared location</b><small>One-time share in this chat</small></span></div><div class="chat-location-map-credit"><a href="https://openfreemap.org/" target="_blank" rel="noopener noreferrer">OpenFreeMap</a> · <a href="https://openmaptiles.org/" target="_blank" rel="noopener noreferrer">OpenMapTiles</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap</a></div></article>${readOnly ? "" : `<button type="button" class="chat-location-options" data-location-options="${ctxEsc(m.id)}" aria-label="Location message options">${ic.menu}</button>`}</div>`;
  }
  if (m.kind === "contact") return "Contact · " + ctxEsc(m.body || "");
  if (m.kind === "call") return renderChatCallCard(m, readOnly);
  if (m.kind === "poll") return poll(m, readOnly);
  const runCard = parseRunChatCard(text);
  if (runCard) return renderChatRunCard(runCard, m, readOnly, mine);
  if (isPlainEmojiMessage(m)) {
    const segs = typeof Intl?.Segmenter === "function"
      ? [...new Intl.Segmenter("en", { granularity: "grapheme" }).segment(text)].map(s => s.segment).filter(s => s.trim())
      : [...text].filter(s => s.trim());
    return `<span class="emoji">${segs.map(renderModernEmojiHtml).join("")}</span>`;
  }
  const formatTextChunk = chunk => {
    const linked = renderMentionText(chunk, { tag: "span" }).replace(/(https?:\/\/[^\s]+)/g, '<span class="sub">$1</span>');
    return linked.replace(/\*([^*]+)\*/g, "<b>$1</b>").replace(/_([^_]+)_/g, "<i>$1</i>").replace(/~([^~]+)~/g, "<s>$1</s>");
  };
  return renderRichTextWithStickers(text, formatTextChunk, { singleSize: "lg", inlineSize: "inline", blockClass: "ot-chat-sticker-block" });
}
function renderChatRunCard(card, m, readOnly = false, mine = false) {
  const sportMeta = PACE_SPORTS[card.sport] || PACE_SPORTS.run;
  const isSchedule = card.kind === "schedule";
  const badge = isSchedule ? "Scheduled Run" : "Live Map Invite";
  const metaBits = [sportMeta.label];
  if (isSchedule && card.scheduledAt) metaBits.push(formatScheduleWhen(card.scheduledAt));
  if (Number.isFinite(Number(card.targetMiles)) && Number(card.targetMiles) > 0) {
    metaBits.push(`${Number(card.targetMiles).toFixed(1)} mi`);
  }
  if (card.location) metaBits.push(card.location);
  const ctaLabel = isSchedule
    ? "Open in New Heights"
    : mine
      ? "Open Live Map"
      : "Join Live Map";
  const actionBtn = readOnly
    ? ""
    : `<button type="button" class="chat-nh-run-btn" data-nh-join-card="true" data-nh-kind="${ctxEsc(card.kind || "live")}" data-nh-sport="${ctxEsc(sportMeta.id)}" data-nh-run-id="${ctxEsc(card.runId || "")}" data-nh-author-id="${ctxEsc(m.author || "")}" data-nh-host-name="${ctxEsc(card.hostName || "")}">${ctxEsc(ctaLabel)}</button>`;
  return `<div class="chat-nh-run-card">
    <div class="chat-nh-run-top"><span>New Heights</span><span>${ctxEsc(badge)}</span></div>
    <div class="chat-nh-run-title">${ctxEsc(card.title || `${sportMeta.label} Together`)}</div>
    <div class="chat-nh-run-meta">${ctxEsc(metaBits.join(" · "))}</div>
    ${card.note ? `<div class="chat-nh-run-meta">${ctxEsc(card.note)}</div>` : ""}
    ${actionBtn}
  </div>`;
}
function mediaSource(message, attribute = "src") {
  const reference = String(message.media || "");
  if (!reference) return 'data-empty-media="true"';
  if (reference.startsWith("oldtime-media:")) {
    return `data-local-media="${ctxEsc(reference)}" data-local-media-owner="${ctxEsc(message.cloudMediaOwnerId || message.author || "")}"`;
  }
  return `${attribute}="${ctxEsc(reference)}"`;
}
function locationAvatar(user) {
  const name = String(user?.name || user?.displayName || user?.username || "").trim();
  const initial = name ? name.slice(0, 1).toUpperCase() : "•";
  const avatar = user?.avatar || user?.avatarUrl || user?.avatarReference || "";
  return `<span class="chat-location-avatar" aria-hidden="true"><span>${ctxEsc(initial)}</span>${avatar ? `<img ${mediaSource({ media: avatar, author: user?.id || "" })} alt="" />` : ""}</span>`;
}
function poll(m, readOnly = false) {
  const p = m.poll || { question: m.body, options: [], votes: {} };
  return `<b>${ctxEsc(p.question)}</b>` + (p.options || []).map((o, i) => readOnly
    ? `<div class="pollopt">${ctxEsc(o)} · ${(p.votes?.[i] || []).length}</div>`
    : `<button class="pollopt" data-vote="${m.id}:${i}">${ctxEsc(o)} · ${(p.votes?.[i] || []).length}</button>`).join("");
}
function beginMessageReply(ctx, cid, id) {
  const conversation = convo(cid);
  const message = conversation?.messages.find(item => item.id === id);
  const form = ctx.$("#send");
  if (!message || !form || conversation.legacyArchive) return;
  ui.reply = id;
  ctx.$(".conversation-screen .replybar")?.remove();
  const bar = document.createElement("div");
  bar.className = "replybar";
  bar.innerHTML = `Reply · ${ctxEsc(preview(message))}<button type="button" id="clearrep" aria-label="Cancel reply">${ic.close}</button>`;
  form.before(bar);
  bar.querySelector("#clearrep").onclick = event => {
    event.stopPropagation();
    ui.reply = null;
    bar.remove();
    ctx.$("#msg")?.focus({ preventScroll: true });
  };
  ctx.$("#msg")?.focus({ preventScroll: true });
}
function closeMessageQuickActions() {
  dismissMessageQuickActions();
  dismissMessageQuickActions = () => {};
}
const POP_ICONS = {
  reply: ic.reply,
  saveReply: ic.saveReply,
  edit: ic.edit,
  trash: ic.trash,
  unsend: ic.unsend,
  moreDots: ic.moreHorizontal,
  chevronRight: ic.chevronRight,
  chevronDown: ic.down,
  forward: ic.forward,
  copy: ic.copy,
  translate: ic.translate,
  pin: ic.pin,
  sticker: ic.sticker,
  plus: ic.plus,
};

function openMessageQuickActions(ctx, cid, id) {
  const c = convo(cid);
  const m = c?.messages.find(item => item.id === id);
  const bubble = [...ctx.app.querySelectorAll("[data-msg]")].find(element => element.dataset.msg === id);
  const rowEl = bubble?.closest(".message-row");
  if (!m || !bubble || !rowEl || c?.legacyArchive) return;
  closeMessageQuickActions();

  const me = api.me();
  const mine = m.author === me.id;
  const saved = messageIsSaved(m, me.id);
  const pinned = (c.pinnedIds || []).includes(id);
  const canSave = !m.viewOnce && !m.expired;
  const canEdit = mine && m.kind === "text";
  const canUnsend = mine;
  const canReport = !mine && m.cloudSynced && api.authMode() === "cloud";
  const timeText = new Date(m.created || Date.now()).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  const previewText = preview(m) || "Message";
  let showMoreSubmenu = false;

  const overlay = document.createElement("div");
  overlay.className = `chat-msg-focus-overlay${mine ? " is-mine" : " is-theirs"}`;
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", "Message options");

  const renderOverlay = () => {
    const primaryRows = `
      <button type="button" class="chat-msg-pop-row" data-chat-quick-reply><span class="chat-msg-pop-ic">${POP_ICONS.reply}</span><span>Reply</span></button>
      ${canSave ? `<button type="button" class="chat-msg-pop-row" data-pop-action="save"><span class="chat-msg-pop-ic">${POP_ICONS.saveReply}</span><span>${saved ? "Unsave reply" : "Save reply"}</span></button>` : ""}
      ${canEdit ? `<button type="button" class="chat-msg-pop-row" data-pop-action="edit"><span class="chat-msg-pop-ic">${POP_ICONS.edit}</span><span>Edit</span></button>` : ""}
      <button type="button" class="chat-msg-pop-row" data-pop-action="delete"><span class="chat-msg-pop-ic">${POP_ICONS.trash}</span><span>Delete for you</span></button>
      ${canUnsend ? `<button type="button" class="chat-msg-pop-row is-danger" data-pop-action="unsend"><span class="chat-msg-pop-ic">${POP_ICONS.unsend}</span><span>Unsend</span></button>` : ""}
      <button type="button" class="chat-msg-pop-row chat-msg-pop-more" data-chat-quick-more><span class="chat-msg-pop-ic">${POP_ICONS.moreDots}</span><span>More</span><span class="chat-msg-pop-chev">${POP_ICONS.chevronRight}</span></button>
    `;

    const moreRows = `
      <div class="chat-msg-submenu-card">
        <button type="button" class="chat-msg-submenu-head" data-pop-back><span>More</span><span class="chat-msg-pop-chev">${POP_ICONS.chevronDown}</span></button>
        <button type="button" class="chat-msg-pop-row" data-pop-action="forward"><span class="chat-msg-pop-ic">${POP_ICONS.forward}</span><span>Forward</span></button>
        <button type="button" class="chat-msg-pop-row" data-pop-action="copy"><span class="chat-msg-pop-ic">${POP_ICONS.copy}</span><span>Copy</span></button>
        <button type="button" class="chat-msg-pop-row" data-pop-action="translate"><span class="chat-msg-pop-ic">${POP_ICONS.translate}</span><span>Translate</span></button>
        <button type="button" class="chat-msg-pop-row" data-pop-action="pin"><span class="chat-msg-pop-ic">${POP_ICONS.pin}</span><span>${pinned ? "Unpin" : "Pin"}</span></button>
        <button type="button" class="chat-msg-pop-row" data-pop-action="sticker"><span class="chat-msg-pop-ic">${POP_ICONS.sticker}</span><span>Add sticker</span></button>
        ${canReport ? `<button type="button" class="chat-msg-pop-row is-danger" data-pop-action="report"><span class="chat-msg-pop-ic">${ic.flag || POP_ICONS.unsend}</span><span>Report</span></button>` : ""}
      </div>
    `;

    overlay.innerHTML = `<div class="chat-msg-focus-stack">
      <div class="chat-message-quick-actions chat-msg-reaction-pill" role="toolbar" aria-label="Quick reactions">
        ${REACTS.map(emoji => `<button type="button" data-chat-quick-reaction="${ctxEsc(emoji)}" aria-label="React with ${ctxEsc(emoji)}">${renderModernEmojiHtml(emoji)}</button>`).join("")}
        <button type="button" class="chat-msg-react-plus" data-pop-action="sticker" aria-label="More reactions">${POP_ICONS.plus}</button>
      </div>
      <div class="chat-msg-spotlight-bubble ${mine ? "is-mine" : "is-theirs"}">${ctxEsc(previewText)}</div>
      <div class="chat-msg-menu-card${showMoreSubmenu ? " is-submenu" : ""}">
        <div class="chat-msg-menu-time">${ctxEsc(timeText)}${m.edited ? " · Edited" : ""}</div>
        ${showMoreSubmenu ? moreRows : primaryRows}
      </div>
    </div>`;

    overlay.querySelectorAll("[data-chat-quick-reaction]").forEach(button => {
      button.onclick = event => {
        event.stopPropagation();
        const emoji = button.dataset.chatQuickReaction;
        closeMessageQuickActions();
        react(cid, id, emoji, ctx);
        ctx.render();
      };
    });
    overlay.querySelector("[data-chat-quick-reply]")?.addEventListener("click", event => {
      event.stopPropagation();
      closeMessageQuickActions();
      beginMessageReply(ctx, cid, id);
    });
    overlay.querySelector("[data-chat-quick-more]")?.addEventListener("click", event => {
      event.stopPropagation();
      showMoreSubmenu = true;
      renderOverlay();
    });
    overlay.querySelector("[data-pop-back]")?.addEventListener("click", event => {
      event.stopPropagation();
      showMoreSubmenu = false;
      renderOverlay();
    });
    overlay.querySelectorAll("[data-pop-action]").forEach(button => {
      button.onclick = event => {
        event.stopPropagation();
        const action = button.dataset.popAction;
        closeMessageQuickActions();
        if (action === "save") {
          try { mutate(db => toggleMessageSaved(db, cid, id, me.id)); void syncCloudChatState(cid, ctx); ctx.toast(saved ? "Removed from Saved" : "Reply saved"); ctx.render(); }
          catch (error) { ctx.toast(error.message); }
          return;
        }
        if (action === "edit") {
          const next = prompt("Edit message", m.body)?.trim();
          if (!next) return;
          if (api.authMode() === "cloud" && m.cloudSynced) {
            void api.editCloudChatMessage(cid, id, next).then(() => {
              mutate(db => { const msg = db.convos.find(x => x.id === cid).messages.find(x => x.id === id); msg.editHistory.push(msg.body); msg.body = next; msg.edited = true; });
              ctx.render();
            }).catch(error => ctx.toast(error.message || "Message could not be edited."));
            return;
          }
          mutate(db => { const msg = db.convos.find(x => x.id === cid).messages.find(x => x.id === id); msg.editHistory.push(msg.body); msg.body = next; msg.edited = true; });
          ctx.render();
          return;
        }
        if (action === "delete") {
          mutate(db => { const msg = db.convos.find(x => x.id === cid).messages.find(x => x.id === id); msg.hiddenFor = [...new Set([...(msg.hiddenFor || []), me.id])]; });
          void syncCloudChatState(cid, ctx);
          ctx.toast("Deleted for you");
          ctx.render();
          return;
        }
        if (action === "unsend") {
          if (m.cloudSynced && api.authMode() === "cloud") {
            menu(ctx, ["Unsend for everyone", "Cancel"], choice => {
              if (choice !== "Unsend for everyone") return;
              void api.deleteCloudChatMessage(cid, id).then(() => {
                mutate(db => {
                  const cv = db.convos.find(x => x.id === cid);
                  if (cv) cv.messages = cv.messages.filter(x => x.id !== id);
                });
                void syncCloudChatState(cid, ctx);
                ctx.toast("Message unsent"); ctx.render();
              }).catch(error => ctx.toast(error.message || "Message could not be unsent."));
            }, "This removes your message from the conversation for everyone.");
          } else {
            mutate(db => {
              const cv = db.convos.find(x => x.id === cid);
              if (cv) cv.messages = cv.messages.filter(x => x.id !== id);
            });
            ctx.toast("Message unsent");
            ctx.render();
          }
          return;
        }
        if (action === "forward") return forward(ctx, cid, id);
        if (action === "copy") {
          navigator.clipboard?.writeText(m.body || preview(m)).then(() => ctx.toast("Copied")).catch(() => ctx.toast("Couldn't copy"));
          if (!navigator.clipboard) ctx.toast("Clipboard unavailable");
          return;
        }
        if (action === "translate") {
          const text = String(m.body || preview(m)).trim();
          if (!text) return ctx.toast("Nothing to translate");
          navigator.clipboard?.writeText(text).catch(() => {});
          ctx.toast(`Original (${navigator.language || "en"}): "${text.slice(0, 72)}"`);
          return;
        }
        if (action === "pin") {
          mutate(db => { const cv = db.convos.find(x => x.id === cid); cv.pinnedIds = cv.pinnedIds.includes(id) ? cv.pinnedIds.filter(x => x !== id) : [id, ...cv.pinnedIds].slice(0, 3); });
          void syncCloudChatState(cid, ctx);
          ctx.toast(pinned ? "Message unpinned" : "Message pinned");
          ctx.render();
          return;
        }
        if (action === "sticker") {
          const proxyInput = document.createElement("input");
          openEmojiPicker(proxyInput, () => {
            const chosen = proxyInput.value.trim();
            if (chosen) {
              closeEmojiPicker();
              react(cid, id, chosen, ctx);
              ctx.render();
            }
          }, {
            chat: true,
            defaultTab: "stickers",
            onSticker: stk => {
              const token = formatStickerToken(stk);
              if (token) {
                react(cid, id, token, ctx);
                ctx.render();
              }
            },
          });
          return;
        }
        if (action === "report") {
          menu(ctx, ["Spam", "Harassment", "Threats or violence", "Other"], category => {
            const reason = prompt("Describe what happened. Include at least 10 characters.")?.trim();
            if (!reason) return;
            if (reason.length < 10) return ctx.toast("Please add at least 10 characters.");
            void api.submitCloudReport({ kind: "message", messageId: id, category, reason: reason.slice(0,1000) })
              .then(() => ctx.toast("Report received."))
              .catch(error => ctx.toast(error.message || "The report could not be sent. Try again."));
          });
        }
      };
    });
  };

  renderOverlay();
  document.body.append(overlay);

  const onBackdropClick = event => {
    if (event.target === overlay) closeMessageQuickActions();
  };
  const escape = event => {
    if (event.key === "Escape") { event.preventDefault(); closeMessageQuickActions(); bubble.focus?.({ preventScroll: true }); }
  };
  const finish = () => {
    overlay.removeEventListener("click", onBackdropClick);
    document.removeEventListener("keydown", escape);
    overlay.remove();
    if (dismissMessageQuickActions === finish) dismissMessageQuickActions = () => {};
  };
  dismissMessageQuickActions = finish;
  overlay.addEventListener("click", onBackdropClick);
  document.addEventListener("keydown", escape);
}
function onMessage(ctx, cid, id) {
  const c = convo(cid);
  const m = c?.messages.find(x => x.id === id);
  if (!m) return;
  if (m.viewOnce && !m.viewed && m.author !== api.me().id && m.media) {
    const media = m.media;
    mutate(db => { const msg = db.convos.find(x => x.id === cid).messages.find(x => x.id === id); msg.viewed = true; msg.expired = true; delete msg.media; });
    const sheet = ctx.$("#sheet");
    sheet.classList.add("on");
    sheet.innerHTML = `<div class="panel"><b>View once</b><img class="message-media" src="${ctxEsc(media)}" alt="View once photo" /><button class="btn" id="close-once">Close</button></div>`;
    ctx.$("#close-once").onclick = () => ctx.render();
    sheet.onclick = e => { if (e.target === sheet) ctx.render(); };
    return;
  }
  openMessageQuickActions(ctx, cid, id);
}
function onMessageMore(ctx, cid, id) {
  const c = convo(cid);
  const m = c.messages.find(x => x.id === id);
  if (!m) return;
  if (m.viewOnce && !m.viewed && m.author !== api.me().id && m.media) {
    const media = m.media;
    mutate(db => { const msg = db.convos.find(x => x.id === cid).messages.find(x => x.id === id); msg.viewed = true; msg.expired = true; delete msg.media; });
    const sheet = ctx.$("#sheet");
    sheet.classList.add("on");
    sheet.innerHTML = `<div class="panel"><b>View once</b><img class="message-media" src="${ctxEsc(media)}" alt="View once photo" /><button class="btn" id="close-once">Close</button></div>`;
    ctx.$("#close-once").onclick = () => ctx.render();
    sheet.onclick = e => { if (e.target === sheet) ctx.render(); };
    return;
  }
  const mine = m.author === api.me().id;
  const actions = ["Forward", "Copy", "Keep", ...(m.viewOnce || m.expired ? [] : [messageIsSaved(m, api.me().id) ? "Unsave" : "Save"]), "Pin", "Delete"];
  if (mine && m.kind === "text") actions.splice(5, 0, "Edit");
  if (mine && m.cloudSynced) actions.push("Unsend");
  if (!mine && m.cloudSynced && api.authMode() === "cloud") actions.push("Report message");
  const messageDetails = [messageDateTime(m.created), m.edited ? "Edited" : ""].filter(Boolean).join(" · ");
  menu(ctx, actions, (label) => {
    if (label === "Report message") {
      menu(ctx, ["Spam", "Harassment", "Threats or violence", "Other"], category => {
        const reason = prompt("Describe what happened. Include at least 10 characters.")?.trim();
        if (!reason) return;
        if (reason.length < 10) return ctx.toast("Please add at least 10 characters.");
        void api.submitCloudReport({ kind: "message", messageId: id, category, reason: reason.slice(0,1000) })
          .then(() => ctx.toast("Report received. Review status is not available yet."))
          .catch(error => ctx.toast(error.message || "The report could not be sent. Try again."));
      });
      return;
    }
    if (label === "Forward") return forward(ctx, cid, id);
    if (label === "Copy") { navigator.clipboard?.writeText(m.body || preview(m)).then(() => ctx.toast("Copied")).catch(() => ctx.toast("Couldn't copy")); if (!navigator.clipboard) ctx.toast("Clipboard unavailable"); }
      if (label === "Keep") mutate(db => { const msg = db.convos.find(x => x.id === cid).messages.find(x => x.id === id); msg.kept = true; delete msg.expiresAt; db.kept = db.kept || []; db.kept.push({ id, chat: cid, body: (msg.body || "").slice(0, 280), kind: msg.kind, at: Date.now() }); });
    if (label === "Save" || label === "Unsave") {
        try { mutate(db => toggleMessageSaved(db, cid, id, api.me().id)); void syncCloudChatState(cid, ctx); ctx.toast(label === "Save" ? "Message saved" : "Removed from Saved"); }
      catch (error) { return ctx.toast(error.message); }
    }
      if (label === "Pin") mutate(db => { const cv = db.convos.find(x => x.id === cid); cv.pinnedIds = cv.pinnedIds.includes(id) ? cv.pinnedIds.filter(x => x !== id) : [id, ...cv.pinnedIds].slice(0, 3); });
      if (label === "Edit") {
        const next = prompt("Edit message", m.body)?.trim();
        if (next) {
          if (api.authMode() === "cloud" && m.cloudSynced) {
            void api.editCloudChatMessage(cid, id, next).then(() => {
              mutate(db => { const msg = db.convos.find(x => x.id === cid).messages.find(x => x.id === id); msg.editHistory.push(msg.body); msg.body = next; msg.edited = true; });
              ctx.render();
            }).catch(error => ctx.toast(error.message || "Message could not be edited."));
            return;
          }
          mutate(db => { const msg = db.convos.find(x => x.id === cid).messages.find(x => x.id === id); msg.editHistory.push(msg.body); msg.body = next; msg.edited = true; });
        }
      }
    if (label === "Delete") mutate(db => { const msg = db.convos.find(x => x.id === cid).messages.find(x => x.id === id); msg.hiddenFor = [...new Set([...(msg.hiddenFor || []), api.me().id])]; });
      if (label === "Unsend" && mine && m.cloudSynced) {
        menu(ctx, ["Unsend for everyone", "Cancel"], choice => {
          if (choice !== "Unsend for everyone") return;
          void api.deleteCloudChatMessage(cid, id).then(() => {
            mutate(db => {
              const cv = db.convos.find(x => x.id === cid);
              if (cv) cv.messages = cv.messages.filter(x => x.id !== id);
            });
            void syncCloudChatState(cid, ctx);
            ctx.toast("Message unsent"); ctx.render();
          }).catch(error => ctx.toast(error.message || "Message could not be unsent. It has not been removed."));
        }, "This removes your message from the conversation for everyone.");
        return;
      }
      if (["Keep", "Pin", "Delete"].includes(label)) void syncCloudChatState(cid, ctx);
    ctx.render();
  }, messageDetails);
}
function react(cid, id, emoji, ctx) {
  mutate(db => {
    const m = db.convos.find(x => x.id === cid).messages.find(x => x.id === id);
    m.reactions[emoji] = m.reactions[emoji] || [];
    const i = m.reactions[emoji].indexOf(api.me().id);
    if (i >= 0) m.reactions[emoji].splice(i, 1); else m.reactions[emoji].push(api.me().id);
  });
  void syncCloudChatState(cid, ctx);
}
function vote(cid, id, i, ctx) {
  mutate(db => {
    const m = db.convos.find(x => x.id === cid).messages.find(x => x.id === id);
    m.poll.votes = m.poll.votes || {};
    Object.keys(m.poll.votes).forEach(k => { m.poll.votes[k] = m.poll.votes[k].filter(u => u !== api.me().id); });
    m.poll.votes[i] = m.poll.votes[i] || [];
    m.poll.votes[i].push(api.me().id);
  });
  void syncCloudChatState(cid, ctx);
}
function forward(ctx, cid, id) {
  const src = convo(cid).messages.find(m => m.id === id);
  if (src.viewOnce || src.expired) return ctx.toast("View-once media cannot be forwarded");
  const targets = api.db().convos.filter(c => c.members.includes(api.me().id) && c.id !== cid && !c.members.some(uid => api.blocked(api.me().id, uid)));
  if (!targets.length) return ctx.toast("Start another chat to forward a message");
  menu(ctx, targets.map((c, i) => `${i + 1}. ${nameOf(c, api.me())}`), (name) => {
    const to = targets[Number(name.split(".")[0]) - 1];
    const src = convo(cid).messages.find(m => m.id === id);
    const copy = structuredClone(src);
    ["id", "replyTo", "expiresAt", "starred", "viewed", "expired", "hiddenFor"].forEach(key => delete copy[key]);
    pushMsg(to.id, { ...copy, forwarded: true, author: api.me().id, reactions: {}, editHistory: [], status: "sending" });
    ctx.toast("Forwarded");
  });
}
function closeChatSheet(sheet) {
  sheet.classList.remove("on");
  sheet.innerHTML = "";
  sheet.onclick = null;
}
function openAttachmentSheet(ctx, onPick) {
  const sheet = ctx.$("#sheet");
  const choices = [
    ["Media", "image", "Photos and videos"],
    ["Document", "document", "PDFs and other files"],
    ["Contact", "user", "Send a contact"],
    ["View once", "eye", "A photo that opens once"],
  ];
  sheet.classList.add("on");
  sheet.innerHTML = `<section class="panel chat-attachment-panel" role="dialog" aria-modal="true" aria-labelledby="chat-attachment-title"><div class="grab"></div><header class="chat-attachment-head"><div><h2 id="chat-attachment-title">Add to message</h2><p>Choose what you want to share</p></div><button type="button" class="chat-attachment-close" aria-label="Close">${ic.close}</button></header><div class="chat-attachment-grid">${choices.map(([label, glyph, description]) => `<button type="button" class="chat-attachment-choice" data-attachment-choice="${ctxEsc(label)}"><span class="chat-attachment-icon">${ic[glyph]}</span><span><b>${ctxEsc(label === "Media" ? "Photos & videos" : label)}</b><small>${ctxEsc(description)}</small></span></button>`).join("")}</div></section>`;
  sheet.querySelector(".chat-attachment-close").onclick = () => closeChatSheet(sheet);
  sheet.querySelectorAll("[data-attachment-choice]").forEach(button => button.onclick = () => {
    const label = button.dataset.attachmentChoice;
    closeChatSheet(sheet);
    onPick(label);
  });
  sheet.onclick = event => { if (event.target === sheet) closeChatSheet(sheet); };
}
function openLocationShareSheet(ctx, id) {
  const sheet = ctx.$("#sheet");
  let encodedCoordinates = "";
  let closed = false;
  const close = () => {
    closed = true;
    closeChatSheet(sheet);
  };
  const render = (stage = "ready", detail = "") => {
    if (closed) return;
    const status = stage === "loading"
      ? "Getting your location…"
      : stage === "error"
        ? detail
        : encodedCoordinates && detail
          ? detail
          : "Your location is only sent after you confirm. Oldtime won’t track you.";
    sheet.classList.add("on");
    const currentLocation = parseSharedCoordinates(encodedCoordinates);
    sheet.innerHTML = `<section class="panel chat-location-share-panel" role="dialog" aria-modal="true" aria-labelledby="chat-location-title"><div class="grab"></div><header class="chat-attachment-head"><div><h2 id="chat-location-title">Share location</h2><p>One-time sharing in this conversation</p></div><button type="button" class="chat-attachment-close" aria-label="Close">${ic.close}</button></header><div class="chat-location-share-preview"><div class="chat-location-share-copy"><span class="chat-location-icon">${ic.location}</span><div><b>${encodedCoordinates ? "Current location ready" : "Your current location"}</b><p role="status" aria-live="polite">${ctxEsc(status)}</p></div></div>${currentLocation ? `<div class="chat-location-map-canvas chat-location-share-map" data-chat-location-map data-latitude="${currentLocation.latitude}" data-longitude="${currentLocation.longitude}" role="img" aria-label="Map preview of the location you are about to share"><span>Loading map…</span></div><div class="chat-location-map-credit"><a href="https://openfreemap.org/" target="_blank" rel="noopener noreferrer">OpenFreeMap</a> · <a href="https://openmaptiles.org/" target="_blank" rel="noopener noreferrer">OpenMapTiles</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap</a></div>` : ""}</div><div class="chat-location-share-actions"><button type="button" class="chat-location-cancel">Cancel</button>${encodedCoordinates ? `<button type="button" class="chat-location-confirm">Share location</button>` : `<button type="button" class="chat-location-get"${stage === "loading" ? " disabled" : ""}>${stage === "loading" ? "Getting location…" : stage === "error" ? "Try again" : "Get my location"}</button>`}</div></section>`;
    mountChatLocationMaps(sheet);
    sheet.querySelector(".chat-attachment-close").onclick = close;
    sheet.querySelector(".chat-location-cancel").onclick = close;
    sheet.onclick = event => { if (event.target === sheet) close(); };
    const getButton = sheet.querySelector(".chat-location-get");
    if (getButton) getButton.onclick = () => {
      if (!navigator.geolocation) return render("error", "Location access isn’t available in this browser.");
      render("loading");
      try {
        navigator.geolocation.getCurrentPosition(position => {
          if (closed) return;
          try {
            encodedCoordinates = encodeSharedCoordinates(position.coords.latitude, position.coords.longitude);
            const accuracy = Number(position.coords.accuracy);
            const accuracyLabel = Number.isFinite(accuracy) && accuracy > 0
              ? `Location ready · approximately ±${Math.max(10, Math.round(accuracy / 10) * 10)} m accuracy. Review, then choose Share.`
              : "Location ready. Review, then choose Share.";
            render("ready", accuracyLabel);
          } catch {
            render("error", "The device returned an invalid location. Try again.");
          }
        }, error => {
          if (closed) return;
          const detail = error?.code === 1
            ? "Location permission was denied. Allow access in your browser settings and try again."
            : error?.code === 3
              ? "Location took too long to load. Try again."
              : "Your location couldn’t be determined. Check location services and try again.";
          render("error", detail);
        }, { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 });
      } catch {
        render("error", "Location access couldn’t be started. Check your browser settings and try again.");
      }
    };
    const shareButton = sheet.querySelector(".chat-location-confirm");
    if (shareButton) shareButton.onclick = () => {
      if (!parseSharedCoordinates(encodedCoordinates)) return render("error", "The location preview expired. Get your location again.");
      try {
        pushMsg(id, { kind: "location", body: encodedCoordinates });
        close();
        ctx.render();
      } catch (error) {
        ctx.toast(error.message || "Location could not be shared.");
      }
    };
  };
  render();
}
function openSharedLocationMap(ctx, latitude, longitude) {
  const point = parseSharedCoordinates(`${latitude},${longitude}`);
  if (!point) return ctx.toast("This shared location is unavailable.");
  const sheet = ctx.$("#sheet");
  const close = () => closeChatSheet(sheet);
  sheet.classList.add("on");
  sheet.innerHTML = `<section class="panel chat-location-map-panel" role="dialog" aria-modal="true" aria-labelledby="chat-location-map-title">
    <header class="chat-attachment-head"><div><h2 id="chat-location-map-title">Shared location</h2><p>Map shown inside Oldtime</p></div><button type="button" class="chat-attachment-close chat-location-map-close" aria-label="Close map">${ic.close}</button></header>
    <div class="chat-location-map-canvas chat-location-full-map" data-chat-location-map data-chat-location-map-interactive data-latitude="${point.latitude}" data-longitude="${point.longitude}" role="application" aria-label="Interactive map of shared location"><span>Loading map…</span></div>
    <div class="chat-location-map-credit"><a href="https://openfreemap.org/" target="_blank" rel="noopener noreferrer">OpenFreeMap</a> · <a href="https://openmaptiles.org/" target="_blank" rel="noopener noreferrer">OpenMapTiles</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap</a></div>
  </section>`;
  mountChatLocationMaps(sheet);
  sheet.querySelector(".chat-location-map-close").onclick = close;
  sheet.onclick = event => { if (event.target === sheet) close(); };
}
function attach(ctx, id) {
  openAttachmentSheet(ctx, label => {
    const me = api.me();
    if (["Media", "Document", "View once"].includes(label)) {
      const input = document.createElement("input");
      input.type = "file";
      input.hidden = true;
      input.accept = label === "Media" ? "image/*,video/*" : label === "Document" ? ".pdf,.txt,.csv,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.zip,.rtf" : "image/*";
      ctx.app.appendChild(input);
      input.oncancel = () => input.remove();
      input.onchange = async () => {
        try {
          const file = input.files[0];
          if (!file) return;
          if (label === "Media" && !file.type.startsWith("video/") && !file.type.startsWith("image/")) return ctx.toast("Choose a photo or video");
          if (label === "Media" && file.type === "image/gif") return ctx.toast("GIF messages are no longer available. Choose a photo or video.");
          if (label === "View once" && !file.type.startsWith("image/")) return ctx.toast("Choose an image");
          const { putLocalMedia } = await import("./local-media.js");
          let lastProgress = -10;
          let uploadedSize = file.size;
          const media = await putLocalMedia(file, undefined, (fraction, phase, details) => {
            if (Number.isSafeInteger(details?.size)) uploadedSize = details.size;
            const percent = Math.round(fraction * 100);
            if (percent === 100 || percent - lastProgress >= 10) {
              lastProgress = percent;
              ctx.toast(`${phase === "compressing" ? "Optimizing video" : "Uploading attachment"} · ${percent}%`);
            }
          }, { scope: "message" });
          const kind = label === "Document" ? "file" : file.type.startsWith("video/") ? "video" : "photo";
          pushMsg(id, { kind, media, body: file.name, fileName: file.name, fileSize: `${Math.ceil(uploadedSize / 1024)} KB`, viewOnce: label === "View once" });
          ctx.render();
        } catch (e) { ctx.toast(e.message || "Couldn't attach file"); }
        finally { input.remove(); }
      };
      input.click();
      return;
    }
    if (label === "Contact") {
      const users = api.db().users.filter(u => !api.blocked(me.id, u.id));
      return menu(ctx, users.map(u => `${u.name} (@${u.username})`), name => {
        const user = users.find(u => `${u.name} (@${u.username})` === name);
        pushMsg(id, { kind: "contact", body: `${user.name} @${user.username}` }); ctx.render();
      });
    }
  });
}
function requestLocation(ctx, id) {
  try {
    pushMsg(id, { kind: "location", body: LOCATION_REQUEST_BODY });
    ctx.render();
  } catch (error) {
    ctx.toast(error.message || "Location request could not be sent.");
  }
}
function shareLocationFromDetails(ctx, id) {
  ui.screen = "thread";
  ctx.render();
  openLocationShareSheet(ctx, id);
}
function leaveGroupChat(ctx, id) {
  const me = api.me();
  const c = convo(id);
  if (!c || !c.group || !me) return;
  menu(ctx, ["Leave group", "Cancel"], choice => {
    if (choice !== "Leave group") return;
    mutate(db => {
      const chat = db.convos.find(x => x.id === id);
      if (!chat) return;
      chat.members = chat.members.filter(uid => uid !== me.id);
      if (chat.group?.admins) {
        chat.group.admins = chat.group.admins.filter(uid => uid !== me.id);
        if (!chat.group.admins.length && chat.members.length) chat.group.admins = [chat.members[0]];
      }
      chat.messages.push({
        id: "m" + crypto.randomUUID(),
        kind: "system",
        body: `${me.name || me.username || "Member"} left the group`,
        created: Date.now(),
        author: me.id,
        status: "sent",
        reactions: {},
        editHistory: [],
      });
    });
    ui.screen = "list";
    ctx.setChat(null);
    ctx.toast("You left the group");
    ctx.render();
  }, `You’ll stop receiving messages from "${nameOf(c, me)}".`);
}
function info(ctx, id) {
  const c = convo(id);
  const me = api.me();
  if (!c.group) return contactInfo(ctx, id, c, me);
  const members = c.members.map(uid => api.user(uid)).filter(Boolean);
  const admins = Array.isArray(c.group.admins) ? c.group.admins : [];
  const isAdmin = admins.includes(me.id);
  const description = String(c.group.description || "").trim();
  ctx.shell(`<section class="screen on light chat-details-screen" data-chat-view="details"><div class="scroll details-scroll">
    <div class="details-topbar"><button id="back" class="detail-back" aria-label="Back to conversation">${ic.back}</button><span>Group details</span><button id="details-more" class="details-more" type="button" aria-label="More chat actions">${ic.more}</button></div>
    <header class="details-hero">
      <div class="group-avatar-stack">${members.slice(0, 3).map((u, i) => `<img class="stack-${i}" ${mediaSource({ media: u.avatar || u.avatarUrl || "", author: u.id })} alt="" />`).join("")}</div>
      <h1>${ctxEsc(nameOf(c, me))}</h1>
      <p>${members.length} ${members.length === 1 ? "member" : "members"} · Group chat</p>
      ${description ? `<p class="chat-group-details-bio">${ctxEsc(description)}</p>` : ""}
      <div class="details-shortcuts contact-shortcuts">
        <button type="button" class="shortcut contact-shortcut" id="group-add-shortcut"><span class="contact-shortcut-icon">${ic.officialFriendsGroup}</span><span>Add people</span></button>
        <button type="button" class="shortcut contact-shortcut" id="group-search-shortcut"><span class="contact-shortcut-icon">${ic.search}</span><span>Search</span></button>
        <button type="button" class="shortcut contact-shortcut" id="group-mute-shortcut"><span class="contact-shortcut-icon">${ic.mute}</span><span>${c.mutedUntil > Date.now() ? "Unmute" : "Mute"}</span></button>
      </div>
    </header>
    <section class="details-section">
      <div class="section-heading"><b>Members (${members.length})</b><button type="button" id="group-members-add" class="section-link">Add ${ic.plus}</button></div>
      <div class="chat-group-members-list">
        ${members.map(member => {
          const memberIsMe = member.id === me.id;
          const memberIsAdmin = admins.includes(member.id);
          const initial = String(member.name || member.username || "M").trim().slice(0, 1).toUpperCase();
          return `<div class="chat-group-member-row">
            <button type="button" class="chat-group-member-main" data-group-member-profile="${ctxEsc(member.id)}">
              <span class="chat-group-member-avatar">
                <span class="chat-avatar-initial" aria-hidden="true">${ctxEsc(initial)}</span>
                ${member.avatar || member.avatarUrl ? `<img ${mediaSource({ media: member.avatar || member.avatarUrl, author: member.id })} alt="" loading="lazy" />` : ""}
              </span>
              <span class="chat-group-member-copy">
                <b>${ctxEsc(memberIsMe ? "You" : (member.name || member.username || "Member"))}${memberIsAdmin ? `<span class="chat-group-admin-tag">Admin</span>` : ""}</b>
                <small>@${ctxEsc(member.username || "member")}</small>
              </span>
            </button>
            ${isAdmin && !memberIsMe ? `<button type="button" class="chat-group-member-more" data-group-member-manage="${ctxEsc(member.id)}" aria-label="Manage ${ctxEsc(member.name || member.username)}">${ic.more}</button>` : ""}
          </div>`;
        }).join("")}
      </div>
    </section>
    <section class="details-section">
      <div class="section-heading"><b>Shared media</b><button id="media" class="section-link">See all ${ic.arrowRight}</button></div>
      ${sharedPreview(c)}
    </section>
    <section class="details-section details-options">
      <h2>Conversation</h2>
      <button type="button" class="detail-row" id="group-mute"><span class="row-icon">${ic.mute}</span><span><b>Mute notifications</b><small>${c.mutedUntil > Date.now() ? "Muted" : "Off"}</small></span>${ic.chevronRight}</button>
      <button class="detail-row" id="dis"><span class="row-icon">${ic.disappear}</span><span><b>Disappearing messages</b><small>${ctxEsc(c.disappear)}</small></span>${ic.chevronRight}</button>
      <button type="button" class="detail-row" id="group-invite-link"><span class="row-icon">${ic.link}</span><span><b>Copy group invite link</b><small>Share to invite friends</small></span>${ic.chevronRight}</button>
      <button type="button" class="detail-row" id="location-share"><span class="row-icon">${ic.location}</span><span><b>Share location</b><small>Share once after you review</small></span>${ic.chevronRight}</button>
      <button type="button" class="detail-row" id="location-request"><span class="row-icon">${ic.locationRequest}</span><span><b>Request location</b><small>Ask someone in this chat to share once</small></span>${ic.chevronRight}</button>
      <button class="detail-row" id="hide"><span class="row-icon">${ic.chatHide}</span><span><b>Hide chat</b><small>Move this conversation to hidden chats</small></span>${ic.chevronRight}</button>
      <button class="detail-row" id="group"><span class="row-icon">${ic.officialFriendsGroup}</span><span><b>Group settings</b><small>Name, description, and permissions</small></span>${ic.chevronRight}</button>
    </section>
    <section class="details-section safety-section">
      <h2>Safety</h2>
      <button type="button" class="detail-row danger-row" id="group-leave"><span class="row-icon">${ic.logout}</span><span><b>Leave group</b><small>Remove yourself from this group chat</small></span>${ic.chevronRight}</button>
      <button class="detail-row danger-row" id="report"><span class="row-icon">${ic.flag}</span><span><b>Report group</b><small>Tell us about a concern</small></span>${ic.chevronRight}</button>
    </section>
  </div></section>`, "light", { hideNav: true });
  void import("./local-media.js").then(({ hydrateLocalMedia }) => hydrateLocalMedia(ctx.app)).catch(() => {});
  ctx.$("#back").onclick = () => { ui.screen = "thread"; ctx.render(); };
  ctx.$("#details-more").onclick = () => groupOptions(ctx, id);
  ctx.$("#group-add-shortcut").onclick = () => pick(ctx, true, { existingId: id });
  ctx.$("#group-members-add").onclick = () => pick(ctx, true, { existingId: id });
  ctx.$("#group-search-shortcut").onclick = () => { ui.screen = "search"; ctx.render(); };
  ctx.$("#group-mute-shortcut").onclick = () => mute(ctx, id);
  ctx.$("#media").onclick = () => { ui.screen = "media"; ctx.render(); };
  ctx.$("#group-mute").onclick = () => mute(ctx, id);
  ctx.$("#dis").onclick = () => disappear(ctx, id);
  ctx.$("#group-invite-link").onclick = () => {
    const code = c.group.invite || `join-${c.id.slice(0, 8)}`;
    const link = `${location.origin}/?group=${encodeURIComponent(code)}`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(link).then(() => ctx.toast("Group invite link copied")).catch(() => ctx.toast(`Invite code: ${code}`));
    } else {
      ctx.toast(`Invite code: ${code}`);
    }
  };
  ctx.$("#location-share").onclick = () => shareLocationFromDetails(ctx, id);
  ctx.$("#location-request").onclick = () => { ui.screen = "thread"; requestLocation(ctx, id); };
  ctx.$("#hide").onclick = () => {
    mutate(db => { const chat = db.convos.find(x => x.id === id); chat.locked = true; });
    void syncCloudChatState(id, ctx);
    ui.screen = "list";
    ctx.setChat(null);
    ctx.toast("Chat hidden");
  };
  ctx.$("#group").onclick = () => { ui.screen = "group"; ctx.render(); };
  ctx.$("#group-leave").onclick = () => leaveGroupChat(ctx, id);
  ctx.$("#report").onclick = () => { mutate(db => db.reports.push({ id: "r" + Date.now(), by: me.id, target: id, reason: "chat", at: Date.now() })); ctx.toast("Report saved."); };
  ctx.app.querySelectorAll("[data-group-member-profile]").forEach(btn => {
    btn.onclick = () => ctx.openProfile?.(btn.dataset.groupMemberProfile);
  });
  ctx.app.querySelectorAll("[data-group-member-manage]").forEach(btn => {
    btn.onclick = () => {
      const targetId = btn.dataset.groupMemberManage;
      const targetUser = api.user(targetId);
      if (!targetUser) return;
      const targetIsAdmin = (c.group.admins || []).includes(targetId);
      menu(ctx, [
        "View profile",
        targetIsAdmin ? "Remove admin" : "Make admin",
        "Remove from group",
        "Cancel",
      ], choice => {
        if (choice === "View profile") { ctx.openProfile?.(targetId); return; }
        if (choice === "Make admin" || choice === "Remove admin") {
          mutate(db => {
            const chat = db.convos.find(x => x.id === id);
            if (!chat?.group) return;
            chat.group.admins = Array.isArray(chat.group.admins) ? chat.group.admins : [];
            if (choice === "Make admin") {
              if (!chat.group.admins.includes(targetId)) chat.group.admins.push(targetId);
            } else {
              chat.group.admins = chat.group.admins.filter(uid => uid !== targetId);
            }
          });
          ctx.toast(choice === "Make admin" ? `${targetUser.name || targetUser.username} is now an admin` : "Admin status removed");
          ctx.render();
          return;
        }
        if (choice === "Remove from group") {
          mutate(db => {
            const chat = db.convos.find(x => x.id === id);
            if (!chat) return;
            chat.members = chat.members.filter(uid => uid !== targetId);
            if (chat.group?.admins) chat.group.admins = chat.group.admins.filter(uid => uid !== targetId);
            chat.messages.push({
              id: "m" + crypto.randomUUID(),
              kind: "system",
              body: `${targetUser.name || targetUser.username} was removed from the group`,
              created: Date.now(),
              author: me.id,
              status: "sent",
              reactions: {},
              editHistory: [],
            });
          });
          ctx.toast(`Removed ${targetUser.name || targetUser.username}`);
          ctx.render();
        }
      }, `${targetUser.name || targetUser.username} (@${targetUser.username || "member"})`);
    };
  });
  bindShared(ctx);
}
function contactInfo(ctx, id, c, me) {
  const other = api.user(c.members.find(x => x !== me.id));
  if (!other) { ui.screen = "thread"; return ctx.render(); }
  ctx.shell(`<section class="screen on light chat-details-screen" data-chat-view="details" data-convo="${ctxEsc(id)}"><div class="scroll details-scroll">
    <div class="details-topbar"><button id="back" class="detail-back" aria-label="Back to conversation">${ic.back}</button><span>Chat details</span><button id="details-more" class="details-more" type="button" aria-label="More chat actions">${ic.more}</button></div>
    <header class="details-hero contact-details-hero">
      <img class="details-avatar" ${mediaSource({media:other.avatar, author:other.id})} alt="${ctxEsc(other.name)}" />
      <h1>${ctxEsc(other.name)} ${other.verified ? `<span class="verified" aria-label="Verified">${ic.check}</span>` : ""}</h1>
      <p class="detail-handle">@${ctxEsc(other.username)}</p>
      <div class="details-shortcuts contact-shortcuts">
        <button type="button" class="shortcut contact-shortcut" id="contact-create-group-shortcut"><span class="contact-shortcut-icon">${ic.officialFriendsGroup}</span><span>Create group</span></button>
        <button type="button" class="shortcut contact-shortcut" id="contact-profile-shortcut"><span class="contact-shortcut-icon">${ic.user}</span><span>View profile</span></button>
        <button type="button" class="shortcut contact-shortcut" id="contact-search-shortcut"><span class="contact-shortcut-icon">${ic.search}</span><span>Search</span></button>
      </div>
    </header>
    <section class="details-section">
      <div class="section-heading"><b>Shared media</b><button id="media" class="section-link">See all ${ic.arrowRight}</button></div>
      ${sharedPreview(c)}
    </section>
    <section class="details-section details-options">
      <h2>Conversation</h2>
      <button type="button" class="detail-row" id="mute-shortcut" aria-haspopup="menu"><span class="row-icon">${ic.mute}</span><span><b>Mute notifications</b><small>${c.mutedUntil > Date.now() ? "Muted" : "Off"}</small></span>${ic.chevronRight}</button>
      <button class="detail-row" id="details-dis"><span class="row-icon">${ic.disappear}</span><span><b>Disappearing messages</b><small>${ctxEsc(c.disappear)}</small></span>${ic.chevronRight}</button>
      <button type="button" class="detail-row" id="location-share"><span class="row-icon">${ic.location}</span><span><b>Share location</b><small>Share once after you review</small></span>${ic.chevronRight}</button>
      <button type="button" class="detail-row" id="location-request"><span class="row-icon">${ic.locationRequest}</span><span><b>Request location</b><small>Ask them to share once</small></span>${ic.chevronRight}</button>
      <button class="detail-row" id="details-hide"><span class="row-icon">${ic.chatHide}</span><span><b>Hide chat</b><small>Move this conversation to hidden chats</small></span>${ic.chevronRight}</button>
    </section>
    <section class="details-section safety-section">
      <h2>Safety</h2>
      <button class="detail-row danger-row" id="block"><span class="row-icon">${ic.blocked}</span><span><b>Block @${ctxEsc(other.username)}</b><small>They won't be able to message or find you</small></span>${ic.chevronRight}</button>
      <button class="detail-row danger-row" id="report"><span class="row-icon">${ic.flag}</span><span><b>Report</b><small>Tell us about a concern</small></span>${ic.chevronRight}</button>
    </section>
  </div></section>`, "light", { hideNav: true });
  ctx.$("#back").onclick = () => { ui.screen = "thread"; ctx.render(); };
  ctx.$("#details-more").onclick = () => contactOptions(ctx, id, other, me);
  ctx.$("#media").onclick = () => { ui.screen = "media"; ctx.render(); };
  ctx.$("#mute-shortcut").onclick = () => mute(ctx, id);
  ctx.$("#details-dis").onclick = () => disappear(ctx, id);
  ctx.$("#location-share").onclick = () => shareLocationFromDetails(ctx, id);
  ctx.$("#location-request").onclick = () => { ui.screen = "thread"; requestLocation(ctx, id); };
  ctx.$("#details-hide").onclick = () => {
    mutate(db => { const chat = db.convos.find(x => x.id === id); chat.locked = true; });
    void syncCloudChatState(id, ctx);
    ui.screen = "list";
    ctx.setChat(null);
    ctx.toast("Chat hidden");
  };
  ctx.$("#block").onclick = () => blockContact(ctx, other, me);
  ctx.$("#report").onclick = () => reportContact(ctx, other, me);
  bindShared(ctx);
  ctx.$("#contact-create-group-shortcut").onclick = () => pick(ctx, true, { initialId: other.id });
  ctx.$("#contact-profile-shortcut").onclick = () => ctx.openProfile?.(other.id);
  ctx.$("#contact-search-shortcut").onclick = () => { ui.screen = "search"; ctx.render(); };
}
function sharedPreview(c) {
  const items = c.messages.filter(m => !m.hiddenFor?.includes(api.me().id) && !m.viewOnce && !m.expired && ["photo", "video", "file", "voice", "gif"].includes(m.kind)).slice(-3).reverse();
  if (!items.length) return `<div class="shared-empty-inline"><span class="shared-empty-icon" aria-hidden="true">${ic.image}</span><span><b>No shared media yet</b><small>Photos, videos, files, and voice messages will appear here.</small></span></div>`;
  const visual = items.filter(m => ["photo","gif","video"].includes(m.kind));
  const other = items.filter(m => !["photo","gif","video"].includes(m.kind));
  return (visual.length ? `<div class="shared-preview">${visual.map(m => `<button type="button" class="shared-item" data-shared="${ctxEsc(m.id)}" aria-label="Open shared ${ctxEsc(m.kind)}"><span class="shared-thumb">${m.kind === "video" ? `<video ${mediaSource(m)} muted preload="metadata"></video>` : `<img ${mediaSource(m)} loading="lazy" decoding="async" alt="" />`}</span></button>`).join("")}</div>` : "") +
    other.map(m => `<button type="button" class="shared-file-row" data-shared="${ctxEsc(m.id)}"><span>${ctxEsc(m.kind === "voice" ? "Voice message" : m.fileName || "File")}</span>${m.duration ? `<small>${ctxEsc(m.duration)}</small>` : ""}<span aria-hidden="true">${ic.chevronRight}</span></button>`).join("");
}
function bindShared(ctx) {
  ctx.app.querySelectorAll("[data-shared]").forEach(b => b.onclick = () => { ui.screen = "media"; ctx.render(); });
}
async function toggleContactFollow(ctx, other, me) {
  if (api.blocked(me.id, other.id)) return ctx.toast("Unblock this user before following");
  const wasFollowing = (me.following || []).includes(other.id);

  if (api.authMode() === "cloud") {
    try {
      await api.refreshCloudRelationships();
      const current = api.me();
      const isFollowing = (current?.following || []).includes(other.id);
      const hasRequest = (api.db().requests || []).some(request => request.from === current?.id && request.to === other.id);
      await api.setCloudFollow(other.id, !isFollowing && !hasRequest);
      const updated = api.me();
      const nowFollowing = (updated?.following || []).includes(other.id);
      const nowRequested = (api.db().requests || []).some(request => request.from === updated?.id && request.to === other.id);
      ctx.render();
      ctx.toast(nowFollowing ? "Following" : nowRequested ? "Follow request sent" : isFollowing ? "Unfollowed" : "Follow request canceled");
    } catch (error) {
      ctx.toast(error.message || "Follow settings could not be updated.");
    }
    return;
  }

  const state = api.db();
  const currentProfile = state.users.find(user => user.id === me.id);
  const targetProfile = state.users.find(user => user.id === other.id);
  if (!currentProfile || !targetProfile) return ctx.toast("This account is unavailable. Try again from its profile.");

  const isFollowing = (currentProfile.following || []).includes(targetProfile.id);
  const hasRequest = (state.requests || []).some(request => request.from === currentProfile.id && request.to === targetProfile.id);
  mutate(db => {
    const current = db.users.find(user => user.id === currentProfile.id);
    const target = db.users.find(user => user.id === targetProfile.id);
    if (!current || !target) return;
    current.following = Array.isArray(current.following) ? current.following : [];
    target.followers = Array.isArray(target.followers) ? target.followers : [];
    if (isFollowing) {
      current.following = current.following.filter(userId => userId !== target.id);
      target.followers = target.followers.filter(userId => userId !== current.id);
      db.requests = (db.requests || []).filter(request => !(request.from === current.id && request.to === target.id));
    } else if (target.private) {
      if (hasRequest) db.requests = (db.requests || []).filter(request => !(request.from === current.id && request.to === target.id));
      else (db.requests || (db.requests = [])).push({ from: current.id, to: target.id, at: Date.now() });
    } else {
      if (!current.following.includes(target.id)) current.following.push(target.id);
      if (!target.followers.includes(current.id)) target.followers.push(current.id);
      notify(db, { id: "n" + Date.now(), user: target.id, kind: "follow", actor: current.id, body: "started following you", created: Date.now(), read: false });
    }
  });
  ctx.render();
  const nowFollowing = (api.me()?.following || []).includes(other.id);
  const nowRequested = (api.db().requests || []).some(request => request.from === me.id && request.to === other.id);
  ctx.toast(nowFollowing ? "Following" : nowRequested ? "Requested" : wasFollowing ? "Unfollowed" : "Follow request canceled");
}
async function blockContact(ctx, other, me) {
  if (!confirm(`Block ${other.name}?`)) return;
  if (api.authMode() === "cloud") {
    try {
      await api.refreshCloudBlocks();
      const selected = new Set(api.cloudBlocks());
      selected.add(other.id);
      await api.replaceCloudBlocks([...selected]);
    } catch (error) {
      ctx.toast(error.message || "Block settings could not be updated.");
      return;
    }
  } else {
    mutate(db => {
      if (!db.blocks.some(block => block.by === me.id && block.who === other.id)) {
        db.blocks.push({ by: me.id, who: other.id });
      }
    });
  }
  ui.screen = "list";
  ctx.setChat(null);
  ctx.render();
  ctx.toast("Blocked");
}
function reportContact(ctx, other, me) {
  menu(ctx, ["Spam", "Harassment", "Inappropriate content", "Something else"], category => {
    const reasons = {
      Spam: "This profile is sending spam or unwanted messages.",
      Harassment: "This profile is harassing or bullying me.",
      "Inappropriate content": "This profile contains inappropriate content.",
      "Something else": "Please review this profile for a safety concern.",
    };
    const reason = reasons[category];
    if (api.authMode() === "cloud") {
      const targetUserId = api.user(other.id)?.cloudAccountId || other.cloudAccountId || other.id;
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(targetUserId)) {
        return ctx.toast("This profile is not linked to online reporting.");
      }
      void api.submitCloudReport({ kind: "profile", category, targetUserId, reason })
        .then(() => ctx.toast("Report received by Oldtime. Review status is not available yet."))
        .catch(error => ctx.toast(error.message || "Couldn’t submit this report."));
      return;
    }
    mutate(db => db.reports.push({ id: "r" + Date.now(), by: me.id, target: other.id, reason, at: Date.now() }));
    ctx.toast("Report saved");
  });
}
function contactOptions(ctx, id, other, me) {
  menu(ctx, ["Shared media", "Search", "Mute", "Disappearing messages", "Hide chat", "Block", "Report"], label => {
    if (label === "Shared media") { ui.screen = "media"; return ctx.render(); }
    if (label === "Search") { ui.screen = "search"; return ctx.render(); }
    if (label === "Mute") return mute(ctx, id);
    if (label === "Disappearing messages") return disappear(ctx, id);
    if (label === "Hide chat") {
      mutate(db => { const chat = db.convos.find(x => x.id === id); chat.locked = true; });
      void syncCloudChatState(id, ctx);
      ui.screen = "list";
      ctx.setChat(null);
      ctx.toast("Chat hidden");
      return;
    }
    if (label === "Block") return blockContact(ctx, other, me);
    reportContact(ctx, other, me);
  });
}
function groupOptions(ctx, id) {
  menu(ctx, ["Shared media", "Search", "Mute", "Disappearing messages", "Hide chat", "Group settings", "Report"], label => {
    if (label === "Shared media") { ui.screen = "media"; return ctx.render(); }
    if (label === "Search") { ui.screen = "search"; return ctx.render(); }
    if (label === "Mute") return mute(ctx, id);
    if (label === "Disappearing messages") return disappear(ctx, id);
    if (label === "Hide chat") {
      mutate(db => { const chat = db.convos.find(x => x.id === id); chat.locked = true; });
      void syncCloudChatState(id, ctx);
      ui.screen = "list";
      ctx.setChat(null);
      ctx.toast("Chat hidden");
      return;
    }
    if (label === "Group settings") { ui.screen = "group"; return ctx.render(); }
    mutate(db => db.reports.push({ id: "r" + Date.now(), by: api.me().id, target: id, reason: "chat", at: Date.now() }));
     ctx.toast("Report saved. Moderation unavailable.");
  });
}
function search(ctx, id) {
  const c = convo(id);
  const q = (ui.q || "").toLowerCase();
  const hits = c.messages.filter(m => !m.hiddenFor?.includes(api.me().id) && (!q || preview(m).toLowerCase().includes(q) || (m.body || "").toLowerCase().includes(q)));
  ctx.shell(`<section class="screen on light chat-subview-screen" data-chat-view="search"><div class="scroll page">
    <div class="topbar"><button id="back" class="detail-back" aria-label="Back to conversation">${ic.back}</button><b>Search</b><span></span></div>
    <input class="chatsearch" id="sq" placeholder="Search this chat" value="${ctxEsc(ui.q)}" />
    ${hits.map(m => `<button class="listbtn" data-jump="${m.id}">${ctxEsc(preview(m))}</button>`).join("")}
  </div></section>`, "light");
  ctx.$("#back").onclick = () => { ui.screen = "thread"; ctx.render(); };
  ctx.$("#sq").oninput = (e) => { const position = e.target.selectionStart; ui.q = e.target.value; ctx.render(); ctx.$("#sq").focus(); ctx.$("#sq").setSelectionRange(position, position); };
  ctx.app.querySelectorAll("[data-jump]").forEach(b => b.onclick = () => { ui.screen = "thread"; ctx.render(); setTimeout(() => jump(b.dataset.jump), 30); });
}
function media(ctx, id) {
  const c = convo(id);
  const items = c.messages.filter(m => !m.hiddenFor?.includes(api.me().id) && !m.viewOnce && !m.expired && ["photo", "video", "file", "voice", "gif"].includes(m.kind));
  ctx.shell(`<section class="screen on light chat-subview-screen" data-chat-view="media"><div class="scroll page">
    <div class="topbar"><button id="back" class="detail-back" aria-label="Back to chat details">${ic.back}</button><b>Shared media</b><span></span></div>
    ${items.length ? `<p class="chat-shared-media-counts">Photos ${items.filter(m => m.kind === "photo").length} · Videos ${items.filter(m => m.kind === "video").length} · Files ${items.filter(m => m.kind === "file").length} · Voice ${items.filter(m => m.kind === "voice").length}</p>
      <div class="chat-shared-media-list">${items.map(m => `<div class="card">${body(m)}</div>`).join("")}</div>`
      : `<div class="chat-shared-media-empty" data-testid="chat-shared-media-empty">
          <span class="chat-shared-media-icon" aria-hidden="true">${ic.image}</span>
          <h1>No shared media</h1>
          <p>Photos, videos, files, and voice messages shared in this conversation will appear here.</p>
        </div>`}
  </div></section>`, "light");
  ctx.$("#back").onclick = () => { ui.screen = "info"; ctx.render(); };
  bindVoice(ctx.app);
}
function group(ctx, id) {
  const c = convo(id);
  const g = c.group;
  const me = api.me();
  const isAdmin = (g.admins || []).includes(me.id);
  const sendPerm = g.permissions?.send || "everyone";
  ctx.shell(`<section class="screen on light chat-subview-screen chat-group-settings-screen" data-chat-view="group"><div class="scroll page">
    <div class="topbar"><button id="back" class="detail-back" aria-label="Back to chat details">${ic.back}</button><b>Group settings</b><span></span></div>
    <div class="chat-group-settings-card">
      <label class="chat-group-settings-field">
        <span>Group name</span>
        <input class="field" id="gname" maxlength="60" placeholder="Name this group" value="${ctxEsc(g.name || c.title || "")}"${isAdmin ? "" : " disabled"} />
      </label>
      <label class="chat-group-settings-field">
        <span>Pinned group notice</span>
        <textarea class="field" id="gnotice" rows="2" maxlength="200" placeholder="Announcement pinned at the top of the chat"${isAdmin ? "" : " disabled"}>${ctxEsc(g.notice || "")}</textarea>
      </label>
      <label class="chat-group-settings-field">
        <span>Description</span>
        <textarea class="field" id="gdesc" rows="2" maxlength="160" placeholder="Add a short group description"${isAdmin ? "" : " disabled"}>${ctxEsc(g.description || "")}</textarea>
      </label>
      <button type="button" class="btn chat-group-save" id="gsave"${isAdmin ? "" : " disabled"}>Save group info</button>
    </div>
    <div class="chat-group-settings-card">
      <div class="chat-group-settings-row">
        <div>
          <b>Discoverable in Group Plaza</b>
          <small>${g.discoverable ? "Public · People can find & join" : "Private · Invite only"}</small>
        </div>
        ${isAdmin ? `<button type="button" class="chat-group-perm-toggle" id="gperm-discover">${g.discoverable ? "Make private" : "Publish"}</button>` : ""}
      </div>
      <div class="chat-group-settings-row">
        <div>
          <b>Join access</b>
          <small>${g.joinMode === "approval" ? "Host approval required" : "Open instant join"}</small>
        </div>
        ${isAdmin ? `<button type="button" class="chat-group-perm-toggle" id="gperm-join">${g.joinMode === "approval" ? "Switch to open" : "Require approval"}</button>` : ""}
      </div>
      <div class="chat-group-settings-row">
        <div>
          <b>Who can send messages</b>
          <small>${sendPerm === "admins" ? "Admins only" : "All members"}</small>
        </div>
        ${isAdmin ? `<button type="button" class="chat-group-perm-toggle" id="gperm-send">${sendPerm === "admins" ? "Switch to all" : "Admins only"}</button>` : ""}
      </div>
    </div>
    <div class="chat-group-settings-actions">
      ${isAdmin ? `<button type="button" class="listbtn" id="group-add-people">${ic.officialFriendsGroup}<span>Add people to group</span></button>` : ""}
      <button type="button" class="listbtn" id="from">${ic.copy}<span>Duplicate group with these members</span></button>
      <button type="button" class="listbtn is-danger" id="gsettings-leave">${ic.logout}<span>Leave group</span></button>
    </div>
  </div></section>`, "light", { hideNav: true });
  ctx.$("#back").onclick = () => { ui.screen = "info"; ctx.render(); };
  ctx.$("#gsave").onclick = async () => {
    if (!isAdmin) return ctx.toast("Only a group admin can edit group info");
    const name = ctx.$("#gname").value.trim();
    const desc = ctx.$("#gdesc").value.trim();
    const notice = (ctx.$("#gnotice")?.value || "").trim();
    const button = ctx.$("#gsave");
    if (!name) return ctx.toast("Enter a group name");
    button.disabled = true;
    try {
      mutate(db => {
        const chat = db.convos.find(x => x.id === id);
        if (!chat?.group) return;
        chat.title = name;
        chat.group.name = name;
        chat.group.description = desc;
        chat.group.notice = notice;
      });
      const updated = convo(id);
      if (updated?.group?.discoverable) {
        publishDiscoverableGroup({
          id: updated.group.plazaId || `plaza-${updated.id}`,
          convoId: updated.id,
          name,
          category: updated.group.category || "local",
          notice: notice || desc,
          description: desc,
          joinMode: updated.group.joinMode || "open",
          memberCount: updated.members.length,
          hostName: me.name || me.username || "Host",
          tags: updated.group.tags?.length ? updated.group.tags : [categoryLabelFor(updated.group.category || "local")],
        });
      }
      if (api.authMode() === "cloud") {
        await api.ensureCloudChat(c);
        await api.updateCloudChatGroup(id, { title: name });
      }
      ctx.toast("Group settings saved");
      ctx.render();
    } catch (error) {
      ctx.toast(error.message || "Couldn’t save the group name. Try again.");
    } finally {
      if (button.isConnected) button.disabled = false;
    }
  };
  const discoverBtn = ctx.$("#gperm-discover");
  if (discoverBtn) discoverBtn.onclick = () => {
    mutate(db => {
      const chat = db.convos.find(x => x.id === id);
      if (!chat?.group) return;
      chat.group.discoverable = !chat.group.discoverable;
      if (chat.group.discoverable && !chat.group.plazaId) chat.group.plazaId = `plaza-${chat.id}`;
    });
    const updated = convo(id);
    if (updated?.group?.discoverable) {
      publishDiscoverableGroup({
        id: updated.group.plazaId || `plaza-${updated.id}`,
        convoId: updated.id,
        name: updated.group.name || updated.title || "Group",
        category: updated.group.category || "local",
        notice: updated.group.notice || updated.group.description || "Welcome to our group!",
        description: updated.group.description || "",
        joinMode: updated.group.joinMode || "open",
        memberCount: updated.members.length,
        hostName: me.name || me.username || "Host",
      });
      ctx.toast("Published to Group Plaza");
    } else {
      ctx.toast("Group is now private");
    }
    ctx.render();
  };
  const joinBtn = ctx.$("#gperm-join");
  if (joinBtn) joinBtn.onclick = () => {
    mutate(db => {
      const chat = db.convos.find(x => x.id === id);
      if (!chat?.group) return;
      chat.group.joinMode = chat.group.joinMode === "approval" ? "open" : "approval";
      chat.group.approval = chat.group.joinMode === "approval";
    });
    ctx.toast("Join access updated");
    ctx.render();
  };
  const permBtn = ctx.$("#gperm-send");
  if (permBtn) permBtn.onclick = () => {
    mutate(db => {
      const chat = db.convos.find(x => x.id === id);
      if (!chat?.group) return;
      chat.group.permissions = chat.group.permissions || {};
      chat.group.permissions.send = chat.group.permissions.send === "admins" ? "everyone" : "admins";
    });
    ctx.toast("Group messaging permission updated");
    ctx.render();
  };
  const addPeople = ctx.$("#group-add-people");
  if (addPeople) addPeople.onclick = () => pick(ctx, true, { existingId: id });
  ctx.$("#from").onclick = () => {
    const baseName = `${nameOf(c, me)} (Copy)`;
    const c2 = blankConvo(c.members.slice(0, 12), baseName);
    c2.group = groupMeta(baseName, me.id);
    c2.messages.push({
      id: "m" + crypto.randomUUID(),
      kind: "system",
      body: "You created this group",
      created: Date.now(),
      author: me.id,
      status: "sent",
      reactions: {},
      editHistory: [],
    });
    mutate(db => db.convos.unshift(c2));
    ui.screen = "thread";
    ctx.setChat(c2.id);
    ctx.toast("New group created");
  };
  ctx.$("#gsettings-leave").onclick = () => leaveGroupChat(ctx, id);
}
function saved(ctx) {
  const me = api.me(), items = [];
  api.db().convos.filter(c => c.members.includes(me.id) && !c.locked && !c.members.some(uid => api.blocked(me.id, uid))).forEach(c => c.messages.forEach(m => { if (!m.hiddenFor?.includes(me.id) && (messageIsSaved(m, me.id) || m.kept) && !(m.expiresAt <= Date.now())) items.push([c, m]); }));
  ctx.shell(`<section class="screen on light chat-subview-screen" data-chat-view="saved"><div class="scroll page">
    <div class="topbar"><button id="back" class="detail-back" aria-label="Back to messages">${ic.back}</button><b>Saved messages</b><span></span></div>
    ${items.map(([c, m]) => `<button class="listbtn" data-cv="${ctxEsc(c.id)}" data-cv-msg="${ctxEsc(m.id)}"><span class="chat-saved-ic">${ic.mediaBookmarkOn}</span>${ctxEsc(nameOf(c, me))} · ${ctxEsc(preview(m))}</button>`).join("") || `<div class="empty">No saved messages yet. Save a message from a chat to find it here.</div>`}
  </div></section>`, "light");
  ctx.$("#back").onclick = () => ctx.render();
  bindRows(ctx);
}
function pick(ctx, group, { initialId = "", initialQuery = "", existingId = "" } = {}) {
  const sheet = ctx.$("#sheet");
  if (!sheet) return;
  // Safely return any hosted compose menu to .chat-options before rendering pick() so nodes are never destroyed or stacked.
  const hostedMenu = sheet.querySelector("#chat-more-menu");
  const hostedBackdrop = sheet.querySelector("#chat-options-backdrop");
  const optionsHome = ctx.$(".chat-options");
  if (hostedBackdrop) {
    hostedBackdrop.hidden = true;
    if (optionsHome) optionsHome.append(hostedBackdrop);
  }
  if (hostedMenu) {
    hostedMenu.hidden = true;
    if (optionsHome) optionsHome.append(hostedMenu);
  }
  sheet.classList.remove("chat-compose-sheet");
  ctx.app.classList.remove("chat-actions-open");
  ctx.$(".chat-list-screen")?.classList.remove("actions-open");
  ctx.$("#chat-list-picker-toggle")?.setAttribute("aria-expanded", "false");
  const closePick = () => {
    sheet.classList.remove("on", "chat-compose-sheet");
    sheet.innerHTML = "";
    sheet.onclick = null;
  };
  const me = api.me();
  const isCloudMode = api.authMode() === "cloud";
  const isOnlinePerson = person => {
    if (!person || person.id === me?.id || api.blocked(me.id, person.id)) return false;
    if (!isCloudMode) return true;
    const accountId = String(person?.cloudAccountId || "");
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(accountId)) return true;
    return !person.legacyArchiveProfile;
  };
  const picked = new Set(isOnlinePerson(api.user(initialId)) ? [initialId] : []);
  let query = String(initialQuery || "").slice(0, 80);
  let onlinePeople = [];
  let searchVersion = 0;
  let searchTimer = null;
  let searchStatus = "";
  let title = "";
  let discoverable = false;
  let joinMode = "open";
  let category = "local";
  let groupNotice = "";
  group = !!group;
  sheet.classList.add("on");
  const draw = () => {
    sheet.innerHTML = `<div class="panel chat-compose-panel ${group ? "is-group-mode" : "is-message-mode"}">
      <div class="chat-compose-header">
        <button type="button" class="chat-compose-cancel" id="chat-compose-cancel" aria-label="Cancel">${ic.close}</button>
        <h2>${existingId ? "Add people" : group ? "New group chat" : "Direct message"}</h2>
        ${!existingId ? `<button type="button" class="chat-compose-switch" id="chat-compose-mode-switch">${group ? "Direct" : "Group"}</button>` : `<span></span>`}
      </div>
      <label class="chat-compose-search">${ic.search}<input id="chat-contact-search" type="text" inputmode="search" autocomplete="off" spellcheck="false" placeholder="Search people" aria-label="Search people" value="${ctxEsc(query)}" /></label>
      ${group && !existingId ? `<label class="chat-compose-group-name"><span>Group name${discoverable ? "" : " (optional)"}</span><input class="field" id="gtitle" maxlength="60" placeholder="e.g. Weekend Espresso Club, Crew…" value="${ctxEsc(title)}" /></label>
      <div class="rn-compose-opts">
        <div class="rn-compose-row">
          <div class="rn-compose-copy">
            <b>Discoverable in Plaza</b>
            <small>${discoverable ? "Anyone can find this group & join" : "Private invite-only group"}</small>
          </div>
          <button type="button" class="rn-toggle-pill${discoverable ? " is-on" : ""}" id="rn-toggle-discover" aria-pressed="${discoverable}">${discoverable ? "Public" : "Private"}</button>
        </div>
        ${discoverable ? `<div class="rn-compose-extra">
          <div class="rn-compose-row">
            <span class="rn-compose-mini-label">Join access</span>
            <div class="rn-join-seg">
              <button type="button" class="rn-join-opt${joinMode === "open" ? " is-on" : ""}" data-rn-jmode="open">Open</button>
              <button type="button" class="rn-join-opt${joinMode === "approval" ? " is-on" : ""}" data-rn-jmode="approval">Approval</button>
            </div>
          </div>
          <div class="rn-compose-cats">${REDNOTE_GROUP_CATEGORIES.filter(c => c.id !== "all").map(cat => `<button type="button" class="rn-compose-cat${category === cat.id ? " is-on" : ""}" data-rn-new-cat="${ctxEsc(cat.id)}">${ctxEsc(cat.label)}</button>`).join("")}</div>
          <input class="rn-compose-notice-input" id="rn-new-notice" maxlength="160" placeholder="Pinned group notice (optional)" value="${ctxEsc(groupNotice)}" />
        </div>` : ""}
      </div>` : ""}
      <p class="chat-compose-status" id="chat-contact-status" role="status"></p>
      ${group ? `<div class="chat-compose-selected" id="chat-compose-selected" aria-label="Selected group members"></div>` : ""}
      <div class="chat-compose-people" id="chat-contact-results"></div>
      ${group ? `<div id="chat-compose-action"></div>` : ""}</div>`;
    ctx.$("#chat-compose-cancel").onclick = closePick;
    const modeSwitch = ctx.$("#chat-compose-mode-switch");
    if (modeSwitch) modeSwitch.onclick = () => { group = !group; draw(); };
    if (group && !existingId) {
      ctx.$("#gtitle").oninput = (e) => { title = e.target.value; renderPeople(); };
      const discBtn = ctx.$("#rn-toggle-discover");
      if (discBtn) discBtn.onclick = () => { discoverable = !discoverable; draw(); };
      sheet.querySelectorAll("[data-rn-jmode]").forEach(b => {
        b.onclick = () => { joinMode = b.dataset.rnJmode === "approval" ? "approval" : "open"; draw(); };
      });
      sheet.querySelectorAll("[data-rn-new-cat]").forEach(b => {
        b.onclick = () => { category = b.dataset.rnNewCat || "local"; draw(); };
      });
      const noticeIn = ctx.$("#rn-new-notice");
      if (noticeIn) noticeIn.oninput = (e) => { groupNotice = e.target.value; };
    }
    const input = ctx.$("#chat-contact-search");
    input.oninput = () => {
      query = input.value;
      onlinePeople = [];
      const request = ++searchVersion;
      clearTimeout(searchTimer);
      if (!isCloudMode) {
        searchStatus = "";
        renderPeople();
        return;
      }
      if (query.trim().length < 2) {
        searchStatus = "Type at least 2 letters to search online accounts.";
        renderPeople();
        return;
      }
      searchStatus = "Searching accounts…";
      renderPeople();
      searchTimer = setTimeout(() => {
        void api.searchCloudUsers(query).then(profiles => {
          if (request !== searchVersion || !input.isConnected) return;
          onlinePeople = profiles.map(profile => api.user(profile.localId)).filter(isOnlinePerson);
          searchStatus = onlinePeople.length ? "" : "No online accounts found.";
          renderPeople();
        }).catch(error => {
          if (request !== searchVersion || !input.isConnected) return;
          searchStatus = error.message || "Online account search failed. Try again.";
          renderPeople();
        });
      }, 250);
    };
    const renderPeople = () => {
      const list = ctx.$("#chat-contact-results");
      if (!list) return;
      const selected = ctx.$("#chat-compose-selected");
      if (selected) {
        selected.innerHTML = [...picked].map(id => {
          const person = api.user(id);
          if (!person) return "";
          return `<span class="chat-compose-chip"><span>${ctxEsc(person.name || person.username)}</span><button type="button" data-remove-pick="${ctxEsc(id)}" aria-label="Remove ${ctxEsc(person.name || person.username)}">${ic.close}</button></span>`;
        }).join("");
        selected.hidden = !picked.size;
        selected.querySelectorAll("[data-remove-pick]").forEach(button => button.onclick = () => {
          picked.delete(button.dataset.removePick);
          renderPeople();
        });
      }
      const candidates = new Map();
      for (const person of [...(api.db().users || []), api.user(initialId), ...onlinePeople]) {
        if (isOnlinePerson(person)) candidates.set(person.id, person);
      }
      const recent = new Map(api.db().convos.flatMap(room => room.members.filter(id => id !== api.me().id).map(id => [id, Math.max(0, ...(room.messages || []).map(message => Number(message.created) || 0))])));
      const rows = [...candidates.values()].sort((a, b) => (recent.get(b.id) || 0) - (recent.get(a.id) || 0))
        .filter(person => !query.trim() || onlinePeople.some(item => item.id === person.id) ||
          `${person.name || ""} ${person.username || ""}`.toLowerCase().includes(query.trim().toLowerCase()))
        .slice(0, 30);
      list.innerHTML = rows.filter(person => !existingId || !convo(existingId)?.members.includes(person.id)).map(person => `<button type="button" class="listbtn chat-compose-person ${picked.has(person.id) ? "is-selected" : ""}" data-pick="${ctxEsc(person.id)}" aria-pressed="${picked.has(person.id)}">
        <span class="chat-compose-avatar"><span class="chat-avatar-initial" aria-hidden="true">${ctxEsc((person.name || person.username || "O").trim().slice(0, 1).toUpperCase())}</span><img ${mediaSource({ media: person.avatar || person.avatarUrl || "", author: person.id })} alt="" /></span>
        <span><b>${ctxEsc(person.name || person.username)}</b><small>@${ctxEsc(person.username || "")}</small></span>
        <span class="chat-compose-person-state">${group ? (picked.has(person.id) ? "Added" : "Add") : "Message"}</span>
      </button>`).join("") || `<div class="chat-compose-empty">${query.trim().length < 2 ? "Search by name or username to find people." : "No matching accounts found."}</div>`;
      void import("./local-media.js").then(({ hydrateLocalMedia }) => hydrateLocalMedia(list)).catch(() => {});
      list.querySelectorAll("[data-pick]").forEach(button => button.onclick = () => {
        const personId = button.dataset.pick;
        if (group) {
          picked.has(personId) ? picked.delete(personId) : picked.add(personId);
          renderPeople();
          return;
        }
        if (!isOnlinePerson(api.user(personId))) {
          ctx.toast("This account is no longer available.");
          return;
        }
        try {
          const conversationId = ensureConvo([personId]);
          closePick();
          ui.screen = "thread";
          ctx.setChat(conversationId);
        } catch (error) {
          ctx.toast(error.message || "Could not open this conversation.");
        }
      });
      const status = ctx.$("#chat-contact-status");
      if (status) {
        status.textContent = searchStatus || (group && !existingId && !discoverable && picked.size === 1
          ? "Select at least 1 more person (or switch to Public Plaza)."
          : "");
      }
      const action = ctx.$("#chat-compose-action");
      if (action) {
        const canLaunchPublic = Boolean(!existingId && discoverable && title.trim().length >= 2);
        const readyToStart = existingId ? picked.size >= 1 : (picked.size >= 2 || canLaunchPublic);
        const ctaLabel = existingId
          ? `Add ${picked.size} ${picked.size === 1 ? "person" : "people"}`
          : canLaunchPublic && picked.size < 2
            ? "Launch public group"
            : picked.size >= 2
              ? `Create group (${picked.size + 1})`
              : discoverable
                ? "Enter a group name to launch"
                : "Select 2+ people";
        action.innerHTML = (picked.size || discoverable)
          ? `<button type="button" class="chat-compose-start" id="start"${readyToStart ? "" : " disabled"}>${ic.officialFriendsGroup}<span>${ctaLabel}</span></button>`
          : "";
        const start = ctx.$("#start");
        if (start) start.onclick = async () => {
          if (!readyToStart) return;
          if ([...picked].some(id => !isOnlinePerson(api.user(id)))) {
            return ctx.toast("Choose people with active Oldtime accounts.");
          }
          try {
            if (existingId) {
              start.disabled = true;
              const addedNames = [...picked].map(uid => api.user(uid)?.name || api.user(uid)?.username || "Member");
              if (isCloudMode) {
                try {
                  await api.ensureCloudChat(convo(existingId));
                  await api.updateCloudChatGroup(existingId, { addMemberIds: [...picked].map(id => api.user(id)?.cloudAccountId || id) });
                } catch {
                  // Fall back to local membership update if offline/demo
                }
              }
              mutate(db => {
                const chat = db.convos.find(x => x.id === existingId);
                if (!chat) return;
                for (const uid of picked) {
                  if (!chat.members.includes(uid)) chat.members.push(uid);
                }
                chat.messages.push({
                  id: "m" + crypto.randomUUID(),
                  kind: "system",
                  body: `You added ${addedNames.join(", ")}`,
                  created: Date.now(),
                  author: me.id,
                  status: "sent",
                  reactions: {},
                  editHistory: [],
                });
              });
              closePick();
              ctx.toast(picked.size === 1 ? "Person added to group" : `${picked.size} people added to group`);
              ctx.render();
              return;
            }
            const pickedNames = [...picked].map(uid => String(api.user(uid)?.name || api.user(uid)?.username || "Friend").split(/\s+/)[0]);
            const fallbackTitle = pickedNames.length <= 3
              ? pickedNames.join(", ")
              : `${pickedNames.slice(0, 2).join(", ")} +${pickedNames.length - 2}`;
            const finalTitle = title.trim() || fallbackTitle || "Group chat";
            const conversation = blankConvo([api.me().id, ...picked], finalTitle);
            const plazaId = discoverable ? `plaza-${conversation.id}` : "";
            conversation.group = groupMeta(finalTitle, api.me().id, {
              discoverable,
              joinMode,
              category,
              notice: groupNotice.trim(),
              tags: discoverable ? [categoryLabelFor(category), joinMode === "approval" ? "Approval" : "Open"] : [],
              plazaId,
            });
            conversation.messages.push({
              id: "m" + crypto.randomUUID(),
              kind: "system",
              body: discoverable
                ? `You launched "${finalTitle}" in Group Plaza`
                : `You created "${finalTitle}"`,
              created: Date.now(),
              author: api.me().id,
              status: "sent",
              reactions: {},
              editHistory: [],
            });
            mutate(db => db.convos.unshift(conversation));
            if (discoverable) {
              publishDiscoverableGroup({
                id: plazaId,
                convoId: conversation.id,
                name: finalTitle,
                category,
                notice: groupNotice.trim() || "Welcome in! Introduce yourself when you join.",
                joinMode,
                memberCount: conversation.members.length,
                hostName: api.me()?.name || api.me()?.username || "Host",
                tags: [categoryLabelFor(category), joinMode === "approval" ? "Approval" : "Open"],
              });
            }
            if (isCloudMode && picked.size >= 1) {
              void api.ensureCloudChat(conversation).catch(() => {});
            }
            closePick();
            ui.screen = "thread";
            ctx.setChat(conversation.id);
          } catch (error) {
            start.disabled = false;
            ctx.toast(error.message || "Could not create this group.");
          }
        };
      }
    };
    renderPeople();
  };
  draw();
  if (query.trim().length >= 2) {
    const input = ctx.$("#chat-contact-search");
    input.dispatchEvent(new Event("input", { bubbles: true }));
  }
  sheet.onclick = (e) => { if (e.target === sheet) closePick(); };
}
function chatMenuGlyph(label) {
  const key = String(label || "").toLowerCase();
  if (key.includes("forward")) return ic.forward;
  if (key.includes("copy")) return ic.copy;
  if (key.includes("keep")) return ic.keep;
  if (key.includes("unsave") || key === "save") return ic.bookmark;
  if (key.includes("pin")) return ic.pin;
  if (key.includes("edit")) return ic.edit;
  if (key.includes("unsend")) return ic.unsend;
  if (key.includes("delete") || key.includes("remove")) return ic.trash;
  if (key.includes("block")) return ic.blocked;
  if (key.includes("report") || key.includes("spam") || key.includes("harassment") || key.includes("threats") || key.includes("inappropriate")) return ic.flag;
  if (key.includes("shared media")) return ic.image;
  if (key.includes("search")) return ic.search;
  if (key.includes("mute") || key.includes("hour") || key.includes("week") || key.includes("always")) return ic.mute;
  if (key.includes("disappear") || key.includes("after") || key.includes("24")) return ic.disappear;
  if (key.includes("hide chat")) return ic.chatHide;
  if (key.includes("group")) return ic.gear;
  if (key.includes("cancel") || key === "off") return ic.close;
  if (key.includes("location")) return ic.location;
  return ic.info;
}
function chatMenuOrbTone(label) {
  const key = String(label || "").toLowerCase();
  if (isDestructiveMenuLabel(label)) return "tk-orb-danger";
  if (key.includes("forward") || key.includes("search")) return "tk-orb-blue";
  if (key.includes("copy") || key.includes("group")) return "tk-orb-indigo";
  if (key.includes("keep") || key.includes("pin") || key.includes("save") || key.includes("unsave")) return "tk-orb-amber";
  if (key.includes("edit") || key.includes("shared media")) return "tk-orb-violet";
  if (key.includes("location")) return "tk-orb-emerald";
  return "tk-orb-neutral";
}
function isDestructiveMenuLabel(label) {
  return /\b(delete|unsend|block|report|remove)\b/i.test(String(label || ""));
}
function menu(ctx, labels, onPick, detail = "") {
  const sheet = ctx.$("#sheet");
  const actionLabels = labels.filter(l => String(l || "").trim().toLowerCase() !== "cancel");
  const hasExplicitCancel = actionLabels.length !== labels.length;
  const compactClass = actionLabels.length <= 3 ? " is-compact-grid" : "";
  sheet.classList.add("on");
  sheet.innerHTML = `<div class="panel chat-action-sheet-panel">
    <div class="tk-sheet-grab" aria-hidden="true"></div>
    <div class="tk-sheet-head">
      <span class="tk-sheet-title">Message options</span>
      <button type="button" class="tk-sheet-close" data-chat-sheet-close aria-label="Close menu">${ic.close}</button>
    </div>
    ${detail ? `<div class="message-menu-detail">${ctxEsc(detail)}</div>` : ""}
    <div class="chat-action-sheet-list tk-action-grid${compactClass}">${actionLabels.map(l => `<button type="button" class="listbtn chat-action-sheet-item${isDestructiveMenuLabel(l) ? " is-destructive" : ""}" data-l="${ctxEsc(l)}"><span class="chat-action-sheet-icon tk-action-orb ${chatMenuOrbTone(l)}" aria-hidden="true">${chatMenuGlyph(l)}</span><span class="tk-action-label">${ctxEsc(l)}</span></button>`).join("")}</div>
    <button type="button" class="tk-sheet-cancel" data-chat-sheet-cancel>Cancel</button>
  </div>`;
  const dismiss = (invokeCancel = false) => {
    sheet.classList.remove("on");
    if (invokeCancel && hasExplicitCancel) onPick("Cancel");
  };
  sheet.querySelectorAll("[data-l]").forEach(b => b.onclick = () => { sheet.classList.remove("on"); onPick(b.dataset.l); });
  sheet.querySelector("[data-chat-sheet-close]")?.addEventListener("click", () => dismiss(true));
  sheet.querySelector("[data-chat-sheet-cancel]")?.addEventListener("click", () => dismiss(true));
  sheet.onclick = (e) => { if (e.target === sheet) dismiss(false); };
}
function jump(id) { document.querySelector(`[data-msg="${id}"]`)?.scrollIntoView({ block: "center" }); }
