/**
 * People who support someone: a family member or guardian, a friend, or a doctor or
 * counsellor, each with an account of their own, to whom a person in recovery can choose
 * to send updates.
 *
 * This is the fifth way data can leave a person's account (CLAUDE.md, firm rule 4 (e),
 * and `privacy.s18*`), added on 13 Dec 2026 at the owner's request. What keeps it safe:
 *
 *  - **The person starts it, and only they can.** A supporter makes a short code and tells
 *    it to the person. A code shows nothing and opens nothing: the person types it in, sees
 *    who it belongs to and the role that account says it has (not checked by us, and the
 *    screen says so), ticks what to share, ticks that they understand and presses Start
 *    sharing. A supporter can never ask for or pull anything.
 *  - **Only what they tick**, built by the same `buildSnapshot` and cleaned by the same
 *    `sanitiseSnapshot` as a summary link, under a name the person types. Never their email
 *    or account.
 *  - **Nothing is sent in the background.** A copy stays readable for `CIRCLE_LIMITS.expiryDays`
 *    after the person last sent it, then it is deleted, unless they send an update.
 *  - **Either side can end it at any time**, and the copy is deleted then; deleting either
 *    account deletes it too.
 *  - Unlike a summary link the copy is **not** end-to-end encrypted: it is kept on our
 *    servers like the rest of the account, so that the supporter can read it on any device
 *    after signing in. The policy says so.
 *  - A supporter can send back only one of a few fixed, kind messages (`CHEERS`). No free
 *    text reaches the person, so the feature cannot be used to send someone pressure or abuse.
 *
 * This file is plain and safe for the browser and the server.
 */
import type { SharePattern, ShareSnapshot } from "@/lib/share";
import type { CircleExtras } from "@/lib/circle-extras";

/** The kinds of supporter account. An organisation owner uses the organisation portal instead. */
export const CIRCLE_ROLES = ["family", "supporter", "doctor"] as const;
export type CircleRole = (typeof CIRCLE_ROLES)[number];

export function isCircleRole(value: unknown): value is CircleRole {
  return typeof value === "string" && (CIRCLE_ROLES as readonly string[]).includes(value);
}

export const CIRCLE_LIMITS = {
  /** People a person can share with at once. The policy states this. */
  supportersMax: 5,
  /** People one supporter account can receive updates from. */
  peopleMax: 30,
  /** A copy stays readable this many days after the person last sent it. The policy states this. */
  expiryDays: 30,
  /** How long a link code works. */
  codeHours: 48,
  nameMax: 40
} as const;

export const CIRCLE_EXPIRY_MS = CIRCLE_LIMITS.expiryDays * 24 * 60 * 60 * 1000;
export const CIRCLE_CODE_MS = CIRCLE_LIMITS.codeHours * 60 * 60 * 1000;

/**
 * The only messages a supporter can send back. Fixed, kind, and translated by us, so nothing
 * a supporter types ever reaches the person.
 */
export const CHEERS = ["proud", "thinking", "here", "dayAtATime", "talk", "together"] as const;
export type Cheer = (typeof CHEERS)[number];

export function isCheer(value: unknown): value is Cheer {
  return typeof value === "string" && (CHEERS as readonly string[]).includes(value);
}

/**
 * The only things a person can ask of everyone they share with in a hard moment. Fixed and
 * translated by us, like the kind messages back, so no words of their own are ever sent. An ask
 * is shown to supporters for `ASK_HOURS` and the person can take it back at any time.
 */
export const ASKS = ["call", "company", "checkIn"] as const;
export type Ask = (typeof ASKS)[number];
export const ASK_HOURS = 24;
const ASK_MS = ASK_HOURS * 60 * 60 * 1000;

export function isAsk(value: unknown): value is Ask {
  return typeof value === "string" && (ASKS as readonly string[]).includes(value);
}

/** An ask that is still showing, or `null` once it is older than `ASK_HOURS`. */
export function liveAsk(ask: { key: Ask; at: number } | null | undefined, now: number): { key: Ask; at: number } | null {
  return ask && now - ask.at < ASK_MS && ask.at <= now + 60_000 ? ask : null;
}

/** What the person ticks by default for each kind of supporter. Their own words, notes and plans are never pre-ticked. */
export const CIRCLE_PRESETS: Record<CircleRole, readonly ("progress" | "audit" | "cravings" | "patterns")[]> = {
  family: ["progress"],
  supporter: ["progress"],
  doctor: ["progress", "audit", "cravings", "patterns"]
};

