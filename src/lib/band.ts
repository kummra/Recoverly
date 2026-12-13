import { z } from "zod";

/**
 * The Saiyam band: the wrist band that is the hardware part of Recoverly.
 *
 * The band's main board runs PictoBlox and has no internet of its own. It tells a
 * second ESP32 (the "link board", `firmware/saiyam_link`) what happened by pulsing one
 * wire a set number of times, and the link board sends that event here with its device
 * token (`/api/device/event`). Only the kind of event is sent: never a location, never a
 * sensor number. A breath check is an estimate from an MQ-3, so it is stored as "clear"
 * or "high", never as a blood-alcohol figure.
 */
export const BAND_EVENTS = ["sos", "help", "breath_clear", "breath_high", "tamper", "safe"] as const;
export type BandEvent = (typeof BAND_EVENTS)[number];

/**
 * How many pulses on the link wire mean which event. The PictoBlox side and the link
 * board's firmware must use the same numbers; `band.test.ts` pins them, and the firmware
 * repeats them in a comment.
 */
export const BAND_PULSE_CODES: Record<number, BandEvent> = {
  1: "sos",
  2: "help",
  3: "breath_clear",
  4: "breath_high",
  5: "tamper",
  6: "safe"
};

/** What a band sends. Nothing else is accepted, so a band cannot store free text. */
export const bandEventSchema = z.object({ event: z.enum(BAND_EVENTS) }).strict();

/** How many recent events the settings card shows. */
export const BAND_RECENT_EVENTS = 20;

/** How many bands one account may link. */
export const BAND_MAX_PER_ACCOUNT = 3;

/** The i18n key for an event's name (written out in full so the i18n test can see each one used). */
const BAND_EVENT_KEYS: Record<BandEvent, string> = {
  sos: "band.event.sos",
  help: "band.event.help",
  breath_clear: "band.event.breath_clear",
  breath_high: "band.event.breath_high",
  tamper: "band.event.tamper",
  safe: "band.event.safe"
};

export function bandEventKey(event: BandEvent): string {
  return BAND_EVENT_KEYS[event];
}

/** Events that the person should notice first in the list. */
export function isUrgentBandEvent(event: BandEvent): boolean {
  return event === "sos" || event === "breath_high" || event === "tamper";
}
