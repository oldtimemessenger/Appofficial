import {
  INTEREST_CATEGORIES,
  INTEREST_MAX_DEFAULT,
  PROFILE_INTERESTS,
  findInterestMeta,
  formatInterestDisplay,
} from "./interest-catalog.js";
import { normalizeInterestWord } from "./interest-entry.js";
import { renderIcon } from "./icons.js";

const escapeHtml = value => String(value ?? "")
  .replace(/&/g, "&amp;")
  .replace(/</g, "&lt;")
  .replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;")
  .replace(/'/g, "&#39;");

const CHEVRON_DOWN_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>`;
const CLOSE_X_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>`;
const PLUS_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>`;

function pickInterestIconName(item) {
  const key = `${item?.id || ""} ${item?.label || ""}`.toLowerCase();
  if (/gym|fitness|workout|working-out|lift|crossfit|pilates|yoga|pilate|strength|bodybuilding/.test(key)) return "dumbbell";
  if (/run|marathon|track|hike|hiking|walk|outdoor|camp/.test(key)) return "runner";
  if (/soccer|fifa|premier|champions/.test(key)) return "soccer";
  if (/basketball|nba|hoops/.test(key)) return "basketball";
  if (/football|nfl/.test(key)) return "football";
  if (/baseball|mlb/.test(key)) return "baseball";
  if (/tennis|atp|wta/.test(key)) return "tennis";
  if (/hockey|nhl/.test(key)) return "hockey";
  if (/sport|golf|ufc|boxing|cricket|f1|racing|volley|skate|gymnastics/.test(key)) return "trophy";
  if (/beach|surf|swim|ocean|water/.test(key)) return "waves";
  if (/music|hip|rap|pop|rock|jazz|dj|vinyl|concert|festival|sing|guitar|piano|audio|podcast/.test(key)) return "music";
  if (/movie|film|cinema|tv|anime|series|netflix|show|theater|comedy|standup/.test(key)) return "film";
  if (/coffee|cafe|tea|espresso|matcha/.test(key)) return "coffee";
  if (/food|cook|bake|baking|patisserie|brunch|ramen|sushi|taco|pizza|wine|cocktail|restaurant|dining|vegan|bbq|cheese|beer|eating/.test(key)) return "food";
  if (/city|architecture|urban|building|office/.test(key)) return "building2";
  if (/travel|road|flight|adventure|world|explore/.test(key)) return "compass";
  if (/photo|camera|video|edit|vlogging|vlog|creator|content/.test(key)) return "camera";
  if (/art|design|draw|paint|craft|diy|tattoo|ceramic|pottery|graphic|embroidery|lego/.test(key)) return "palette";
  if (/fashion|style|streetwear|sneaker|beauty|makeup|skincare|thrift|vintage|jewelry/.test(key)) return "hanger";
  if (/dog|cat|pet|animal|wildlife|bird|horse/.test(key)) return "pet";
  if (/car|auto|motor|bike|cycling|drifting|ev|truck/.test(key)) return "car";
  if (/game|gaming|esport|chess|board|puzzle|vr|stream/.test(key)) return "gamepad";
  if (/tech|code|coding|ai|crypto|startup|science|space|finance|business/.test(key)) return "cpu";
  if (/book|read|write|writing|poetry|history|philosophy|journal|news|politics|law/.test(key)) return "document";
  if (/dance|party|nightlife|club|social|dating|community|friends/.test(key)) return "flame";
  if (/wellness|meditat|mindful|sleep|mental|health|astrology|plant|garden|eco|sustain/.test(key)) return "heart";
  return "globe";
}

function renderIconPart(item) {
  const iconName = pickInterestIconName(item);
  return `<span class="ot-ip-emoji" aria-hidden="true">${renderIcon(iconName, { className: "ot-ip-svg navic lucide", strokeWidth: 1.75 })}</span>`;
}

function renderPillButton(item, { attribute, optionClass = "", testIdPrefix = "", isSelected = false }) {
  const classes = ["ot-ip-pill", optionClass, isSelected ? "selected" : ""].filter(Boolean).join(" ");
  const testAttr = testIdPrefix ? ` data-testid="${escapeHtml(`${testIdPrefix}${item.id}`)}"` : "";
  const searchKey = `${item.label} ${item.id}`.toLowerCase();
  return `<button type="button" class="${classes}" ${attribute}="${escapeHtml(item.id)}" data-ip-label="${escapeHtml(item.label)}" data-ip-search="${escapeHtml(searchKey)}" aria-pressed="${isSelected ? "true" : "false"}"${testAttr}>
    ${renderIconPart(item)}
    <span class="ot-ip-pill-label">${escapeHtml(item.label)}</span>
  </button>`;
}

export function renderSelectedInterestPills(ids = [], { maxPreview = 10 } = {}) {
  const list = [...(ids || [])].filter(Boolean);
  if (!list.length) return "";
  return list.slice(0, maxPreview).map(rawId => {
    const item = formatInterestDisplay(rawId);
    return `<span class="ep-interest-pill">${renderIconPart(item)}<span>${escapeHtml(item.label)}</span></span>`;
  }).join("");
}

function selectionFooterText(count, max, min = 0) {
  if (min > 0 && count < min) {
    return `${count} of ${min} minimum selected · up to ${max}`;
  }
  if (count <= 0) return `Select up to ${max} interests`;
  return `${count} of ${max} interests selected`;
}

export function renderInterestPicker(_catalog, {
  attribute = "data-interest-item",
  optionClass = "",
  pickerClass = "",
  testIdPrefix = "",
  selected = [],
  max = INTEREST_MAX_DEFAULT,
  min = 0,
  variantClass = "",
  showHero = true,
  showFooter = true,
} = {}) {
  const selectedList = [...(selected || [])].filter(Boolean);
  const selectedSet = new Set(selectedList);

  const customItems = [];
  for (const rawId of selectedList) {
    if (!findInterestMeta(rawId)) {
      customItems.push(formatInterestDisplay(rawId));
    }
  }

  const sectionsHtml = INTEREST_CATEGORIES.map(category => `
    <section class="ot-ip-section" data-ip-section="${escapeHtml(category.id)}">
      <h3 class="ot-ip-section-title">${escapeHtml(category.label)}</h3>
      <div class="ot-ip-pills">
        ${category.items.map(item =>
          renderPillButton(item, {
            attribute,
            optionClass,
            testIdPrefix,
            isSelected: selectedSet.has(item.id) || selectedSet.has(item.label),
          })
        ).join("")}
      </div>
    </section>
  `).join("");

  const customSectionHtml = `
    <section class="ot-ip-section ot-ip-custom-section" data-ip-custom-section${customItems.length ? "" : " hidden"}>
      <h3 class="ot-ip-section-title">Added by you</h3>
      <div class="ot-ip-pills" data-ip-custom-pills>
        ${customItems.map(item =>
          renderPillButton(item, {
            attribute,
            optionClass,
            testIdPrefix,
            isSelected: true,
          })
        ).join("")}
      </div>
    </section>
  `;

  return `<div class="ot-ip-root ${escapeHtml(variantClass)}" data-ip-root data-ip-attribute="${escapeHtml(attribute)}" data-ip-max="${max}" data-ip-min="${min}">
    ${showHero ? `
      <div class="ot-ip-hero">
        <h2 class="ot-ip-heading">What are you into lately?</h2>
        <p class="ot-ip-subtitle">Music, memes, mushroom foraging — whatever you&rsquo;re into. Add your own if it&rsquo;s not listed.</p>
      </div>
    ` : ""}

    <div class="ot-ip-search-area">
      <div class="ot-ip-search-box">
        <input
          type="text"
          class="ot-ip-search-input"
          data-ip-search-input
          placeholder="Find or add what you like..."
          autocomplete="off"
          autocorrect="off"
          spellcheck="false"
          maxlength="40"
          aria-label="Find or add what you like"
        />
        <button type="button" class="ot-ip-search-clear" data-ip-search-clear aria-label="Clear search" hidden>${CLOSE_X_SVG}</button>
      </div>
      <div class="ot-ip-add-row" data-ip-add-row hidden>
        <button type="button" class="ot-ip-add-pill" data-ip-add-btn>
          <span class="ot-ip-add-icon" aria-hidden="true">${PLUS_SVG}</span>
          <span data-ip-add-label>Add</span>
        </button>
      </div>
      <p class="ot-ip-status" data-ip-status role="status" aria-live="polite" hidden></p>
    </div>

    <div class="ot-ip-catalog ${escapeHtml(pickerClass)}" data-ip-catalog>
      ${customSectionHtml}
      ${sectionsHtml}
      <p class="ot-ip-empty" data-ip-empty hidden>No matching interests yet. Tap above to add your own.</p>
    </div>

    ${showFooter ? `
      <div class="ot-ip-inline-footer" data-ip-footer-counter aria-live="polite">
        ${escapeHtml(selectionFooterText(selectedSet.size, max, min))}
      </div>
    ` : ""}
  </div>`;
}

export function bindInterestPicker({
  root,
  selected,
  catalog = PROFILE_INTERESTS,
  max = INTEREST_MAX_DEFAULT,
  min = 0,
  attribute,
  optionClass = "",
  onChange = () => {},
  footerElement = null,
}) {
  if (!root) return () => {};
  const attr = attribute || root.dataset.ipAttribute || "data-interest-item";
  const searchInput = root.querySelector("[data-ip-search-input]");
  const clearBtn = root.querySelector("[data-ip-search-clear]");
  const addRow = root.querySelector("[data-ip-add-row]");
  const addBtn = root.querySelector("[data-ip-add-btn]");
  const addLabel = root.querySelector("[data-ip-add-label]");
  const statusEl = root.querySelector("[data-ip-status]");
  const catalogEl = root.querySelector("[data-ip-catalog]");
  const customSection = root.querySelector("[data-ip-custom-section]");
  const customPills = root.querySelector("[data-ip-custom-pills]");
  const emptyEl = root.querySelector("[data-ip-empty]");
  const counterEl = footerElement || root.querySelector("[data-ip-footer-counter]");

  // Normalize any legacy IDs already in `selected` to their canonical catalog IDs
  const normalizedInitial = [];
  for (const raw of [...selected]) {
    const meta = findInterestMeta(raw);
    normalizedInitial.push(meta ? meta.id : raw);
  }
  selected.clear();
  for (const id of normalizedInitial) {
    if (selected.size < max) selected.add(id);
  }

  let statusTimer = 0;
  const flashStatus = message => {
    if (!statusEl) return;
    window.clearTimeout(statusTimer);
    if (!message) {
      statusEl.hidden = true;
      statusEl.textContent = "";
      return;
    }
    statusEl.textContent = message;
    statusEl.hidden = false;
    statusTimer = window.setTimeout(() => {
      if (statusEl.isConnected) {
        statusEl.hidden = true;
        statusEl.textContent = "";
      }
    }, 2400);
  };

  const flashCounterLimit = () => {
    if (!counterEl) return;
    counterEl.classList.remove("is-limit-hit");
    void counterEl.offsetWidth;
    counterEl.classList.add("is-limit-hit");
    window.setTimeout(() => counterEl.classList.remove("is-limit-hit"), 420);
  };

  const getAllPills = () => [...catalogEl.querySelectorAll(`[${attr}]`)];

  const ensureCustomPill = rawValue => {
    const existing = getAllPills().find(
      btn => btn.getAttribute(attr)?.toLowerCase() === rawValue.toLowerCase()
    );
    if (existing) return existing;
    const item = formatInterestDisplay(rawValue);
    const wrapper = document.createElement("div");
    wrapper.innerHTML = renderPillButton(item, {
      attribute: attr,
      optionClass,
      isSelected: selected.has(rawValue),
    });
    const btn = wrapper.firstElementChild;
    customPills?.append(btn);
    if (customSection) customSection.hidden = false;
    return btn;
  };

  // Ensure any pre-selected custom interests have buttons
  for (const val of selected) {
    if (!findInterestMeta(val)) ensureCustomPill(val);
  }

  const syncVisuals = () => {
    for (const btn of getAllPills()) {
      const val = btn.getAttribute(attr);
      const isSelected = selected.has(val);
      btn.classList.toggle("selected", isSelected);
      btn.setAttribute("aria-pressed", String(isSelected));
    }
    if (counterEl) {
      counterEl.textContent = selectionFooterText(selected.size, max, min);
      counterEl.classList.toggle("is-full", selected.size >= max);
    }
    onChange(selected);
  };

  const applyFilter = () => {
    const rawQuery = (searchInput?.value || "").trim();
    const query = rawQuery.toLowerCase();
    if (clearBtn) clearBtn.hidden = !rawQuery;

    let visibleCount = 0;
    let exactMatch = false;

    const sections = [...catalogEl.querySelectorAll("[data-ip-section], [data-ip-custom-section]")];
    for (const section of sections) {
      const isCustom = section.hasAttribute("data-ip-custom-section");
      const pills = [...section.querySelectorAll(`[${attr}]`)];
      if (isCustom && pills.length === 0) {
        section.hidden = true;
        continue;
      }
      let sectionMatches = 0;
      for (const pill of pills) {
        const label = (pill.dataset.ipLabel || pill.textContent || "").trim().toLowerCase();
        const searchText = (pill.dataset.ipSearch || label).toLowerCase();
        const matches = !query || searchText.includes(query);
        pill.hidden = !matches;
        if (matches) {
          sectionMatches += 1;
          visibleCount += 1;
        }
        if (query && (label === query || (pill.getAttribute(attr) || "").toLowerCase() === query)) {
          exactMatch = true;
        }
      }
      section.hidden = sectionMatches === 0;
    }

    if (emptyEl) emptyEl.hidden = visibleCount > 0;

    if (addRow && addLabel) {
      const normalized = normalizeInterestWord(rawQuery, catalog);
      const canOfferAdd = Boolean(rawQuery && normalized && !exactMatch);
      addRow.hidden = !canOfferAdd;
      if (canOfferAdd) {
        addLabel.textContent = `Add "${rawQuery}"`;
      }
    }
  };

  const addCustomFromInput = () => {
    if (!searchInput) return;
    const raw = searchInput.value.trim();
    if (!raw) return;
    const normalized = normalizeInterestWord(raw, catalog);
    if (!normalized) {
      flashStatus("Use up to 40 standard characters.");
      return;
    }

    const meta = findInterestMeta(normalized);
    const finalId = meta ? meta.id : normalized;

    const already = [...selected].find(item => item.toLowerCase() === finalId.toLowerCase());
    if (already) {
      searchInput.value = "";
      applyFilter();
      flashStatus("Already in your interests.");
      return;
    }

    if (selected.size >= max) {
      flashCounterLimit();
      flashStatus(`You can select up to ${max} interests.`);
      return;
    }

    if (!meta) ensureCustomPill(finalId);
    selected.add(finalId);
    searchInput.value = "";
    flashStatus("");
    applyFilter();
    syncVisuals();
  };

  const onCatalogClick = event => {
    const pill = event.target.closest(`[${attr}]`);
    if (!pill || !catalogEl.contains(pill)) return;
    const val = pill.getAttribute(attr);
    if (!val) return;
    if (selected.has(val)) {
      selected.delete(val);
      flashStatus("");
    } else if (selected.size < max) {
      selected.add(val);
      flashStatus("");
    } else {
      flashCounterLimit();
      flashStatus(`You can select up to ${max} interests.`);
      return;
    }
    syncVisuals();
  };

  const onSearchInput = () => applyFilter();
  const onSearchKeydown = event => {
    if (event.key === "Enter") {
      event.preventDefault();
      addCustomFromInput();
    }
  };
  const onClearClick = () => {
    if (!searchInput) return;
    searchInput.value = "";
    applyFilter();
    searchInput.focus();
  };
  const onAddClick = () => addCustomFromInput();

  catalogEl.addEventListener("click", onCatalogClick);
  searchInput?.addEventListener("input", onSearchInput);
  searchInput?.addEventListener("keydown", onSearchKeydown);
  clearBtn?.addEventListener("click", onClearClick);
  addBtn?.addEventListener("click", onAddClick);

  applyFilter();
  syncVisuals();

  return () => {
    window.clearTimeout(statusTimer);
    catalogEl.removeEventListener("click", onCatalogClick);
    searchInput?.removeEventListener("input", onSearchInput);
    searchInput?.removeEventListener("keydown", onSearchKeydown);
    clearBtn?.removeEventListener("click", onClearClick);
    addBtn?.removeEventListener("click", onAddClick);
  };
}

export function openInterestPickerSheet({
  host = null,
  selected = [],
  max = INTEREST_MAX_DEFAULT,
  title = "Interests",
  onSave = () => {},
} = {}) {
  const container = host || document.querySelector("#app .phone") || document.querySelector("#app") || document.body;
  document.querySelectorAll(".ot-ip-sheet-overlay").forEach(node => node.remove());

  const draft = new Set([...(selected || [])].filter(Boolean));
  const overlay = document.createElement("div");
  overlay.className = "ot-ip-sheet-overlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", title);

  overlay.innerHTML = `
    <div class="ot-ip-sheet">
      <header class="ot-ip-sheet-header">
        <button type="button" class="ot-ip-sheet-close" data-ip-sheet-close aria-label="Close interests">
          ${CHEVRON_DOWN_SVG}
        </button>
        <h1 class="ot-ip-sheet-title">${escapeHtml(title)}</h1>
        <button type="button" class="ot-ip-sheet-save" data-ip-sheet-save>Save</button>
      </header>
      <div class="ot-ip-sheet-scroll">
        ${renderInterestPicker(PROFILE_INTERESTS, {
          attribute: "data-sheet-interest",
          selected: draft,
          max,
          showHero: true,
          showFooter: false,
          variantClass: "ot-ip-in-sheet",
        })}
      </div>
      <footer class="ot-ip-sheet-footer">
        <span class="ot-ip-sheet-counter" data-ip-sheet-counter aria-live="polite">
          ${escapeHtml(selectionFooterText(draft.size, max, 0))}
        </span>
      </footer>
    </div>
  `;

  container.append(overlay);
  requestAnimationFrame(() => overlay.classList.add("is-open"));

  const root = overlay.querySelector("[data-ip-root]");
  const counterEl = overlay.querySelector("[data-ip-sheet-counter]");
  const unbind = bindInterestPicker({
    root,
    selected: draft,
    catalog: PROFILE_INTERESTS,
    max,
    attribute: "data-sheet-interest",
    footerElement: counterEl,
  });

  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    unbind();
    document.removeEventListener("keydown", onKeydown);
    overlay.classList.remove("is-open");
    window.setTimeout(() => overlay.remove(), 220);
  };

  const onKeydown = event => {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
    }
  };
  document.addEventListener("keydown", onKeydown);

  overlay.querySelector("[data-ip-sheet-close]")?.addEventListener("click", close);
  overlay.querySelector("[data-ip-sheet-save]")?.addEventListener("click", () => {
    const result = [...draft];
    close();
    onSave(result);
  });

  return close;
}

// Backward-compatible exports used by Signup & Settings
export function renderInterestDropdown(catalog, options = {}) {
  return renderInterestPicker(catalog, options);
}

export function updateInterestDropdown(root, selected, _catalog, max = INTEREST_MAX_DEFAULT) {
  if (!root) return;
  const counterEl = root.querySelector("[data-ip-footer-counter]");
  const min = Number(root.dataset?.ipMin || 0);
  if (counterEl) {
    counterEl.textContent = selectionFooterText(selected?.size || 0, max, min);
    counterEl.classList.toggle("is-full", (selected?.size || 0) >= max);
  }
}
