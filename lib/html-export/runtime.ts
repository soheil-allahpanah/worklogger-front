import {
  DATE_PRESET_LABELS,
  DATE_PRESETS,
  jalaliRangeFor,
  matchDatePreset,
  type DatePreset,
} from "@/lib/jalali-range";
import { filterWorklogsByQuery, summarizeWorklogs } from "@/lib/worklog-match";
import { parseSavedFilters, SAVED_FILTERS_KEY, type SavedFilter } from "@/lib/saved-filters";
import {
  QUICK_FILTER_TAG_KEYS,
  QUICK_TAGS,
  SIDEBAR_TAG_COLORS,
  getTagColorKey,
} from "@/lib/tag-colors";
import { THEME_STORAGE_KEY, type ThemeChoice } from "@/lib/theme";
import {
  appendTagToSearchQuery,
  computeTopTagsByHours,
  formatTotalDuration,
  groupWorklogsByDate,
  isMahakLastMonth,
  parseSearchQuery,
  queryHasTag,
  toggleTagInSearchQuery,
  withDateRange,
  withMahakLastMonth,
} from "@/lib/worklog-utils";
import type { HtmlExportEntry, HtmlExportPayload } from "./types";

const SEARCH_PLACEHOLDER =
  "Search by date (1405/4/3.., ..1405/4/3), duration (2h.., ..30m, 1h..4h), tags (#tag), description...";

const ICONS = {
  search:
    '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>',
  x: '<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>',
  calendar:
    '<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/></svg>',
  star: '<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
  plus: '<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="M12 5v14"/></svg>',
  sun: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>',
  moon: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>',
  clock:
    '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
  list: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="8" x2="21" y1="6" y2="6"/><line x1="8" x2="21" y1="12" y2="12"/><line x1="8" x2="21" y1="18" y2="18"/><line x1="3" x2="3.01" y1="6" y2="6"/><line x1="3" x2="3.01" y1="12" y2="12"/><line x1="3" x2="3.01" y1="18" y2="18"/></svg>',
} as const;

type IconName = keyof typeof ICONS;

