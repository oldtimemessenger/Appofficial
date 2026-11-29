// Real-time Translation Engine for Posts, Community, Place Reviews, & Stories (Twitter/X + Instagram Story Sheet)

export const SUPPORTED_LANGUAGES = [
  { code: "en", label: "English" },
  { code: "es", label: "Spanish" },
  { code: "fr", label: "French" },
  { code: "it", label: "Italian" },
  { code: "pt", label: "Portuguese" },
  { code: "ht", label: "Haitian Creole" },
  { code: "de", label: "German" },
  { code: "ar", label: "Arabic" },
  { code: "ja", label: "Japanese" },
  { code: "ko", label: "Korean" },
  { code: "zh-CN", label: "Chinese" },
  { code: "hi", label: "Hindi" },
  { code: "ru", label: "Russian" },
];

const LANG_NAMES = {
  en: "English",
  es: "Spanish",
  fr: "French",
  it: "Italian",
  pt: "Portuguese",
  ht: "Haitian Creole",
  de: "German",
  ar: "Arabic",
  ja: "Japanese",
  ko: "Korean",
  zh: "Chinese",
  "zh-cn": "Chinese",
  "zh-tw": "Chinese",
  hi: "Hindi",
  ru: "Russian",
  nl: "Dutch",
  tr: "Turkish",
  vi: "Vietnamese",
  th: "Thai",
  pl: "Polish",
  sv: "Swedish",
  el: "Greek",
  he: "Hebrew",
  id: "Indonesian",
  tl: "Tagalog",
};

const TRANSLATE_GLYPH = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h9M8.5 3v2M5.5 5c.6 3.7 2.8 7 6.5 9M11.5 5c-.7 3.4-2.8 6.8-6.5 9.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M13.5 19l3.3-8.5L20 19M14.7 16.4h4.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const translationCache = new Map();
const PREF_KEY = "oldtime_translate_target_lang";

export function preferredTargetLanguage() {
  try {
    const saved = localStorage.getItem(PREF_KEY);
    if (saved) return saved;
  } catch {}
  const nav = String(navigator?.language || "en").split("-")[0].toLowerCase();
  return LANG_NAMES[nav] ? nav : "en";
}

export function setPreferredTargetLanguage(code) {
  try { localStorage.setItem(PREF_KEY, code); } catch {}
}

export function languageDisplayName(code) {
  const key = String(code || "").toLowerCase();
  return LANG_NAMES[key] || LANG_NAMES[key.split("-")[0]] || (code ? code.toUpperCase() : "Detected language");
}

function guessLooksEnglish(text) {
  const clean = String(text || "").trim();
  if (!clean) return true;
  if (/[^\u0000-\u007F]/.test(clean.replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF\u2018-\u201F\u2026\u2013\u2014]/gu, ""))) {
    return false;
  }
  const lower = clean.toLowerCase();
  const nonEnWords = /\b(hola|gracias|buenos|porque|quiero|como|estoy|muy|bonjour|merci|avec|pour|suis|ciao|voglio|sbrigati|perch[eé]|sempre|obrigado|voce|voc[eê]|mwen|kijan|bonjou|danke|nicht|schon|ich|und)\b/i;
  return !nonEnWords.test(lower);
}

export function smartDefaultTargetFor(text) {
  const pref = preferredTargetLanguage();
  if (pref === "en" && guessLooksEnglish(text)) {
    return "es";
  }
  return pref;
}

export async function translateText(rawText, targetLang = preferredTargetLanguage(), sourceLang = "auto") {
  const text = String(rawText || "").trim();
  if (!text) return { translatedText: "", detectedLang: "en", targetLang };
  const target = String(targetLang || "en").trim() || "en";
  const cacheKey = `${sourceLang}:${target}:${text}`;
  if (translationCache.has(cacheKey)) {
    return translationCache.get(cacheKey);
  }

  let result = null;
  try {
    const res = await fetch("/api/translate", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text, targetLang: target, sourceLang }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.translatedText) {
        result = {
          translatedText: String(data.translatedText).trim(),
          detectedLang: String(data.detectedLang || "auto").toLowerCase(),
          targetLang: target,
        };
      }
    }
  } catch {}

  if (!result) {
    try {
      const gtxUrl = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(sourceLang)}&tl=${encodeURIComponent(target)}&dt=t&q=${encodeURIComponent(text.slice(0, 1500))}`;
      const res = await fetch(gtxUrl);
      if (res.ok) {
        const data = await res.json();
        const joined = Array.isArray(data?.[0])
          ? data[0].map(seg => (Array.isArray(seg) ? String(seg[0] || "") : "")).join("").trim()
          : "";
        if (joined) {
          result = {
            translatedText: joined,
            detectedLang: typeof data?.[2] === "string" && data[2] ? data[2].toLowerCase() : "auto",
            targetLang: target,
          };
        }
      }
    } catch {}
  }

  if (!result) {
    try {
      const mmSource = sourceLang === "auto" ? "autodetect" : sourceLang;
      const mmUrl = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text.slice(0, 480))}&langpair=${encodeURIComponent(mmSource)}|${encodeURIComponent(target)}`;
      const res = await fetch(mmUrl);
      if (res.ok) {
        const data = await res.json();
        if (data?.responseData?.translatedText) {
          result = {
            translatedText: String(data.responseData.translatedText).trim(),
            detectedLang: String(data?.responseData?.detectedLanguage || "auto").toLowerCase(),
            targetLang: target,
          };
        }
      }
    } catch {}
  }

  if (!result) {
    throw new Error("Could not translate right now. Try again in a moment.");
  }

  translationCache.set(cacheKey, result);
  return result;
}

