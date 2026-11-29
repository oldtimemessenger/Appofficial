import { icon } from "./icons.js";
import { api } from "./store.js";
import {
  STICKER_PACKS,
  getPersonalAvatarStickers,
  getRecentStickers,
  rememberRecentSticker,
  searchStickers,
  renderStickerMarkup,
  formatStickerToken,
} from "./oldtime-stickers.js";
import { renderModernEmojiHtml } from "./modern-emoji-art.js";
import {
  hasCreatedUserAvatar,
  getUserAvatarConfig,
  renderUserAvatarCircleHtml,
  openAvatarStudio,
} from "./avatar-studio.js";

const groups = [
  ["Smileys", "Faces and feelings", "😀 😃 😄 😁 😆 😅 😂 🤣 🥲 😊 😇 🙂 🙃 😉 😌 😍 🥰 😘 😗 😙 😚 😋 😛 😝 😜 🤪 🤨 🧐 🤓 😎 🥸 🤩 🥳 😏 😒 😞 😔 😟 😕 🙁 ☹️ 😣 😖 😫 😩 🥺 😢 😭 😤 😠 😡 🤬 🤯 😳 🥵 🥶 😱 😨 😰 😥 😓 🤗 🤔 🫣 🤭 🫢 🫡 🤫 🫠 🤥 😶 😶‍🌫️ 😐 😑 😬 🙄 😯 😦 😧 😮 😲 🥱 😴 🤤 😪 😮‍💨 😵 😵‍💫 🤐 🥴 🤢 🤮 🤧 😷 🤒 🤕 🤑 🤠 😈 👿 👻 💀 ☠️ 👽 🤖 💩"],
  ["People", "People and gestures", "👋 🤚 🖐️ ✋ 🖖 🫶 👌 🤌 🤏 ✌️ 🤞 🫰 🤟 🤘 🤙 👈 👉 👆 🖕 👇 ☝️ 👍 👎 ✊ 👊 🤛 🤜 👏 🙌 👐 🤲 🙏 ✍️ 💅 🤳 💪 🦵 🦶 👂 👃 👶 👧 🧒 👦 👩 🧑 👨 👵 🧓 👴 🙍 🙎 🙅 🙆 💁 🙋 🧏 🙇 🤦 🤷 👮 👷 💂 🕵️ 👩‍⚕️ 👨‍⚕️ 👩‍🎓 👨‍🎓 👩‍💻 👨‍💻 👩‍🚀 👨‍🚀 🧕 👳 🧔 👱 🤰 🤱 👼 🎅 🤶 🧑‍🎄 🦸 🦹 🧙 🧚 🧛 🧜 🧝 🧞 🧟 💆 💇 🚶 🧍 🧎 🏃 💃 🕺 🧘 🏄 🏊 🚴 🏋️ 🤸 👩‍❤️‍👨 👩‍❤️‍👩 👨‍❤️‍👨 👨‍👩‍👧‍👦 👩‍👩‍👦 👨‍👨‍👧"],
  ["Nature", "Animals and nature", "🐶 🐱 🐭 🐹 🐰 🦊 🐻 🐼 🐻‍❄️ 🐨 🐯 🦁 🐮 🐷 🐸 🐵 🙈 🙉 🙊 🐔 🐧 🐦 🦆 🦅 🦉 🦇 🐺 🐗 🐴 🦄 🐝 🐛 🦋 🐌 🐞 🐜 🪲 🕷️ 🦂 🐢 🐍 🦎 🦖 🦕 🐙 🦑 🦐 🦞 🦀 🐠 🐟 🐬 🐳 🦈 🐊 🐘 🦒 🦓 🦍 🦧 🦣 🐪 🦙 🐑 🐐 🦌 🐕 🐈 🐓 🦃 🦚 🦜 🦢 🦩 🕊️ 🐇 🦝 🦨 🦡 🦦 🦥 🐁 🐿️ 🦔 🌵 🎄 🌲 🌳 🌴 🪴 🌱 🌿 ☘️ 🍀 🎍 🎋 🍃 🍂 🍁 🍄 🐚 🌾 💐 🌷 🌹 🥀 🌺 🌸 🌼 🌻 🌞 🌝 🌛 🌜 🌚 🌕 🌙 ⭐ 🌟 ✨ ⚡ ☄️ 💥 🔥 🌈 ☀️ 🌤️ ☁️ 🌧️ ⛈️ ❄️ ☃️ 💨 💧 🌊"],
  ["Food", "Food and drink", "🍏 🍎 🍐 🍊 🍋 🍌 🍉 🍇 🍓 🫐 🍈 🍒 🍑 🥭 🍍 🥥 🥝 🍅 🍆 🥑 🥦 🥬 🥒 🌶️ 🫑 🌽 🥕 🫒 🧄 🧅 🥔 🍠 🥐 🥯 🍞 🥖 🥨 🧀 🥚 🍳 🧈 🥞 🧇 🥓 🥩 🍗 🍖 🌭 🍔 🍟 🍕 🫓 🥪 🥙 🧆 🌮 🌯 🫔 🥗 🥘 🫕 🍝 🍜 🍲 🍛 🍣 🍱 🥟 🦪 🍤 🍙 🍚 🍘 🍥 🥠 🥮 🍢 🍡 🍧 🍨 🍦 🥧 🧁 🍰 🎂 🍮 🍭 🍬 🍫 🍿 🍩 🍪 🌰 🥜 🍯 🥛 🍼 ☕ 🍵 🧃 🥤 🧋 🍶 🍺 🍻 🥂 🍷 🥃 🍸 🍹 🍾 🧊"],
  ["Activities", "Sports and celebrations", "⚽ 🏀 🏈 ⚾ 🥎 🎾 🏐 🏉 🥏 🎱 🏓 🏸 🏒 🏑 🥍 🏏 🥅 ⛳ 🪁 🏹 🎣 🤿 🥊 🥋 🎽 🛹 🛼 🛷 ⛸️ 🥌 🎿 ⛷️ 🏂 🪂 🏆 🥇 🥈 🥉 🏅 🎖️ 🎗️ 🎫 🎟️ 🎪 🤹 🎭 🩰 🎨 🎬 🎤 🎧 🎼 🎹 🥁 🎷 🎺 🎸 🪕 🎻 🎲 ♟️ 🎯 🎳 🎮 🎰 🧩 🎉 🎊 🎈 🎁 🎀 🪅 🪩"],
  ["Travel", "Travel and places", "🚗 🚕 🚙 🚌 🚎 🏎️ 🚓 🚑 🚒 🚐 🛻 🚚 🚛 🚜 🛵 🏍️ 🛺 🚲 🛴 🚨 🚔 🚍 🚘 🚖 🚡 🚠 🚟 🚃 🚋 🚞 🚝 🚄 🚅 🚈 🚂 🚆 🚇 🚊 🚉 ✈️ 🛫 🛬 🛩️ 💺 🛰️ 🚀 🛸 🚁 🛶 ⛵ 🚤 🛥️ 🛳️ ⛴️ 🚢 ⚓ 🛟 🗺️ 🗿 🗽 🗼 🏰 🏯 🏟️ 🎡 🎢 🎠 ⛲ ⛱️ 🏖️ 🏝️ 🏜️ 🌋 ⛰️ 🏔️ 🗻 🏕️ 🛖 🏠 🏡 🏘️ 🏚️ 🏗️ 🏭 🏢 🏬 🏣 🏥 🏦 🏨 🏪 🏫 🏩 💒 🏛️ ⛪ 🕌 🕍 🛕 🕋 ⛩️ 🛤️ 🛣️ 🌅 🌄 🌠 🎇 🎆 🌇 🌆 🏙️ 🌃 🌌 🌉"],
  ["Objects", "Objects and tools", "⌚ 📱 💻 ⌨️ 🖥️ 🖨️ 🖱️ 💽 💾 💿 📀 📷 📸 📹 🎥 📞 ☎️ 📺 📻 🎙️ 🎚️ ⏱️ ⏰ ⌛ 🔋 🔌 💡 🔦 🕯️ 🧯 🛢️ 💸 💵 💴 💶 💷 🪙 💰 💳 💎 ⚖️ 🧰 🔧 🔨 ⚒️ 🛠️ ⛏️ 🪛 🔩 ⚙️ 🧱 ⛓️ 🧲 🪜 🧪 🧫 🧬 🔬 🔭 📡 💉 💊 🩹 🩺 🚪 🪞 🪟 🛏️ 🛋️ 🪑 🚽 🚿 🛁 🧴 🪥 🧹 🧺 🧻 🪣 🧼 🧽 🛍️ 🛒 🎒 👜 👛 👝 🧳 🌂 ☂️ 🧵 🪡 🧶 👓 🕶️ 🥽 🥼 🦺 👔 👕 👖 🧣 🧤 🧥 🧦 👗 👚 👙 👟 👞 👠 👡 👢 👑 💍 💄 📚 📖 📝 ✏️ 🖊️ 📌 📍 📎 ✂️ 🔒 🔓 🔑 🗝️ 📧 ✉️ 📦"],
  ["Symbols", "Hearts and symbols", "❤️ 🧡 💛 💚 💙 💜 🖤 🤍 🤎 🩷 🩵 🩶 💔 ❤️‍🔥 ❤️‍🩹 ❣️ 💕 💞 💓 💗 💖 💘 💝 💟 ☮️ ✝️ ☪️ 🕉️ ☸️ ✡️ 🔯 🕎 ☯️ ☦️ 🛐 ♈ ♉ ♊ ♋ ♌ ♍ ♎ ♏ ♐ ♑ ♒ ♓ 🆔 ⚛️ 🈳 🈹 🈺 🈯 ✅ ☑️ ✔️ ❌ ❎ ➕ ➖ ➗ ✖️ ♾️ 💯 🔱 ⚜️ 🔔 🔕 📣 📢 💬 💭 🗯️ ♠️ ♣️ ♥️ ♦️ 🃏 🎴 🀄 🔴 🟠 🟡 🟢 🔵 🟣 ⚫ ⚪ 🟤 🔺 🔻 🔸 🔹 🔶 🔷 🔳 🔲 ▪️ ▫️ ◼️ ◻️ ⬛ ⬜ 🟧 🟨 🟩 🟦 🟪 🟥 🟫 🆘 🆕 🆗 🆒 🆓 🔝 🔜 🔙 🔚 🔛"],
];
const codes = "AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW EU UN";
const names = typeof Intl.DisplayNames === "function" ? new Intl.DisplayNames(["en"], { type: "region" }) : null;
const emojiKeywords = {
  "😀": "grin smile happy", "😃": "smile happy grin", "😄": "laugh smile happy", "😁": "grin teeth smile",
  "😆": "laugh haha lol", "😅": "sweat laugh nervous", "😂": "laugh joy cry tears lol haha", "🤣": "rofl laugh floor lol",
  "🥲": "smile tear proud", "😊": "blush smile warm happy", "😇": "angel halo innocent", "🙂": "slight smile",
  "😉": "wink flirt", "😍": "heart eyes love crush", "🥰": "love hearts adore", "😘": "kiss love",
  "😎": "cool sunglasses", "🤩": "star struck excited", "🥳": "party celebrate birthday", "😏": "smirk",
  "🥺": "pleading puppy eyes cute", "😢": "cry sad tear", "😭": "sob cry loud tears", "😤": "triumph mad huff",
  "😠": "angry mad", "😡": "rage angry red", "🤯": "mind blown shocked", "😳": "flushed embarrassed",
  "🥵": "hot heat", "🥶": "cold freeze", "😱": "scream shock scared", "🤗": "hug warm",
  "🤔": "think hmm wonder", "🤭": "giggle oops", "🤫": "shh quiet secret", "🙄": "eye roll",
  "😮": "wow surprised open mouth", "😲": "astonished shock", "😴": "sleep tired zzz", "🤤": "drool yummy",
  "😈": "devil mischievous", "👻": "ghost boo", "💀": "skull dead rip", "🤡": "clown", "💩": "poop",
  "👋": "wave hi hello bye", "🫶": "heart hands love", "👌": "ok nice", "✌️": "peace victory",
  "🤞": "fingers crossed luck", "🤙": "call me shaka", "👍": "thumbs up like yes good", "👎": "thumbs down dislike no",
  "👏": "clap applause bravo", "🙌": "raised hands hooray praise", "🙏": "pray please thank you", "💪": "muscle strong flex",
  "🔥": "fire lit hot flame", "✨": "sparkles magic shine", "⭐": "star", "🌟": "glowing star",
  "💥": "boom explosion", "⚡": "lightning zap", "🌈": "rainbow", "☀️": "sun sunny", "🌙": "moon night",
  "❤️": "red heart love", "🧡": "orange heart", "💛": "yellow heart", "💚": "green heart",
  "💙": "blue heart", "💜": "purple heart", "🖤": "black heart", "🤍": "white heart", "🩷": "pink heart",
  "💔": "broken heart sad", "❤️‍🔥": "heart on fire", "💕": "two hearts love", "💖": "sparkling heart",
  "💯": "100 hundred perfect", "🎉": "party popper confetti celebrate", "🎊": "confetti", "🎁": "gift present",
  "🎈": "balloon", "🏆": "trophy win", "🥇": "first gold medal", "🎵": "music note", "🎶": "music notes",
  "📷": "camera photo", "📸": "camera flash selfie", "🍕": "pizza food", "🍔": "burger", "☕": "coffee",
  "🐶": "dog puppy", "🐱": "cat kitty", "🦋": "butterfly", "🌹": "rose flower", "🌸": "cherry blossom flower",
  "✅": "check yes done", "❌": "cross no cancel", "👀": "eyes look",
};
const entries = groups.flatMap(([category, label, list]) => list.split(" ").map(emoji => ({
  emoji,
  category,
  name: `${label} ${emojiKeywords[emoji] || ""} ${emoji}`,
})));
const flagCodes = [...new Set([...codes.split(" "), "AC", "CP", "CQ", "DG", "EA", "IC", "TA"])].sort();
entries.push(...flagCodes.map(code => ({ emoji: [...code].map(c => String.fromCodePoint(c.charCodeAt(0) + 127397)).join(""), category: "Flags", name: `${names?.of(code) || code} flag ${code}` })));
entries.push(...["🏳️", "🏴", "🏁", "🚩", "🏳️‍🌈", "🏳️‍⚧️", "🏴‍☠️"].map(emoji => ({ emoji, category: "Flags", name: `Special flag ${emoji}` })));
entries.push(...[["England", "gbeng"], ["Scotland", "gbsct"], ["Wales", "gbwls"]].map(([name, tag]) => ({
  emoji: "🏴" + [...tag].map(char => String.fromCodePoint(0xE0000 + char.charCodeAt(0))).join("") + String.fromCodePoint(0xE007F),
  category: "Flags", name: `${name} flag`
})));
export const emojiFlags = Object.freeze(entries.filter(entry => entry.category === "Flags").map(entry => entry.emoji));

