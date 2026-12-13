/**
 * Tools that belong to the people around someone who drinks, for themselves rather than about the person
 * (`components/care-space.tsx`, `components/clinic-tools.tsx`):
 *
 *  - a supporter's own daily "how am I doing" check-in, boundaries, a plan for a hard conversation and an
 *    emergency plan, all kept on the supporter's own device only (`localStorage`), never sent anywhere;
 *  - a doctor's or counsellor's AUDIT-C quick score for use in the room, which keeps nothing at all.
 *
 * Everything read back from storage goes through a parser here, because storage can be edited.
 */
import { AUDIT_QUESTIONS } from "@/lib/audit";

// ─── A supporter's own check-in ──────────────────────────────────────────────

/** 1 = struggling, 5 = coping well. */
export type CareMood = 1 | 2 | 3 | 4 | 5;
export const CARE_MOODS: readonly CareMood[] = [1, 2, 3, 4, 5];

/** One answer per day, keyed by the local date "2026-12-13". */
export type CareCheckIns = Record<string, CareMood>;

/** How many days are kept: two weeks is enough to notice a pattern and no more. */
export const CARE_DAYS_KEPT = 14;
/** Low days (1 or 2) in the last 7 that bring up the "look after yourself" card. */
export const CARE_LOW_DAYS = 3;

export function dayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

export function parseCheckIns(raw: unknown): CareCheckIns {
  const out: CareCheckIns = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  for (const [day, value] of Object.entries(raw as Record<string, unknown>)) {
    if (DAY_RE.test(day) && typeof value === "number" && (CARE_MOODS as readonly number[]).includes(value)) out[day] = value as CareMood;
  }
  return out;
}

/** Record today's answer and drop anything older than `CARE_DAYS_KEPT` days. */
export function recordCheckIn(current: CareCheckIns, mood: CareMood, now: Date): CareCheckIns {
  const next: CareCheckIns = { ...current, [dayKey(now)]: mood };
  const keep = new Set(lastDays(now, CARE_DAYS_KEPT));
  for (const day of Object.keys(next)) if (!keep.has(day)) delete next[day];
  return next;
}

/** The last `count` local days, oldest first, ending today. */
export function lastDays(now: Date, count: number): string[] {
  const days: string[] = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    days.push(dayKey(d));
  }
  return days;
}

/** True when the supporter answered 1 or 2 on at least `CARE_LOW_DAYS` of the last 7 days. */
export function needsCare(checkIns: CareCheckIns, now: Date): boolean {
  return lastDays(now, 7).filter((day) => (checkIns[day] ?? 5) <= 2).length >= CARE_LOW_DAYS;
}

// ─── Boundaries, a conversation plan and an emergency plan ───────────────────

export const MAX_BOUNDARIES = 8;
export const BOUNDARY_MAX_CHARS = 160;

export function parseBoundaries(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((line): line is string => typeof line === "string")
    .map((line) => line.trim().slice(0, BOUNDARY_MAX_CHARS))
    .filter(Boolean)
    .slice(0, MAX_BOUNDARIES);
}

export const TALK_SITUATIONS = ["worry", "slip", "boundary", "praise"] as const;
export type TalkSituation = (typeof TALK_SITUATIONS)[number];

/** "When … I feel … I would like …": the supporter's own words, kept on their device. */
export type TalkPlan = { situation: TalkSituation; when: string; feel: string; like: string };
export const TALK_FIELD_MAX = 200;

export function parseTalkPlan(raw: unknown): TalkPlan | null {
  if (!raw || typeof raw !== "object") return null;
  const data = raw as Record<string, unknown>;
  if (!TALK_SITUATIONS.includes(data.situation as TalkSituation)) return null;
  const text = (value: unknown) => (typeof value === "string" ? value.slice(0, TALK_FIELD_MAX) : "");
  return { situation: data.situation as TalkSituation, when: text(data.when), feel: text(data.feel), like: text(data.like) };
}

export type EmergencyPlan = { firstCall: string; hospital: string; doctor: string; notes: string };
export const EMERGENCY_FIELD_MAX = 200;
export const EMPTY_EMERGENCY_PLAN: EmergencyPlan = { firstCall: "", hospital: "", doctor: "", notes: "" };

export function parseEmergencyPlan(raw: unknown): EmergencyPlan {
  if (!raw || typeof raw !== "object") return { ...EMPTY_EMERGENCY_PLAN };
  const data = raw as Record<string, unknown>;
  const text = (value: unknown) => (typeof value === "string" ? value.slice(0, EMERGENCY_FIELD_MAX) : "");
  return { firstCall: text(data.firstCall), hospital: text(data.hospital), doctor: text(data.doctor), notes: text(data.notes) };
}

/** Where each tool keeps its answers on this device. Cleared with the account (`clearCircleSteps`). */
export const careKeys = (uid: string) => ({
  checkIns: `recoverly:care-checkins:${uid}`,
  boundaries: `recoverly:care-boundaries:${uid}`,
  talk: `recoverly:care-talk:${uid}`,
  emergency: `recoverly:care-emergency:${uid}`
});

// ─── AUDIT-C for a clinician, in the room ────────────────────────────────────

/** The first three AUDIT questions, scored exactly as in the full AUDIT (`lib/audit.ts`). */
export const AUDIT_C_QUESTIONS = AUDIT_QUESTIONS.slice(0, 3);

/**
 * AUDIT-C total (0 to 12) from the option index chosen for each of the three questions, or `null` until all three
 * are answered. Bush K et al., Arch Intern Med 1998;158:1789–95.
 */
export function auditCScore(answers: (number | null)[]): number | null {
  if (answers.length !== 3) return null;
  let total = 0;
  for (let i = 0; i < 3; i += 1) {
    const index = answers[i];
    const points = AUDIT_C_QUESTIONS[i]?.points;
    if (index === null || index === undefined || !points || index < 0 || index >= points.length) return null;
    total += points[index];
  }
  return total;
}

/**
 * Whether a score is usually read as a positive screen: 4 or more for men, 3 or more for women. Only a screen, never a
 * diagnosis; the page says so and leaves the judgement to the clinician.
 */
export function auditCPositive(score: number, sex: "male" | "female"): boolean {
  return score >= (sex === "female" ? 3 : 4);
}