// ─── Link codes ───────────────────────────────────────────────────────────

/** Letters and digits that cannot be mistaken for one another when read aloud or copied by hand (no 0/O, 1/I/L). */
export const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const CODE_LENGTH = 8;

/** A new code: 8 characters from the alphabet above, chosen with the platform's secure random source. */
export function newCircleCode(): string {
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(CODE_LENGTH * 2));
  let out = "";
  for (const byte of bytes) {
    // Reject the top of the range so every character is equally likely.
    if (byte >= Math.floor(256 / CODE_ALPHABET.length) * CODE_ALPHABET.length) continue;
    out += CODE_ALPHABET[byte % CODE_ALPHABET.length];
    if (out.length === CODE_LENGTH) return out;
  }
  // Very unlikely: not enough usable bytes. Try again.
  return newCircleCode();
}

/** A code as typed (any case, spaces or a dash in the middle), or `null` if it cannot be one. */
export function normaliseCircleCode(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 20) return null;
  const cleaned = value.toUpperCase().replace(/[\s-]/g, "");
  if (cleaned.length !== CODE_LENGTH) return null;
  for (const char of cleaned) if (!CODE_ALPHABET.includes(char)) return null;
  return cleaned;
}

/** A code as shown: two groups of four, easier to read out. */
export function formatCircleCode(code: string): string {
  return code.length === CODE_LENGTH ? `${code.slice(0, 4)}-${code.slice(4)}` : code;
}

// ─── Names and ids ────────────────────────────────────────────────────────

/** A name on one line: control characters gone, whitespace collapsed, cut to length. Empty if nothing is left. */
export function cleanCircleName(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u001f\u007f​-‏‪-‮⁦-⁩]/g, " ").replace(/\s+/g, " ").trim().slice(0, CIRCLE_LIMITS.nameMax);
}

/** A link's id: 16 random bytes as URL-safe base64, 22 characters. It names a link; on its own it opens nothing. */
const LINK_ID_PATTERN = /^[A-Za-z0-9_-]{22}$/;

export function isCircleLinkId(value: unknown): value is string {
  return typeof value === "string" && LINK_ID_PATTERN.test(value);
}

// ─── What each side is shown ──────────────────────────────────────────────

export type CircleProfile = { role: CircleRole; name: string };

/** What a person sees of each supporter they share with. */
export type OwnCircleLink = {
  id: string;
  name: string;
  role: CircleRole;
  sections: string[];
  label: string;
  updatedAt: number;
  expiresAt: number;
  cheer: { key: Cheer; at: number } | null;
  /** The person chose to send a fresh copy by themselves each time they open Recoverly. */
  autoUpdate: boolean;
  /** The person's ask for support, while it is still showing (`liveAsk`). */
  ask: { key: Ask; at: number } | null;
};

/** What a supporter sees of each person who shares with them. The snapshot has been through `sanitiseSnapshot`. */
export type SupportedPerson = {
  id: string;
  snapshot: ShareSnapshot;
  /** Records, coach use and chats, band events: only what the person ticked (`lib/circle-extras.ts`). */
  extras: CircleExtras | null;
  updatedAt: number;
  expiresAt: number;
  cheer: { key: Cheer; at: number } | null;
  /** The person's ask for support, while it is still showing (`liveAsk`). */
  ask: { key: Ask; at: number } | null;
};

// ─── Pages for each kind of supporter ─────────────────────────────────────

/** Each kind of supporter has its own page. Friends and other supporters share the "friend" page. */
export const CIRCLE_PAGES = ["family", "friend", "doctor"] as const;
export type CirclePage = (typeof CIRCLE_PAGES)[number];

export const PAGE_FOR_ROLE: Record<CircleRole, CirclePage> = { family: "family", supporter: "friend", doctor: "doctor" };

export function circlePagePath(role: CircleRole): string {
  return `/circle/${PAGE_FOR_ROLE[role]}`;
}

/**
 * How this month compares with last month in what the person shared, or `null` when there is
 * nothing fair to compare (no progress shared, or nothing logged in either month). Used for one
 * gentle line on a supporter's page: it is never a score, and a harder month is never shown in red.
 */
export function monthChange(snapshot: ShareSnapshot): "less" | "more" | "same" | null {
  const progress = snapshot.progress;
  if (!progress || (progress.monthMl === 0 && progress.previousMonthMl === 0) || progress.previousMonthMl === 0) return null;
  if (progress.monthMl < progress.previousMonthMl * 0.95) return "less";
  if (progress.monthMl > progress.previousMonthMl * 1.05) return "more";
  return "same";
}

