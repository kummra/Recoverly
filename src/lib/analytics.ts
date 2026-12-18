import {
  differenceInCalendarDays,
  endOfMonth,
  format,
  parseISO,
  startOfDay,
  startOfMonth,
  subMonths
} from "date-fns";

import type { DrinkRecord } from "@/lib/firestore";
import { type QuietHours, isQuiet, outsideQuiet } from "@/lib/quiet-hours";

export type AnalyticsSummary = {
  currentMonthTotal: number;
  previousMonthTotal: number;
  /** This month so far, per counted day. */
  dailyAverage: number;
  /** Last month, per counted day. */
  previousDailyAverage: number;
  /** Days of this month that count: from the first thing logged, to today. */
  daysThisMonth: number;
  /** Whether the two months can honestly be compared yet. */
  comparison: "ok" | "no-baseline" | "too-early";
  /** Change in the daily average against last month; null unless `comparison` is "ok". */
  improvementPercent: number | null;
  /** null until there is enough history for a projection to mean anything. */
  projectionSixMonths: number | null;
  /** Every counted day of this month, drink-free ones included. */
  dailyLineData: Array<{ date: Date; quantity: number }>;
  monthlyBarData: Array<{ date: Date; total: number }>;
};

function sumQuantities(records: DrinkRecord[]) {
  return records.reduce((total, record) => total + record.quantity, 0);
}

/**
 * The first day we know anything about: the earliest drink or craving logged. Days
 * before it are never counted as alcohol-free and never dilute an average (the
 * weekly look-back and the shared progress figures use the same rule).
 */
export function trackingStart(records: ReadonlyArray<{ createdAt: Date }>, otherDates: readonly Date[] = []): Date | null {
  const times = [...records.map((item) => item.createdAt.getTime()), ...otherDates.map((date) => date.getTime())];
  return times.length ? startOfDay(new Date(Math.min(...times))) : null;
}

/** How many days from `monthStart` to `lastDay` fall on or after the tracking start. */
function countedDays(monthStart: Date, lastDay: Date, start: Date | null): number {
  if (!start) return 0;
  const first = start > monthStart ? start : monthStart;
  return first > lastDay ? 0 : differenceInCalendarDays(lastDay, first) + 1;
}

/** Two months are compared only once each has this many counted days. */
export const MIN_DAYS_TO_COMPARE = 7;

export function buildAnalytics(records: DrinkRecord[], cravingDates: readonly Date[] = [], now: Date = new Date()): AnalyticsSummary {
  const currentStart = startOfMonth(now);
  const currentEnd = endOfMonth(now);
  const previousStart = startOfMonth(subMonths(now, 1));
  const previousEnd = endOfMonth(subMonths(now, 1));

  const currentMonthRecords = records.filter((item) => item.createdAt >= currentStart && item.createdAt <= currentEnd);
  const previousMonthRecords = records.filter((item) => item.createdAt >= previousStart && item.createdAt <= previousEnd);

  const currentMonthTotal = sumQuantities(currentMonthRecords);
  const previousMonthTotal = sumQuantities(previousMonthRecords);

  const start = trackingStart(records, cravingDates);
  const daysThisMonth = countedDays(currentStart, now, start);
  const dailyAverage = daysThisMonth ? currentMonthTotal / daysThisMonth : 0;
  const previousDays = countedDays(previousStart, previousEnd, start);
  const previousDailyAverage = previousDays ? previousMonthTotal / previousDays : 0;
  // From the last 30 days, not the month so far (one drink on the 1st would be
  // multiplied by 180), and only with two weeks of history and three logs.
  const historyDays = records.length
    ? differenceInCalendarDays(now, new Date(Math.min(...records.map((item) => item.createdAt.getTime())))) + 1
    : 0;
  const recent = records.filter((item) => differenceInCalendarDays(now, item.createdAt) < 30);
  const projectionSixMonths =
    historyDays >= 14 && recent.length >= 3 ? Math.round((sumQuantities(recent) / Math.min(historyDays, 30)) * 30 * 6) : null;

  // Per day, not totals: a few days of this month against the whole of last month
  // would say "down 90%" on the 3rd of every month.
  const comparison: AnalyticsSummary["comparison"] =
    previousMonthTotal === 0 ? "no-baseline" : daysThisMonth < MIN_DAYS_TO_COMPARE || previousDays < MIN_DAYS_TO_COMPARE ? "too-early" : "ok";
  const improvementPercent =
    comparison === "ok" ? Number((((previousDailyAverage - dailyAverage) / previousDailyAverage) * 100).toFixed(1)) : null;

  const dayMap = new Map<string, number>();
  for (const record of currentMonthRecords) {
    const key = format(record.createdAt, "yyyy-MM-dd");
    dayMap.set(key, (dayMap.get(key) ?? 0) + record.quantity);
  }
  const dailyLineData = Array.from({ length: daysThisMonth }).map((_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (daysThisMonth - 1 - index));
    return { date, quantity: dayMap.get(format(date, "yyyy-MM-dd")) ?? 0 };
  });

  const monthlyBarData = Array.from({ length: 6 }).map((_, index) => {
    const monthDate = subMonths(now, 5 - index);
    const start = startOfMonth(monthDate);
    const end = endOfMonth(monthDate);
    const total = sumQuantities(records.filter((record) => record.createdAt >= start && record.createdAt <= end));
    return { date: start, total };
  });

  return {
    currentMonthTotal,
    previousMonthTotal,
    dailyAverage: Number(dailyAverage.toFixed(1)),
    previousDailyAverage,
    daysThisMonth,
    comparison,
    improvementPercent,
    projectionSixMonths,
    dailyLineData,
    monthlyBarData
  };
}

