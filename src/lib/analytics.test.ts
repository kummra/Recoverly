import { en } from "@/lib/i18n/en";
import { addDays, startOfMonth, subMonths } from "date-fns";
import { describe, expect, it } from "vitest";

import {
  breathPhaseAt,
  buildCravingSummary,
  findUpcomingRisk,
  buildAnalytics,
  buildMilestones,
  buildProgress,
  buildSavings,
  buildTriggerInsights,
  dayKey,
  shouldShowReminder,
  suggestInsight,
  buildSlipMoment,
  TOLERANCE_NOTE_MIN_DAYS
} from "@/lib/analytics";
import type { DrinkRecord } from "@/lib/firestore";

function rec(quantity: number, createdAt: Date): DrinkRecord {
  return { id: Math.random().toString(36).slice(2), quantity, type: "beer", createdAt };
}

const now = new Date();
const thisMonth = addDays(startOfMonth(now), 1); // safely inside the current month
const lastMonth = addDays(startOfMonth(subMonths(now, 1)), 1);

describe("buildAnalytics", () => {
  it("returns zeros for no records (and 6 months of bar data)", () => {
    const a = buildAnalytics([]);
    expect(a.currentMonthTotal).toBe(0);
    expect(a.previousMonthTotal).toBe(0);
    expect(a.improvementPercent).toBeNull();
    expect(a.dailyLineData).toEqual([]);
    expect(a.monthlyBarData).toHaveLength(6);
  });

  it("sums the current month", () => {
    const a = buildAnalytics([rec(330, thisMonth), rec(170, thisMonth)]);
    expect(a.currentMonthTotal).toBe(500);
  });

  const midMonth = new Date(2026, 5, 10, 12); // 10 June: ten days counted
  const may = new Date(2026, 4, 1, 12); // May tracked from its first day: 31 days

  it("compares daily averages, not ten days against a whole month", () => {
    const a = buildAnalytics([rec(310, may), rec(50, new Date(2026, 5, 2, 12))], [], midMonth);
    expect(a.previousDailyAverage).toBe(10);
    expect(a.improvementPercent).toBe(50); // 5 a day against 10 a day
  });

  it("reports a negative improvement when intake rises", () => {
    expect(buildAnalytics([rec(31, may), rec(500, new Date(2026, 5, 2, 12))], [], midMonth).improvementPercent).toBeLessThan(0);
  });

  it("says nothing about change before there is a week to compare", () => {
    const a = buildAnalytics([rec(310, may)], [], new Date(2026, 5, 3, 12));
    expect(a.comparison).toBe("too-early");
    expect(a.improvementPercent).toBeNull();
  });

  it("counts only days since the first log, and keeps drink-free days on the chart", () => {
    const a = buildAnalytics([rec(300, new Date(2026, 5, 8, 12))], [], midMonth);
    expect(a.dailyAverage).toBe(100);
    expect(a.dailyLineData.map((d) => d.quantity)).toEqual([300, 0, 0]);
  });

  it("gives no six-month projection from a single log", () => {
    expect(buildAnalytics([rec(300, thisMonth)]).projectionSixMonths).toBeNull();
  });
});

describe("suggestInsight", () => {
  const base = {
    currentMonthTotal: 0,
    previousMonthTotal: 0,
    dailyAverage: 0,
    improvementPercent: 0,
    projectionSixMonths: 0,
    dailyLineData: [],
    monthlyBarData: [],
    previousDailyAverage: 10,
    daysThisMonth: 10,
    comparison: "ok" as const
  };

  it("encourages when there are no drinks logged", () => {
    expect(suggestInsight({ ...base, currentMonthTotal: 0 }).key).toBe("insight.none");
  });
  it("celebrates a downward trend", () => {
    expect(suggestInsight({ ...base, currentMonthTotal: 50, improvementPercent: 25 })).toEqual({
      key: "insight.down",
      params: { percent: 25 }
    });
  });
  it("gently flags an upward trend without shaming", () => {
    const { key } = suggestInsight({ ...base, currentMonthTotal: 200, improvementPercent: -10 });
    expect(key).toBe("insight.up");
    // The copy now lives in the dictionary, so assert on what the user actually reads.
    expect(en[key]).toMatch(/higher than last month/i);
    expect(en[key]).not.toMatch(/fail|bad|shame/i);
  });
  it("notes a stable pattern", () => {
    expect(suggestInsight({ ...base, currentMonthTotal: 100, improvementPercent: 0 }).key).toBe("insight.stable");
  });
});

