import { z } from "zod";

import { ASKS, CHEERS, type Ask, type Cheer, type CircleRole } from "@/lib/circle";
import { CRAVING_OUTCOMES, DRINK_TYPES } from "@/lib/schemas";

/**
 * The Saiyam watch: the Recoverly app made small for the band's 128x64 screen and three buttons.
 *
 * The band runs Saiyam OS on its main ESP32 and joins the wearer's phone hotspot. It talks to
 * `/api/device/watch` with the device token minted in Settings (the same token a link board uses),
 * never with an account password. It can:
 * - "sync": send the drinks, cravings and self-checks logged on the band, and get back what the
 *   watch shows: goal, recent drinks (from any device), craving and self-check history, supporters'
 *   messages, the person's ask for support, and their programme card.
 * - "coach": send one message to the recovery coach and get a short reply.
 * - "ask": ask everyone they share with for support, or take the ask back.
 *
 * Answers are plain text lines (tab between fields, ASCII only), because the band has a small
 * screen font with no other letters and no room for a JSON library.
 */

/** How much the band may send in one sync, and how much history comes back. */
export const WATCH_LIMITS = {
  sendDrinks: 50,
  sendCravings: 30,
  sendAudits: 5,
  backDrinks: 200,
  backDays: 400,
  backCravings: 60,
  backAudits: 6,
  backSupporters: 10,
  coachChars: 300,
  replyChars: 900,
  /** A band's clock may be wrong: older times than this, or times in the future, are saved as "now". */
  oldestDays: 45
} as const;

const bandId = z.string().regex(/^[a-z]\d{1,9}$/);
const epoch = z.number().int().min(1_600_000_000).max(4_000_000_000);

export const watchSyncSchema = z
  .object({
    action: z.literal("sync"),
    drinks: z
      .array(
        z
          .object({
            id: bandId,
            at: epoch,
            ml: z.number().int().min(1).max(5000),
            type: z.enum(DRINK_TYPES),
            mood: z.string().trim().max(40).optional()
          })
          .strict()
      )
      .max(WATCH_LIMITS.sendDrinks)
      .default([]),
    cravings: z
      .array(
        z
          .object({
            id: bandId,
            at: epoch,
            intensity: z.number().int().min(1).max(5),
            outcome: z.enum(CRAVING_OUTCOMES),
            secs: z.number().int().min(0).max(7200).optional()
          })
          .strict()
      )
      .max(WATCH_LIMITS.sendCravings)
      .default([]),
    audits: z
      .array(
        z
          .object({
            id: bandId,
            at: epoch,
            /** The answer index for each of the 10 questions, in order. The server scores them. */
            answers: z.array(z.number().int().min(0).max(4)).length(10)
          })
          .strict()
      )
      .max(WATCH_LIMITS.sendAudits)
      .default([]),
    /** A programme code typed on the band's setup page, to show the programme's card. */
    programme: z.string().trim().max(20).optional()
  })
  .strict();

export const watchCoachSchema = z
  .object({
    action: z.literal("coach"),
    text: z.string().trim().min(1).max(WATCH_LIMITS.coachChars),
    chat: z.string().regex(/^[A-Za-z0-9-]{1,64}$/).optional()
  })
  .strict();

export const watchAskSchema = z
  .object({
    action: z.literal("ask"),
    ask: z.enum([...ASKS, "none"] as const)
  })
  .strict();

export const watchRequestSchema = z.discriminatedUnion("action", [watchSyncSchema, watchCoachSchema, watchAskSchema]);
export type WatchRequest = z.infer<typeof watchRequestSchema>;

/** The id a band record is saved under, so sending it twice (a lost answer) never makes a copy. */
export function watchDocId(deviceId: string, id: string): string {
  return `watch-${deviceId.replace(/[^A-Za-z0-9]/g, "").slice(0, 12)}-${id}`;
}

/** The time to save a band record at: its own time, unless the band's clock looks wrong. */
export function watchTime(at: number, nowMs: number): Date {
  const ms = at * 1000;
  if (ms > nowMs + 10 * 60_000 || ms < nowMs - WATCH_LIMITS.oldestDays * 86_400_000) return new Date(nowMs);
  return new Date(ms);
}

const REPLACEMENTS: Array<[RegExp, string]> = [
  [/[‘’‚′]/g, "'"],
  [/[“”„″]/g, '"'],
  [/[–—−]/g, "-"],
  [/…/g, "..."],
  [/₹/g, "Rs "],
  [/[•·]/g, "-"],
  [/ /g, " "]
];

/**
 * Text the band can show: ASCII only, one line, no tabs. Letters the band's font cannot draw
 * become "?", so nothing is silently dropped.
 */
export function watchText(value: unknown, max = 200): string {
  if (typeof value !== "string") return "";
  let s = value.normalize("NFKD").replace(/[̀-ͯ]/g, "");
  for (const [re, to] of REPLACEMENTS) s = s.replace(re, to);
  s = s.replace(/[\t\r\n]+/g, " ").replace(/[^\x20-\x7e]/g, "?").replace(/\s+/g, " ").trim();
  return s.length > max ? `${s.slice(0, max - 3).trimEnd()}...` : s;
}

/** One answer line: a tag, then its fields, joined by tabs. */
export function line(tag: string, ...fields: Array<string | number>): string {
  return [tag, ...fields.map((f) => (typeof f === "number" ? String(Math.round(f)) : watchText(f, 2000)))].join("\t");
}

export function answer(lines: string[]): string {
  return ["OK", ...lines, "END", ""].join("\n");
}

export const DRINK_TYPE_INDEX: Record<string, number> = Object.fromEntries(DRINK_TYPES.map((t, i) => [t, i]));
export const OUTCOME_INDEX: Record<string, number> = Object.fromEntries(CRAVING_OUTCOMES.map((o, i) => [o, i]));
export const AUDIT_ZONE_INDEX: Record<string, number> = { low: 0, hazardous: 1, harmful: 2, "possible-dependence": 3 };
export const ROLE_INDEX: Record<CircleRole, number> = { family: 0, supporter: 1, doctor: 2 };
export const CHEER_INDEX: Record<Cheer, number> = Object.fromEntries(CHEERS.map((c, i) => [c, i])) as Record<Cheer, number>;
export const ASK_INDEX: Record<Ask, number> = Object.fromEntries(ASKS.map((a, i) => [a, i])) as Record<Ask, number>;

/** The coach's extra rule on the watch, added after its usual rules. */
export const WATCH_COACH_RULE =
  "The person is reading your reply on a tiny watch screen. Answer in at most 60 words, in plain sentences, with no lists, headings, emoji or markdown.";
