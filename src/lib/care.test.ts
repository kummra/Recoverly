import { describe, expect, it } from "vitest";

import {
  CARE_DAYS_KEPT,
  MAX_BOUNDARIES,
  auditCPositive,
  auditCScore,
  careKeys,
  dayKey,
  lastDays,
  needsCare,
  parseBoundaries,
  parseCheckIns,
  parseEmergencyPlan,
  parseTalkPlan,
  recordCheckIn
} from "@/lib/care";

const SUNDAY = new Date(2026, 11, 13, 20, 0);

describe("a supporter's own check-in", () => {
  it("keys days by local date", () => {
    expect(dayKey(SUNDAY)).toBe("2026-12-13");
    expect(lastDays(SUNDAY, 3)).toEqual(["2026-12-11", "2026-12-12", "2026-12-13"]);
  });

  it("records today and forgets anything older than two weeks", () => {
    const old = { "2026-11-01": 3 as const, "2026-12-12": 4 as const };
    const next = recordCheckIn(old, 2, SUNDAY);
    expect(next).toEqual({ "2026-12-12": 4, "2026-12-13": 2 });
    expect(Object.keys(recordCheckIn({}, 5, SUNDAY))).toHaveLength(1);
    expect(lastDays(SUNDAY, CARE_DAYS_KEPT)[0]).toBe("2026-11-30");
  });

  it("reads back only well-formed answers", () => {
    expect(parseCheckIns({ "2026-12-13": 3, "2026-12-12": 9, nonsense: 2, "2026-12-11": "4" })).toEqual({ "2026-12-13": 3 });
    expect(parseCheckIns(null)).toEqual({});
    expect(parseCheckIns([1, 2])).toEqual({});
  });

  it("offers support after three low days in the last week, not before", () => {
    const two = { "2026-12-13": 1 as const, "2026-12-11": 2 as const, "2026-12-10": 4 as const };
    expect(needsCare(two, SUNDAY)).toBe(false);
    expect(needsCare({ ...two, "2026-12-08": 2 }, SUNDAY)).toBe(true);
    // A low day eight days ago is outside the week.
    expect(needsCare({ ...two, "2026-12-05": 1 }, SUNDAY)).toBe(false);
  });
});

describe("boundaries, a talk plan and an emergency plan", () => {
  it("keeps at most eight trimmed, non-empty lines", () => {
    const many = Array.from({ length: 12 }, (_, i) => ` line ${i} `);
    const parsed = parseBoundaries([...many, "", 5, null]);
    expect(parsed).toHaveLength(MAX_BOUNDARIES);
    expect(parsed[0]).toBe("line 0");
    expect(parseBoundaries("not a list")).toEqual([]);
    expect(parseBoundaries(["x".repeat(500)])[0]).toHaveLength(160);
  });

  it("reads a talk plan only for a known situation", () => {
    expect(parseTalkPlan({ situation: "slip", when: "you drink", feel: "scared", like: "to talk" })).toEqual({ situation: "slip", when: "you drink", feel: "scared", like: "to talk" });
    expect(parseTalkPlan({ situation: "threaten", when: "" })).toBeNull();
    expect(parseTalkPlan({ situation: "praise", when: 4 })).toEqual({ situation: "praise", when: "", feel: "", like: "" });
  });

  it("reads an emergency plan with empty fields where nothing was kept", () => {
    expect(parseEmergencyPlan(null)).toEqual({ firstCall: "", hospital: "", doctor: "", notes: "" });
    expect(parseEmergencyPlan({ hospital: "City Hospital", doctor: 7 })).toEqual({ firstCall: "", hospital: "City Hospital", doctor: "", notes: "" });
  });

  it("keeps every tool under the account's own key, so deleting the account clears them", () => {
    const keys = Object.values(careKeys("abc"));
    expect(keys).toHaveLength(4);
    for (const key of keys) expect(key.startsWith("recoverly:care-") && key.endsWith(":abc")).toBe(true);
  });
});

describe("AUDIT-C", () => {
  it("adds up the first three AUDIT answers, 0 to 4 each", () => {
    expect(auditCScore([0, 0, 0])).toBe(0);
    expect(auditCScore([4, 4, 4])).toBe(12);
    expect(auditCScore([2, 1, 0])).toBe(3);
  });

  it("gives no score until all three are answered or for an impossible answer", () => {
    expect(auditCScore([1, null, 2])).toBeNull();
    expect(auditCScore([1, 2])).toBeNull();
    expect(auditCScore([1, 2, 5])).toBeNull();
  });

  it("uses the usual cut-offs: 4 for men, 3 for women", () => {
    expect(auditCPositive(3, "female")).toBe(true);
    expect(auditCPositive(3, "male")).toBe(false);
    expect(auditCPositive(4, "male")).toBe(true);
    expect(auditCPositive(2, "female")).toBe(false);
  });
});