describe("buildProgress (streaks)", () => {
  const fixedNow = new Date(2026, 5, 27, 12, 0, 0); // Jun 27 2026
  const day = (y: number, m: number, d: number) => new Date(y, m, d, 10, 0, 0);
  const drink = (createdAt: Date): DrinkRecord => ({
    id: Math.random().toString(36).slice(2),
    quantity: 100,
    type: "beer",
    createdAt
  });

  it("new user: no history, no streak, and no days claimed as alcohol-free", () => {
    const p = buildProgress([], fixedNow);
    expect(p.hasHistory).toBe(false);
    expect(p.currentStreakDays).toBe(0);
    expect(p.longestStreakDays).toBe(0);
    expect(p.totalCheckIns).toBe(0);
    expect(p.daysElapsedThisMonth).toBe(0);
    expect(p.alcoholFreeDaysThisMonth).toBe(0);
  });

  it("a drink logged today resets the current streak to 0", () => {
    const p = buildProgress([drink(day(2026, 5, 27))], fixedNow);
    expect(p.hasHistory).toBe(true);
    expect(p.currentStreakDays).toBe(0);
  });

  it("counts days since the last drink", () => {
    const p = buildProgress([drink(day(2026, 5, 24))], fixedNow);
    expect(p.currentStreakDays).toBe(3); // Jun 24 -> Jun 27
    expect(p.longestStreakDays).toBe(3);
  });

  it("longest streak is the best gap even when the current run is short", () => {
    // drinks Jun 1, Jun 10, Jun 26 ; gaps 8 and 15 ; current run only 1 day
    const p = buildProgress(
      [drink(day(2026, 5, 1)), drink(day(2026, 5, 10)), drink(day(2026, 5, 26))],
      fixedNow
    );
    expect(p.currentStreakDays).toBe(1);
    expect(p.longestStreakDays).toBe(15);
  });

  it("treats multiple logs in one day as a single drink day", () => {
    const p = buildProgress(
      [drink(day(2026, 5, 20)), drink(day(2026, 5, 20)), drink(day(2026, 5, 20))],
      fixedNow
    );
    expect(p.totalCheckIns).toBe(3);
    expect(p.currentStreakDays).toBe(7); // Jun 20 -> Jun 27
    expect(p.daysElapsedThisMonth).toBe(8); // counted from the first log (Jun 20), not from the 1st
    expect(p.alcoholFreeDaysThisMonth).toBe(7);
  });
});

describe("shouldShowReminder", () => {
  const at = (h: number, m: number) => new Date(2026, 5, 27, h, m, 0);

  it("stays silent when no reminder time is set", () => {
    expect(shouldShowReminder({ now: at(21, 0) })).toBe(false);
    expect(shouldShowReminder({ reminderTime: "", now: at(21, 0) })).toBe(false);
  });

  it("stays silent before the reminder time", () => {
    expect(shouldShowReminder({ reminderTime: "20:00", now: at(19, 59) })).toBe(false);
  });

  it("shows at and after the reminder time", () => {
    expect(shouldShowReminder({ reminderTime: "20:00", now: at(20, 0) })).toBe(true);
    expect(shouldShowReminder({ reminderTime: "20:00", now: at(23, 30) })).toBe(true);
  });

  it("stays silent once dismissed today, but returns the next day", () => {
    const now = at(21, 0);
    expect(shouldShowReminder({ reminderTime: "20:00", lastDismissedDayKey: dayKey(now), now })).toBe(false);
    expect(shouldShowReminder({ reminderTime: "20:00", lastDismissedDayKey: "2026-06-26", now })).toBe(true);
  });

  it("ignores a malformed reminder time", () => {
    expect(shouldShowReminder({ reminderTime: "25:00", now: at(23, 0) })).toBe(false);
    expect(shouldShowReminder({ reminderTime: "8pm", now: at(23, 0) })).toBe(false);
  });
});

