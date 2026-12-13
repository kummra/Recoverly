/**
 * Three small tools for the person cutting down or quitting, all worked out on the device:
 *
 * - Alcohol in standard drinks: logs are kept in millilitres of drink, but 60 ml of whisky holds far more alcohol than
 *   60 ml of beer. This turns a week of logs into grams of pure alcohol and WHO standard drinks (10 g), using typical
 *   Indian strengths. It is an estimate, and drinks logged as "other" are not counted because their strength is unknown.
 * - Drink-free days: the person picks days of the week to keep alcohol-free; the dashboard shows which were kept,
 *   from their own logs. The chosen days are kept in this browser only.
 * - What to say when offered a drink: ready lines for common situations; one can be kept as "my line", in this
 *   browser only.
 */
import type { DRINK_TYPES } from "@/lib/schemas";

type DrinkType = (typeof DRINK_TYPES)[number];

/** Alcohol by volume used for the estimate. Indian whisky and vodka are mostly sold at 42.8%. */
export const TYPICAL_ABV: Record<Exclude<DrinkType, "other">, number> = {
  beer: 0.05,
  wine: 0.12,
  whiskey: 0.428,
  vodka: 0.428
};

/** Grams of pure alcohol in one standard drink (WHO; also used in India). */
export const STANDARD_DRINK_GRAMS = 10;
const ETHANOL_DENSITY = 0.789;

export function gramsOfAlcohol(ml: number, type: DrinkType): number | null {
  if (type === "other" || !Number.isFinite(ml) || ml <= 0) return null;
  return ml * TYPICAL_ABV[type] * ETHANOL_DENSITY;
}

export function standardDrinks(grams: number): number {
  return grams / STANDARD_DRINK_GRAMS;
}

/** Rounded to one decimal place, never below 0. */
export function round1(n: number): number {
  return Math.max(0, Math.round(n * 10) / 10);
}

export type AlcoholWeek = {
  grams: number;
  standard: number;
  byType: { type: Exclude<DrinkType, "other">; ml: number; standard: number }[];
  /** Millilitres logged as "other", left out of the estimate. */
  otherMl: number;
};

/** Monday 00:00 of the week that holds `now`, in local time. */
export function startOfWeek(now: Date): Date {
  const monday = new Date(now);
  monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  monday.setHours(0, 0, 0, 0);
  return monday;
}

const isKnownType = (type: string): type is Exclude<DrinkType, "other"> => Object.prototype.hasOwnProperty.call(TYPICAL_ABV, type);

/** Records of a type that is not known (including "other") go to `otherMl`. */
export function alcoholThisWeek(records: readonly { quantity: number; type: string; createdAt: Date }[], now: Date): AlcoholWeek {
  const from = startOfWeek(now);
  const ml: Partial<Record<Exclude<DrinkType, "other">, number>> = {};
  let otherMl = 0;
  for (const r of records) {
    if (r.createdAt < from || r.createdAt > now) continue;
    if (!isKnownType(r.type)) {
      otherMl += r.quantity;
      continue;
    }
    ml[r.type] = (ml[r.type] ?? 0) + r.quantity;
  }
  let grams = 0;
  const byType: AlcoholWeek["byType"] = [];
  for (const type of Object.keys(TYPICAL_ABV) as Exclude<DrinkType, "other">[]) {
    const amount = ml[type] ?? 0;
    if (amount <= 0) continue;
    const g = gramsOfAlcohol(amount, type) ?? 0;
    grams += g;
    byType.push({ type, ml: amount, standard: round1(standardDrinks(g)) });
  }
  return { grams: Math.round(grams), standard: round1(standardDrinks(grams)), byType, otherMl };
}

/** Common serves, so a person can see what a peg or a bottle holds. */
export const COMMON_SERVES: { key: string; ml: number; type: Exclude<DrinkType, "other"> }[] = [
  { key: "tools.serveBeerBottle", ml: 650, type: "beer" },
  { key: "tools.serveBeerCan", ml: 330, type: "beer" },
  { key: "tools.serveSmallPeg", ml: 30, type: "whiskey" },
  { key: "tools.serveLargePeg", ml: 60, type: "whiskey" },
  { key: "tools.serveWineGlass", ml: 150, type: "wine" },
  { key: "tools.serveWineBottle", ml: 750, type: "wine" }
];

