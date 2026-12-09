import { mahakCycleRange, todayJalali } from "@/lib/jalali-range";
import type { WorklogSearchCriteria } from "@/src/entities/worklog/filter.schema";

const TAG_REGEX = /#([\w-]+)/g;
const JALALI_DATE_PART = String.raw`\d{4}[/-]\d{1,2}[/-]\d{1,2}|\d{8}`;
const DURATION_PART = String.raw`\d+h(?:\d+m)?|\d+m|\d+s`;

/** Normalize duration input to a standard token the API accepts (e.g. 2h, 30m, 2h30m). */
export function normalizeDuration(input: string): string | null {
  const normalized = input.trim().toLowerCase();
  if (!normalized.match(/^(?:\d+h(?:\d+m)?|\d+m|\d+s)$/)) {
    return null;
  }

  return parseDurationToSecs(normalized) ? normalized : null;
}

function extractDurationFilter(remaining: string): {
  durationFilter?: { from?: string; to?: string };
  rest: string;
} {
  const cleanup = (value: string) => value.replace(/\s+/g, " ").trim();

  const fullRange = remaining.match(
    new RegExp(String.raw`\b(${DURATION_PART})\.\.(${DURATION_PART})\b`, "i"),
  );
  if (fullRange) {
    const from = normalizeDuration(fullRange[1]);
    const to = normalizeDuration(fullRange[2]);
    if (from && to) {
      return {
        durationFilter: { from, to },
        rest: cleanup(remaining.replace(fullRange[0], " ")),
      };
    }
  }

  const sinceRange = remaining.match(
    new RegExp(String.raw`\b(${DURATION_PART})\.\.(?!\d)`, "i"),
  );
  if (sinceRange) {
    const from = normalizeDuration(sinceRange[1]);
    if (from) {
      return {
        durationFilter: { from },
        rest: cleanup(remaining.replace(sinceRange[0], " ")),
      };
    }
  }

  const untilRange = remaining.match(
    new RegExp(String.raw`\.\.(${DURATION_PART})\b`, "i"),
  );
  if (untilRange) {
    const to = normalizeDuration(untilRange[1]);
    if (to) {
      return {
        durationFilter: { to },
        rest: cleanup(remaining.replace(untilRange[0], " ")),
      };
    }
  }

  const single = remaining.match(new RegExp(String.raw`\b(${DURATION_PART})\b`, "i"));
  if (single) {
    const duration = normalizeDuration(single[1]);
    if (duration) {
      return {
        durationFilter: { from: duration, to: duration },
        rest: cleanup(remaining.replace(single[0], " ")),
      };
    }
  }

  return { rest: remaining };
}

/** Normalize flexible Jalali input to YYYY/MM/DD for the API. */
export function normalizeJalaliDate(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const compact = trimmed.match(/^(\d{4})(\d{2})(\d{2})$/);
  if (compact) {
    return formatJalaliDate(compact[1], compact[2], compact[3]);
  }

  const separated = trimmed.match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/);
  if (separated) {
    return formatJalaliDate(separated[1], separated[2], separated[3]);
  }

  return null;
}

function formatJalaliDate(year: string, month: string, day: string): string | null {
  const y = Number.parseInt(year, 10);
  const m = Number.parseInt(month, 10);
  const d = Number.parseInt(day, 10);

  if (y < 1300 || y > 1500 || m < 1 || m > 12 || d < 1 || d > 31) {
    return null;
  }

  return `${String(y).padStart(4, "0")}/${String(m).padStart(2, "0")}/${String(d).padStart(2, "0")}`;
}

function extractDateFilter(remaining: string): {
  dateFilter?: { from?: string; to?: string };
  rest: string;
} {
  const cleanup = (value: string) => value.replace(/\s+/g, " ").trim();

  const fullRange = remaining.match(
    new RegExp(String.raw`\b(${JALALI_DATE_PART})\.\.(${JALALI_DATE_PART})\b`),
  );
  if (fullRange) {
    const from = normalizeJalaliDate(fullRange[1]);
    const to = normalizeJalaliDate(fullRange[2]);
    if (from && to) {
      return {
        dateFilter: { from, to },
        rest: cleanup(remaining.replace(fullRange[0], " ")),
      };
    }
  }

  const sinceRange = remaining.match(
    new RegExp(String.raw`\b(${JALALI_DATE_PART})\.\.(?!\d)`),
  );
  if (sinceRange) {
    const from = normalizeJalaliDate(sinceRange[1]);
    if (from) {
      return {
        dateFilter: { from },
        rest: cleanup(remaining.replace(sinceRange[0], " ")),
      };
    }
  }

  const untilRange = remaining.match(
    new RegExp(String.raw`\.\.(${JALALI_DATE_PART})\b`),
  );
  if (untilRange) {
    const to = normalizeJalaliDate(untilRange[1]);
    if (to) {
      return {
        dateFilter: { to },
        rest: cleanup(remaining.replace(untilRange[0], " ")),
      };
    }
  }

  const single = remaining.match(new RegExp(String.raw`\b(${JALALI_DATE_PART})\b`));
  if (single) {
    const date = normalizeJalaliDate(single[1]);
    if (date) {
      return {
        dateFilter: { from: date, to: date },
        rest: cleanup(remaining.replace(single[0], " ")),
      };
    }
  }

  return { rest: remaining };
}