describe("breathPhaseAt", () => {
  it("starts on the in-breath", () => {
    const p = breathPhaseAt(0);
    expect(p.label).toBe("Breathe in");
    expect(p.remaining).toBe(4);
  });

  it("moves through in -> hold -> out", () => {
    expect(breathPhaseAt(2).label).toBe("Breathe in");
    expect(breathPhaseAt(5).label).toBe("Hold");
    expect(breathPhaseAt(9).label).toBe("Breathe out");
  });

  it("repeats every cycle", () => {
    expect(breathPhaseAt(14).label).toBe(breathPhaseAt(0).label);
    expect(breathPhaseAt(15).remaining).toBe(breathPhaseAt(1).remaining);
  });

  it("counts down within a step and never hits zero", () => {
    for (let t = 0; t < 42; t++) {
      const p = breathPhaseAt(t);
      expect(p.remaining).toBeGreaterThan(0);
      expect(p.remaining).toBeLessThanOrEqual(6);
    }
  });

  it("keeps scale within the animation bounds, peaking on hold", () => {
    for (let t = 0; t < 42; t++) {
      const p = breathPhaseAt(t);
      expect(p.scale).toBeGreaterThanOrEqual(0.75);
      expect(p.scale).toBeLessThanOrEqual(1);
    }
    expect(breathPhaseAt(5).scale).toBe(1);
  });

  it("is defined for negative input rather than throwing", () => {
    expect(breathPhaseAt(-1).label).toBeDefined();
  });
});

describe("buildSavings", () => {
  const now = new Date(2026, 7, 15); // 15 Aug 2026
  const at = (monthOffset: number, day = 5) => new Date(2026, 7 - monthOffset, day, 20, 0, 0);
  const rec = (quantity: number, createdAt: Date, type = "whiskey"): DrinkRecord => ({
    id: Math.random().toString(36).slice(2), quantity, type, createdAt
  });

  it("reports no baseline for a brand-new user", () => {
    const s = buildSavings([], now);
    expect(s.hasBaseline).toBe(false);
    expect(s.rupeesSaved).toBe(0);
    expect(s.baselineMonth).toBeNull();
  });

  it("compares against the heaviest previous month", () => {
    const s = buildSavings([rec(1000, at(1)), rec(200, at(2)), rec(100, at(0))], now);
    expect(s.hasBaseline).toBe(true);
    expect(s.baselineMonth?.getMonth()).toBe(6); // July
    expect(s.rupeesSaved).toBeGreaterThan(0);
    expect(s.kcalAvoided).toBeGreaterThan(0);
  });

  it("never reports a negative saving when this month is heavier", () => {
    const s = buildSavings([rec(100, at(1)), rec(5000, at(0))], now);
    expect(s.rupeesSaved).toBe(0);
    expect(s.kcalAvoided).toBe(0);
  });
});

describe("buildMilestones", () => {
  it("marks reached milestones and finds the next", () => {
    const { milestones, next, daysToNext } = buildMilestones(9, 9);
    expect(milestones.find((m) => m.days === 7)?.reached).toBe(true);
    expect(milestones.find((m) => m.days === 14)?.reached).toBe(false);
    expect(next?.days).toBe(14);
    expect(daysToNext).toBe(5);
  });

  it("credits the personal best even after a reset", () => {
    const { milestones } = buildMilestones(0, 30);
    expect(milestones.find((m) => m.days === 30)?.reached).toBe(true);
  });

  it("returns no next milestone once all are reached", () => {
    expect(buildMilestones(400, 400).next).toBeNull();
  });
});

