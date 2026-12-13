import { describe, expect, it } from "vitest";

import { milestoneFor, newSinceLastVisit } from "@/lib/circle";
import type { ShareSnapshot } from "@/lib/share";

const base: ShareSnapshot = { v: 1, createdAt: "2026-12-13T10:00:00.000Z", label: "Asha" };
const withStreak = (days: number, overrides: Partial<NonNullable<ShareSnapshot["progress"]>> = {}): ShareSnapshot => ({
  ...base,
  progress: { since: "2026-06-01", checkIns: 20, monthMl: 0, previousMonthMl: 0, dailyAverageMl: 0, currentStreakDays: days, longestStreakDays: days, freeDaysThisMonth: 0, daysThisMonth: 13, weeklyGoalMl: null, ...overrides }
});

describe("milestoneFor", () => {
  it("names the biggest milestone the current run has reached", () => {
    expect(milestoneFor(withStreak(6))).toBeNull();
    expect(milestoneFor(withStreak(7))).toBe(7);
    expect(milestoneFor(withStreak(29))).toBe(14);
    expect(milestoneFor(withStreak(30))).toBe(30);
    expect(milestoneFor(withStreak(200))).toBe(180);
    expect(milestoneFor(withStreak(500))).toBe(365);
  });

  it("says nothing without shared progress or anything logged", () => {
    expect(milestoneFor(base)).toBeNull();
    expect(milestoneFor(withStreak(40, { since: null }))).toBeNull();
    expect(milestoneFor(withStreak(40, { checkIns: 0 }))).toBeNull();
  });
});

describe("newSinceLastVisit", () => {
  const people = [
    { id: "a", updatedAt: 100 },
    { id: "b", updatedAt: 200 },
    { id: "c", updatedAt: 300 }
  ];

  it("marks nobody on a first visit", () => {
    expect(newSinceLastVisit(people, null).size).toBe(0);
  });

  it("marks updated copies and people not seen before", () => {
    expect([...newSinceLastVisit(people, { a: 100, b: 150 })].sort()).toEqual(["b", "c"]);
  });

  it("marks nobody when nothing changed", () => {
    expect(newSinceLastVisit(people, { a: 100, b: 200, c: 300 }).size).toBe(0);
  });
});
