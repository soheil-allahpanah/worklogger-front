import type { WorklogDto, WorklogPageDto } from "@/src/entities/worklog/worklog.schema";

/** Largest page the dashboard filter schema accepts. */
export const EXPORT_PAGE_SIZE = 500;

/** Safety stop so a bad totalPages value cannot loop forever. */
export const EXPORT_MAX_PAGES = 400;

type WorklogPageSlice = Pick<WorklogPageDto, "items" | "totalItems" | "totalPages">;

/**
 * Walk every page of a filter result. Stops when the reported total is reached
 * or when `totalPages` is exhausted.
 */
export async function collectWorklogPages(
  loadPage: (page: number, size: number) => Promise<WorklogPageSlice>,
  options?: { pageSize?: number; maxPages?: number },
): Promise<WorklogDto[]> {
  const pageSize = options?.pageSize ?? EXPORT_PAGE_SIZE;
  const maxPages = options?.maxPages ?? EXPORT_MAX_PAGES;
  const items: WorklogDto[] = [];
  const seen = new Set<string>();
  let totalPages = 1;

  for (let page = 1; page <= totalPages; page += 1) {
    if (page > maxPages) {
      throw new Error("This filter matches too many worklogs to export in one HTML file.");
    }

    const result = await loadPage(page, pageSize);
    totalPages = Number.isFinite(result.totalPages) ? result.totalPages : 0;

    for (const item of result.items) {
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      items.push(item);
    }

    if (result.totalItems > 0 && items.length >= result.totalItems) break;
  }

  return items;
}
