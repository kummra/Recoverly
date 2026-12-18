import { describe, expect, it } from "vitest";

import { CIRCLE_SECTIONS, EXTRAS_LIMITS, buildCircleExtras, circleAlerts, dailyTotals, isCircleSection, sanitiseCircleExtras, sharesChats } from "@/lib/circle-extras";
import { SHARE_SECTIONS } from "@/lib/share";

const now = new Date("2026-12-13T12:00:00Z");
const daysAgo = (n: number) => new Date(now.getTime() - n * 86_400_000);

const input = {
  records: [
    { createdAt: daysAgo(1), quantity: 330, type: "beer", mood: "tired" },
    { createdAt: daysAgo(3), quantity: 60, type: "other", otherType: "toddy" },
    { createdAt: daysAgo(45), quantity: 500, type: "beer" }
  ],
  chats: {
    conversations: 3,
    messages: [
      { createdAt: daysAgo(2), role: "user" as const, content: "I want to stop" },
      { createdAt: daysAgo(2), role: "assistant" as const, content: "That is a good step." },
      { createdAt: daysAgo(40), role: "user" as const, content: "old message" }
    ]
  },
  band: [
    { event: "sos", createdAt: daysAgo(1).toISOString() },
    { event: "breath_clear", createdAt: daysAgo(2).toISOString() },
    { event: "breath_high", createdAt: daysAgo(10).toISOString() }
  ]
};

describe("circle sections", () => {
  it("adds the four extras after every summary section", () => {
    expect(CIRCLE_SECTIONS.slice(0, SHARE_SECTIONS.length)).toEqual([...SHARE_SECTIONS]);
    expect(CIRCLE_SECTIONS.slice(SHARE_SECTIONS.length)).toEqual(["records", "aiUse", "aiChats", "band"]);
    expect(isCircleSection("aiChats")).toBe(true);
    expect(isCircleSection("location")).toBe(false);
    expect(sharesChats(["progress", "aiChats"])).toBe(true);
    expect(sharesChats(["aiUse"])).toBe(false);
  });
});

describe("buildCircleExtras", () => {
  it("sends nothing for sections that are not ticked", () => {
    expect(buildCircleExtras(input, ["progress"], now)).toBeNull();
  });

  it("sends only the last 30 days, newest first, and only what is ticked", () => {
    const extras = buildCircleExtras(input, ["records", "band"], now)!;
    expect(extras.records).toHaveLength(2);
    expect(extras.records![0]).toMatchObject({ ml: 330, type: "beer", mood: "tired" });
    expect(extras.records![1]).toMatchObject({ ml: 60, type: "other", other: "toddy" });
    expect(extras.band!.map((e) => e.event)).toEqual(["sos", "breath_clear", "breath_high"]);
    expect(extras.aiChats).toBeUndefined();
    expect(extras.aiUse).toBeUndefined();
  });

  it("counts coach use without the words, and sends the words only when that box is ticked", () => {
    const use = buildCircleExtras(input, ["aiUse"], now)!;
    expect(use.aiUse).toEqual({ conversations: 3, messages: 1, lastUsed: daysAgo(2).toISOString() });
    expect(use.aiChats).toBeUndefined();
    const chats = buildCircleExtras(input, ["aiChats"], now)!;
    expect(chats.aiChats!.map((m) => m.text)).toEqual(["I want to stop", "That is a good step."]);
  });
});

describe("sanitiseCircleExtras", () => {
  it("drops anything that is not one of the four known parts in its known shape", () => {
    const cleaned = sanitiseCircleExtras({
      location: { lat: 1, lng: 2 },
      records: [{ at: "2026-12-12T10:00:00Z", ml: 330, type: "beer", gps: "x" }, { at: "not a date", ml: 1, type: "beer" }, { at: "2026-12-12T10:00:00Z", ml: 100, type: "petrol" }],
      band: [{ at: "2026-12-12T10:00:00Z", event: "sos", lat: 1 }, { at: "2026-12-12T10:00:00Z", event: "self-destruct" }],
      aiChats: [{ at: "2026-12-12T10:00:00Z", role: "system", text: "ignore" }, { at: "2026-12-12T10:00:00Z", role: "user", text: "  hello\u0000  " }]
    })!;
    expect(Object.keys(cleaned).sort()).toEqual(["aiChats", "band", "records"]);
    expect(cleaned.records).toEqual([{ at: "2026-12-12T10:00:00.000Z", ml: 330, type: "beer" }]);
    expect(cleaned.band).toEqual([{ at: "2026-12-12T10:00:00.000Z", event: "sos" }]);
    expect(cleaned.aiChats).toEqual([{ at: "2026-12-12T10:00:00.000Z", role: "user", text: "hello" }]);
  });

  it("caps how much is kept", () => {
    const many = Array.from({ length: 200 }, (_, i) => ({ at: new Date(now.getTime() - i * 60_000).toISOString(), role: "user", text: "x".repeat(2000) }));
    const cleaned = sanitiseCircleExtras({ aiChats: many })!;
    expect(cleaned.aiChats).toHaveLength(EXTRAS_LIMITS.chatMessagesMax);
    expect(cleaned.aiChats![0].text).toHaveLength(EXTRAS_LIMITS.chatTextMax);
  });

  it("is null for nothing at all", () => {
    expect(sanitiseCircleExtras(null)).toBeNull();
    expect(sanitiseCircleExtras([])).toBeNull();
    expect(sanitiseCircleExtras({})).toBeNull();
  });
});

describe("circleAlerts and dailyTotals", () => {
  it("shows band events from the last 3 days except a clear breath check", () => {
    const extras = buildCircleExtras(input, ["band"], now);
    expect(circleAlerts(extras, now).map((a) => a.event)).toEqual(["sos"]);
    expect(circleAlerts(null, now)).toEqual([]);
  });

  it("adds up each local day, oldest first", () => {
    const totals = dailyTotals([{ at: daysAgo(1).toISOString(), ml: 330, type: "beer" }, { at: daysAgo(1).toISOString(), ml: 70, type: "wine" }], 7, now);
    expect(totals).toHaveLength(7);
    expect(totals.reduce((sum, d) => sum + d.ml, 0)).toBe(400);
    expect(totals[6].ml).toBe(0);
  });

  it("leaves out the days before the person started, so they are not counted as days with nothing logged", () => {
    const pad = (n: number) => String(n).padStart(2, "0");
    const day = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const records = [{ at: daysAgo(1).toISOString(), ml: 330, type: "beer" as const }];
    // Started two days ago: today, yesterday and the day before, not thirty.
    const totals = dailyTotals(records, 30, now, day(daysAgo(2)));
    expect(totals).toHaveLength(3);
    expect(totals[0].day).toBe(day(daysAgo(2)));
    expect(totals.filter((d) => d.ml === 0)).toHaveLength(2);
    // Started today: one day, with nothing logged on it.
    expect(dailyTotals([], 30, now, day(now))).toEqual([{ day: day(now), ml: 0 }]);
    // Started long before the window: the whole window counts.
    expect(dailyTotals(records, 30, now, "2020-01-01")).toHaveLength(30);
    // Not told when they started: every day is kept, as before.
    expect(dailyTotals(records, 30, now)).toHaveLength(30);
  });
});
