import { icons } from "./icons.js";
import {
  INTEREST_SEARCH_TERMS,
  INTEREST_TEAM_MARKS,
  MAIN_INTEREST_TOPICS,
  NBA_TEAMS,
  NFL_TEAMS,
  SOCCER_CLUBS,
} from "./interest-catalog.js";

const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, character => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[character]));

function icon(name, fallback = "sparkles") {
  return icons[name] || icons[fallback] || "";
}

const LIGHT_TEAM_COLORS = new Set(["#FDE100", "#FFB612", "#FFCD00", "#F7B5CD", "#D3BC8D"]);

const SPORT_CATEGORY_IDS = new Set([
  "american-football", "nfl", "nba", "wnba", "college-basketball", "ncaa-football",
  "soccer", "premier-league", "laliga", "champions-league", "mls", "nwsl", "fifa-world-cup",
  "baseball", "mlb", "hockey", "nhl", "tennis", "formula-1", "golf", "ufc",
  "volleyball", "swimming", "cycling", "cricket", "rugby",
]);

const SPORT_ICONS = {
  "american-football": "football",
  nfl: "football",
  "ncaa-football": "football",
  nba: "basketball",
  wnba: "basketball",
  "college-basketball": "basketball",
  soccer: "soccer",
  "premier-league": "soccer",
  laliga: "soccer",
  "champions-league": "soccer",
  mls: "soccer",
  nwsl: "soccer",
  "fifa-world-cup": "soccer",
  "formula-1": "car",
  cycling: "runner",
  running: "runner",
  swimming: "activity",
  ufc: "flame",
  tennis: "trophy",
  golf: "trophy",
  baseball: "trophy",
  mlb: "trophy",
  hockey: "trophy",
  nhl: "trophy",
  volleyball: "activity",
  cricket: "trophy",
  rugby: "football",
};

const EXTRA_POPULAR_ICONS = {
  yoga: "heart",
  basketball: "basketball",
  nursing: "shield",
  cybersecurity: "lock",
};

const NBA_IDS = new Set(NBA_TEAMS.map(([id]) => id));
const NFL_IDS = new Set(NFL_TEAMS.map(([id]) => id));
const SOCCER_IDS = new Set(SOCCER_CLUBS.map(([id]) => id));
const MAIN_BY_ID = new Map(MAIN_INTEREST_TOPICS.map(topic => [topic.id, topic]));

const CATEGORY_TABS = [
  { id: "popular", label: "Popular" },
  { id: "sports", label: "Sports" },
  { id: "nba", label: "NBA" },
  { id: "nfl", label: "NFL" },
  { id: "soccer", label: "Soccer" },
  { id: "all", label: "All" },
];

function topicCategory(id) {
  if (NBA_IDS.has(id)) return "nba";
  if (NFL_IDS.has(id)) return "nfl";
  if (SOCCER_IDS.has(id)) return "soccer";
  if (SPORT_CATEGORY_IDS.has(id)) return "sports";
  return "popular";
}

function topicMarkMarkup(topic) {
  const team = INTEREST_TEAM_MARKS[topic.id];
  if (team) {
    const ink = LIGHT_TEAM_COLORS.has(team.color.toUpperCase()) ? "#111318" : "#ffffff";
    return `<span class="interest-team-badge" style="background:${escapeHtml(team.color)};color:${ink}">${escapeHtml(team.abbr)}</span>`;
  }
  const iconName = topic.icon || MAIN_BY_ID.get(topic.id)?.icon || SPORT_ICONS[topic.id] || EXTRA_POPULAR_ICONS[topic.id] || "sparkles";
  return icon(iconName, "sparkles");
}

function buildTopics(catalog, selected) {
  const catalogList = Array.isArray(catalog) ? catalog : [];
  const catalogById = new Map(catalogList.map(item => [item.id, item]));
  const hasFullCatalog = catalogList.length >= MAIN_INTEREST_TOPICS.length;
  const ordered = [];
  const seen = new Set();

  const pushTopic = (id, label, iconName = "") => {
    if (!id || seen.has(id)) return;
    seen.add(id);
    const fromCatalog = catalogById.get(id);
    const resolvedLabel = fromCatalog?.label ?? label ?? id;
    ordered.push({
      id,
      label: resolvedLabel,
      icon: iconName || MAIN_BY_ID.get(id)?.icon || SPORT_ICONS[id] || EXTRA_POPULAR_ICONS[id] || "sparkles",
      category: topicCategory(id),
    });
  };

  if (hasFullCatalog) {
    for (const topic of MAIN_INTEREST_TOPICS) pushTopic(topic.id, topic.label, topic.icon);
    for (const item of catalogList) pushTopic(item.id, item.label);
  } else {
    for (const item of catalogList) pushTopic(item.id, item.label);
  }

  for (const id of selected) {
    if (!seen.has(id)) pushTopic(id, catalogById.get(id)?.label || id, "sparkles");
  }

  return ordered;
}