function icon(name: IconName): Node {
  const template = document.createElement("template");
  template.innerHTML = ICONS[name];
  return template.content.firstChild ?? document.createTextNode("");
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function storageGet(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function storageSet(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Some browsers block storage for file:// pages. Filters still work in memory.
  }
}

function readPayload(): HtmlExportPayload {
  const node = document.getElementById("wl-export-data");
  if (!node?.textContent) throw new Error("Missing export data");
  const parsed = JSON.parse(node.textContent) as HtmlExportPayload;
  if (!parsed || !Array.isArray(parsed.entries)) throw new Error("Invalid export data");
  return parsed;
}

function currentTheme(): ThemeChoice {
  return document.documentElement.classList.contains("light") ? "light" : "dark";
}

function boot() {
  const root = document.getElementById("app");
  if (!root) return;

  let payload: HtmlExportPayload;
  try {
    payload = readPayload();
  } catch (error) {
    root.textContent = error instanceof Error ? error.message : "Could not read this export.";
    return;
  }

  const entries = payload.entries;
  let query = payload.query ?? "";
  let saved = parseSavedFilters(storageGet(SAVED_FILTERS_KEY));
  if (saved.length === 0) saved = payload.savedFilters ?? [];
  let naming = false;
  let nameDraft = "";
  let focusName = false;
  let debounce: ReturnType<typeof setTimeout> | undefined;

  const shell = el("div", "shell");
  const sidebar = el("aside", "sidebar");
  const brand = el("div", "brand");
  brand.append(icon("clock"), el("span", "hide-narrow", "Worklogger"));
  const nav = el("nav", "");
  nav.setAttribute("aria-label", "Primary");
  const worklogsNav = el("div", "nav-item");
  worklogsNav.append(icon("list"), el("span", "hide-narrow", "Worklogs"));
  nav.append(worklogsNav);

  const tagBlock = el("div", "");
  const tagHeading = el("p", "tag-heading hide-narrow", "TAGS");
  const sideTags = el("div", "side-tags");
  tagBlock.append(tagHeading, sideTags);

  const spacer = el("div", "sidebar-spacer");
  const foot = el("div", "sidebar-foot");
  const themeButton = el("button", "theme-toggle");
  themeButton.type = "button";
  themeButton.id = "theme-toggle";
  foot.append(themeButton);
  sidebar.append(brand, nav, tagBlock, spacer, foot);

  const content = el("main", "content");
  const header = el("header", "page-header");
  header.append(el("h1", "", "Worklogs Dashboard"));

  const stack = el("div", "stack");
  const searchWrap = el("div", "search");
  searchWrap.append(icon("search"));
  const searchInput = el("input", "search-input");
  searchInput.id = "search";
  searchInput.type = "text";
  searchInput.placeholder = SEARCH_PLACEHOLDER;
  searchInput.value = query;
  searchInput.setAttribute("aria-label", "Search worklogs");
  const searchClear = el("button", "search-clear");
  searchClear.type = "button";
  searchClear.id = "search-clear";
  searchClear.setAttribute("aria-label", "Clear search");
  searchClear.append(icon("x"));
  searchWrap.append(searchInput, searchClear);

  const quickHost = el("div", "quick");
  quickHost.id = "quick";

  const summaryCard = el("section", "card summary");
  summaryCard.append(el("p", "eyebrow", "Summary"));
  const durationNode = el("p", "summary-value");
  durationNode.dataset.totalDuration = "";
  const stats = el("dl", "stats");
  const daysWrap = el("div", "");
  const daysDt = el("dt", "", "Days");
  const daysDd = el("dd", "");
  daysDd.dataset.days = "";
  daysWrap.append(daysDt, daysDd);
  const countWrap = el("div", "");
  const countDt = el("dt", "", "Count");
  const countDd = el("dd", "");
  countDd.dataset.totalCount = "";
  countWrap.append(countDt, countDd);
  stats.append(daysWrap, countWrap);
  summaryCard.append(durationNode, stats);

  const cloudCard = el("section", "card cloud-card");
  cloudCard.append(el("p", "eyebrow", "Top Tags"));
  const cloudHost = el("div", "cloud");
  cloudHost.id = "cloud";
  cloudCard.append(cloudHost);

  const cards = el("div", "cards");
  cards.append(summaryCard, cloudCard);

  const tableHost = el("div", "");
  tableHost.id = "table";

  const footnote = el("p", "footnote");
  const exported = new Date(payload.exportedAt);
  const when = Number.isNaN(exported.getTime())
    ? payload.exportedAt
    : exported.toLocaleString();
  footnote.textContent = `Exported ${when}. ${entries.length} worklogs in this file. Filters apply to this snapshot and do not use the network.`;

  stack.append(searchWrap, quickHost, cards, tableHost, footnote);
  content.append(header, stack);
  shell.append(sidebar, content);
  root.append(shell);

  function commit(next: string) {
    if (debounce) clearTimeout(debounce);
    query = next;
    if (searchInput.value !== query) searchInput.value = query;
    render();
  }

  function persistSaved(next: SavedFilter[]) {
    saved = next.slice(-20);
    storageSet(SAVED_FILTERS_KEY, JSON.stringify(saved));
    render();
  }

  function updateClearButton() {
    searchClear.classList.toggle("visible", searchInput.value.length > 0);
  }

  function renderThemeButton() {
    const theme = currentTheme();
    const label = theme === "light" ? "Dark theme" : "Light theme";
    themeButton.replaceChildren(icon(theme === "light" ? "moon" : "sun"), el("span", "hide-narrow", label));
    themeButton.setAttribute("aria-label", theme === "light" ? "Switch to dark theme" : "Switch to light theme");
    themeButton.title = label;
  }

  themeButton.addEventListener("click", () => {
    const next: ThemeChoice = currentTheme() === "dark" ? "light" : "dark";
    document.documentElement.classList.remove("light", "dark");
    document.documentElement.classList.add(next);
    document.documentElement.style.colorScheme = next;
    storageSet(THEME_STORAGE_KEY, next);
    renderThemeButton();
  });

  searchClear.addEventListener("click", () => commit(""));
  searchInput.addEventListener("input", () => {
    updateClearButton();
    if (debounce) clearTimeout(debounce);
    debounce = setTimeout(() => {
      query = searchInput.value;
      render();
    }, 300);
  });

  function toneClass(tag: string): string {
    return `tone-${getTagColorKey(tag)}`;
  }

  function render() {
    if (searchInput.value !== query) searchInput.value = query;
    updateClearButton();
    renderThemeButton();

    const filtered = filterWorklogsByQuery(entries, query);
    const parsed = parseSearchQuery(query);
    const summary = summarizeWorklogs(filtered);
    durationNode.textContent = formatTotalDuration(summary.totalDurationSecs);
    daysDd.textContent = String(summary.daysWorked);
    countDd.textContent = String(summary.count);

    sideTags.replaceChildren(
      ...QUICK_TAGS.map((tag) => {
        const active = queryHasTag(query, tag);
        const button = el("button", active ? "side-tag active" : "side-tag");
        button.type = "button";
        button.dataset.sideTag = tag;
        button.title = `Filter by #${tag}`;
        button.setAttribute("aria-pressed", String(active));
        const dot = el("span", "dot");
        dot.style.backgroundColor = SIDEBAR_TAG_COLORS[tag];
        button.append(dot, el("span", "hide-narrow", tag));
        button.addEventListener("click", () => commit(toggleTagInSearchQuery(query, tag)));
        return button;
      }),
    );

    const quickNodes: Node[] = [el("p", "quick-label", "Quick filters")];
    const activePreset = matchDatePreset(parsed.date?.from, parsed.date?.to);
    for (const preset of DATE_PRESETS) {
      quickNodes.push(presetButton(preset, activePreset === preset));
    }
    quickNodes.push(mahakLastMonthButton(isMahakLastMonth(query)));
    quickNodes.push(el("span", "divider"));
    for (const tag of QUICK_TAGS) {
      quickNodes.push(quickTagButton(tag));
    }
    quickNodes.push(el("span", "divider"));
    const clear = el("button", "linkish");
    clear.type = "button";
    clear.dataset.clear = "";
    clear.append(icon("x"), document.createTextNode("Clear"));
    clear.addEventListener("click", () => commit(""));
    quickNodes.push(clear);
    quickNodes.push(el("span", "divider"));

    for (const filter of saved) {
      const active = query.trim() === filter.query;
      const chip = el("span", active ? "saved active" : "saved");
      const apply = el("button", "saved-name");
      apply.type = "button";
      apply.dataset.saved = filter.id;
      apply.append(icon("star"), document.createTextNode(filter.name));
      apply.addEventListener("click", () => commit(filter.query));
      const remove = el("button", "saved-remove");
      remove.type = "button";
      remove.setAttribute("aria-label", `Remove saved filter ${filter.name}`);
      remove.append(icon("x"));
      remove.addEventListener("click", () =>
        persistSaved(saved.filter((entry) => entry.id !== filter.id)),
      );
      chip.append(apply, remove);
      quickNodes.push(chip);
    }

    if (naming) {
      const form = el("form", "save-form");
      const nameInput = el("input", "save-input");
      nameInput.value = nameDraft;
      nameInput.placeholder = "Filter name";
      nameInput.maxLength = 40;
      nameInput.setAttribute("aria-label", "Saved filter name");
      const save = el("button", "linkish primary", "Save");
      save.type = "submit";
      save.disabled = !nameDraft.trim() || !query.trim();
      const cancel = el("button", "linkish", "Cancel");
      cancel.type = "button";
      nameInput.addEventListener("input", () => {
        nameDraft = nameInput.value;
        save.disabled = !nameDraft.trim() || !query.trim();
      });
      cancel.addEventListener("click", () => {
        naming = false;
        nameDraft = "";
        render();
      });
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        const trimmedName = nameDraft.trim();
        const current = query.trim();
        if (!trimmedName || !current) return;
        const id =
          globalThis.crypto?.randomUUID?.() ?? `saved-${Date.now().toString(36)}`;
        naming = false;
        nameDraft = "";
        persistSaved([...saved, { id, name: trimmedName.slice(0, 40), query: current }]);
      });
      form.append(nameInput, save, cancel);
      quickNodes.push(form);
      if (focusName) {
        focusName = false;
        queueMicrotask(() => nameInput.focus());
      }
    } else {
      const saveFilter = el("button", "linkish primary");
      saveFilter.type = "button";
      saveFilter.disabled = !query.trim();
      saveFilter.append(icon("plus"), document.createTextNode("Save filter"));
      saveFilter.addEventListener("click", () => {
        naming = true;
        focusName = true;
        render();
      });
      quickNodes.push(saveFilter);
    }
    quickHost.replaceChildren(...quickNodes);

    const topTags = computeTopTagsByHours(filtered, 20);
    if (topTags.length === 0) {
      cloudHost.replaceChildren(el("p", "cloud-empty", "No tags in current results"));
    } else {
      const maxSecs = topTags[0]?.durationSecs ?? 1;
      cloudHost.replaceChildren(
        ...topTags.map(({ tag, durationSecs }) => {
          const button = el("button", `cloud-tag ${toneClass(tag)}`, `#${tag}`);
          button.type = "button";
          const scale = durationSecs / maxSecs;
          button.style.fontSize = `${0.7 + scale * 0.8}rem`;
          const hours = Math.round((durationSecs / 3600) * 10) / 10;
          button.title = `${tag}: ${hours}h`;
          button.setAttribute("aria-label", `Filter by tag ${tag}`);
          button.addEventListener("click", () => commit(appendTagToSearchQuery(query, tag)));
          return button;
        }),
      );
    }

    tableHost.replaceChildren(renderTable(filtered));
  }

  function mahakLastMonthButton(active: boolean): HTMLButtonElement {
    const button = el("button", active ? "chip active" : "chip", "Mahak Last Month");
    button.type = "button";
    button.dataset.preset = "mahak-last-month";
    button.setAttribute("aria-pressed", String(active));
    button.addEventListener("click", () => commit(withMahakLastMonth(query)));
    return button;
  }

  function presetButton(preset: DatePreset, active: boolean): HTMLButtonElement {
    const button = el("button", active ? "chip active" : "chip");
    button.type = "button";
    button.dataset.preset = preset;
    button.setAttribute("aria-pressed", String(active));
    if (preset === "today") button.append(icon("calendar"));
    button.append(document.createTextNode(DATE_PRESET_LABELS[preset]));
    button.addEventListener("click", () => {
      const range = jalaliRangeFor(preset);
      commit(withDateRange(query, range.from, range.to));
    });
    return button;
  }

  function quickTagButton(tag: (typeof QUICK_TAGS)[number]): HTMLButtonElement {
    const active = queryHasTag(query, tag);
    const button = el(
      "button",
      `tag chip-tag ${toneClass(QUICK_FILTER_TAG_KEYS[tag])}${active ? " active" : ""}`,
      `#${tag}`,
    );
    button.type = "button";
    button.dataset.quickTag = tag;
    button.setAttribute("aria-pressed", String(active));
    button.addEventListener("click", () => commit(toggleTagInSearchQuery(query, tag)));
    return button;
  }

  function renderTable(filtered: HtmlExportEntry[]): HTMLElement {
    const wrap = el("div", "table-wrap");
    if (filtered.length === 0) {
      wrap.append(el("div", "empty", "No worklogs found. Try adjusting your search or add a new log."));
    } else {
      const table = el("table", "");
      const caption = el("caption", "sr-only", "Worklogs");
      const thead = el("thead", "");
      const headRow = el("tr", "");
      for (const label of ["Date", "Duration", "Description", "Tags"]) {
        headRow.append(el("th", "", label));
      }
      thead.append(headRow);
      const tbody = el("tbody", "");
      for (const group of groupWorklogsByDate(filtered)) {
        const groupRow = el("tr", "group-row");
        const cell = el("td", "", group.label);
        cell.colSpan = 4;
        groupRow.append(cell);
        tbody.append(groupRow);
        for (const worklog of group.items) {
          tbody.append(renderRow(worklog));
        }
      }
      table.append(caption, thead, tbody);
      wrap.append(table);
    }

    const shown = filtered.length;
    const start = shown === 0 ? 0 : 1;
    const footer = el("div", "table-footer", `Showing ${start}–${shown} of ${shown}`);
    footer.dataset.shown = String(shown);
    wrap.append(footer);
    return wrap;
  }

  function renderRow(worklog: HtmlExportEntry): HTMLTableRowElement {
    const row = el("tr", "data-row");
    row.dataset.id = worklog.id;
    const date = el("td", "date-cell", worklog.jalaliDate);
    const duration = el("td", "duration-cell", worklog.durationLabel);
    const descriptionCell = el("td", "");
    const description = el("button", "desc", worklog.description);
    description.type = "button";
    description.title = "Show full description";
    description.addEventListener("click", () => {
      const expanded = description.classList.toggle("expanded");
      description.title = expanded ? "Collapse description" : "Show full description";
    });
    descriptionCell.append(description);
    const tagsCell = el("td", "");
    const tags = el("div", "tags");
    for (const tag of worklog.tags) {
      const badge = el("button", `tag ${toneClass(tag)}`, `#${tag}`);
      badge.type = "button";
      badge.setAttribute("aria-label", `Filter by tag ${tag}`);
      badge.addEventListener("click", () => commit(appendTagToSearchQuery(query, tag)));
      tags.append(badge);
    }
    tagsCell.append(tags);
    row.append(date, duration, descriptionCell, tagsCell);
    return row;
  }

  render();
}

boot();
