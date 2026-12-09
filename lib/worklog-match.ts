import { normalizeJalaliDate, parseDurationToSecs, parseSearchQuery } from "@/lib/worklog-utils";
import type { WorklogSearchCriteria } from "@/src/entities/worklog/filter.schema";

export type FilterableWorklog = {
  jalaliDate: string;
  durationSecs: number;
  tags: string[];
  description: string;
};

function comparableJalali(value: string): string {
  return normalizeJalaliDate(value) ?? value.trim();
}

/**
 * Client-side equivalent of the API filter (`tags &&`, description ILIKE,
 * inclusive Jalali day, inclusive duration seconds).
 */
export function worklogMatchesCriteria(
  worklog: FilterableWorklog,
  criteria: WorklogSearchCriteria,
): boolean {
  const include = criteria.tags?.in_list;
  if (include) {
    if (include.length === 0) return false;
    if (!worklog.tags.some((tag) => include.includes(tag))) return false;
  }

  const exclude = criteria.tags?.not_in;
  if (exclude?.some((tag) => worklog.tags.includes(tag))) return false;

  const contains = criteria.description?.contains;
  if (contains && !worklog.description.toLowerCase().includes(contains.toLowerCase())) {
    return false;
  }

  const date = comparableJalali(worklog.jalaliDate);
  if (criteria.date?.from && date < comparableJalali(criteria.date.from)) return false;
  if (criteria.date?.to && date > comparableJalali(criteria.date.to)) return false;

  const durationFrom = criteria.duration?.from
    ? parseDurationToSecs(criteria.duration.from)
    : null;
  const durationTo = criteria.duration?.to ? parseDurationToSecs(criteria.duration.to) : null;
  if (durationFrom != null && worklog.durationSecs < durationFrom) return false;
  if (durationTo != null && worklog.durationSecs > durationTo) return false;

  return true;
}

export function filterWorklogsByQuery<T extends FilterableWorklog>(
  worklogs: readonly T[],
  query: string,
): T[] {
  const criteria = parseSearchQuery(query);
  return worklogs.filter((worklog) => worklogMatchesCriteria(worklog, criteria));
}

export function summarizeWorklogs(worklogs: readonly FilterableWorklog[]): {
  count: number;
  totalDurationSecs: number;
  daysWorked: number;
} {
  const days = new Set<string>();
  let totalDurationSecs = 0;
  for (const worklog of worklogs) {
    totalDurationSecs += worklog.durationSecs;
    if (worklog.jalaliDate) days.add(worklog.jalaliDate);
  }
  return { count: worklogs.length, totalDurationSecs, daysWorked: days.size };
}
