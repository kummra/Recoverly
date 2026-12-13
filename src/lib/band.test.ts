import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { BAND_EVENTS, BAND_PULSE_CODES, bandEventSchema } from "@/lib/band";
import { deviceRegisterSchema } from "@/lib/schemas";

describe("Saiyam band events", () => {
  it("accepts only a known event, and nothing else in the body", () => {
    expect(bandEventSchema.safeParse({ event: "sos" }).success).toBe(true);
    expect(bandEventSchema.safeParse({ event: "drunk" }).success).toBe(false);
    // No free text, numbers or location can ride along with an event.
    expect(bandEventSchema.safeParse({ event: "sos", lat: 28.4, lng: 77.0 }).success).toBe(false);
    expect(bandEventSchema.safeParse({ event: "breath_high", bac: 0.08 }).success).toBe(false);
  });

  it("gives every event exactly one pulse count, from 1 up", () => {
    const counts = Object.keys(BAND_PULSE_CODES).map(Number).sort((a, b) => a - b);
    expect(counts).toEqual(BAND_EVENTS.map((_, i) => i + 1));
    expect(new Set(Object.values(BAND_PULSE_CODES)).size).toBe(BAND_EVENTS.length);
  });

  it("matches the pulse counts written in the link board's firmware", () => {
    const ino = readFileSync(join(process.cwd(), "firmware/saiyam_link/saiyam_link.ino"), "utf8");
    for (const [count, event] of Object.entries(BAND_PULSE_CODES)) {
      expect(ino, `firmware should map ${count} pulses to ${event}`).toMatch(new RegExp(`case ${count}:\\s*return "${event}"`));
    }
  });

  it("lets a person register a band", () => {
    expect(deviceRegisterSchema.safeParse({ label: "My band", kind: "saiyam_band" }).success).toBe(true);
  });

  it("keeps band events readable only by their owner and writable only by the server", () => {
    const rules = readFileSync(join(process.cwd(), "firestore.rules"), "utf8");
    expect(rules).toMatch(/match \/bandEvents\/\{eventId\} \{\s*allow read: if isOwner\(userId\);\s*allow write: if false;/);
  });
});
