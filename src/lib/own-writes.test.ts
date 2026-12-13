import { describe, expect, it } from "vitest";

import { parseOwnWrite } from "@/lib/own-writes";

describe("parseOwnWrite", () => {
  it("accepts an aim to stop (0 ml, quit) and stores empty fields as null", () => {
    expect(parseOwnWrite({ kind: "profile", data: { goalWeeklyMl: 0, goalType: "quit" } })).toEqual({
      kind: "profile",
      fields: { goalWeeklyMl: 0, goalType: "quit", reminderTime: null, motivation: null, displayName: null }
    });
  });

  it("accepts a cutting-down goal with a reason", () => {
    const write = parseOwnWrite({ kind: "profile", data: { goalWeeklyMl: 750, goalType: "reduce", motivation: "  my kids " } });
    expect(write).toMatchObject({ kind: "profile", fields: { goalWeeklyMl: 750, goalType: "reduce", motivation: "my kids" } });
  });

  it("refuses goals out of range or of an unknown kind", () => {
    expect(parseOwnWrite({ kind: "profile", data: { goalWeeklyMl: 5001 } })).toBeNull();
    expect(parseOwnWrite({ kind: "profile", data: { goalWeeklyMl: -1 } })).toBeNull();
    expect(parseOwnWrite({ kind: "profile", data: { goalWeeklyMl: 10, goalType: "never" } })).toBeNull();
    expect(parseOwnWrite({ kind: "profile", data: { goalWeeklyMl: 10, reminderTime: "25:00" } })).toBeNull();
  });

  it("accepts a drink and refuses extra fields or a made-up type", () => {
    expect(parseOwnWrite({ kind: "drink", data: { quantity: 330, type: "beer" } })).toEqual({
      kind: "drink",
      collection: "drinkRecords",
      fields: { quantity: 330, type: "beer", otherType: null, mood: null }
    });
    expect(parseOwnWrite({ kind: "drink", data: { quantity: 330, type: "beer", uid: "someone-else" } })).toBeNull();
    expect(parseOwnWrite({ kind: "drink", data: { quantity: 330, type: "rum" } })).toBeNull();
    expect(parseOwnWrite({ kind: "drink", data: { quantity: 0, type: "beer" } })).toBeNull();
  });

  it("accepts a self-check result and a craving", () => {
    expect(parseOwnWrite({ kind: "audit", data: { score: 9, zone: "hazardous", answers: { q1: 2, q2: 1 } } })).toMatchObject({ collection: "auditResults" });
    expect(parseOwnWrite({ kind: "audit", data: { score: 41, zone: "low", answers: {} } })).toBeNull();
    expect(parseOwnWrite({ kind: "craving", data: { intensity: 3, outcome: "passed", secondsElapsed: 120 } })).toEqual({
      kind: "craving",
      collection: "cravingEvents",
      fields: { intensity: 3, outcome: "passed", trigger: null, secondsElapsed: 120 }
    });
    expect(parseOwnWrite({ kind: "craving", data: { intensity: 6, outcome: "passed" } })).toBeNull();
  });

  it("starts a coach conversation with a title, and clears conversations", () => {
    expect(parseOwnWrite({ kind: "chat", data: { title: "New chat" } })).toEqual({ kind: "chat", collection: "aiChats", fields: { title: "New chat" } });
    expect(parseOwnWrite({ kind: "chat", data: { title: "" } })).toBeNull();
    expect(parseOwnWrite({ kind: "clear-chats", data: {} })).toEqual({ kind: "clear-chats" });
  });

  it("refuses anything else", () => {
    expect(parseOwnWrite(null)).toBeNull();
    expect(parseOwnWrite({ kind: "deviceStatus", data: {} })).toBeNull();
    expect(parseOwnWrite({ data: { goalWeeklyMl: 0 } })).toBeNull();
  });
});
