import { describe, expect, it } from "vitest";

import { CHEERS, ASKS } from "@/lib/circle";
import { CRAVING_OUTCOMES, DRINK_TYPES } from "@/lib/schemas";
import { ASK_INDEX, CHEER_INDEX, DRINK_TYPE_INDEX, OUTCOME_INDEX, answer, line, watchDocId, watchRequestSchema, watchText, watchTime } from "@/lib/watch";

describe("watch text", () => {
  it("turns curly quotes, dashes, the rupee sign and accents into letters the band can draw", () => {
    expect(watchText("“I’m proud” – ₹500… José")).toBe("\"I'm proud\" - Rs 500... Jose");
  });
  it("keeps one line with no tabs, and marks letters it cannot draw", () => {
    expect(watchText("a\tb\nc")).toBe("a b c");
    expect(watchText("नमस्ते")).toMatch(/^\?+$/);
  });
  it("cuts long text with an ellipsis", () => {
    expect(watchText("x".repeat(50), 10)).toBe("xxxxxxx...");
  });
  it("builds tab-separated lines between OK and END", () => {
    expect(answer([line("P", "quit", 0, "Sam\tR", "why")])).toBe("OK\nP\tquit\t0\tSam R\twhy\nEND\n");
  });
});

describe("watch ids and times", () => {
  it("gives a band record the same id every time, so a resend overwrites itself", () => {
    expect(watchDocId("4f2a-99/x", "d17")).toBe("watch-4f2a99x-d17");
    expect(watchDocId("4f2a-99/x", "d17")).toBe(watchDocId("4f2a-99/x", "d17"));
  });
  it("keeps the band's time unless its clock looks wrong", () => {
    const now = Date.UTC(2026, 11, 13, 12);
    expect(watchTime(now / 1000 - 3600, now).getTime()).toBe(now - 3_600_000);
    expect(watchTime(now / 1000 + 86_400, now).getTime()).toBe(now);
    expect(watchTime(now / 1000 - 90 * 86_400, now).getTime()).toBe(now);
  });
});

describe("watch requests", () => {
  const at = 1_765_000_000;
  it("accepts a sync with drinks, cravings and a self-check", () => {
    const parsed = watchRequestSchema.safeParse({
      action: "sync",
      drinks: [{ id: "d1", at, ml: 330, type: "beer", mood: "stressed" }],
      cravings: [{ id: "c1", at, intensity: 4, outcome: "passed", secs: 180 }],
      audits: [{ id: "a1", at, answers: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0] }]
    });
    expect(parsed.success).toBe(true);
  });
  it("refuses anything else a band might add, such as a location or free text in a craving", () => {
    expect(watchRequestSchema.safeParse({ action: "sync", lat: 28.4 }).success).toBe(false);
    expect(watchRequestSchema.safeParse({ action: "sync", cravings: [{ id: "c1", at, intensity: 4, outcome: "passed", note: "hi" }] }).success).toBe(false);
    expect(watchRequestSchema.safeParse({ action: "sync", drinks: [{ id: "../x", at, ml: 330, type: "beer" }] }).success).toBe(false);
  });
  it("needs all 10 self-check answers", () => {
    expect(watchRequestSchema.safeParse({ action: "sync", audits: [{ id: "a1", at, answers: [1, 2] }] }).success).toBe(false);
  });
  it("accepts only the fixed asks for support", () => {
    expect(watchRequestSchema.safeParse({ action: "ask", ask: "call" }).success).toBe(true);
    expect(watchRequestSchema.safeParse({ action: "ask", ask: "none" }).success).toBe(true);
    expect(watchRequestSchema.safeParse({ action: "ask", ask: "come now" }).success).toBe(false);
  });
  it("limits a coach message", () => {
    expect(watchRequestSchema.safeParse({ action: "coach", text: "I'm craving" }).success).toBe(true);
    expect(watchRequestSchema.safeParse({ action: "coach", text: "x".repeat(301) }).success).toBe(false);
  });
});

describe("watch numbering", () => {
  // The band keeps the same lists in the same order (firmware: SaiyamOS.ino, DRINK_NAMES, CHEER_TEXT, ASK_TEXT).
  it("numbers drink types, outcomes, cheers and asks in the order the band expects", () => {
    expect(DRINK_TYPES.map((t) => DRINK_TYPE_INDEX[t])).toEqual([0, 1, 2, 3, 4]);
    expect([...DRINK_TYPES]).toEqual(["beer", "wine", "whiskey", "vodka", "other"]);
    expect([...CRAVING_OUTCOMES]).toEqual(["passed", "drank", "unresolved"]);
    expect(CRAVING_OUTCOMES.map((o) => OUTCOME_INDEX[o])).toEqual([0, 1, 2]);
    expect([...CHEERS]).toEqual(["proud", "thinking", "here", "dayAtATime", "talk", "together"]);
    expect(CHEERS.map((c) => CHEER_INDEX[c])).toEqual([0, 1, 2, 3, 4, 5]);
    expect([...ASKS]).toEqual(["call", "company", "checkIn"]);
    expect(ASKS.map((a) => ASK_INDEX[a])).toEqual([0, 1, 2]);
  });
});