describe("buildTriggerInsights", () => {
  const mk = (createdAt: Date, mood?: string): DrinkRecord => ({
    id: Math.random().toString(36).slice(2), quantity: 100, type: "beer", createdAt, mood
  });

  it("stays silent without enough data — a pattern from 3 drinks is noise", () => {
    const few = [mk(new Date(2026, 7, 7, 20)), mk(new Date(2026, 7, 14, 20)), mk(new Date(2026, 7, 21, 20))];
    expect(buildTriggerInsights(few)).toEqual([]);
  });

  it("surfaces a strong day-of-week pattern", () => {
    // 8 Fridays (Aug 2026: 7th, 14th, 21st, 28th are Fridays)
    const fridays = [7, 14, 21, 28, 7, 14, 21, 28].map((d) => mk(new Date(2026, 7, d, 20)));
    const out = buildTriggerInsights(fridays);
    expect(out.some((i) => i.labelKey === "trigger.fridays")).toBe(true);
  });

  it("surfaces a time-of-day pattern", () => {
    const evenings = Array.from({ length: 10 }, (_, i) => mk(new Date(2026, 7, i + 1, 21)));
    const out = buildTriggerInsights(evenings);
    expect(out.some((i) => i.labelKey === "trigger.evenings")).toBe(true);
  });

  it("surfaces a repeated mood trigger", () => {
    const stressed = Array.from({ length: 10 }, (_, i) => mk(new Date(2026, 7, i + 1, 13), "stressed"));
    const out = buildTriggerInsights(stressed);
    expect(out.some((i) => i.labelKey === "trigger.mood" && i.mood === "stressed")).toBe(true);
  });

  it("reports shares between 0 and 1", () => {
    const evenings = Array.from({ length: 10 }, (_, i) => mk(new Date(2026, 7, i + 1, 21)));
    for (const i of buildTriggerInsights(evenings)) {
      expect(i.share).toBeGreaterThan(0);
      expect(i.share).toBeLessThanOrEqual(1);
    }
  });
});

describe("findUpcomingRisk", () => {
  const friday = { labelKey: "trigger.fridays", count: 9, share: 0.4 };
  const evenings = { labelKey: "trigger.evenings", count: 12, share: 0.5 };

  it("flags a day pattern on that day", () => {
    const onAFriday = new Date(2026, 7, 14, 9, 0); // Fri 14 Aug 2026, morning
    expect(findUpcomingRisk([friday], onAFriday)?.kind).toBe("day");
  });

  it("stays quiet on other days", () => {
    const onATuesday = new Date(2026, 7, 11, 9, 0);
    expect(findUpcomingRisk([friday], onATuesday)).toBeNull();
  });

  it("only raises a time pattern while you are inside that window", () => {
    const breakfast = new Date(2026, 7, 11, 8, 0);
    const evening = new Date(2026, 7, 11, 20, 0);
    expect(findUpcomingRisk([evenings], breakfast)).toBeNull();
    expect(findUpcomingRisk([evenings], evening)?.labelKey).toBe("trigger.evenings");
  });

  it("never guesses from a mood pattern", () => {
    // We cannot know today's mood, and acting as if we did would be intrusive.
    const mood = { labelKey: "trigger.mood", mood: "stressed", count: 5, share: 0.6 };
    expect(findUpcomingRisk([mood], new Date(2026, 7, 11, 20, 0))).toBeNull();
  });

  it("returns nothing when no pattern was significant enough to surface", () => {
    expect(findUpcomingRisk([], new Date())).toBeNull();
  });
});

describe("buildCravingSummary", () => {
  it("handles someone who has never logged a craving", () => {
    const s = buildCravingSummary([]);
    expect(s).toEqual({ total: 0, passed: 0, passRate: null, medianSeconds: null, averageIntensity: null });
  });

  it("counts how many were ridden out", () => {
    const s = buildCravingSummary([
      { intensity: 4, outcome: "passed", secondsElapsed: 120 },
      { intensity: 2, outcome: "passed", secondsElapsed: 60 },
      { intensity: 5, outcome: "drank" }
    ]);
    expect(s.total).toBe(3);
    expect(s.passed).toBe(2);
    expect(s.passRate).toBeCloseTo(2 / 3);
  });

  it("uses the median so one long night does not distort the figure", () => {
    // A mean would report 1205s here; the median keeps it honest at 120s.
    const s = buildCravingSummary([
      { intensity: 3, outcome: "passed", secondsElapsed: 60 },
      { intensity: 3, outcome: "passed", secondsElapsed: 120 },
      { intensity: 3, outcome: "passed", secondsElapsed: 3600 }
    ]);
    expect(s.medianSeconds).toBe(120);
  });

  it("times only episodes that actually passed", () => {
    // A craving that ended in a drink says nothing about how long riding one out takes.
    const s = buildCravingSummary([
      { intensity: 3, outcome: "passed", secondsElapsed: 90 },
      { intensity: 3, outcome: "passed", secondsElapsed: 90 },
      { intensity: 3, outcome: "passed", secondsElapsed: 90 },
      { intensity: 5, outcome: "drank", secondsElapsed: 5 }
    ]);
    expect(s.medianSeconds).toBe(90);
  });
});

