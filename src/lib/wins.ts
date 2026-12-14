/**
 * Two small things a person writes for themselves, kept in this browser only:
 * - small wins: short notes of things that went well ("said no at the wedding"), newest first, up to WINS_KEPT;
 * - a note for a hard moment: a few lines written on a good day, to read when an urge comes.
 * Nothing here is sent to the server or shared with supporters.
 */
export const WINS_KEPT = 50;
export const WIN_MAX_LENGTH = 140;
export const NOTE_MAX_LENGTH = 600;

export type Win = { text: string; day: string };

const winsKey = (userId: string) => `recoverly:wins:${userId}`;
const noteKey = (userId: string) => `recoverly:hard-moment-note:${userId}`;

/** The local calendar day as YYYY-MM-DD. */
export function dayOf(date: Date): string {
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${m}-${d}`;
}

/** Reads stored wins, dropping anything malformed, and keeps at most WINS_KEPT, newest first as stored. */
export function parseWins(raw: string | null): Win[] {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    const wins: Win[] = [];
    for (const item of value) {
      if (!item || typeof item !== "object") continue;
      const { text, day } = item as Record<string, unknown>;
      if (typeof text !== "string" || typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day)) continue;
      const clean = text.trim().slice(0, WIN_MAX_LENGTH);
      if (clean) wins.push({ text: clean, day });
      if (wins.length >= WINS_KEPT) break;
    }
    return wins;
  } catch {
    return [];
  }
}

/** Adds a win to the front. Blank text changes nothing. */
export function addWin(wins: readonly Win[], text: string, today: Date): Win[] {
  const clean = text.trim().slice(0, WIN_MAX_LENGTH);
  if (!clean) return [...wins];
  return [{ text: clean, day: dayOf(today) }, ...wins].slice(0, WINS_KEPT);
}

export function removeWin(wins: readonly Win[], index: number): Win[] {
  return wins.filter((_, i) => i !== index);
}

/** How many wins were written in the last seven days, today included. */
export function winsThisWeek(wins: readonly Win[], today: Date): number {
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 6);
  const from = dayOf(start);
  const to = dayOf(today);
  return wins.filter((w) => w.day >= from && w.day <= to).length;
}

export function parseNote(raw: string | null): string {
  return (raw ?? "").slice(0, NOTE_MAX_LENGTH);
}

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null): boolean {
  try {
    if (value === null || value === "") window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export const loadWins = (userId: string) => parseWins(read(winsKey(userId)));
export const saveWins = (userId: string, wins: readonly Win[]) => write(winsKey(userId), wins.length ? JSON.stringify(wins) : null);
export const loadNote = (userId: string) => parseNote(read(noteKey(userId)));
export const saveNote = (userId: string, note: string) => write(noteKey(userId), parseNote(note).trim() ? parseNote(note) : null);

export function clearWins(userId: string): void {
  write(winsKey(userId), null);
  write(noteKey(userId), null);
}