export function renderInterestDropdown(catalog, {
  attribute,
  optionClass,
  pickerClass,
  testIdPrefix = "",
  selected = new Set(),
  max = 8,
  variantClass = "",
  accessibleLabel = "Choose topics",
} = {}) {
  const topics = buildTopics(catalog, selected);
  const availableCategories = new Set(topics.map(topic => topic.category));
  const tabs = CATEGORY_TABS.filter(tab => tab.id === "all" || availableCategories.has(tab.id));
  const showCategoryTabs = availableCategories.size > 1;
  const initialCategory = availableCategories.has("popular") ? "popular" : "all";

  const cards = topics.map(topic => {
    const isSelected = selected.has(topic.id);
    const terms = INTEREST_SEARCH_TERMS[topic.id] || [];
    const searchable = [topic.label, topic.id, topic.category, ...terms].join(" ");
    const hiddenByCategory = showCategoryTabs && initialCategory !== "all" && topic.category !== initialCategory && !isSelected;
    return `<button type="button" class="${escapeHtml(optionClass)} interest-option-button interest-topic-card ${isSelected ? "selected" : ""}" ${escapeHtml(attribute)}="${escapeHtml(topic.id)}" data-interest-category="${escapeHtml(topic.category)}" data-interest-search="${escapeHtml(searchable)}" ${testIdPrefix ? `data-testid="${escapeHtml(testIdPrefix + topic.id)}"` : ""} aria-pressed="${isSelected}"${hiddenByCategory ? " hidden" : ""}>
      <span class="interest-option-mark" aria-hidden="true">${topicMarkMarkup(topic)}</span>
      <span class="interest-option-label">${escapeHtml(topic.label)}</span>
      <span class="interest-option-check" aria-hidden="true">${icon("check")}</span>
    </button>`;
  }).join("");

  const count = selected.size;
  const selectionLabel = count ? `${count} / ${max} selected` : `Pick up to ${max}`;
  const categoryBar = showCategoryTabs
    ? `<div class="interest-category-tabs" role="tablist" aria-label="Interest categories">${tabs.map(tab => {
        const active = tab.id === initialCategory;
        const tabCount = tab.id === "all" ? topics.length : topics.filter(t => t.category === tab.id).length;
        return `<button type="button" role="tab" class="interest-category-tab ${active ? "is-active" : ""}" data-interest-tab="${escapeHtml(tab.id)}" aria-selected="${active}">${escapeHtml(tab.label)}<span>${tabCount}</span></button>`;
      }).join("")}</div>`
    : "";

  return `<details class="interest-dropdown interest-topics-shell ${escapeHtml(variantClass)}" data-interest-attribute="${escapeHtml(attribute)}" data-interest-active-tab="${escapeHtml(initialCategory)}" open>
    <summary class="interest-dropdown-summary" aria-label="${escapeHtml(accessibleLabel)}">
      <span class="interest-dropdown-mark" aria-hidden="true">${icon("sparkles")}</span>
      <span class="interest-dropdown-copy"><b>${escapeHtml(accessibleLabel)}</b><small data-interest-summary>${escapeHtml(selectionLabel)}</small></span>
      <span class="interest-dropdown-chevron" aria-hidden="true">${icon("chevronRight")}</span>
    </summary>
    <div class="interest-dropdown-body">
      <div class="interest-selected-bar" data-interest-selected-bar ${count ? "" : "hidden"}>
        <div class="interest-selected-chips" data-interest-selected-chips aria-live="polite"></div>
      </div>
      <label class="interest-search-wrap">
        <span class="interest-search-icon" aria-hidden="true">${icon("search")}</span>
        <input type="search" data-interest-search-input aria-label="Search topics, sports, or teams" placeholder="Search topics, sports, or teams" autocomplete="off" />
        <button type="button" class="interest-search-clear" data-interest-search-clear aria-label="Clear search" hidden>${icon("close")}</button>
      </label>
      ${categoryBar}
      <p class="interest-search-empty" data-interest-search-empty hidden>No topics match that search. You can add it below.</p>
      <div class="${escapeHtml(pickerClass)} interest-choice-groups interest-topics-grid" role="group" aria-label="${escapeHtml(accessibleLabel)}">${cards}</div>
    </div>
  </details>
  <div class="interest-selected-preview" data-interest-selected-preview aria-live="polite" ${count ? "" : "hidden"}></div>`;
}

