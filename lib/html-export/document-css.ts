import { THEME_TOKEN_CSS } from "./theme-tokens.generated";

const COMPONENT_CSS = `
:root {
  --font-geist-sans: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
}

* { box-sizing: border-box; border-color: var(--border); }

html, body { height: 100%; }

body {
  margin: 0;
  background: var(--background);
  color: var(--foreground);
  font-family: var(--font-geist-sans), system-ui, sans-serif;
  -webkit-font-smoothing: antialiased;
}

button, input { font-family: inherit; }

button:focus-visible, input:focus-visible {
  outline: 2px solid color-mix(in srgb, var(--primary) 40%, transparent);
  outline-offset: 1px;
}

.icon { width: 16px; height: 16px; flex: none; display: block; }
.icon-sm { width: 14px; height: 14px; }

.shell {
  display: flex;
  height: 100vh;
  overflow: hidden;
  background: var(--background);
}

.sidebar {
  display: flex;
  flex-direction: column;
  gap: 24px;
  width: 240px;
  flex: none;
  height: 100%;
  padding: 16px;
  border-right: 1px solid var(--border);
  background: var(--sidebar);
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 8px 0;
  font-size: 18px;
  font-weight: 700;
}

.brand .icon { width: 22px; height: 22px; color: var(--primary); }

.nav-item {
  display: flex;
  align-items: center;
  gap: 10px;
  border-radius: 8px;
  padding: 10px 12px;
  font-size: 14px;
  font-weight: 600;
  background: var(--nav-active);
  color: var(--nav-active-foreground);
}

.tag-heading {
  margin: 0;
  padding: 0 12px 4px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 1px;
  color: var(--muted-foreground);
}

.side-tags { display: flex; flex-direction: column; gap: 2px; }

.side-tag {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--muted-foreground);
  padding: 6px 12px;
  font-size: 13px;
  cursor: pointer;
  text-align: left;
}

.side-tag:hover { background: var(--surface-elevated); color: var(--foreground); }

.side-tag.active {
  background: var(--nav-active);
  font-weight: 500;
  color: var(--foreground);
}

.dot { width: 8px; height: 8px; border-radius: 999px; flex: none; }

.sidebar-spacer { flex: 1; }

.sidebar-foot { border-top: 1px solid var(--border); padding-top: 12px; }

.theme-toggle {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--muted-foreground);
  padding: 8px;
  font-size: 13px;
  cursor: pointer;
  text-align: left;
}

.theme-toggle:hover { background: var(--surface-elevated); color: var(--foreground); }

.content {
  min-width: 0;
  flex: 1;
  overflow-y: auto;
  padding: 16px 24px 96px;
}

.page-header { border-bottom: 1px solid var(--border); padding-bottom: 8px; }

.page-header h1 { margin: 0; font-size: 20px; font-weight: 700; }

.stack { margin-top: 12px; display: flex; flex-direction: column; gap: 12px; }

.search { position: relative; }

.search > .icon {
  position: absolute;
  left: 12px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--muted-foreground);
}

.search-input {
  width: 100%;
  height: 40px;
  border-radius: 12px;
  border: 1px solid color-mix(in srgb, var(--border) 80%, transparent);
  background: var(--surface);
  color: var(--foreground);
  padding: 0 40px;
  font-size: 14px;
}

.search-input::placeholder { color: var(--muted-foreground); }

.search-input:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--primary) 40%, transparent);
}

.search-clear {
  position: absolute;
  right: 12px;
  top: 50%;
  transform: translateY(-50%);
  border: 0;
  background: transparent;
  color: var(--muted-foreground);
  cursor: pointer;
  padding: 2px;
  display: none;
}

.search-clear.visible { display: inline-flex; }
.search-clear:hover { color: var(--foreground); }

.quick {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.quick-label {
  margin: 0;
  font-size: 12px;
  font-weight: 600;
  color: var(--muted-foreground);
}

.chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border-radius: 999px;
  padding: 6px 12px;
  font-size: 13px;
  cursor: pointer;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--foreground);
  font-weight: 500;
}

.chip.active {
  background: var(--primary);
  border-color: var(--primary);
  color: #fff;
  font-weight: 600;
}

.chip:hover:not(.active) { background: var(--surface-elevated); }

.chip-tag {
  border-radius: 999px;
  padding: 2px 10px;
  font-size: 12px;
  font-weight: 500;
  opacity: 0.8;
}

.chip-tag.active {
  opacity: 1;
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--primary) 40%, transparent);
}

.chip-tag:hover { opacity: 1; }

.divider { width: 1px; height: 20px; background: var(--border); margin: 0 2px; }

.linkish {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border: 0;
  background: transparent;
  color: var(--muted-foreground);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  padding: 6px 10px;
}

.linkish:hover { color: var(--foreground); }
.linkish.primary { color: var(--primary-soft-foreground); }
.linkish:disabled { opacity: 0.4; cursor: default; }

.saved {
  display: inline-flex;
  align-items: center;
  border-radius: 999px;
  border: 1px dashed var(--border);
  color: var(--muted-foreground);
  font-size: 13px;
}

.saved.active {
  border-style: solid;
  border-color: var(--primary);
  background: var(--primary-soft);
  color: var(--foreground);
}

.saved-name, .saved-remove {
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
}

.saved-name {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 4px 6px 12px;
}

.saved-remove { padding: 6px 8px 6px 0; color: var(--muted-foreground); }
.saved-remove:hover { color: var(--foreground); }

.save-form { display: flex; align-items: center; gap: 4px; }

.save-input {
  height: 32px;
  width: 144px;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--foreground);
  padding: 0 12px;
  font-size: 13px;
}

.cards { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }

.card {
  height: 144px;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: var(--surface-elevated);
  padding: 12px 20px;
}

.summary { display: flex; flex-direction: column; justify-content: center; }

.cloud-card { display: flex; flex-direction: column; }

.eyebrow {
  margin: 0 0 8px;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--muted-foreground);
}

.summary-value { margin: 0; font-size: 24px; font-weight: 600; }

.stats { display: flex; gap: 24px; margin: 12px 0 0; }
.stats div { margin: 0; }
.stats dt { color: var(--muted-foreground); font-size: 14px; }
.stats dd { margin: 0; font-weight: 500; font-size: 14px; }

.cloud {
  flex: 1;
  display: flex;
  flex-wrap: wrap;
  align-content: center;
  justify-content: center;
  align-items: center;
  gap: 4px 12px;
  overflow: hidden;
}

.cloud-empty {
  margin: 0;
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  color: var(--muted-foreground);
}

.cloud-tag {
  border: 0;
  background: none;
  padding: 0;
  font-weight: 500;
  line-height: 1.25;
  cursor: pointer;
}

.cloud-tag:hover { opacity: 0.8; }

.table-wrap {
  overflow-x: auto;
  border: 1px solid var(--border);
  border-radius: 12px;
}

table {
  width: 100%;
  min-width: 720px;
  border-collapse: collapse;
  text-align: left;
  font-size: 14px;
}

th {
  padding: 12px 16px;
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--muted-foreground);
  background: color-mix(in srgb, var(--surface-elevated) 50%, transparent);
  border-bottom: 1px solid var(--border);
}

.group-row td {
  padding: 8px 16px;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--muted-foreground);
  background: color-mix(in srgb, var(--surface-elevated) 30%, transparent);
}

.data-row td {
  padding: 16px;
  vertical-align: top;
  border-bottom: 1px solid color-mix(in srgb, var(--border) 60%, transparent);
}

.data-row:hover td {
  background: color-mix(in srgb, var(--surface-elevated) 20%, transparent);
}

.date-cell { color: var(--muted-foreground); }
.duration-cell { font-weight: 500; }

.desc {
  margin: 0;
  max-width: 36rem;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  color: color-mix(in srgb, var(--foreground) 90%, transparent);
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  cursor: pointer;
  background: none;
  border: 0;
  padding: 0;
  font: inherit;
  text-align: left;
}

.desc.expanded {
  display: block;
  -webkit-line-clamp: unset;
  overflow: visible;
}

.tags { display: flex; flex-wrap: wrap; gap: 6px; }

.tag {
  display: inline-flex;
  align-items: center;
  border-radius: 999px;
  border: 1px solid transparent;
  padding: 2px 10px;
  font-size: 12px;
  font-weight: 500;
  line-height: 1.4;
  cursor: pointer;
  background: color-mix(in srgb, var(--chip, var(--foreground)) 15%, transparent);
  border-color: color-mix(in srgb, var(--chip, var(--foreground)) 60%, transparent);
}

.tag:hover { filter: brightness(1.25); }

.tone-teal { --chip: var(--tag-teal); color: var(--tag-teal); }
.tone-orange { --chip: var(--tag-orange); color: var(--tag-orange); }
.tone-purple { --chip: var(--tag-purple); color: var(--tag-purple); }
.tone-pink { --chip: var(--tag-pink); color: var(--tag-pink); }
.tone-blue { --chip: var(--tag-blue); color: var(--tag-blue); }
.tone-emerald { --chip: var(--tag-emerald); color: var(--tag-emerald); }

.empty {
  border-bottom: 1px dashed var(--border);
  padding: 64px 16px;
  text-align: center;
  color: var(--muted-foreground);
}

.table-footer {
  border-top: 1px solid var(--border);
  background: color-mix(in srgb, var(--surface-elevated) 30%, transparent);
  padding: 12px 16px;
  font-size: 14px;
  color: var(--muted-foreground);
}

.footnote { margin: 0; font-size: 12px; color: var(--muted-foreground); }

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

@media (max-width: 1023px) {
  .sidebar { width: 72px; padding: 16px 8px; }
  .hide-narrow {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }
  .nav-item, .side-tag, .theme-toggle, .brand { justify-content: center; padding-left: 0; padding-right: 0; }
}

@media (max-width: 767px) {
  .cards { grid-template-columns: 1fr; }
  .content { padding: 16px 16px 96px; }
}

@media (max-width: 639px) {
  .divider { display: none; }
}
`;

export const EXPORT_DOCUMENT_CSS = `${THEME_TOKEN_CSS}\n${COMPONENT_CSS}`;
