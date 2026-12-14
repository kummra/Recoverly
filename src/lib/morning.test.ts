import { describe, expect, it } from "vitest";

import { type MorningEntry, dayKey, effectCounts, morningInsight, parseMorning, recordMorning } from "@/lib/morning";

const TODAY = new Date(2026, 11, 14, 9, 0, 0);
const e = (day: string, sleep: 1 | 2 | 3 | 4 | 5, feel: 1 | 2 | 3 | 4 | 5, effects: MorningEntry["effects"] = []): MorningEntry => ({ day, sleep, feel, effects });

describe("morning check-in", () => {
  it("keeps valid entries from the last 30 days, one per day", () => {
    const raw = JSON.stringify([
      e("2026-12-14", 4, 4),
      e("2026-12-14", 2, 2, ["headache"]), // a later entry for the same day wins
      e("2026-11-15", 3, 3), // exactly 30 days back counts
      e("2026-11-14", 3, 3), // 31 days back is dropped
      { day: "2026-12-13", sleep: 9, feel: 3, effects: [] },
      { day: "2026-12-12", sleep: 3, feel: 3, effects: ["headache", "headache", "nope"] },
      "junk"
    ]);
    const parsed = parseMorning(raw, TODAY);
    expect(parsed.map((x) => x.day)).toEqual(["2026-11-15", "2026-12-12", "2026-12-14"]);
    expect(parsed[1].effects).toEqual(["headache"]);
    expect(parsed[2].sleep).toBe(2);
    expect(parseMorning("not json", TODAY)).toEqual([]);
  });

  it("replaces today's entry and drops old ones", () => {
    const next = recordMorning([e("2026-11-01", 3, 3), e("2026-12-14", 1, 1)], e("2026-12-14", 5, 5), TODAY);
    expect(next).toEqual([e("2026-12-14", 5, 5)]);
  });

  it("compares mornings after a drinking day with the rest only once each side has three", () => {
    const drinkDays = new Set(["2026-12-01", "2026-12-03", "2026-12-05"]);
    const entries = [e("2026-12-02", 2, 2), e("2026-12-04", 2, 3), e("2026-12-06", 1, 2), e("2026-12-08", 4, 4), e("2026-12-09", 5, 4)];
    expect(morningInsight(entries, drinkDays)).toBeNull();
    const insight = morningInsight([...entries, e("2026-12-10", 4, 5)], drinkDays);
    expect(insight).toEqual({ afterDrinking: { mornings: 3, sleep: 1.7, feel: 2.3 }, afterFree: { mornings: 3, sleep: 4.3, feel: 4.3 } });
  });

  it("looks at the day before across a month boundary", () => {
    const insight = morningInsight(
      [e("2026-12-01", 1, 1), e("2026-12-02", 1, 1), e("2026-12-03", 1, 1), e("2026-12-10", 5, 5), e("2026-12-11", 5, 5), e("2026-12-12", 5, 5)],
      new Set(["2026-11-30", "2026-12-01", "2026-12-02"])
    );
    expect(insight?.afterDrinking.mornings).toBe(3);
  });

  it("counts after-effects, most frequent first", () => {
    expect(effectCounts([e("2026-12-01", 3, 3, ["tired", "spent"]), e("2026-12-02", 3, 3, ["tired"])])).toEqual([
      { effect: "tired", count: 2 },
      { effect: "spent", count: 1 }
    ]);
  });

  it("writes days as local dates", () => {
    expect(dayKey(new Date(2026, 0, 5, 23, 30))).toBe("2026-01-05");
  });
});
