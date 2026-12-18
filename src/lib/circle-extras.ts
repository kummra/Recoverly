/**
 * The extra things a person can choose to share with someone who supports them, on top of
 * the summary that a summary link carries (`lib/share.ts`): the drinks they logged, how they
 * used the AI coach, their recent conversations with it, and their Saiyam band's events.
 *
 * These are only ever shared through "People who support me" (`lib/circle.ts`, CLAUDE.md
 * firm rule 4 (e)). Each is off until the person ticks it, or presses "Share everything",
 * and the person can untick it or stop at any time. Summary links and the team workspace
 * never carry any of this.
 *
 * Whatever the person's device sends is rebuilt here by `sanitiseCircleExtras` before it is
 * stored and again before it is shown, so a supporter's page never depends on a well-formed
 * upload, and nothing else (a location, a sensor number, an account) can ride along.
 *
 * This file is plain and safe for the browser and the server.
 */
import { BAND_EVENTS, type BandEvent } from "@/lib/band";
import { DRINK_TYPES } from "@/lib/schemas";
import { SHARE_SECTIONS, type ShareSection } from "@/lib/share";

export const CIRCLE_EXTRA_SECTIONS = ["records", "aiUse", "aiChats", "band"] as const;
export type CircleExtraSection = (typeof CIRCLE_EXTRA_SECTIONS)[number];

/** Everything a person can share with a supporter, in the order the tick-boxes show it. */
export const CIRCLE_SECTIONS = [...SHARE_SECTIONS, ...CIRCLE_EXTRA_SECTIONS] as const;
export type CircleSection = ShareSection | CircleExtraSection;

export function isCircleSection(value: unknown): value is CircleSection {
  return typeof value === "string" && (CIRCLE_SECTIONS as readonly string[]).includes(value);
}

export const EXTRAS_LIMITS = {
  /** Only the last 30 days of records, chats and band events are sent. */
  days: 30,
  recordsMax: 300,
  otherTypeMax: 40,
  moodMax: 40,
  /** The most recent coach messages, both sides, so a reply makes sense. */
  chatMessagesMax: 40,
  chatTextMax: 600,
  bandMax: 100,
  /** Band events in the last 3 days are shown first, as something to act on. */
  alertHours: 72
} as const;

export type DrinkType = (typeof DRINK_TYPES)[number];
export type SharedRecord = { at: string; ml: number; type: DrinkType; other?: string; mood?: string };
export type SharedAiUse = { conversations: number; messages: number; lastUsed: string | null };
export type SharedChatMessage = { at: string; role: "user" | "assistant"; text: string };
export type SharedBandEvent = { at: string; event: BandEvent };

export type CircleExtras = {
  records?: SharedRecord[];
  aiUse?: SharedAiUse;
  aiChats?: SharedChatMessage[];
  band?: SharedBandEvent[];
};

// ─── Cleaning ─────────────────────────────────────────────────────────────

/** Text on one line: control characters gone, whitespace collapsed, cut to length. */
function line(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

/** Text that may keep its line breaks (a chat message), otherwise cleaned like `line`. */
function block(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, max);
}

/** An ISO date-time that parses, or null. Stored as the device sent it, normalised. */
function isoTime(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 40) return null;
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) return null;
  return new Date(ms).toISOString();
}

function count(value: unknown, max = 1_000_000): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.min(Math.round(value), max) : 0;
}

function isDrinkType(value: unknown): value is DrinkType {
  return typeof value === "string" && (DRINK_TYPES as readonly string[]).includes(value);
}

function isBandEvent(value: unknown): value is BandEvent {
  return typeof value === "string" && (BAND_EVENTS as readonly string[]).includes(value);
}

const newestFirst = (a: { at: string }, b: { at: string }) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0);

/**
 * Rebuild what a device sent, keeping only the four known parts in their known shapes.
 * Returns `null` when nothing is left, so "no extras" is always stored as null.
 */
