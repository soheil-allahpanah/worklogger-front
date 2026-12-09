import { parseSearchQuery } from "@/lib/worklog-utils";
import type { SavedFilter } from "@/lib/saved-filters";
import type { ThemeChoice } from "@/lib/theme";
import type { WorklogSearchCriteria } from "@/src/entities/worklog/filter.schema";
import { EXPORT_DOCUMENT_CSS } from "./document-css";
import { HTML_EXPORT_RUNTIME } from "./runtime.bundle";
import type { HtmlExportEntry, HtmlExportPayload } from "./types";

export type { HtmlExportEntry, HtmlExportPayload };

const THEME_INIT = `(function(){try{var stored=localStorage.getItem("wl-theme");var theme=stored==="light"||stored==="dark"?stored:document.documentElement.getAttribute("data-export-theme");if(theme!=="light"&&theme!=="dark")theme="dark";var root=document.documentElement;root.classList.remove("light","dark");root.classList.add(theme);root.style.colorScheme=theme;}catch(e){}})();`;

function safeJson(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

function safeInlineScript(code: string): string {
  return code.replace(/<\/script/gi, "<\\/script");
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function htmlExportFilename(criteria: WorklogSearchCriteria): string {
  const from = criteria.date?.from?.replace(/\//g, "-");
  const to = criteria.date?.to?.replace(/\//g, "-");
  if (from && to) return `worklogs-${from}-${to}.html`;
  if (from) return `worklogs-${from}.html`;
  if (to) return `worklogs-to-${to}.html`;
  return "worklogs.html";
}

function documentTitle(query: string): string {
  const { date } = parseSearchQuery(query);
  if (date?.from && date?.to) return `Worklogs ${date.from} – ${date.to}`;
  if (date?.from) return `Worklogs from ${date.from}`;
  if (date?.to) return `Worklogs until ${date.to}`;
  return "Worklogs Dashboard";
}

function toEntry(entry: HtmlExportEntry): HtmlExportEntry {
  return {
    id: String(entry.id),
    jalaliDate: String(entry.jalaliDate ?? ""),
    datetime: String(entry.datetime ?? ""),
    durationSecs: Number.isFinite(entry.durationSecs) ? entry.durationSecs : 0,
    durationLabel: String(entry.durationLabel ?? ""),
    tags: Array.isArray(entry.tags) ? entry.tags.map((tag) => String(tag)) : [],
    description: String(entry.description ?? ""),
  };
}

/** One self-contained HTML document. CSS, script, and rows are inlined. */
export function buildWorklogHtml(input: {
  entries: HtmlExportEntry[];
  query: string;
  theme: ThemeChoice;
  savedFilters: SavedFilter[];
  exportedAt: string;
}): string {
  const theme = input.theme === "light" ? "light" : "dark";
  const payload: HtmlExportPayload = {
    entries: input.entries.map(toEntry),
    query: String(input.query ?? ""),
    theme,
    savedFilters: input.savedFilters.flatMap((filter) => {
      const name = filter.name?.trim();
      const query = filter.query?.trim();
      if (!filter.id || !name || !query) return [];
      return [{ id: String(filter.id), name, query }];
    }),
    exportedAt: String(input.exportedAt ?? ""),
  };

  return `<!DOCTYPE html>
<html lang="en" class="${theme}" data-export-theme="${theme}" style="color-scheme:${theme}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:;">
<title>${escapeHtml(documentTitle(payload.query))}</title>
<style>
${EXPORT_DOCUMENT_CSS}
</style>
<script>${THEME_INIT}</script>
</head>
<body>
<div id="app"></div>
<script id="wl-export-data" type="application/json">${safeJson(payload)}</script>
<script>${safeInlineScript(HTML_EXPORT_RUNTIME)}</script>
</body>
</html>
`;
}