// ─── Progress & streaks (behavioural design: identity + small wins) ─────────

/** The calendar days on which at least one drink was logged, oldest first. */
function drinkDaysOf(records: DrinkRecord[]): Date[] {
  const dayKeys = new Set<string>();
  for (const r of records) dayKeys.add(format(r.createdAt, "yyyy-MM-dd"));
  return Array.from(dayKeys)
    .map((k) => parseISO(k))
    .sort((a, b) => a.getTime() - b.getTime());
}
export type ProgressSummary = {
  /** Days since the last logged drink (0 if a drink was logged today). */
  currentStreakDays: number;
  /** Best alcohol-free run, ever — a personal best that can only go up. */
  longestStreakDays: number;
  /** Alcohol-free days among this month's counted days. */
  alcoholFreeDaysThisMonth: number;
  /** Days counted this month, from the first thing logged (the denominator for "X of Y"). */
  daysElapsedThisMonth: number;
  /** Total logs — reframed as "mindful check-ins", never failures. */
  totalCheckIns: number;
  /** False for a brand-new user with no logs yet (UI shows a gentle start state). */
  hasHistory: boolean;
};

/**
 * Encouraging progress metrics. Streaks are measured in *calendar days* and a
 * "drink day" is any day with at least one logged drink. Pure + deterministic;
 * pass `now` in tests.
 */
export function buildProgress(records: DrinkRecord[], now: Date = new Date(), cravingDates: readonly Date[] = []): ProgressSummary {
  const totalCheckIns = records.length;
  const startMonth = startOfMonth(now);
  const daysElapsedThisMonth = countedDays(startMonth, now, trackingStart(records, cravingDates));

  if (records.length === 0) {
    return {
      currentStreakDays: 0,
      longestStreakDays: 0,
      alcoholFreeDaysThisMonth: daysElapsedThisMonth,
      daysElapsedThisMonth,
      totalCheckIns: 0,
      hasHistory: false
    };
  }

  const drinkDays = drinkDaysOf(records);

  const lastDrinkDay = drinkDays[drinkDays.length - 1];
  const currentStreakDays = Math.max(differenceInCalendarDays(now, lastDrinkDay), 0);

  // Longest gap of alcohol-free days between consecutive drink days…
  let maxGap = 0;
  for (let i = 1; i < drinkDays.length; i++) {
    const gap = differenceInCalendarDays(drinkDays[i], drinkDays[i - 1]) - 1;
    if (gap > maxGap) maxGap = gap;
  }
  // …and the current ongoing streak counts as a run too.
  const longestStreakDays = Math.max(maxGap, currentStreakDays);

  const drinkDaysThisMonth = drinkDays.filter((d) => d >= startMonth && d <= now).length;
  const alcoholFreeDaysThisMonth = Math.max(daysElapsedThisMonth - drinkDaysThisMonth, 0);

  return {
    currentStreakDays,
    longestStreakDays,
    alcoholFreeDaysThisMonth,
    daysElapsedThisMonth,
    totalCheckIns,
    hasHistory: true
  };
}