function applyInterestFilter(dropdown) {
  const input = dropdown.querySelector("[data-interest-search-input]");
  const clearBtn = dropdown.querySelector("[data-interest-search-clear]");
  const query = (input?.value || "").trim().toLocaleLowerCase();
  if (clearBtn) clearBtn.hidden = !query;

  const activeTab = dropdown.dataset.interestActiveTab || "popular";
  const hasTabs = Boolean(dropdown.querySelector("[data-interest-tab]"));
  const options = [...dropdown.querySelectorAll(".interest-option-button,.signup-interest,.profile-interest-option")];

  let visibleCount = 0;
  for (const option of options) {
    const label = option.querySelector(".interest-option-label")?.textContent || option.textContent || "";
    const terms = option.dataset.interestSearch || "";
    const category = option.dataset.interestCategory || "popular";
    const isSelected = option.getAttribute("aria-pressed") === "true" || option.classList.contains("selected");
    let visible = true;
    if (query) {
      visible = `${label} ${terms}`.toLocaleLowerCase().includes(query);
    } else if (hasTabs && activeTab !== "all") {
      visible = category === activeTab || (activeTab === "popular" && isSelected && !["nba", "nfl", "soccer", "sports"].includes(category));
    }
    option.hidden = !visible;
    if (visible) visibleCount += 1;
  }

  const empty = dropdown.querySelector("[data-interest-search-empty]");
  if (empty) empty.hidden = visibleCount > 0 || !query;

  dropdown.querySelectorAll("[data-interest-tab]").forEach(tabButton => {
    const isCurrent = tabButton.dataset.interestTab === activeTab && !query;
    tabButton.classList.toggle("is-active", isCurrent);
    tabButton.setAttribute("aria-selected", String(isCurrent));
  });
}

function bindInterestInteractions(dropdown) {
  if (dropdown.dataset.interestBound === "true") return;
  dropdown.dataset.interestBound = "true";

  const input = dropdown.querySelector("[data-interest-search-input]");
  const clearBtn = dropdown.querySelector("[data-interest-search-clear]");
  if (input) {
    input.addEventListener("input", () => applyInterestFilter(dropdown));
  }
  if (clearBtn && input) {
    clearBtn.addEventListener("click", event => {
      event.preventDefault();
      input.value = "";
      applyInterestFilter(dropdown);
      input.focus();
    });
  }

  dropdown.querySelectorAll("[data-interest-tab]").forEach(tabButton => {
    tabButton.addEventListener("click", () => {
      dropdown.dataset.interestActiveTab = tabButton.dataset.interestTab || "popular";
      if (input && input.value) input.value = "";
      applyInterestFilter(dropdown);
    });
  });

  const chipsHost = dropdown.querySelector("[data-interest-selected-chips]");
  if (chipsHost) {
    chipsHost.addEventListener("click", event => {
      const chip = event.target.closest("[data-interest-remove]");
      if (!chip) return;
      const value = chip.getAttribute("data-interest-remove");
      const attr = dropdown.dataset.interestAttribute || "data-profile-interest";
      const match = [...dropdown.querySelectorAll(`[${attr}]`)].find(btn => btn.getAttribute(attr) === value);
      if (match) match.click();
    });
  }
}

export function updateInterestDropdown(dropdown, selected, catalog, max = 8) {
  if (!dropdown) return;
  bindInterestInteractions(dropdown);

  const summary = dropdown.querySelector("[data-interest-summary]");
  if (summary) summary.textContent = selected.size ? `${selected.size} / ${max} selected` : `Pick up to ${max}`;

  const resolveLabel = value =>
    MAIN_INTEREST_TOPICS.find(item => item.id === value)?.label
    || catalog.find(item => item.id === value || item.label.toLowerCase() === String(value).toLowerCase())?.label
    || value;

  const selectedEntries = [...selected].map(value => ({
    id: value,
    label: resolveLabel(value),
    team: INTEREST_TEAM_MARKS[value] || null,
  }));

  const bar = dropdown.querySelector("[data-interest-selected-bar]");
  const chipsHost = dropdown.querySelector("[data-interest-selected-chips]");
  if (bar && chipsHost) {
    bar.hidden = selectedEntries.length === 0;
    chipsHost.innerHTML = selectedEntries.map(entry => {
      const dot = entry.team
        ? `<span class="interest-chip-dot" style="background:${escapeHtml(entry.team.color)}" aria-hidden="true"></span>`
        : "";
      return `<button type="button" class="interest-selected-chip" data-interest-remove="${escapeHtml(entry.id)}" aria-label="Remove ${escapeHtml(entry.label)}">${dot}<span>${escapeHtml(entry.label)}</span><span class="interest-chip-x" aria-hidden="true">${icon("close")}</span></button>`;
    }).join("");
  }

  applyInterestFilter(dropdown);

  const preview = dropdown.parentElement?.querySelector(":scope > .interest-selected-preview");
  if (!preview) return;
  const labels = selectedEntries.map(entry => entry.label);
  preview.hidden = labels.length === 0;
  preview.textContent = labels.length > 4
    ? `${labels.slice(0, 4).join(" · ")} · +${labels.length - 4} more`
    : labels.join(" · ");
}
