import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { CravingEvent, DrinkRecord, UserProfile } from "@/lib/firestore";
import { computeShareFacts } from "@/lib/share-facts";

// Noon on 18 December, local time: the "now" the summary is worked out at.
const NOW = new Date(2026, 11, 18, 12, 0, 0);
const at = (daysAgo: number, hour = 9) => new Date(2026, 11, 18 - daysAgo, hour, 0, 0);
const drink = (daysAgo: number, quantity = 330): DrinkRecord => ({ id: `d${daysAgo}-${quantity}`, quantity, type: "beer", createdAt: at(daysAgo) });
const craving = (daysAgo: number): CravingEvent => ({ id: `c${daysAgo}`, intensity: 3, outcome: "passed", createdAt: at(daysAgo) });
const base = { audits: [], note: "", plans: [] };

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});
afterEach(() => vi.useRealTimers());

describe("the summary a person shares, for someone who started a few days ago", () => {
  it("counts only the days since the first thing logged, not every day of the month", () => {
    // First drink three days ago, nothing since: 4 days counted (three of them alcohol-free), not 18.
    const facts = computeShareFacts({ ...base, records: [drink(3)], profile: null, cravings: [] });
    expect(facts.daysThisMonth).toBe(4);
    expect(facts.freeDaysThisMonth).toBe(3);
  });

  it("starts the count on the day of a first craving, even before a first drink", () => {
    const facts = computeShareFacts({ ...base, records: [drink(1)], profile: null, cravings: [craving(5)] });
    expect(facts.daysThisMonth).toBe(6);
    expect(facts.freeDaysThisMonth).toBe(5);
  });

  it("is a single day for someone whose first drink is today", () => {
    const facts = computeShareFacts({ ...base, records: [drink(0)], profile: null, cravings: [] });
    expect(facts.daysThisMonth).toBe(1);
    expect(facts.freeDaysThisMonth).toBe(0);
  });

  it("says when someone is aiming to stop, so a supporter is not told the weekly goal is not set", () => {
    const quit: UserProfile = { goalWeeklyMl: 0, goalType: "quit" };
    const reduce: UserProfile = { goalWeeklyMl: 500, goalType: "reduce" };
    expect(computeShareFacts({ ...base, records: [drink(2)], profile: quit, cravings: [] }).goalQuit).toBe(true);
    expect(computeShareFacts({ ...base, records: [drink(2)], profile: reduce, cravings: [] }).goalQuit).toBe(false);
    expect(computeShareFacts({ ...base, records: [drink(2)], profile: null, cravings: [] }).goalQuit).toBe(false);
  });
});