// ─── Money & health saved ───────────────────────────────────────────────────
// Rough but honest: per-ml cost and calories by drink type, Indian retail
// ballpark in INR. These are estimates for motivation, not accounting — the UI
// says so. Calories use standard ABV-to-kcal figures (7 kcal per gram ethanol).
const DRINK_FACTS: Record<string, { rupeesPerMl: number; kcalPerMl: number }> = {
  beer: { rupeesPerMl: 0.45, kcalPerMl: 0.43 },
  wine: { rupeesPerMl: 1.2, kcalPerMl: 0.83 },
  whiskey: { rupeesPerMl: 3.0, kcalPerMl: 2.5 },
  vodka: { rupeesPerMl: 2.6, kcalPerMl: 2.3 },
  other: { rupeesPerMl: 1.0, kcalPerMl: 1.0 }
};

export type SavingsSummary = {
  /** Rupees not spent so far this month, against the daily average of the busiest earlier month. */
  rupeesSaved: number;
  kcalAvoided: number;
  /** The month we're comparing against (its first day). */
  baselineMonth: Date | null;
  /** False when there's no earlier month to compare with yet. */
  hasBaseline: boolean;
};

function costOf(records: DrinkRecord[]) {
  return records.reduce(
    (acc, r) => {
      const f = DRINK_FACTS[r.type] ?? DRINK_FACTS.other;
      acc.rupees += r.quantity * f.rupeesPerMl;
      acc.kcal += r.quantity * f.kcalPerMl;
      return acc;
    },
    { rupees: 0, kcal: 0 }
  );
}

/**
 * Compare this month against the user's heaviest previous month, day for day: so
 * many days at that month's daily average, less what was logged. Framing it
 * against their own worst month (not an arbitrary target) keeps it personal, and
 * it can only ever show a gain, never a scolding deficit. Nothing is shown until
 * this month has a week to compare.
 */
export function buildSavings(records: DrinkRecord[], now: Date = new Date(), cravingDates: readonly Date[] = []): SavingsSummary {
  const currentStart = startOfMonth(now);
  const current = costOf(records.filter((r) => r.createdAt >= currentStart));
  const started = trackingStart(records, cravingDates);
  const days = countedDays(currentStart, now, started);

  let best: { month: Date; rupees: number; kcal: number } | null = null;
  for (let i = 1; i <= 6 && days >= MIN_DAYS_TO_COMPARE; i++) {
    const start = startOfMonth(subMonths(now, i));
    const end = endOfMonth(start);
    const monthDays = countedDays(start, end, started);
    if (monthDays < MIN_DAYS_TO_COMPARE) continue;
    const c = costOf(records.filter((r) => r.createdAt >= start && r.createdAt <= end));
    const perDay = { month: start, rupees: c.rupees / monthDays, kcal: c.kcal / monthDays };
    if (perDay.rupees > 0 && (!best || perDay.rupees > best.rupees)) best = perDay;
  }

  if (!best) {
    return { rupeesSaved: 0, kcalAvoided: 0, baselineMonth: null, hasBaseline: false };
  }

  return {
    rupeesSaved: Math.max(0, Math.round(best.rupees * days - current.rupees)),
    kcalAvoided: Math.max(0, Math.round(best.kcal * days - current.kcal)),
    baselineMonth: best.month,
    hasBaseline: true
  };
}

// ─── Milestones ─────────────────────────────────────────────────────────────
export const MILESTONE_DAYS = [1, 3, 7, 14, 30, 60, 90, 180, 365] as const;

export type Milestone = {
  days: number;
  labelKey: string;
  reached: boolean;
};

/** Identity-framed, never a scoreboard: each one names who they're becoming.
 *  Values are i18n keys — the UI translates them at render time. */
const MILESTONE_LABEL_KEYS: Record<number, string> = {
  1: "milestone.day1",
  3: "milestone.day3",
  7: "milestone.week1",
  14: "milestone.week2",
  30: "milestone.month1",
  60: "milestone.month2",
  90: "milestone.month3",
  180: "milestone.month6",
  365: "milestone.year1"
};