/** Alcohol-free runs worth celebrating on a supporter's page. */
export const MILESTONE_DAYS = [7, 14, 30, 60, 90, 180, 365] as const;

/**
 * The biggest milestone the person's current alcohol-free run has reached, from what they shared,
 * or `null`. Only when they shared their progress and have logged at all, so an empty account is
 * never celebrated. It uses the same day count their summary shows, so the two always agree.
 */
export function milestoneFor(snapshot: ShareSnapshot): number | null {
  const progress = snapshot.progress;
  if (!progress || !progress.since || progress.checkIns === 0) return null;
  const reached = MILESTONE_DAYS.filter((days) => progress.currentStreakDays >= days);
  return reached.length > 0 ? reached[reached.length - 1] : null;
}

/**
 * Who has sent something new since the supporter last looked: a copy updated after the time
 * kept for it, or a person not seen before. On a first visit (nothing kept) nobody is "new",
 * so a new supporter is not shown a page full of badges.
 */
export function newSinceLastVisit(people: { id: string; updatedAt: number }[], seen: Record<string, number> | null): Set<string> {
  if (!seen) return new Set();
  return new Set(people.filter((person) => !(person.id in seen) || person.updatedAt > seen[person.id]).map((person) => person.id));
}

// ─── When to check in ─────────────────────────────────────────────────────

/** The weekday patterns, in `Date.getDay()` order. */
const DAY_PATTERNS = ["trigger.sundays", "trigger.mondays", "trigger.tuesdays", "trigger.wednesdays", "trigger.thursdays", "trigger.fridays", "trigger.saturdays"] as const;

/**
 * For each harder time of day, when a supporter could reach out first: an hour or so before it
 * starts. Late nights (midnight to 6am) belong to the evening before.
 */
const TIME_PATTERNS: Record<string, { hour: number; dayBefore: boolean }> = {
  "trigger.mornings": { hour: 8, dayBefore: false },
  "trigger.afternoons": { hour: 11, dayBefore: false },
  "trigger.evenings": { hour: 17, dayBefore: false },
  "trigger.lateNights": { hour: 21, dayBefore: true }
};

export type CheckInPlan = { dayKey: string | null; timeKey: string | null; at: Date };

/**
 * From the harder times a person shared (their own patterns), the next good moment for a
 * supporter to reach out: before their hardest day and time of day, in the supporter's own clock.
 * `null` when they shared no day or time pattern. A feeling on its own says nothing about when.
 */
export function checkInPlan(patterns: SharePattern[] | undefined, now: Date): CheckInPlan | null {
  if (!patterns || patterns.length === 0) return null;
  const top = (keys: readonly string[]) => patterns.filter((p) => keys.includes(p.key)).sort((a, b) => b.percent - a.percent)[0]?.key ?? null;
  const dayKey = top(DAY_PATTERNS);
  const timeKey = top(Object.keys(TIME_PATTERNS));
  if (!dayKey && !timeKey) return null;
  const rule = timeKey ? TIME_PATTERNS[timeKey] : { hour: 17, dayBefore: false };
  for (let offset = 0; offset < 9; offset++) {
    const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, rule.hour, 0, 0, 0);
    // A late-night check-in falls on the evening before the harder day.
    const harderDay = new Date(at.getFullYear(), at.getMonth(), at.getDate() + (rule.dayBefore ? 1 : 0));
    if (dayKey && DAY_PATTERNS[harderDay.getDay()] !== dayKey) continue;
    if (at.getTime() - now.getTime() < 15 * 60_000) continue;
    return { dayKey, timeKey, at };
  }
  return null;
}

/** Small things a family member or friend can tick off this week. Kept on their own device only. */
export const HELP_STEPS = ["calm", "praise", "plan", "ask", "self"] as const;
export type HelpStep = (typeof HELP_STEPS)[number];

/** A doctor's board: how many share, how many sent in the last week, and whose copy ends within a week. */
export function boardCounts(people: { updatedAt: number; expiresAt: number }[], now: number) {
  const week = 7 * 24 * 60 * 60 * 1000;
  return {
    sharing: people.length,
    recent: people.filter((p) => now - p.updatedAt <= week).length,
    ending: people.filter((p) => p.expiresAt - now <= week).length
  };
}
