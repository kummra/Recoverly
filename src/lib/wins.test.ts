import { describe, expect, it } from "vitest";

import { WINS_KEPT, WIN_MAX_LENGTH, addWin, dayOf, parseNote, parseWins, removeWin, winsThisWeek } from "@/lib/wins";

const today = new Date(2026, 11, 14, 10);

describe("small wins", () => {
  it("adds a trimmed win to the front with today's date and ignores blank text", () => {
    const one = addWin([], "  said no at the party  ", today);
    expect(one).toEqual([{ text: "said no at the party", day: "2026-12-14" }]);
    expect(addWin(one, "   ", today)).toEqual(one);
    expect(addWin(one, "walked instead", today)[0].text).toBe("walked instead");
  });

  it("cuts long text and keeps at most the newest wins", () => {
    expect(addWin([], "x".repeat(500), today)[0].text).toHaveLength(WIN_MAX_LENGTH);
    let wins = addWin([], "first", today);
    for (let i = 0; i < WINS_KEPT + 5; i++) wins = addWin(wins, `win ${i}`, today);
    expect(wins).toHaveLength(WINS_KEPT);
    expect(wins.some((w) => w.text === "first")).toBe(false);
  });

  it("reads stored wins safely, dropping anything malformed", () => {
    expect(parseWins(null)).toEqual([]);
    expect(parseWins("not json")).toEqual([]);
    expect(parseWins('{"text":"a"}')).toEqual([]);
    expect(parseWins(JSON.stringify([{ text: "ok", day: "2026-12-01" }, { text: 3, day: "2026-12-01" }, { text: "bad day", day: "yesterday" }, { text: " ", day: "2026-12-01" }]))).toEqual([
      { text: "ok", day: "2026-12-01" }
    ]);
  });

  it("removes one win and counts the last seven days", () => {
    const wins = [
      { text: "today", day: dayOf(today) },
      { text: "six days ago", day: "2026-12-08" },
      { text: "seven days ago", day: "2026-12-07" }
    ];
    expect(winsThisWeek(wins, today)).toBe(2);
    expect(removeWin(wins, 1).map((w) => w.text)).toEqual(["today", "seven days ago"]);
  });

  it("caps the note for a hard moment", () => {
    expect(parseNote(null)).toBe("");
    expect(parseNote("y".repeat(1000))).toHaveLength(600);
  });
});