describe("buildSlipMoment", () => {
  const now = new Date(2026, 9, 17, 14); // a Saturday afternoon
  const drank = (...daysAgo: number[]): DrinkRecord[] =>
    daysAgo.map((d) => ({ id: String(d), quantity: 330, type: "beer", createdAt: addDays(now, -d) }));

  it("speaks only to someone who said they are aiming to stop", () => {
    // A drink inside a cut-down plan is not a slip, and no stated goal means
    // no judgement either way.
    expect(buildSlipMoment(drank(10), "reduce", now)).toBeNull();
    expect(buildSlipMoment(drank(10), undefined, now)).toBeNull();
    expect(buildSlipMoment(drank(10), "quit", now)).not.toBeNull();
  });

  it("counts only WHOLE drink-free days, so it never claims a day that was not one", () => {
    // Last drink 10 days ago: the days in between are 9 whole days.
    expect(buildSlipMoment(drank(10), "quit", now)?.runDays).toBe(9);
    // Last drink 2 days ago: exactly one whole day (yesterday).
    expect(buildSlipMoment(drank(2), "quit", now)?.runDays).toBe(1);
  });

  it("stays silent when there was no whole day to speak about", () => {
    expect(buildSlipMoment(drank(0), "quit", now)).toBeNull(); // already drank today
    expect(buildSlipMoment(drank(1), "quit", now)).toBeNull(); // drank yesterday
    // ...so a daily drinker is not shown it every day.
    expect(buildSlipMoment(drank(1, 2, 3, 4, 5), "quit", now)).toBeNull();
    expect(buildSlipMoment([], "quit", now)).toBeNull(); // nothing logged yet
  });

  it("is not fooled by several drinks on the same day", () => {
    expect(buildSlipMoment(drank(5, 5, 5, 40), "quit", now)?.runDays).toBe(4);
  });

  it("counts the personal best the same way, and never below the run just ended", () => {
    // Drinks 40, 30 and 5 days ago: the gaps are 9 whole days and 24; the run just ended is 4.
    expect(buildSlipMoment(drank(40, 30, 5), "quit", now)).toMatchObject({ runDays: 4, longestDays: 24 });
    // A first-ever long run is its own best.
    expect(buildSlipMoment(drank(20), "quit", now)).toMatchObject({ runDays: 19, longestDays: 19 });
  });

  it("adds the tolerance note only after a run long enough to matter", () => {
    const wholeDays = (n: number) => buildSlipMoment(drank(n + 1), "quit", now);
    expect(wholeDays(TOLERANCE_NOTE_MIN_DAYS - 1)?.showTolerance).toBe(false);
    expect(wholeDays(TOLERANCE_NOTE_MIN_DAYS)?.showTolerance).toBe(true);
  });

  it("uses the date it is given, so a page left open past midnight is not stale", () => {
    const records = drank(3);
    expect(buildSlipMoment(records, "quit", now)?.runDays).toBe(2);
    expect(buildSlipMoment(records, "quit", addDays(now, 1))?.runDays).toBe(3);
  });
});

describe("a month with nothing before it, and a projection from too little", () => {
  const ago = (days: number) => ({ id: String(days), quantity: 200, type: "beer" as const, createdAt: new Date(Date.now() - days * 86400000) });

  it("does not call a rise from zero stable", () => {
    const summary = buildAnalytics([ago(0)]);
    expect(summary.improvementPercent).toBeNull();
    expect(suggestInsight(summary).key).toBe("insight.noBaseline");
  });

  it("projects only with two weeks of history and three logs", () => {
    expect(buildAnalytics([ago(0)]).projectionSixMonths).toBeNull();
    expect(buildAnalytics([ago(0), ago(1), ago(2)]).projectionSixMonths).toBeNull();
    expect(buildAnalytics([ago(0), ago(7), ago(19)]).projectionSixMonths).toBe(5400);
  });
});
