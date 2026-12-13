import { describe, expect, it } from "vitest";

import {
  OFFER_LINES,
  alcoholThisWeek,
  gramsOfAlcohol,
  parseDrinkFreeDays,
  parseMyLine,
  planWeek,
  serveStandardDrinks,
  startOfWeek,
  toggleDay
} from "@/lib/drink-tools";

// Wednesday 16 Dec 2026, 18:00 local time.
const NOW = new Date(2026, 11, 16, 18, 0, 0);
const at = (day: number, hour = 20) => new Date(2026, 11, day, hour, 0, 0);

describe("alcohol in standard drinks", () => {
  it("knows what common serves hold", () => {
    expect(serveStandardDrinks(30, "whiskey")).toBe(1);
    expect(serveStandardDrinks(60, "whiskey")).toBe(2);
    expect(serveStandardDrinks(650, "beer")).toBe(2.6);
    expect(serveStandardDrinks(750, "wine")).toBe(7.1);
  });

  it("does not guess the strength of other drinks", () => {
    expect(gramsOfAlcohol(100, "other")).toBeNull();
    expect(gramsOfAlcohol(0, "beer")).toBeNull();
  });

  it("counts only this week, from Monday, by type", () => {
    const week = alcoholThisWeek(
      [
        { quantity: 650, type: "beer", createdAt: at(14) },
        { quantity: 60, type: "whiskey", createdAt: at(15) },
        { quantity: 200, type: "other", createdAt: at(15) },
        { quantity: 650, type: "beer", createdAt: at(13) } // Sunday of last week
      ],
      NOW
    );
    expect(week.byType.map((r) => r.type)).toEqual(["beer", "whiskey"]);
    expect(week.standard).toBe(4.6);
    expect(week.grams).toBe(46);
    expect(week.otherMl).toBe(200);
  });

  it("starts the week on Monday", () => {
    expect(startOfWeek(NOW).getDate()).toBe(14);
    expect(startOfWeek(new Date(2026, 11, 20, 23)).getDate()).toBe(14); // Sunday belongs to the same week
  });
});

describe("drink-free days", () => {
  it("parses only valid weekdays, once each, in order", () => {
    expect(parseDrinkFreeDays("[6,0,0,9,-1,2.5,\"1\",3]")).toEqual([0, 3, 6]);
    expect(parseDrinkFreeDays("not json")).toEqual([]);
    expect(parseDrinkFreeDays(null)).toEqual([]);
  });

  it("toggles a day on and off", () => {
    expect(toggleDay([0, 2], 1)).toEqual([0, 1, 2]);
    expect(toggleDay([0, 1, 2], 1)).toEqual([0, 2]);
  });

  it("marks planned days kept, drank, today or planned from the logs", () => {
    // Plan: Mon, Tue, Wed (today), Fri. A drink on Tuesday.
    const { week, kept, planned } = planWeek([0, 1, 2, 4], [{ createdAt: at(15) }], NOW);
    expect(week.map((d) => d.state)).toEqual(["kept", "drank", "today", "free", "planned", "free", "free"]);
    expect(kept).toBe(1);
    expect(planned).toBe(4);
  });

  it("shows today as drank once a drink is logged today", () => {
    const { week } = planWeek([2], [{ createdAt: at(16, 13) }], NOW);
    expect(week[2].state).toBe("drank");
  });
});

describe("what to say when offered a drink", () => {
  it("keeps only a known line", () => {
    expect(parseMyLine(OFFER_LINES.wedding[0])).toBe(OFFER_LINES.wedding[0]);
    expect(parseMyLine("tools.somethingElse")).toBeNull();
    expect(parseMyLine("<script>")).toBeNull();
    expect(parseMyLine(null)).toBeNull();
  });
});