export function serveStandardDrinks(ml: number, type: Exclude<DrinkType, "other">): number {
  return round1(standardDrinks(gramsOfAlcohol(ml, type) ?? 0));
}

// ─── Drink-free days ─────────────────────────────────────────────────────────

/** 0 = Monday … 6 = Sunday. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;
export const WEEKDAYS: readonly Weekday[] = [0, 1, 2, 3, 4, 5, 6];

export const drinkFreeKey = (userId: string) => `recoverly:drink-free-days:${userId}`;

export function parseDrinkFreeDays(raw: string | null): Weekday[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    const set = new Set<Weekday>();
    for (const d of data) if (Number.isInteger(d) && d >= 0 && d <= 6) set.add(d as Weekday);
    return [...set].sort((a, b) => a - b);
  } catch {
    return [];
  }
}

export function toggleDay(days: readonly Weekday[], day: Weekday): Weekday[] {
  const set = new Set(days);
  if (set.has(day)) set.delete(day);
  else set.add(day);
  return [...set].sort((a, b) => a - b);
}

export type DayState = "kept" | "drank" | "today" | "planned" | "free";

export type PlanDay = { day: Weekday; date: Date; planned: boolean; state: DayState };

function sameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

/**
 * This week, Monday to Sunday. A planned day before today is "kept" when nothing was logged that day and "drank"
 * otherwise; today is "today" unless a drink is already logged; later planned days are "planned". Days not chosen are
 * "free" (no plan), whatever was logged.
 */
export function planWeek(days: readonly Weekday[], records: readonly { createdAt: Date }[], now: Date): { week: PlanDay[]; kept: number; planned: number } {
  const monday = startOfWeek(now);
  const chosen = new Set(days);
  const week: PlanDay[] = [];
  let kept = 0;
  for (const day of WEEKDAYS) {
    const date = new Date(monday);
    date.setDate(monday.getDate() + day);
    const planned = chosen.has(day);
    let state: DayState = "free";
    if (planned) {
      const drank = records.some((r) => sameDay(r.createdAt, date));
      if (sameDay(date, now)) state = drank ? "drank" : "today";
      else if (date < now) state = drank ? "drank" : "kept";
      else state = "planned";
      if (state === "kept") kept += 1;
    }
    week.push({ day, date, planned, state });
  }
  return { week, kept, planned: chosen.size };
}

// ─── What to say when offered a drink ───────────────────────────────────────

export const OFFER_SITUATIONS = ["friends", "wedding", "work", "family", "justOne"] as const;
export type OfferSituation = (typeof OFFER_SITUATIONS)[number];

/** Two ready lines for each situation. Keys are written out so the dictionary check can find them. */
export const OFFER_LINES: Record<OfferSituation, readonly [string, string]> = {
  friends: ["tools.lineFriends1", "tools.lineFriends2"],
  wedding: ["tools.lineWedding1", "tools.lineWedding2"],
  work: ["tools.lineWork1", "tools.lineWork2"],
  family: ["tools.lineFamily1", "tools.lineFamily2"],
  justOne: ["tools.lineJustOne1", "tools.lineJustOne2"]
};

export const SITUATION_LABELS: Record<OfferSituation, string> = {
  friends: "tools.situationFriends",
  wedding: "tools.situationWedding",
  work: "tools.situationWork",
  family: "tools.situationFamily",
  justOne: "tools.situationJustOne"
};

export const myLineKey = (userId: string) => `recoverly:my-line:${userId}`;

const ALL_LINES = new Set<string>(Object.values(OFFER_LINES).flat());

/** The kept line is stored as its dictionary key, and only a known key is accepted. */
export function parseMyLine(raw: string | null): string | null {
  return raw && ALL_LINES.has(raw) ? raw : null;
}

// ─── Storage (this browser only) ─────────────────────────────────────────────

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null): boolean {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export const loadDrinkFreeDays = (userId: string) => parseDrinkFreeDays(read(drinkFreeKey(userId)));
export const saveDrinkFreeDays = (userId: string, days: readonly Weekday[]) => write(drinkFreeKey(userId), JSON.stringify(days));
export const loadMyLine = (userId: string) => parseMyLine(read(myLineKey(userId)));
export const saveMyLine = (userId: string, line: string | null) => write(myLineKey(userId), line);

export function clearDrinkTools(userId: string): void {
  write(drinkFreeKey(userId), null);
  write(myLineKey(userId), null);
}
