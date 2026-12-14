/**
 * The alcohol-free challenge: the person picks 7, 14 or 30 days starting today, and the app counts, from their own
 * drink logs, how many of the days so far had nothing logged. A logged drink does not end the challenge; the card
 * says so, because restarting from zero after one slip is exactly the all-or-nothing thinking that leads to a binge.
 * Kept in this browser only.
 */
export const CHALLENGE_LENGTHS = [7, 14, 30] as const;
export type ChallengeLength = (typeof CHALLENGE_LENGTHS)[number];

export type Challenge = { start: string; length: ChallengeLength };

export type ChallengeDay = { date: Date; state: "kept" | "drank" | "today" | "ahead" };

export type ChallengeProgress = {
  /** 1-based day number today, capped at the length once the challenge is over. */
  dayNumber: number;
  /** Days before today with nothing logged, plus today when nothing is logged yet and the challenge has ended. */
  kept: number;
  /** Days so far (today included) with at least one drink logged. */
  drank: number;
  finished: boolean;
  days: ChallengeDay[];
};

export const challengeKey = (userId: string) => `recoverly:challenge:${userId}`;

/** The local calendar day as YYYY-MM-DD. */
export function dayKey(date: Date): string {
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${m}-${d}`;
}

function fromKey(key: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!m) return null;
  const date = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return dayKey(date) === key ? date : null;
}

export function parseChallenge(raw: string | null): Challenge | null {
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object") return null;
    const { start, length } = value as Record<string, unknown>;
    if (typeof start !== "string" || !fromKey(start)) return null;
    if (!CHALLENGE_LENGTHS.includes(length as ChallengeLength)) return null;
    return { start, length: length as ChallengeLength };
  } catch {
    return null;
  }
}

export function startChallenge(length: ChallengeLength, today: Date): Challenge {
  return { start: dayKey(today), length };
}

/**
 * Where the challenge stands today. Days before today count as kept when nothing was logged on them; today counts as
 * drank as soon as a drink is logged, and otherwise only once the challenge has ended (so the last day still counts
 * when the person looks the next morning).
 */
export function challengeProgress(challenge: Challenge, records: readonly { createdAt: Date }[], now: Date): ChallengeProgress | null {
  const start = fromKey(challenge.start);
  if (!start) return null;
  const todayKey = dayKey(now);
  const drankDays = new Set(records.map((r) => dayKey(r.createdAt)));
  const days: ChallengeDay[] = [];
  let kept = 0;
  let drank = 0;
  let dayNumber = 0;
  for (let i = 0; i < challenge.length; i++) {
    const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    const key = dayKey(date);
    let state: ChallengeDay["state"];
    if (key < todayKey) state = drankDays.has(key) ? "drank" : "kept";
    else if (key === todayKey) state = drankDays.has(key) ? "drank" : "today";
    else state = "ahead";
    if (key <= todayKey) dayNumber = i + 1;
    if (state === "kept") kept += 1;
    if (state === "drank") drank += 1;
    days.push({ date, state });
  }
  if (todayKey < challenge.start) return null;
  const finished = dayKey(days[days.length - 1].date) < todayKey;
  return { dayNumber, kept, drank, finished, days };
}

export function loadChallenge(userId: string): Challenge | null {
  try {
    return parseChallenge(window.localStorage.getItem(challengeKey(userId)));
  } catch {
    return null;
  }
}

export function saveChallenge(userId: string, challenge: Challenge | null): boolean {
  try {
    if (challenge) window.localStorage.setItem(challengeKey(userId), JSON.stringify(challenge));
    else window.localStorage.removeItem(challengeKey(userId));
    return true;
  } catch {
    return false;
  }
}

export const clearChallenge = (userId: string) => void saveChallenge(userId, null);

/** The 5-4-3-2-1 grounding exercise: five steps, each a sense and how many things to notice, as dictionary keys. */
export const GROUNDING_STEPS: readonly { count: number; sense: string; hint: string }[] = [
  { count: 5, sense: "ground.see", hint: "ground.seeHint" },
  { count: 4, sense: "ground.feel", hint: "ground.feelHint" },
  { count: 3, sense: "ground.hear", hint: "ground.hearHint" },
  { count: 2, sense: "ground.smell", hint: "ground.smellHint" },
  { count: 1, sense: "ground.taste", hint: "ground.tasteHint" }
];