function escapeAttr(value) {
  return String(value ?? "").replace(/[&<>"']/g, ch => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[ch]));
}

export function renderInlineTranslateControl({
  id,
  text,
  surface = "community",
  label = "Translate post",
}) {
  const clean = String(text || "").trim();
  if (clean.length < 2) return "";
  return `<div class="ot-translate-wrap is-${escapeAttr(surface)}" data-ot-translate-box="${escapeAttr(id)}">
    <button type="button" class="ot-translate-trigger" data-ot-translate-btn="${escapeAttr(id)}" data-ot-translate-text="${escapeAttr(clean)}" data-ot-translate-surface="${escapeAttr(surface)}" aria-expanded="false">
      ${TRANSLATE_GLYPH}<span>${escapeAttr(label)}</span>
    </button>
    <div class="ot-translate-output" data-ot-translate-output hidden></div>
  </div>`;
}

export function bindInlineTranslations(root, { esc = escapeAttr, toast } = {}) {
  if (!root) return;
  root.querySelectorAll("[data-ot-translate-btn]").forEach(btn => {
    if (btn.dataset.otTranslateBound === "true") return;
    btn.dataset.otTranslateBound = "true";

    const box = btn.closest("[data-ot-translate-box]");
    const output = box?.querySelector("[data-ot-translate-output]");
    const sourceText = btn.dataset.otTranslateText || "";
    const surface = btn.dataset.otTranslateSurface || "community";
    let showing = false;
    let activeTarget = smartDefaultTargetFor(sourceText);

    const runTranslate = async targetCode => {
      if (!output) return;
      btn.disabled = true;
      btn.classList.add("is-loading");
      const labelSpan = btn.querySelector("span");
      const origLabel = labelSpan?.textContent || "Translate post";
      if (labelSpan) labelSpan.textContent = "Translating…";
      try {
        let res = await translateText(sourceText, targetCode);
        // If auto-detected language already matches target and text is unchanged, auto-flip to Spanish (or English) so user always sees a real translation
        if (res.detectedLang === targetCode && res.translatedText.toLowerCase() === sourceText.toLowerCase()) {
          const altTarget = targetCode === "en" ? "es" : "en";
          res = await translateText(sourceText, altTarget);
          targetCode = altTarget;
        }
        activeTarget = targetCode;
        showing = true;
        const fromName = languageDisplayName(res.detectedLang);
        const toName = languageDisplayName(res.targetLang);
        output.hidden = false;
        output.innerHTML = `
          <div class="ot-translate-meta">
            <span>Translated from <b>${esc(fromName)}</b> to</span>
            <select class="ot-translate-lang-select" aria-label="Translation language">
              ${SUPPORTED_LANGUAGES.map(lang => `<option value="${esc(lang.code)}" ${lang.code === res.targetLang ? "selected" : ""}>${esc(lang.label)}</option>`).join("")}
            </select>
          </div>
          <p class="ot-translate-body">${esc(res.translatedText)}</p>
        `;
        const select = output.querySelector(".ot-translate-lang-select");
        if (select) {
          select.onclick = e => e.stopPropagation();
          select.onchange = e => {
            e.stopPropagation();
            const chosen = select.value;
            setPreferredTargetLanguage(chosen);
            void runTranslate(chosen);
          };
        }
        if (labelSpan) labelSpan.textContent = surface === "review" ? "See original" : "Show original";
        btn.setAttribute("aria-expanded", "true");
        btn.classList.add("is-translated");
      } catch (err) {
        if (labelSpan) labelSpan.textContent = origLabel;
        toast?.(err?.message || "Could not translate right now.");
      } finally {
        btn.disabled = false;
        btn.classList.remove("is-loading");
      }
    };

    btn.addEventListener("click", event => {
      event.preventDefault();
      event.stopPropagation();
      if (showing && output) {
        showing = false;
        output.hidden = true;
        const labelSpan = btn.querySelector("span");
        if (labelSpan) labelSpan.textContent = surface === "review" ? "Translate" : "Translate post";
        btn.setAttribute("aria-expanded", "false");
        btn.classList.remove("is-translated");
        return;
      }
      void runTranslate(activeTarget);
    });
  });
}

// Story Translation White Bottom Sheet matching IMG_6593_5f8aab04.png
export function openStoryTranslationSheet({
  storyText,
  parent = document.body,
  esc = escapeAttr,
  onOpen,
  onClose,
  toast,
}) {
  const cleanText = String(storyText || "").trim();
  if (!cleanText) {
    toast?.("No text to translate on this story.");
    return;
  }
  document.getElementById("ot-story-translate-backdrop")?.remove();
  onOpen?.();

  let targetLang = smartDefaultTargetFor(cleanText);
  const backdrop = document.createElement("div");
  backdrop.id = "ot-story-translate-backdrop";
  backdrop.className = "ot-story-translate-backdrop";
  backdrop.setAttribute("role", "dialog");
  backdrop.setAttribute("aria-modal", "true");
  backdrop.setAttribute("aria-label", "Story translation");
  parent.appendChild(backdrop);

  const close = () => {
    backdrop.remove();
    onClose?.();
  };

  backdrop.addEventListener("click", event => {
    event.stopPropagation();
    if (event.target === backdrop) close();
  });

  const renderState = ({ loading = false, error = "", detectedLang = "", translatedText = "" } = {}) => {
    const langLabel = detectedLang ? `Original (${languageDisplayName(detectedLang)})` : "Original";
    backdrop.innerHTML = `<section class="ot-story-translate-sheet">
      <div class="ot-story-translate-handle" aria-hidden="true"></div>
      <div class="ot-story-translate-scroll">
        <div class="ot-story-translate-block">
          <p class="ot-story-translate-text">${esc(cleanText)}</p>
          <span class="ot-story-translate-label">${esc(langLabel)}</span>
        </div>
        <div class="ot-story-translate-block">
          ${loading
            ? `<p class="ot-story-translate-loading">Translating…</p>`
            : error
              ? `<p class="ot-story-translate-error">${esc(error)}</p>`
              : `<p class="ot-story-translate-text">${esc(translatedText)}</p>`}
          <div class="ot-story-translate-foot">
            <span class="ot-story-translate-label">Translation</span>
            <select class="ot-story-translate-select" aria-label="Choose target language">
              ${SUPPORTED_LANGUAGES.map(l => `<option value="${esc(l.code)}" ${l.code === targetLang ? "selected" : ""}>${esc(l.label)}</option>`).join("")}
            </select>
          </div>
        </div>
      </div>
    </section>`;

    const sheet = backdrop.querySelector(".ot-story-translate-sheet");
    sheet?.addEventListener("click", e => e.stopPropagation());
    const select = backdrop.querySelector(".ot-story-translate-select");
    if (select) {
      select.onchange = () => {
        targetLang = select.value;
        setPreferredTargetLanguage(targetLang);
        void load();
      };
    }
    // Swipe down handle to dismiss
    const handle = backdrop.querySelector(".ot-story-translate-handle");
    if (handle) {
      let sy = null;
      handle.onpointerdown = e => { sy = e.clientY; };
      handle.onpointerup = e => { if (sy !== null && e.clientY - sy > 36) close(); sy = null; };
    }
  };

  const load = async () => {
    renderState({ loading: true });
    try {
      let res = await translateText(cleanText, targetLang);
      if (res.detectedLang === targetLang && res.translatedText.toLowerCase() === cleanText.toLowerCase()) {
        const alt = targetLang === "en" ? "es" : "en";
        res = await translateText(cleanText, alt);
        targetLang = alt;
      }
      if (!backdrop.isConnected) return;
      renderState({
        loading: false,
        detectedLang: res.detectedLang,
        translatedText: res.translatedText,
      });
    } catch (err) {
      if (!backdrop.isConnected) return;
      renderState({ loading: false, error: err?.message || "Translation unavailable right now." });
    }
  };

  void load();
}