export function sanitiseCircleExtras(input: unknown): CircleExtras | null {
  if (typeof input !== "object" || input === null || Array.isArray(input)) return null;
  const raw = input as Record<string, unknown>;
  const out: CircleExtras = {};

  if (Array.isArray(raw.records)) {
    const records: SharedRecord[] = [];
    for (const item of raw.records.slice(0, EXTRAS_LIMITS.recordsMax * 2)) {
      if (typeof item !== "object" || item === null) continue;
      const r = item as Record<string, unknown>;
      const at = isoTime(r.at);
      const ml = count(r.ml, 10_000);
      if (!at || ml <= 0 || !isDrinkType(r.type)) continue;
      const record: SharedRecord = { at, ml, type: r.type };
      const other = r.type === "other" ? line(r.other, EXTRAS_LIMITS.otherTypeMax) : "";
      if (other) record.other = other;
      const mood = line(r.mood, EXTRAS_LIMITS.moodMax);
      if (mood) record.mood = mood;
      records.push(record);
    }
    records.sort(newestFirst);
    if (records.length) out.records = records.slice(0, EXTRAS_LIMITS.recordsMax);
  }

  if (typeof raw.aiUse === "object" && raw.aiUse !== null && !Array.isArray(raw.aiUse)) {
    const u = raw.aiUse as Record<string, unknown>;
    out.aiUse = { conversations: count(u.conversations, 10_000), messages: count(u.messages, 100_000), lastUsed: isoTime(u.lastUsed) };
  }

  if (Array.isArray(raw.aiChats)) {
    const messages: SharedChatMessage[] = [];
    for (const item of raw.aiChats.slice(0, EXTRAS_LIMITS.chatMessagesMax * 2)) {
      if (typeof item !== "object" || item === null) continue;
      const m = item as Record<string, unknown>;
      const at = isoTime(m.at);
      const text = block(m.text, EXTRAS_LIMITS.chatTextMax);
      if (!at || !text || (m.role !== "user" && m.role !== "assistant")) continue;
      messages.push({ at, role: m.role, text });
    }
    // Oldest first, so the conversation reads the way it happened; keep the most recent ones.
    messages.sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));
    if (messages.length) out.aiChats = messages.slice(-EXTRAS_LIMITS.chatMessagesMax);
  }

  if (Array.isArray(raw.band)) {
    const events: SharedBandEvent[] = [];
    for (const item of raw.band.slice(0, EXTRAS_LIMITS.bandMax * 2)) {
      if (typeof item !== "object" || item === null) continue;
      const e = item as Record<string, unknown>;
      const at = isoTime(e.at);
      if (!at || !isBandEvent(e.event)) continue;
      events.push({ at, event: e.event });
    }
    events.sort(newestFirst);
    if (events.length) out.band = events.slice(0, EXTRAS_LIMITS.bandMax);
  }

  return Object.keys(out).length ? out : null;
}

// ─── Building, on the person's device ─────────────────────────────────────

export type ExtrasInput = {
  records: Array<{ createdAt: Date; quantity: number; type: string; otherType?: string; mood?: string }>;
  chats: { conversations: number; messages: Array<{ createdAt: Date; role: "user" | "assistant"; content: string }> } | null;
  band: Array<{ event: string; createdAt: string | null }> | null;
};

/**
 * What goes to a supporter for the ticked extra sections: only the last 30 days, and
 * passed through the same cleaner the server and the supporter's page use.
 */
export function buildCircleExtras(input: ExtrasInput, sections: readonly CircleSection[], now: Date = new Date()): CircleExtras | null {
  const picked = new Set(sections);
  const since = now.getTime() - EXTRAS_LIMITS.days * 86_400_000;
  const draft: Record<string, unknown> = {};

  if (picked.has("records")) {
    draft.records = input.records
      .filter((r) => r.createdAt.getTime() >= since)
      .map((r) => ({ at: r.createdAt.toISOString(), ml: r.quantity, type: r.type, other: r.otherType, mood: r.mood }));
  }

  if (input.chats) {
    const recent = input.chats.messages.filter((m) => m.createdAt.getTime() >= since);
    if (picked.has("aiUse")) {
      const all = input.chats.messages;
      const last = all.length ? all.reduce((a, b) => (a.createdAt > b.createdAt ? a : b)).createdAt : null;
      draft.aiUse = { conversations: input.chats.conversations, messages: recent.filter((m) => m.role === "user").length, lastUsed: last ? last.toISOString() : null };
    }
    if (picked.has("aiChats")) {
      draft.aiChats = recent.map((m) => ({ at: m.createdAt.toISOString(), role: m.role, text: m.content }));
    }
  }

  if (picked.has("band") && input.band) {
    draft.band = input.band
      .filter((e) => e.createdAt && Date.parse(e.createdAt) >= since)
      .map((e) => ({ at: e.createdAt, event: e.event }));
  }

  return sanitiseCircleExtras(draft);
}

// ─── Reading, on the supporter's page ─────────────────────────────────────

export type CircleAlert = { event: BandEvent; at: string };

/** Band events from the last 3 days that a supporter should see first: SOS, a request for help, a high breath check, the strap opened. */
export function circleAlerts(extras: CircleExtras | null | undefined, now: Date = new Date()): CircleAlert[] {
  if (!extras?.band) return [];
  const since = now.getTime() - EXTRAS_LIMITS.alertHours * 3_600_000;
  return extras.band.filter((e) => e.event !== "breath_clear" && Date.parse(e.at) >= since);
}

/**
 * Millilitres logged on each of the last `days` local days, oldest first, for a small chart.
 * `since` (yyyy-MM-dd) is the first day the person logged anything: days before it were never
 * tracked, so they are left out rather than shown as days with nothing logged. Without it
 * (the person did not share their progress) every day is kept, and the caller makes no claim
 * about drink-free days.
 */
export function dailyTotals(records: readonly SharedRecord[], days: number = EXTRAS_LIMITS.days, now: Date = new Date(), since: string | null = null): Array<{ day: string; ml: number }> {
  const pad = (n: number) => String(n).padStart(2, "0");
  const key = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const out: Array<{ day: string; ml: number }> = [];
  const index = new Map<string, number>();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    if (since && key(d) < since) continue;
    index.set(key(d), out.length);
    out.push({ day: key(d), ml: 0 });
  }
  for (const r of records) {
    const at = index.get(key(new Date(r.at)));
    if (at !== undefined) out[at].ml += r.ml;
  }
  return out;
}

/** Did the person tick anything only a supporter can be sent? Used for the notice on the coach page. */
export function sharesChats(sections: readonly string[]): boolean {
  return sections.includes("aiChats");
}
