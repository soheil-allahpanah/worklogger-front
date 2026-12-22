import type { SavedFilter } from "@/lib/saved-filters";
import type { ThemeChoice } from "@/lib/theme";

export type HtmlExportEntry = {
  id: string;
  jalaliDate: string;
  datetime: string;
  durationSecs: number;
  durationLabel: string;
  tags: string[];
  description: string;
};

export type HtmlExportPayload = {
  entries: HtmlExportEntry[];
  query: string;
  theme: ThemeChoice;
  savedFilters: SavedFilter[];
  exportedAt: string;
};