const CLOCK_ICON_SVG = `<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/></svg>`;
const STAR_ICON_SVG = `<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2.5 15 8.6 21.7 9.6 16.8 14.3 18 21 12 17.8 6 21 7.2 14.3 2.3 9.6 9 8.6 12 2.5"/></svg>`;

const categoryIconMarkup = {
  Favorites: STAR_ICON_SVG,
  Recent: CLOCK_ICON_SVG,
  Smileys: renderModernEmojiHtml("😀"),
  People: renderModernEmojiHtml("👋"),
  Nature: renderModernEmojiHtml("🔥"),
  Food: "☕",
  Activities: renderModernEmojiHtml("🎉"),
  Travel: "🚀",
  Objects: "💡",
  Symbols: renderModernEmojiHtml("❤️"),
  Flags: renderModernEmojiHtml("🇺🇸"),
};

let closePicker = null;
export const RECENT_DEFAULT_MIN = 16;

// Pickers offer the default yellow style, including older recents/favorites.
// Do not rewrite text already posted or sent by users.
export function defaultEmoji(emoji) { return emoji.replace(/\p{Emoji_Modifier}/gu, ""); }
export function defaultEmojiList(items, limit) {
  return [...new Set(items.filter(item => typeof item === "string").map(defaultEmoji))].slice(0, limit);
}

