import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { JSDOM } from "jsdom";
import { buildWorklogHtml, htmlExportFilename } from "@/lib/html-export/build-html";
import { EXPORT_DOCUMENT_CSS } from "@/lib/html-export/document-css";
import type { HtmlExportEntry } from "@/lib/html-export/types";
import { todayJalali } from "@/lib/jalali-range";

function entry(partial: Partial<HtmlExportEntry> & Pick<HtmlExportEntry, "id">): HtmlExportEntry {
  return {
    jalaliDate: "1404/01/01",
    datetime: "2025-03-21T08:00:00.000Z",
    durationSecs: 3600,
    durationLabel: "1h",
    tags: ["mahak"],
    description: partial.id,
    ...partial,
  };
}

const sampleEntries: HtmlExportEntry[] = [
  entry({
    id: "mahak-day",
    jalaliDate: "1404/01/01",
    durationSecs: 7200,
    durationLabel: "2h",
    tags: ["mahak"],
    description: "Charity API review",
  }),
  entry({
    id: "trading-day",
    jalaliDate: "1404/01/02",
    datetime: "2025-03-22T08:00:00.000Z",
    durationSecs: 1800,
    durationLabel: "30m",
    tags: ["trading"],
    description: "Order block notes",
  }),
  entry({
    id: "today-linux",
    jalaliDate: todayJalali(),
    datetime: new Date().toISOString(),
    durationSecs: 3600,
    durationLabel: "1h",
    tags: ["linux", "mahak"],
    description: "Deploy script",
  }),
];

function appText(dom: JSDOM): string {
  return dom.window.document.getElementById("app")?.textContent ?? "";
}

function buildSample(query = "#mahak") {
  return buildWorklogHtml({
    entries: sampleEntries,
    query,
    theme: "dark",
    savedFilters: [{ id: "saved-linux", name: "Linux", query: "#linux" }],
    exportedAt: "2026-12-09T12:00:00.000Z",
  });
}

describe("html export document", () => {
  it("names the file from the active Jalali range", () => {
    expect(htmlExportFilename({ date: { from: "1404/01/01", to: "1404/03/31" } })).toBe(
      "worklogs-1404-01-01-1404-03-31.html",
    );
    expect(htmlExportFilename({ date: { from: "1404/01/01" } })).toBe("worklogs-1404-01-01.html");
    expect(htmlExportFilename({ date: { to: "1404/03/31" } })).toBe("worklogs-to-1404-03-31.html");
    expect(htmlExportFilename({})).toBe("worklogs.html");
  });

  it("inlines theme tokens, every entry, and the active query without external urls", () => {
    const globals = readFileSync(new URL("../../app/globals.css", import.meta.url), "utf8");
    const tokens = globals.slice(globals.indexOf(":root,"), globals.indexOf("@theme")).trim();
    expect(EXPORT_DOCUMENT_CSS.startsWith(tokens)).toBe(true);

    const html = buildSample();
    expect(html).toContain("Charity API review");
    expect(html).toContain("Order block notes");
    expect(html).toContain("Deploy script");
    expect(html).toContain('data-export-theme="dark"');
    expect(html).toContain("#mahak");
    expect(html).not.toMatch(/https?:\/\//);
    expect(html).not.toMatch(/\ssrc\s*=/);
    expect(html).not.toMatch(/url\s*\(/);
    expect(html).toContain("default-src 'none'");
  });

  it("escapes descriptions so they cannot break out of the document", () => {
    const html = buildWorklogHtml({
      entries: [
        entry({
          id: "xss",
          description: `</script><script>globalThis.__PWNED=1</script>`,
        }),
      ],
      query: "",
      theme: "light",
      savedFilters: [],
      exportedAt: "2026-12-09T12:00:00.000Z",
    });
    expect(html).not.toContain("</script><script>");
    expect(html).toContain("\\u003c/script\\u003e");
  });
});

describe("offline html filters", () => {
  async function openExport(query = "#mahak", url = "http://localhost/worklogs.html") {
    const html = buildSample(query);
    const errors: string[] = [];
    let fetches = 0;
    const dom = new JSDOM(html, {
      runScripts: "dangerously",
      url,
      beforeParse(window) {
        window.addEventListener("error", (event) => {
          errors.push(event.error instanceof Error ? event.error.stack ?? event.error.message : String(event.message));
        });
        window.fetch = () => {
          fetches += 1;
          throw new Error("offline export must not use the network");
        };
      },
    });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(errors, errors.join("\n")).toEqual([]);
    expect(fetches).toBe(0);
    return dom;
  }

  function count(dom: JSDOM): string {
    return dom.window.document.querySelector("[data-total-count]")?.textContent ?? "";
  }

  function rows(dom: JSDOM): number {
    return dom.window.document.querySelectorAll("tr.data-row").length;
  }

  it("pre-applies the export filter and updates totals when filters change", async () => {
    const dom = await openExport("#mahak");
    const { document } = dom.window;
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(count(dom)).toBe("2");
    expect(rows(dom)).toBe(2);
    expect(document.querySelector("[data-total-duration]")?.textContent).toBe("3 hrs");
    expect(appText(dom)).not.toContain("Order block notes");
    expect(document.querySelector("[data-shown]")?.getAttribute("data-shown")).toBe("2");

    document.querySelector<HTMLButtonElement>("[data-clear]")?.click();
    expect(count(dom)).toBe("3");
    expect(rows(dom)).toBe(3);
    expect(appText(dom)).toContain("Order block notes");

    document.querySelector<HTMLButtonElement>('[data-quick-tag="trading"]')?.click();
    expect(count(dom)).toBe("1");
    expect(appText(dom)).toContain("Order block notes");
    expect(appText(dom)).not.toContain("Charity API review");

    document.querySelector<HTMLButtonElement>('[data-saved="saved-linux"]')?.click();
    expect(count(dom)).toBe("1");
    expect(appText(dom)).toContain("Deploy script");

    const input = document.querySelector<HTMLInputElement>("#search");
    expect(input).toBeTruthy();
    input!.value = "1404/01/01..1404/01/01";
    input!.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
    await new Promise((resolve) => setTimeout(resolve, 350));
    expect(count(dom)).toBe("1");
    expect(appText(dom)).toContain("Charity API review");
    expect(appText(dom)).not.toContain("Deploy script");

    document.querySelector<HTMLButtonElement>('[data-preset="today"]')?.click();
    expect(rows(dom)).toBe(1);
    expect(appText(dom)).toContain("Deploy script");
    expect(document.querySelector('[data-preset="today"]')?.getAttribute("aria-pressed")).toBe("true");

    expect(document.querySelectorAll("[data-page], .pagination").length).toBe(0);
    document.querySelector<HTMLButtonElement>("#theme-toggle")?.click();
    expect(document.documentElement.classList.contains("light")).toBe(true);
    expect(dom.window.localStorage.getItem("wl-theme")).toBe("light");
  });

  it("still renders when the browser blocks storage, as file:// can", async () => {
    const dom = await openExport("#mahak", "file:///worklogs.html");
    expect(count(dom)).toBe("2");
    expect(rows(dom)).toBe(2);
    dom.window.document.querySelector<HTMLButtonElement>("[data-clear]")?.click();
    expect(count(dom)).toBe("3");
  });
});
