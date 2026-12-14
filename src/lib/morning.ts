/**
 * The morning check-in: one quick note each morning on how the person slept, how they feel and any after-effects of
 * the day before. Over a few weeks it shows them, from their own notes and logs, how mornings after a drinking day
 * compare with mornings after a day without one. Kept in this browser only, for 30 days.
 */
export const MORNING_DAYS_KEPT = 30;
/** Each side of the comparison needs at least this many mornings before it is shown. */
export const MORNING_MIN_EACH = 3;

export const MORNING_EFFECTS = ["headache", "tired", "late", "argument", "spent", "regret"] as const;
export type MorningEffect = (typeof MORNING_EFFECTS)[number];

export const EFFECT_KEYS: Record<MorningEffect, string> = {
  headache: "morning.effectHeadache",
  tired: "morning.effectTired",
  late: "morning.effectLate",
  argument: "morning.effectArgument",
  spent: "morning.effectSpent",
  regret: "morning.effectRegret"
};

export type Score = 1 | 2 | 3 | 4 | 5;
export const SCORES: readonly Score[] = [1, 2, 3, 4, 5];
export const SLEEP_KEYS: Record<Score, string> = {
  1: "morning.sleep1",
  2: "morning.sleep2",
  3: "morning.sleep3",
  4: "morning.sleep4",
  5: "morning.sleep5"
};
export const FEEL_KEYS: Record<Score, string> = {
  1: "morning.feel1",
  2: "morning.feel2",
  3: "morning.feel3",
  4: "morning.feel4",
  5: "morning.feel5"
};

export type MorningEntry = { day: string; sleep: Score; feel: Score; effects: MorningEffect[] };

export const morningKey = (userId: string) => `recoverly:morning:${userId}`;

/** A local calendar day as yyyy-MM-dd. */
export function dayKey(date: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}

function isScore(v: unknown): v is Score {
  return v === 1 || v === 2 || v === 3 || v === 4 || v === 5;
}

function oldestKept(today: Date): string {
  const d = new Date(today);
  d.setDate(d.getDate() - (MORNING_DAYS_KEPT - 1));
  return dayKey(d);
}

/** Valid entries from the last 30 days, one per day, oldest first. */
export function parseMorning(raw: string | null, today: Date): MorningEntry[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    const from = oldestKept(today);
    const to = dayKey(today);
    const byDay = new Map<string, MorningEntry>();
    for (const item of data) {
      const e = item as Partial<MorningEntry> | null;
      if (!e || typeof e.day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(e.day) || e.day < from || e.day > to) continue;
      if (!isScore(e.sleep) || !isScore(e.feel)) continue;
      const effects = Array.isArray(e.effects) ? [...new Set(e.effects.filter((x): x is MorningEffect => (MORNING_EFFECTS as readonly unknown[]).includes(x)))] : [];
      byDay.set(e.day, { day: e.day, sleep: e.sleep, feel: e.feel, effects });
    }
    return [...byDay.values()].sort((a, b) => a.day.localeCompare(b.day));
  } catch {
    return [];
  }
}

/** Adds or replaces today's entry and drops anything older than 30 days. */
export function recordMorning(entries: readonly MorningEntry[], entry: MorningEntry, today: Date): MorningEntry[] {
  const from = oldestKept(today);
  return [...entries.filter((e) => e.day !== entry.day && e.day >= from), entry].sort((a, b) => a.day.localeCompare(b.day));
}

export type MorningInsight = {
  afterDrinking: { mornings: number; sleep: number; feel: number };
  afterFree: { mornings: number; sleep: number; feel: number };
};

const avg = (xs: number[]) => Math.round((xs.reduce((s, x) => s + x, 0) / xs.length) * 10) / 10;

/**
 * Compares mornings after a day with a logged drink against mornings after a day without one. Returns `null` until
 * both sides have at least three mornings, so a single bad night never reads as a pattern.
 */
export function morningInsight(entries: readonly MorningEntry[], drinkDays: ReadonlySet<string>): MorningInsight | null {
  const after: MorningEntry[] = [];
  const free: MorningEntry[] = [];
  for (const e of entries) {
    const [y, m, d] = e.day.split("-").map(Number);
    const prev = dayKey(new Date(y, m - 1, d - 1));
    (drinkDays.has(prev) ? after : free).push(e);
  }
  if (after.length < MORNING_MIN_EACH || free.length < MORNING_MIN_EACH) return null;
  return {
    afterDrinking: { mornings: after.length, sleep: avg(after.map((e) => e.sleep)), feel: avg(after.map((e) => e.feel)) },
    afterFree: { mornings: free.length, sleep: avg(free.map((e) => e.sleep)), feel: avg(free.map((e) => e.feel)) }
  };
}

/** How often each after-effect was noted in the kept days, most frequent first, leaving out ones never noted. */
export function effectCounts(entries: readonly MorningEntry[]): { effect: MorningEffect; count: number }[] {
  const counts = new Map<MorningEffect, number>();
  for (const e of entries) for (const x of e.effects) counts.set(x, (counts.get(x) ?? 0) + 1);
  return MORNING_EFFECTS.filter((x) => counts.has(x))
    .map((effect) => ({ effect, count: counts.get(effect) ?? 0 }))
    .sort((a, b) => b.count - a.count);
}

export function loadMorning(userId: string, today: Date): MorningEntry[] {
  try {
    return parseMorning(window.localStorage.getItem(morningKey(userId)), today);
  } catch {
    return [];
  }
}

export function saveMorning(userId: string, entries: readonly MorningEntry[]): boolean {
  try {
    window.localStorage.setItem(morningKey(userId), JSON.stringify(entries));
    return true;
  } catch {
    return false;
  }
}

export function clearMorning(userId: string): void {
  try {
    window.localStorage.removeItem(morningKey(userId));
  } catch {
    /* nothing stored */
  }
}

/** Ideas for something else to drink, each a title and a line, as dictionary keys. */
export const SWAPS: readonly { title: string; body: string }[] = [
  { title: "swaps.limeSoda", body: "swaps.limeSodaBody" },
  { title: "swaps.jaljeera", body: "swaps.jaljeeraBody" },
  { title: "swaps.chaas", body: "swaps.chaasBody" },
  { title: "swaps.coconut", body: "swaps.coconutBody" },
  { title: "swaps.sparkling", body: "swaps.sparklingBody" },
  { title: "swaps.chai", body: "swaps.chaiBody" }
];
