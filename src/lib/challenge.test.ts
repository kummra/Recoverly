import { describe, expect, it } from "vitest";

import { challengeProgress, dayKey, parseChallenge, startChallenge } from "@/lib/challenge";

const day = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h);

describe("the alcohol-free challenge", () => {
  it("starts today and reads back only valid challenges", () => {
    const c = startChallenge(7, day(2026, 12, 14));
    expect(c).toEqual({ start: "2026-12-14", length: 7 });
    expect(parseChallenge(JSON.stringify(c))).toEqual(c);
    expect(parseChallenge(null)).toBeNull();
    expect(parseChallenge("nope")).toBeNull();
    expect(parseChallenge(JSON.stringify({ start: "2026-12-14", length: 10 }))).toBeNull();
    expect(parseChallenge(JSON.stringify({ start: "2026-02-31", length: 7 }))).toBeNull();
  });

  it("counts days with nothing logged as kept, and a slip does not end it", () => {
    const c = { start: "2026-12-10", length: 7 as const };
    const records = [{ createdAt: day(2026, 12, 12, 21) }];
    const p = challengeProgress(c, records, day(2026, 12, 14))!;
    expect(p.dayNumber).toBe(5);
    expect(p.kept).toBe(3);
    expect(p.drank).toBe(1);
    expect(p.finished).toBe(false);
    expect(p.days.map((d) => d.state)).toEqual(["kept", "kept", "drank", "kept", "today", "ahead", "ahead"]);
  });

  it("marks today as drank once a drink is logged, and finishes after the last day", () => {
    const c = { start: "2026-12-01", length: 7 as const };
    expect(challengeProgress(c, [{ createdAt: day(2026, 12, 3) }], day(2026, 12, 3))!.days[2].state).toBe("drank");
    const done = challengeProgress(c, [], day(2026, 12, 9))!;
    expect(done.finished).toBe(true);
    expect(done.dayNumber).toBe(7);
    expect(done.kept).toBe(7);
  });

  it("uses local calendar days", () => {
    expect(dayKey(day(2026, 1, 5, 0))).toBe("2026-01-05");
    expect(challengeProgress({ start: "2026-12-20", length: 7 }, [], day(2026, 12, 14))).toBeNull();
  });
});
