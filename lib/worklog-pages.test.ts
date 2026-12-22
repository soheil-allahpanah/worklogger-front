import { describe, expect, it } from "vitest";
import { filterWorklogsInputSchema } from "@/src/entities/worklog/filter.schema";
import { collectWorklogPages, EXPORT_PAGE_SIZE } from "@/lib/worklog-pages";
import type { WorklogDto } from "@/src/entities/worklog/worklog.schema";

function entry(id: string): WorklogDto {
  return {
    id,
    jalaliDate: "1404/01/01",
    datetime: "2025-03-21T08:00:00.000Z",
    durationSecs: 60,
    durationLabel: "1m",
    tags: [],
    description: id,
    createdAt: "",
    updatedAt: "",
  };
}

describe("collectWorklogPages", () => {
  it("requests every page at the filter schema's max size", async () => {
    const seen: number[] = [];
    const items = await collectWorklogPages(async (page, size) => {
      seen.push(page);
      expect(size).toBe(EXPORT_PAGE_SIZE);
      if (page === 1) {
        return { items: [entry("a"), entry("b")], totalItems: 3, totalPages: 2 };
      }
      return { items: [entry("c"), entry("b")], totalItems: 3, totalPages: 2 };
    });

    expect(seen).toEqual([1, 2]);
    expect(items.map((item) => item.id)).toEqual(["a", "b", "c"]);
    expect(filterWorklogsInputSchema.safeParse({ paging: { page: 1, size: EXPORT_PAGE_SIZE } }).success).toBe(true);
    expect(
      filterWorklogsInputSchema.safeParse({ paging: { page: 1, size: EXPORT_PAGE_SIZE + 1 } }).success,
    ).toBe(false);
  });

  it("stops when the reported total is already in hand", async () => {
    const seen: number[] = [];
    const items = await collectWorklogPages(async (page) => {
      seen.push(page);
      return { items: [entry("only")], totalItems: 1, totalPages: 4 };
    });
    expect(seen).toEqual([1]);
    expect(items).toHaveLength(1);
  });

  it("refuses a result that claims more pages than the export can hold", async () => {
    await expect(
      collectWorklogPages(
        async () => ({ items: [entry("x")], totalItems: 99, totalPages: 9 }),
        { maxPages: 2 },
      ),
    ).rejects.toThrow(/too many worklogs/i);
  });
});