export function buildMilestones(currentStreakDays: number, longestStreakDays: number): {
  milestones: Milestone[];
  /** The next one within reach, or null once they're all reached. */
  next: Milestone | null;
  daysToNext: number | null;
} {
  const best = Math.max(currentStreakDays, longestStreakDays);
  const milestones = MILESTONE_DAYS.map((days) => ({
    days,
    labelKey: MILESTONE_LABEL_KEYS[days] ?? "milestone.generic",
    reached: best >= days
  }));
  const next = milestones.find((m) => !m.reached) ?? null;
  return { milestones, next, daysToNext: next ? next.days - currentStreakDays : null };
}

// ─── Trigger patterns ───────────────────────────────────────────────────────
export type TriggerInsight = {
  /** i18n key for the pattern, e.g. "trigger.fridays". */
  labelKey: string;
  /** Present only for mood patterns: the user's own wording, untranslated. */
  mood?: string;
  count: number;
  /** Share of all logged drinks, 0–1. */
  share: number;
};

const DAY_KEYS = [
  "trigger.sundays",
  "trigger.mondays",
  "trigger.tuesdays",
  "trigger.wednesdays",
  "trigger.thursdays",
  "trigger.fridays",
  "trigger.saturdays"
];

function partOfDayKey(h: number): string {
  if (h < 6) return "trigger.lateNights";
  if (h < 12) return "trigger.mornings";
  if (h < 18) return "trigger.afternoons";
  return "trigger.evenings";
}

/**
 * Surface the strongest day-of-week, time-of-day and mood patterns. Only
 * returns a pattern if it's meaningfully above chance and backed by enough
 * records — a "pattern" from three drinks would be noise dressed as insight.
 */
export function buildTriggerInsights(records: DrinkRecord[], minRecords = 8): TriggerInsight[] {
  if (records.length < minRecords) return [];

  const tally = (keys: string[]) => {
    const m = new Map<string, number>();
    for (const k of keys) m.set(k, (m.get(k) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1])[0] ?? null;
  };

  const out: TriggerInsight[] = [];
  const total = records.length;

  const day = tally(records.map((r) => DAY_KEYS[r.createdAt.getDay()]));
  // 1/7 is chance for a weekday; require a clear lean past it.
  if (day && day[1] / total >= 0.25) out.push({ labelKey: day[0], count: day[1], share: day[1] / total });

  const time = tally(records.map((r) => partOfDayKey(r.createdAt.getHours())));
  if (time && time[1] / total >= 0.4) out.push({ labelKey: time[0], count: time[1], share: time[1] / total });

  const moods = records.map((r) => r.mood?.trim().toLowerCase()).filter((m): m is string => Boolean(m));
  if (moods.length >= Math.max(4, minRecords / 2)) {
    const mood = tally(moods);
    // The mood itself is the user's own words — pass it through as a parameter
    // rather than trying to translate it.
    if (mood && mood[1] >= 3)
      out.push({ labelKey: "trigger.mood", mood: mood[0], count: mood[1], share: mood[1] / total });
  }

  return out;
}

// ─── Urge-surfing breath pacer ──────────────────────────────────────────────
// 4-4-6 (in-hold-out). The longer exhale is the point: it's what actually
// engages the parasympathetic response that settles the body down.
export const BREATH_STEPS = [
  { label: "Breathe in", seconds: 4 },
  { label: "Hold", seconds: 4 },
  { label: "Breathe out", seconds: 6 }
] as const;

export const BREATH_CYCLE_SECONDS = BREATH_STEPS.reduce((t, s) => t + s.seconds, 0);

export type BreathPhase = {
  label: (typeof BREATH_STEPS)[number]["label"];
  /** Whole seconds left in this step, counting down to 1. */
  remaining: number;
  /** 0.75–1 — drives the circle's scale so it visibly follows the breath. */
  scale: number;
};

/**
 * Derive the current breath step purely from elapsed seconds, so the pacer has
 * no timer state of its own to drift or get out of sync.
 */
