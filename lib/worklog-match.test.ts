import { describe, expect, it } from "vitest";
import {
  filterWorklogsByQuery,
  summarizeWorklogs,
  worklogMatchesCriteria,
  type FilterableWorklog,
} from "@/lib/worklog-match";
import { parseSearchQuery } from "@/lib/worklog-utils";

const logs: FilterableWorklog[] = [
  {
    jalaliDate: "1404/01/01",
    durationSecs: 7200,
    tags: ["mahak"],
    description: "Charity API review",
  },
  {
    jalaliDate: "1404/01/02",
    durationSecs: 1800,
    tags: ["trading"],
    description: "Order block notes",
  },
  {
    jalaliDate: "1404/02/01",
    durationSecs: 3600,
    tags: ["linux", "mahak"],
    description: "Deploy script",
  },
];

describe("worklogMatchesCriteria", () => {
  it("treats tags as an overlap, matching the API", () => {
    const criteria = parseSearchQuery("#mahak #linux");
    expect(logs.filter((log) => worklogMatchesCriteria(log, criteria))).toEqual([
      logs[0],
      logs[2],
    ]);
  });

  it("matches description case-insensitively and keeps date and duration inclusive", () => {
    expect(filterWorklogsByQuery(logs, "api")).toEqual([logs[0]]);
    expect(filterWorklogsByQuery(logs, "1404/01/01..1404/01/02")).toEqual([logs[0], logs[1]]);
    expect(filterWorklogsByQuery(logs, "1h..2h")).toEqual([logs[0], logs[2]]);
    expect(filterWorklogsByQuery(logs, "2h")).toEqual([logs[0]]);
  });

  it("summarizes count, duration, and distinct Jalali days", () => {
    expect(summarizeWorklogs(logs)).toEqual({
      count: 3,
      totalDurationSecs: 12600,
      daysWorked: 3,
    });
    expect(summarizeWorklogs([logs[0], { ...logs[0], description: "again" }])).toMatchObject({
      daysWorked: 1,
      count: 2,
    });
  });
});
