/** Quick-filter chips on the dashboard and in the offline HTML export. */
export const QUICK_TAGS = ["mahak", "trading", "linux"] as const;

/** Sidebar dot colors. Chip colors stay on the tag palette below. */
export const SIDEBAR_TAG_COLORS: Record<(typeof QUICK_TAGS)[number], string> = {
  mahak: "#22c55e",
  trading: "#f59e0b",
  linux: "#3b82f6",
};

export const TAG_COLOR_KEYS = ["teal", "orange", "purple", "pink", "blue", "emerald"] as const;

export type TagColorKey = (typeof TAG_COLOR_KEYS)[number];

export function getTagColorKey(tag: string): TagColorKey {
  let hash = 0;
  for (let i = 0; i < tag.length; i++) {
    hash = tag.charCodeAt(i) + ((hash << 5) - hash);
  }
  return TAG_COLOR_KEYS[Math.abs(hash) % TAG_COLOR_KEYS.length];
}

const TAG_COLORS = [
  {
    bg: "bg-[color-mix(in_srgb,var(--tag-teal)_15%,transparent)]",
    border: "border-[color-mix(in_srgb,var(--tag-teal)_60%,transparent)]",
    text: "text-[var(--tag-teal)]",
  },
  {
    bg: "bg-[color-mix(in_srgb,var(--tag-orange)_15%,transparent)]",
    border: "border-[color-mix(in_srgb,var(--tag-orange)_60%,transparent)]",
    text: "text-[var(--tag-orange)]",
  },
  {
    bg: "bg-[color-mix(in_srgb,var(--tag-purple)_15%,transparent)]",
    border: "border-[color-mix(in_srgb,var(--tag-purple)_60%,transparent)]",
    text: "text-[var(--tag-purple)]",
  },
  {
    bg: "bg-[color-mix(in_srgb,var(--tag-pink)_15%,transparent)]",
    border: "border-[color-mix(in_srgb,var(--tag-pink)_60%,transparent)]",
    text: "text-[var(--tag-pink)]",
  },
  {
    bg: "bg-[color-mix(in_srgb,var(--tag-blue)_15%,transparent)]",
    border: "border-[color-mix(in_srgb,var(--tag-blue)_60%,transparent)]",
    text: "text-[var(--tag-blue)]",
  },
  {
    bg: "bg-[color-mix(in_srgb,var(--tag-emerald)_15%,transparent)]",
    border: "border-[color-mix(in_srgb,var(--tag-emerald)_60%,transparent)]",
    text: "text-[var(--tag-emerald)]",
  },
];

export function getTagColor(tag: string) {
  return TAG_COLORS[TAG_COLOR_KEYS.indexOf(getTagColorKey(tag))];
}

export const QUICK_FILTER_TAG_KEYS: Record<(typeof QUICK_TAGS)[number], TagColorKey> = {
  mahak: "blue",
  trading: "pink",
  linux: "purple",
};

/** Fixed chip colors from the Figma quick-filter row. */
export const QUICK_FILTER_TAG_STYLES = {
  mahak: {
    bg: "bg-[color-mix(in_srgb,var(--tag-blue)_15%,transparent)]",
    border: "border-[color-mix(in_srgb,var(--tag-blue)_60%,transparent)]",
    text: "text-[var(--tag-blue)]",
  },
  trading: {
    bg: "bg-[color-mix(in_srgb,var(--tag-pink)_15%,transparent)]",
    border: "border-[color-mix(in_srgb,var(--tag-pink)_60%,transparent)]",
    text: "text-[var(--tag-pink)]",
  },
  linux: {
    bg: "bg-[color-mix(in_srgb,var(--tag-purple)_15%,transparent)]",
    border: "border-[color-mix(in_srgb,var(--tag-purple)_60%,transparent)]",
    text: "text-[var(--tag-purple)]",
  },
} as const;
