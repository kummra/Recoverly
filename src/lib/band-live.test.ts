import { describe, expect, it } from "vitest";

import { BAND_LIVE, bandLiveSchema, isLiveFresh, startsAlcoholAlert } from "@/lib/band";

describe("band live readings", () => {
  it("accepts a pulse or no pulse, and one of the three alcohol states", () => {
    expect(bandLiveSchema.safeParse({ bpm: 72, alcohol: "clear" }).success).toBe(true);
    expect(bandLiveSchema.safeParse({ bpm: null, alcohol: "warming" }).success).toBe(true);
    expect(bandLiveSchema.safeParse({ bpm: 95, alcohol: "high" }).success).toBe(true);
  });

  it("refuses impossible pulses, unknown states, sensor numbers and anything extra", () => {
    expect(bandLiveSchema.safeParse({ bpm: 5, alcohol: "clear" }).success).toBe(false);
    expect(bandLiveSchema.safeParse({ bpm: 400, alcohol: "clear" }).success).toBe(false);
    expect(bandLiveSchema.safeParse({ bpm: 72.5, alcohol: "clear" }).success).toBe(false);
    expect(bandLiveSchema.safeParse({ bpm: 72, alcohol: "drunk" }).success).toBe(false);
    expect(bandLiveSchema.safeParse({ bpm: 72, alcohol: "clear", mq3: 2100 }).success).toBe(false);
    expect(bandLiveSchema.safeParse({ bpm: 72, alcohol: "clear", lat: 28.4 }).success).toBe(false);
    expect(bandLiveSchema.safeParse({ alcohol: "clear" }).success).toBe(false);
  });

  it("calls a reading live only while it is recent", () => {
    const now = Date.parse("2026-12-26T10:00:00Z");
    expect(isLiveFresh("2026-12-26T09:59:55Z", now)).toBe(true);
    expect(isLiveFresh(new Date(now - BAND_LIVE.staleAfterSeconds * 1000 - 1000).toISOString(), now)).toBe(false);
    expect(isLiveFresh(null, now)).toBe(false);
    expect(isLiveFresh("not a date", now)).toBe(false);
  });

  it("starts an alcohol alert only when alcohol is newly detected", () => {
    expect(startsAlcoholAlert("clear", "high")).toBe(true);
    expect(startsAlcoholAlert(null, "high")).toBe(true);
    expect(startsAlcoholAlert("warming", "high")).toBe(true);
    expect(startsAlcoholAlert("high", "high")).toBe(false);
    expect(startsAlcoholAlert("high", "clear")).toBe(false);
    expect(startsAlcoholAlert("clear", "clear")).toBe(false);
  });
});