export function breathPhaseAt(elapsedSeconds: number): BreathPhase {
  const pos = ((elapsedSeconds % BREATH_CYCLE_SECONDS) + BREATH_CYCLE_SECONDS) % BREATH_CYCLE_SECONDS;
  let start = 0;
  for (const step of BREATH_STEPS) {
    if (pos < start + step.seconds) {
      const into = pos - start;
      const scale =
        step.label === "Breathe in"
          ? 0.75 + 0.25 * ((into + 1) / step.seconds)
          : step.label === "Hold"
            ? 1
            : 1 - 0.25 * ((into + 1) / step.seconds);
      return { label: step.label, remaining: step.seconds - into, scale };
    }
    start += step.seconds;
  }
  // Unreachable: pos is always < cycle length.
  return { label: BREATH_STEPS[0].label, remaining: BREATH_STEPS[0].seconds, scale: 0.75 };
}

// ─── Daily check-in reminder ────────────────────────────────────────────────

/** Local-day key (YYYY-MM-DD) used to show the nudge at most once per day. */
export function dayKey(date: Date = new Date()): string {
  return format(date, "yyyy-MM-dd");
}

/**
 * Should the gentle daily check-in nudge be shown right now?
 *
 * True only when the user set a reminder time, that time has passed today, and
 * they haven't already dismissed it today. Deliberately quiet: this is an
 * in-app nudge, never a nag, and it never mentions failure.
 *
 * NOTE: real background/push notifications need a PWA service worker or a
 * native app — this only fires while the app is open.
 */
export function shouldShowReminder(opts: {
  reminderTime?: string; // "HH:MM"
  lastDismissedDayKey?: string | null;
  now?: Date;
  /** The person's quiet hours (device only): no nudge during them, and a reminder inside them waits for them to end. */
  quiet?: QuietHours | null;
}): boolean {
  const { reminderTime, lastDismissedDayKey } = opts;
  const now = opts.now ?? new Date();
  if (!reminderTime) return false;

  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(reminderTime);
  if (!match) return false;

  if (lastDismissedDayKey === dayKey(now)) return false;
  if (isQuiet(opts.quiet, now)) return false;

  const minutesNow = now.getHours() * 60 + now.getMinutes();
  const target = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(outsideQuiet(reminderTime, opts.quiet)) ?? match;
  const minutesTarget = Number(target[1]) * 60 + Number(target[2]);
  return minutesNow >= minutesTarget;
}

/** Returns an i18n key plus any interpolation values, so the wording follows
 *  the reader's language rather than being baked in here. */
export function suggestInsight(summary: AnalyticsSummary): {
  key: string;
  params?: Record<string, string | number>;
} {
  if (summary.currentMonthTotal === 0) return { key: "insight.none" };
  if (summary.comparison === "no-baseline") return { key: "insight.noBaseline", params: { ml: summary.currentMonthTotal } };
  if (summary.improvementPercent === null) return { key: "insight.tooEarly" };
  if (summary.improvementPercent > 0)
    return { key: "insight.down", params: { percent: summary.improvementPercent } };
  if (summary.improvementPercent < 0) return { key: "insight.up" };
  return { key: "insight.stable" };
}

// ─── Looking forward, not just back ─────────────────────────────────────────

export type UpcomingRisk = {
  /** The matched pattern, e.g. "trigger.fridays" or "trigger.evenings". */
  labelKey: string;
  /** Share of their logged drinks that fall in this window, 0–1. */
  share: number;
  /** "day" fires from the moment the day starts; "time" only inside the window. */
  kind: "day" | "time";
};

const PART_OF_DAY_RANGES: Record<string, [number, number]> = {
  "trigger.lateNights": [0, 6],
  "trigger.mornings": [6, 12],
  "trigger.afternoons": [12, 18],
  "trigger.evenings": [18, 24]
};

/**
 * Turn the retrospective trigger patterns into something the app can act on
 * *before* a hard window rather than reporting it afterwards.
 *
 * Deliberately conservative:
 * - Only fires on patterns `buildTriggerInsights` already judged significant,
 *   so it inherits the "enough records, clearly above chance" bar.
 * - Mood patterns are excluded — we can't know today's mood, and guessing it
 *   would be both wrong and intrusive.
 * - A time window matches only while you're actually in it, so an evening
 *   pattern doesn't nag at breakfast.
 *
 * This is a prompt to prepare, never a prediction that someone *will* drink.
 */