/** Today's Jalali date in Asia/Tehran, formatted as YYYY/MM/DD (matches the API default). */
export function todayJalaliInTehran(): string {
  return todayJalali();
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const dateTokenPattern = () =>
  new RegExp(
    String.raw`\b(?:${JALALI_DATE_PART})\.\.(?:${JALALI_DATE_PART})\b|\b(?:${JALALI_DATE_PART})\.\.(?!\d)|\.\.(?:${JALALI_DATE_PART})\b|\b(?:${JALALI_DATE_PART})\b`,
    "g",
  );

/** Remove Jalali date tokens so a quick range can replace them without dropping tags. */
export function stripDateTokens(query: string): string {
  return query.replace(dateTokenPattern(), " ").replace(/\s+/g, " ").trim();
}

/** Write `from..to` into a search query, preserving tags, duration, and description. */
export function withDateRange(query: string, from: string, to: string): string {
  const rest = stripDateTokens(query);
  const range = `${from}..${to}`;
  return rest ? `${range} ${rest}` : range;
}

const tagTokenPattern = () => new RegExp(String.raw`(^|\s)#[\w-]+(?=\s|$)`, "gi");

function stripTagTokens(query: string): string {
  return query.replace(tagTokenPattern(), " ").replace(/\s+/g, " ").trim();
}

/**
 * Date range of the Mahak cycle that contains `now`, and the tag filter set to mahak.
 * Description and duration tokens already in the query are kept.
 */
export function withMahakLastMonth(query: string, now = new Date()): string {
  const range = mahakCycleRange(now);
  const dated = withDateRange(query, range.from, range.to);
  const rest = stripTagTokens(dated);
  return rest ? `${rest} #mahak` : "#mahak";
}

/** True when the query's date range is the current Mahak cycle and its only tag is mahak. */
export function isMahakLastMonth(query: string, now = new Date()): boolean {
  const parsed = parseSearchQuery(query);
  const range = mahakCycleRange(now);
  const tags = parsed.tags?.in_list ?? [];
  return (
    parsed.date?.from === range.from &&
    parsed.date?.to === range.to &&
    tags.length === 1 &&
    tags[0].toLowerCase() === "mahak"
  );
}

export function queryHasTag(query: string, tag: string): boolean {
  const normalized = tag.trim().replace(/^#/, "");
  if (!normalized) return false;
  const pattern = new RegExp(String.raw`(^|\s)#${escapeRegExp(normalized)}(?=\s|$)`, "i");
  return pattern.test(query);
}

/** Add `#tag` when missing, or remove it when it is already in the query. */
export function toggleTagInSearchQuery(query: string, tag: string): string {
  const normalized = tag.trim().replace(/^#/, "");
  if (!normalized) return query;
  if (!queryHasTag(query, normalized)) {
    return appendTagToSearchQuery(query, normalized);
  }
  const pattern = new RegExp(String.raw`(^|\s)#${escapeRegExp(normalized)}(?=\s|$)`, "i");
  return query.replace(pattern, " ").replace(/\s+/g, " ").trim();
}

export function parseSearchQuery(query: string): WorklogSearchCriteria {
  const trimmed = query.trim();
  if (!trimmed) {
    return {};
  }

  const tags: string[] = [];
  let remaining = trimmed;

  for (const match of trimmed.matchAll(TAG_REGEX)) {
    if (match[1]) tags.push(match[1]);
    remaining = remaining.replace(match[0], " ");
  }

  remaining = remaining.replace(/\s+/g, " ").trim();

  const filter: WorklogSearchCriteria = {};

  if (tags.length > 0) {
    filter.tags = { in_list: tags };
  }

  const { dateFilter, rest: afterDate } = extractDateFilter(remaining);
  if (dateFilter) {
    filter.date = dateFilter;
  }
  remaining = afterDate;

  const { durationFilter, rest: afterDuration } = extractDurationFilter(remaining);
  if (durationFilter) {
    filter.duration = durationFilter;
  }
  remaining = afterDuration;

  if (remaining.length > 0) {
    filter.description = { contains: remaining };
  }

  return filter;
}

/** Append `#tag` to a search query if that tag is not already included. */
export function appendTagToSearchQuery(query: string, tag: string): string {
  const normalizedTag = tag.trim().replace(/^#/, "");
  if (!normalizedTag) return query;

  const existingTags = new Set<string>();
  for (const match of query.matchAll(TAG_REGEX)) {
    if (match[1]) existingTags.add(match[1].toLowerCase());
  }

  if (existingTags.has(normalizedTag.toLowerCase())) {
    return query;
  }

  const trimmed = query.trim();
  return trimmed ? `${trimmed} #${normalizedTag}` : `#${normalizedTag}`;
}

export function formatDuration(secs: number): string {
  const hours = Math.floor(secs / 3600);
  const minutes = Math.floor((secs % 3600) / 60);
  if (hours > 0 && minutes > 0) return `${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h`;
  if (minutes > 0) return `${minutes}m`;
  return `${secs}s`;
}

export function formatTotalDuration(secs: number): string {
  const hours = Math.floor(secs / 3600);
  const minutes = Math.floor((secs % 3600) / 60);
  if (hours > 0 && minutes > 0) return `${hours} hrs ${minutes} mins`;
  if (hours > 0) return `${hours} hrs`;
  return `${minutes} mins`;
}

export function parseDurationToHoursMinutes(secs: number): {
  hours: string;
  minutes: string;
} {
  const hours = Math.floor(secs / 3600);
  const minutes = Math.floor((secs % 3600) / 60);
  return {
    hours: hours.toString(),
    minutes: minutes.toString(),
  };
}

export function parseDurationToSecs(input: string): number | null {
  const normalized = input.trim().toLowerCase();
  if (!normalized) return null;

  let total = 0;
  const hourMatch = normalized.match(/(\d+)h/);
  const minMatch = normalized.match(/(\d+)m/);
  const secMatch = normalized.match(/(\d+)s/);

  if (hourMatch) total += parseInt(hourMatch[1], 10) * 3600;
  if (minMatch) total += parseInt(minMatch[1], 10) * 60;
  if (secMatch) total += parseInt(secMatch[1], 10);

  if (!hourMatch && !minMatch && !secMatch) {
    const asNumber = parseInt(normalized, 10);
    if (!Number.isNaN(asNumber)) return asNumber;
    return null;
  }

  return total > 0 ? total : null;
}

export function getInitials(label: string): string {
  const parts = label.split(/[@.\s]+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return label.slice(0, 2).toUpperCase();
}

export function getDisplayName(label: string): string {
  const local = label.split("@")[0];
  return local
    .split(/[._-]/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function computeTopTagsByHours(
  worklogs: { tags: string[]; durationSecs: number }[],
  limit = 20,
): { tag: string; durationSecs: number }[] {
  const totals = new Map<string, number>();

  for (const worklog of worklogs) {
    for (const tag of worklog.tags) {
      totals.set(tag, (totals.get(tag) ?? 0) + worklog.durationSecs);
    }
  }

  return [...totals.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([tag, durationSecs]) => ({ tag, durationSecs }));
}

export function groupWorklogsByDate<T extends { jalaliDate: string; datetime: string }>(
  worklogs: readonly T[],
): { label: string; items: T[] }[] {
  const groups: { label: string; items: T[] }[] = [];
  const index = new Map<string, { label: string; items: T[] }>();

  for (const worklog of worklogs) {
    const label = groupLabelForDate(worklog.jalaliDate, worklog.datetime);
    const existing = index.get(label);
    if (existing) {
      existing.items.push(worklog);
    } else {
      const group = { label, items: [worklog] };
      index.set(label, group);
      groups.push(group);
    }
  }

  return groups;
}

export function groupLabelForDate(jalaliDate: string, datetime: string): string {
  const date = new Date(datetime);
  const today = new Date();
  const isToday =
    date.getFullYear() === today.getFullYear() &&
    date.getMonth() === today.getMonth() &&
    date.getDate() === today.getDate();

  const formatted = date.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
  });

  if (isToday) return `Today, ${formatted}`;
  return `${jalaliDate} · ${formatted}`;
}