export function rememberRecentEmoji(emoji) {
  const clean = defaultEmoji(String(emoji || ""));
  if (!clean) return;
  const savedPreferences = api.cloudAccountState()?.emojiPreferences || {};
  const existingRecent = defaultEmojiList(Array.isArray(savedPreferences.recent) ? savedPreferences.recent : [], 32);
  const existingFavorites = defaultEmojiList(Array.isArray(savedPreferences.favorites) ? savedPreferences.favorites : [], 128);
  const nextRecent = [clean, ...existingRecent.filter(item => item !== clean)].slice(0, 32);
  void api.updateCloudAccountState({ emojiPreferences: { recent: nextRecent, favorites: existingFavorites } }).catch(() => {});
}

export function closeEmojiPicker() { closePicker?.(); }

export function openEmojiPicker(target, onChange = () => {}, options = {}) {
  closeEmojiPicker();
  const savedPreferences = api.cloudAccountState()?.emojiPreferences || {};
  let recent = defaultEmojiList(Array.isArray(savedPreferences.recent) ? savedPreferences.recent : [], 32);
  let favorites = defaultEmojiList(Array.isArray(savedPreferences.favorites) ? savedPreferences.favorites : [], 128);
  const saveEmojiPreferences = () => {
    void api.updateCloudAccountState({ emojiPreferences: { recent, favorites } }).catch(error => {
      window.dispatchEvent(new CustomEvent("oldtime-account-state-error", {
        detail: { message: error?.message || "Emoji preferences could not be saved online." },
      }));
    });
  };
  const chat = !!options.chat;
  const selectOnly = !!options.selectOnly;
  const stickersEnabled = !selectOnly && options.stickers !== false;
  let activeView = stickersEnabled && options.defaultTab === "stickers" ? "stickers" : "emojis";
  let activePackId = options.packId || STICKER_PACKS[0].id;

  const layer = document.createElement("div");
  layer.className = `emoji-overlay ot-stk-overlay${chat ? " chat-emoji-overlay" : ""}`;
  layer.innerHTML = `<section class="emoji-panel ot-stk-panel${chat ? " chat-emoji-panel" : ""}" role="dialog" aria-modal="true" aria-label="Stickers and emoji picker">
    <div class="ot-stk-grab-wrap"><div class="ot-stk-grab"></div></div>
    <div class="ot-stk-search-bar emoji-search-row${chat ? " chat-emoji-search-row" : ""}">
      <span class="ot-stk-search-ic" aria-hidden="true">${icon("search")}</span>
      <input class="ot-stk-search-input emoji-search${chat ? " chat-emoji-search" : ""}" type="search" aria-label="Search stickers and emojis" placeholder="${activeView === "stickers" ? "Search stickers" : "Search emojis"}" />
      <button type="button" class="ot-stk-close-btn emoji-close chat-emoji-close" aria-label="Close picker">${icon("close")}</button>
    </div>
    ${stickersEnabled ? `<div class="ot-stk-pack-bar" role="tablist" aria-label="Sticker packs and emojis"></div>` : ""}
    <div class="ot-stk-pack-meta" hidden>
      <span class="ot-stk-pack-title"></span>
      <span class="ot-stk-pack-count"></span>
    </div>
    <div class="emoji-grid${chat ? " chat-emoji-grid" : ""}" aria-live="polite"></div>
    <div class="emoji-picker-footer">
      <div class="emoji-categories${chat ? " chat-emoji-categories" : ""}" role="tablist" aria-label="Emoji categories"></div>
    </div>
  </section>`;

  (options.container || document.body).appendChild(layer);
  for (const type of ["touchstart", "touchmove", "touchend", "pointerdown", "pointermove", "pointerup"]) {
    layer.addEventListener(type, event => event.stopPropagation(), { passive: true });
  }
  const viewport = window.visualViewport;
  const fitViewport = () => {
    if (!viewport) return;
    layer.style.top = `${Math.max(0, viewport.offsetTop)}px`;
    layer.style.height = `${viewport.height}px`;
    layer.style.bottom = "auto";
  };
  viewport?.addEventListener("resize", fitViewport);
  viewport?.addEventListener("scroll", fitViewport);
  fitViewport();

  const previous = document.activeElement;
  const targetFocused = Boolean(target && document.activeElement === target);
  const valueLen = target?.value?.length ?? 0;
  const start = targetFocused && typeof target?.selectionStart === "number" ? target.selectionStart : valueLen;
  const end = targetFocused && typeof target?.selectionEnd === "number" ? target.selectionEnd : start;
  let cursor = start;
  let replaceEnd = end;
  let favoriteHold = null;
  let suppressClickUntil = 0;
  const cancelFavoriteHold = () => { clearTimeout(favoriteHold); favoriteHold = null; };

  let category = options.category === "Smileys" ? "Smileys" : recent.length >= RECENT_DEFAULT_MIN ? "Recent" : "Smileys";
  const search = layer.querySelector(".ot-stk-search-input");
  const packBar = layer.querySelector(".ot-stk-pack-bar");
  const packMeta = layer.querySelector(".ot-stk-pack-meta");
  const packTitle = layer.querySelector(".ot-stk-pack-title");
  const packCount = layer.querySelector(".ot-stk-pack-count");
  const grid = layer.querySelector(".emoji-grid");
  const footer = layer.querySelector(".emoji-picker-footer");
  const tabs = layer.querySelector(".emoji-categories");

  const remember = emoji => {
    recent = [emoji, ...recent.filter(e => e !== emoji)].slice(0, 32);
    saveEmojiPreferences();
  };

  const close = () => {
    cancelFavoriteHold();
    layer.remove();
    document.removeEventListener("keydown", keydown);
    viewport?.removeEventListener("resize", fitViewport);
    viewport?.removeEventListener("scroll", fitViewport);
    closePicker = null;
    if (target?.isConnected) { target.focus(); target.setSelectionRange?.(cursor, cursor); }
    else if (previous?.isConnected) previous.focus();
    queueMicrotask(() => window.dispatchEvent(new Event("oldtime-emoji-closed")));
  };

  const insertIntoTarget = text => {
    if (target && "value" in target) {
      const currentVal = String(target.value || "");
      const safeStart = Math.max(0, Math.min(cursor, currentVal.length));
      const safeEnd = Math.max(safeStart, Math.min(replaceEnd, currentVal.length));
      try {
        if (typeof target.setRangeText === "function") {
          target.setRangeText(text, safeStart, safeEnd, "end");
          cursor = typeof target.selectionEnd === "number" ? target.selectionEnd : safeStart + text.length;
        } else {
          target.value = currentVal.slice(0, safeStart) + text + currentVal.slice(safeEnd);
          cursor = safeStart + text.length;
        }
      } catch {
        target.value = currentVal.slice(0, safeStart) + text + currentVal.slice(safeEnd);
        cursor = safeStart + text.length;
      }
      replaceEnd = cursor;
      target.dispatchEvent(new Event("input", { bubbles: true }));
      target.dispatchEvent(new Event("change", { bubbles: true }));
      onChange(target.value);
      return true;
    }
    return false;
  };

  const chooseEmoji = emoji => {
    emoji = defaultEmoji(emoji);
    remember(emoji);
    if (selectOnly) { close(); onChange(emoji); return; }
    if (!insertIntoTarget(emoji)) onChange(emoji);
  };

  const chooseSticker = sticker => {
    if (!sticker) return;
    rememberRecentSticker(sticker.key);
    if (typeof options.onSticker === "function") {
      close();
      options.onSticker(sticker);
      return;
    }
    const token = formatStickerToken(sticker);
    if (insertIntoTarget(token)) {
      close();
    } else {
      close();
      onChange(token);
    }
  };

  const keydown = e => {
    if (e.key === "Escape") { e.preventDefault(); close(); }
    if (e.key === "Tab") {
      const focusable = [...layer.querySelectorAll("button, input, select")];
      const first = focusable[0], last = focusable.at(-1);
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  };
  closePicker = close;

  const drawPackBar = () => {
    if (!packBar) return;
    packBar.replaceChildren();

    // 1. Modern Emojis tab
    const emojiTab = document.createElement("button");
    emojiTab.type = "button";
    emojiTab.className = "ot-stk-pack-tab";
    emojiTab.title = "Emojis";
    emojiTab.setAttribute("aria-label", "Emojis");
    emojiTab.setAttribute("role", "tab");
    emojiTab.setAttribute("aria-selected", String(activeView === "emojis"));
    emojiTab.innerHTML = renderModernEmojiHtml("😀");
    emojiTab.onclick = () => {
      activeView = "emojis";
      search.value = "";
      search.placeholder = "Search emojis";
      draw();
    };
    packBar.appendChild(emojiTab);

    const divider = document.createElement("span");
    divider.className = "ot-stk-pack-divider";
    divider.setAttribute("aria-hidden", "true");
    packBar.appendChild(divider);

    // 2. Recent stickers tab
    const recentTab = document.createElement("button");
    recentTab.type = "button";
    recentTab.className = "ot-stk-pack-tab";
    recentTab.title = "Recent stickers";
    recentTab.setAttribute("aria-label", "Recent stickers");
    recentTab.setAttribute("role", "tab");
    recentTab.setAttribute("aria-selected", String(activeView === "stickers" && activePackId === "recent"));
    recentTab.innerHTML = CLOCK_ICON_SVG;
    recentTab.onclick = () => {
      activeView = "stickers";
      activePackId = "recent";
      search.value = "";
      search.placeholder = "Search stickers";
      draw();
    };
    packBar.appendChild(recentTab);

    // 2.5. Personal Avatar Stickers tab
    const avatarTab = document.createElement("button");
    avatarTab.type = "button";
    avatarTab.className = "ot-stk-pack-tab";
    avatarTab.title = "My Avatar Stickers";
    avatarTab.setAttribute("aria-label", "My Avatar stickers");
    avatarTab.setAttribute("role", "tab");
    avatarTab.setAttribute("aria-selected", String(activeView === "stickers" && activePackId === "avatar"));
    avatarTab.innerHTML = `<span class="ot-stk-pack-tab-avatar">${renderUserAvatarCircleHtml(getUserAvatarConfig(), { withBackdrop: true })}</span>`;
    avatarTab.onclick = () => {
      activeView = "stickers";
      activePackId = "avatar";
      search.value = "";
      search.placeholder = "Search stickers";
      draw();
      avatarTab.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
    };
    packBar.appendChild(avatarTab);

    // 3. All 9 individual Oldtime sticker packs (with real miniature die-cut previews)
    for (const pack of STICKER_PACKS) {
      const tab = document.createElement("button");
      tab.type = "button";
      tab.className = "ot-stk-pack-tab";
      tab.title = pack.name;
      tab.setAttribute("aria-label", `${pack.name} stickers`);
      tab.setAttribute("role", "tab");
      tab.setAttribute("aria-selected", String(activeView === "stickers" && activePackId === pack.id));
      tab.innerHTML = `<img src="${pack.iconUrl}" alt="" loading="lazy" decoding="async" draggable="false" />`;
      tab.onclick = () => {
        activeView = "stickers";
        activePackId = pack.id;
        search.value = "";
        search.placeholder = "Search stickers";
        draw();
        tab.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
      };
      packBar.appendChild(tab);
    }
  };

  const drawStickersGrid = q => {
    grid.classList.add("is-stickers-mode");
    grid.classList.remove("is-emojis-mode");
    footer.hidden = true;

    let list = [];
    let label = "";
    if (q) {
      list = searchStickers(q);
      label = "Search results";
    } else if (activePackId === "recent") {
      list = getRecentStickers();
      label = "Recent stickers";
    } else if (activePackId === "avatar") {
      list = getPersonalAvatarStickers();
      label = "My Avatar";
    } else {
      const pack = STICKER_PACKS.find(p => p.id === activePackId) || STICKER_PACKS[0];
      list = pack.stickers;
      label = pack.name;
    }

    packMeta.hidden = false;
    packTitle.textContent = label;
    packCount.textContent = list.length ? `${list.length}` : "";

    grid.replaceChildren();

    if (!q && activePackId === "avatar") {
      if (!hasCreatedUserAvatar()) {
        const cta = document.createElement("div");
        cta.className = "ot-stk-avatar-cta-card";
        cta.innerHTML = `
          <div class="ot-stk-avatar-cta-preview">${renderUserAvatarCircleHtml(getUserAvatarConfig(), { withBackdrop: true })}</div>
          <b>Create your Oldtime Avatar</b>
          <p>Customize your look with 120 outfits and unlock 12 animated personal stickers.</p>
          <button type="button" class="ot-stk-avatar-cta-btn">Open Avatar Studio</button>
        `;
        cta.querySelector(".ot-stk-avatar-cta-btn").onclick = () => {
          openAvatarStudio({ onSave: () => draw() });
        };
        grid.appendChild(cta);
      } else {
        const editRow = document.createElement("div");
        editRow.className = "ot-stk-avatar-edit-row";
        editRow.innerHTML = `<span style="font-size:12px;font-weight:700;color:#64748b;">Tap any sticker to send frameless</span><button type="button" class="ot-stk-avatar-edit-btn">Edit Avatar</button>`;
        editRow.querySelector(".ot-stk-avatar-edit-btn").onclick = () => {
          openAvatarStudio({ initialMode: "editor", onSave: () => draw() });
        };
        grid.appendChild(editRow);
      }
    }

    if (!list.length) {
      const empty = document.createElement("div");
      empty.className = "ot-stk-empty";
      empty.textContent = activePackId === "recent" && !q
        ? "Stickers you send will show up here for quick access."
        : "No stickers match that search yet.";
      grid.appendChild(empty);
      return;
    }

    for (const sticker of list) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ot-stk-cell";
      btn.title = sticker.label;
      btn.setAttribute("aria-label", `${sticker.label} sticker`);
      btn.innerHTML = renderStickerMarkup(sticker, { size: "md", decorative: true });
      btn.onclick = () => chooseSticker(sticker);
      grid.appendChild(btn);
    }
  };

  const drawEmojisGrid = q => {
    grid.classList.add("is-emojis-mode");
    grid.classList.remove("is-stickers-mode");
    packMeta.hidden = true;
    footer.hidden = false;

    tabs.replaceChildren();
    tabs.hidden = false;
    const categoryNames = [...(chat ? ["Favorites"] : []), "Recent", ...groups.map(g => g[0]), "Flags"];
    categoryNames.forEach(label => {
      const button = document.createElement("button");
      button.type = "button";
      button.innerHTML = categoryIconMarkup[label] || label;
      button.title = label;
      button.setAttribute("aria-label", label);
      button.setAttribute("role", "tab");
      button.setAttribute("aria-selected", String(label === category));
      button.onclick = () => { category = label; search.value = ""; draw(); };
      tabs.appendChild(button);
    });

    const favoriteEntries = favorites.map(emoji => entries.find(e => e.emoji === emoji) || { emoji, name: emoji, category: "Favorites" });
    const source = q
      ? (chat && category === "Favorites" ? favoriteEntries : entries).filter(e => e.name.toLowerCase().includes(q) || e.category.toLowerCase().includes(q))
      : chat && category === "Favorites"
        ? favoriteEntries
        : category === "Recent"
          ? recent.map(emoji => entries.find(e => e.emoji === emoji) || { emoji, name: emoji, category: "Recent" })
          : entries.filter(e => e.category === category);

    grid.replaceChildren();
    source.forEach(entry => {
      const emoji = entry.emoji;
      const button = document.createElement("button");
      button.type = "button";
      button.className = entry.category === "Flags" ? "emoji emoji-flag" : "emoji";
      button.dataset.emoji = emoji;
      button.innerHTML = renderModernEmojiHtml(emoji);
      button.title = entry.name;
      button.setAttribute("aria-label", entry.name);
      button.onclick = () => {
        if (Date.now() < suppressClickUntil) return;
        chooseEmoji(emoji);
      };
      if (chat) {
        const tile = document.createElement("div");
        tile.className = "emoji-tile";
        tile.appendChild(button);
        const toggleFavorite = () => {
          cancelFavoriteHold();
          suppressClickUntil = Date.now() + 800;
          favorites = favorites.includes(emoji) ? favorites.filter(item => item !== emoji) : [emoji, ...favorites].slice(0, 128);
          saveEmojiPreferences();
          draw();
        };
        button.setAttribute("aria-description", "Touch and hold or right-click to add or remove this emoji from Favorites.");
        button.onpointerdown = event => {
          if (event.button !== 0) return;
          cancelFavoriteHold();
          const { clientX: x, clientY: y } = event;
          button.onpointermove = movement => {
            if (Math.hypot(movement.clientX - x, movement.clientY - y) > 12) cancelFavoriteHold();
          };
          favoriteHold = setTimeout(toggleFavorite, 550);
        };
        button.onpointerup = button.onpointercancel = button.onpointerleave = cancelFavoriteHold;
        button.oncontextmenu = event => {
          event.preventDefault();
          if (Date.now() >= suppressClickUntil) toggleFavorite();
        };
        grid.appendChild(tile);
      } else {
        grid.appendChild(button);
      }
    });

    if (!source.length) {
      const empty = document.createElement("div");
      empty.className = "ot-stk-empty";
      if (chat && category === "Favorites" && !q) empty.textContent = "Touch and hold an emoji to save it here.";
      else empty.textContent = category === "Recent" && !q ? "Your recently used emoji will appear here." : "No emoji found.";
      grid.appendChild(empty);
    }
  };

  const draw = () => {
    const q = search.value.trim().toLowerCase();
    search.placeholder = activeView === "stickers" ? "Search stickers" : "Search emojis";
    drawPackBar();
    if (activeView === "stickers" && stickersEnabled) {
      drawStickersGrid(q);
    } else {
      drawEmojisGrid(q);
    }
  };

  let gridTouchStart = null;
  grid.addEventListener("touchstart", event => {
    if (event.touches.length !== 1) { gridTouchStart = null; return; }
    gridTouchStart = { x: event.touches[0].clientX, y: event.touches[0].clientY };
  }, { passive: true });
  grid.addEventListener("touchend", event => {
    if (search.value.trim() || !gridTouchStart) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - gridTouchStart.x;
    const dy = touch.clientY - gridTouchStart.y;
    gridTouchStart = null;
    if (Math.abs(dx) < 64 || Math.abs(dy) > 56) return;

    if (activeView === "stickers" && stickersEnabled) {
      const packOrder = ["recent", "avatar", ...STICKER_PACKS.map(p => p.id)];
      const idx = packOrder.indexOf(activePackId);
      const nextIdx = Math.max(0, Math.min(packOrder.length - 1, idx + (dx < 0 ? 1 : -1)));
      if (nextIdx === idx) return;
      activePackId = packOrder[nextIdx];
      draw();
      return;
    }

    const categories = [...(chat ? ["Favorites"] : []), "Recent", ...groups.map(group => group[0]), "Flags"];
    const index = categories.indexOf(category);
    const nextIndex = Math.max(0, Math.min(categories.length - 1, index + (dx < 0 ? 1 : -1)));
    if (nextIndex === index) return;
    category = categories[nextIndex];
    draw();
    [...tabs.querySelectorAll("button")].find(button => button.getAttribute("aria-label") === category)?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  }, { passive: true });

  search.oninput = draw;
  layer.querySelector(".emoji-close").onclick = close;
  layer.onclick = e => { if (e.target === layer) close(); };
  document.addEventListener("keydown", keydown);
  draw();
  if (!chat && activeView !== "stickers") search.focus();
}
