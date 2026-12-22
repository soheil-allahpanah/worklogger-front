"use client";

import { useState } from "react";
import { FileCode } from "lucide-react";
import { Button } from "@/components/ui/button";
import { buildWorklogHtml, htmlExportFilename } from "@/lib/html-export/build-html";
import { downloadBlob } from "@/lib/export-utils";
import { parseSavedFilters, SAVED_FILTERS_KEY } from "@/lib/saved-filters";
import { THEME_STORAGE_KEY, type ThemeChoice } from "@/lib/theme";
import { fetchEveryWorklog } from "@/lib/worklog-api";
import { parseSearchQuery } from "@/lib/worklog-utils";

function readTheme(): ThemeChoice {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === "light" || stored === "dark") return stored;
  } catch {
    // Private mode can throw. Fall through to the document class.
  }
  return document.documentElement.classList.contains("light") ? "light" : "dark";
}

export function ExportHtmlButton({
  query,
  disabled,
  onError,
}: {
  query: string;
  disabled?: boolean;
  onError?: (message: string) => void;
}) {
  const [exporting, setExporting] = useState(false);

  async function handleExport() {
    setExporting(true);
    try {
      const criteria = parseSearchQuery(query);
      const entries = await fetchEveryWorklog(criteria);
      const html = buildWorklogHtml({
        entries,
        query,
        theme: readTheme(),
        savedFilters: parseSavedFilters(
          typeof localStorage === "undefined" ? null : localStorage.getItem(SAVED_FILTERS_KEY),
        ),
        exportedAt: new Date().toISOString(),
      });
      downloadBlob(
        new Blob([html], { type: "text/html;charset=utf-8" }),
        htmlExportFilename(criteria),
      );
    } catch (error) {
      onError?.(error instanceof Error ? error.message : "Failed to export HTML");
    } finally {
      setExporting(false);
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      onClick={handleExport}
      disabled={disabled || exporting}
      className="shrink-0 gap-2"
    >
      <FileCode className="h-4 w-4" />
      {exporting ? "Exporting HTML..." : "Export HTML"}
    </Button>
  );
}