export function findUpcomingRisk(
  triggers: TriggerInsight[],
  now: Date = new Date()
): UpcomingRisk | null {
  const dayMatch = triggers.find(
    (t) => t.labelKey === DAY_KEYS[now.getDay()] && !t.mood
  );
  if (dayMatch) return { labelKey: dayMatch.labelKey, share: dayMatch.share, kind: "day" };

  const hour = now.getHours();
  const timeMatch = triggers.find((t) => {
    const range = PART_OF_DAY_RANGES[t.labelKey];
    return range && hour >= range[0] && hour < range[1];
  });
  if (timeMatch) return { labelKey: timeMatch.labelKey, share: timeMatch.share, kind: "time" };

  return null;
}

// ─── Cravings ridden out ────────────────────────────────────────────────────

export type CravingSummary = {
  total: number;
  /** Episodes that ended without a drink. */
  passed: number;
  /** 0–1, or null when there is nothing to divide by. */
  passRate: number | null;
  /** Median seconds to ride one out — median, not mean, so one long night
   *  doesn't distort the number someone leans on during a craving. */
  medianSeconds: number | null;
  averageIntensity: number | null;
};

export function buildCravingSummary(
  events: Array<{ intensity: number; outcome: string; secondsElapsed?: number }>
): CravingSummary {
  const total = events.length;
  if (total === 0) {
    return { total: 0, passed: 0, passRate: null, medianSeconds: null, averageIntensity: null };
  }

  const passed = events.filter((e) => e.outcome === "passed").length;

  // Only episodes that actually passed tell us how long riding one out takes, and
  // "typically" needs a few of them: one nine-second tap is not a pattern.
  const durations = events
    .filter((e) => e.outcome === "passed" && typeof e.secondsElapsed === "number")
    .map((e) => e.secondsElapsed as number)
    .sort((a, b) => a - b);
  const medianSeconds = durations.length >= 3
    ? durations.length % 2
      ? durations[(durations.length - 1) / 2]
      : Math.round((durations[durations.length / 2 - 1] + durations[durations.length / 2]) / 2)
    : null;

  const averageIntensity =
    Math.round((events.reduce((sum, e) => sum + e.intensity, 0) / total) * 10) / 10;

  return { total, passed, passRate: passed / total, medianSeconds, averageIntensity };
}

// ─── The moment after a slip ────────────────────────────────────────────────

export type SlipMoment = {
  /** Drink-free days immediately before this drink — progress that survives it. */
  runDays: number;
  /** Their best run ever (includes the one just ended). */
  longestDays: number;
  /** Whether to add the lowered-tolerance note. */
  showTolerance: boolean;
};

/** A run of at least this many days is long enough for the tolerance note to
 *  be worth saying. This is a product choice to avoid crying wolf after a
 *  single quiet day, not a medical threshold: the sentence itself stays
 *  hedged ("may affect you more strongly") and no source gives a number. */
export const TOLERANCE_NOTE_MIN_DAYS = 7;

/**
 * Decide whether logging a drink should open the "after a slip" moment, and
 * with what.
 *
 * Only for someone who said they are aiming to stop. A person working to cut
 * down has a drink inside their plan, and calling it a slip would be both
 * wrong and patronising; someone with no stated goal gets no judgement either
 * way.
 *
 * It speaks about WHOLE drink-free days only: the days strictly between the
 * last drink and today. `buildProgress` counts calendar days since the last
 * drink, which includes today, so its number is one higher, and for someone who
 * drank yesterday it reads "1 day alcohol-free" when there was no such day. A
 * dialog that said so, every day, to a daily drinker would be both false and
 * noise. With no whole day behind them there is nothing to protect, and no
 * dialog.
 *
 * `records` must be the records as they were BEFORE the new drink was saved,
 * and `now` the moment of logging.
 */
export function buildSlipMoment(
  records: DrinkRecord[],
  goalType: "reduce" | "quit" | undefined,
  now: Date = new Date()
): SlipMoment | null {
  if (goalType !== "quit" || records.length === 0) return null;

  const drinkDays = drinkDaysOf(records);
  const runDays = differenceInCalendarDays(now, drinkDays[drinkDays.length - 1]) - 1;
  if (runDays < 1) return null;

  // Their best run counted the same way: whole days between two drink days,
  // and the run that has just ended.
  let longestDays = runDays;
  for (let i = 1; i < drinkDays.length; i++) {
    longestDays = Math.max(longestDays, differenceInCalendarDays(drinkDays[i], drinkDays[i - 1]) - 1);
  }

  return { runDays, longestDays, showTolerance: runDays >= TOLERANCE_NOTE_MIN_DAYS };
}
