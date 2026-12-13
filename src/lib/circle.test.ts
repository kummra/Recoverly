import { describe, expect, it } from "vitest";

import {
  CHEERS,
  CIRCLE_PAGES,
  PAGE_FOR_ROLE,
  boardCounts,
  circlePagePath,
  monthChange,
  CIRCLE_PRESETS,
  CIRCLE_ROLES,
  CODE_ALPHABET,
  CODE_LENGTH,
  cleanCircleName,
  formatCircleCode,
  isCircleLinkId,
  newCircleCode,
  normaliseCircleCode
} from "@/lib/circle";
import { en } from "@/lib/i18n/en";

describe("link codes", () => {
  it("are 8 characters from an alphabet with no look-alikes", () => {
    for (const ch of "01OIL") expect(CODE_ALPHABET).not.toContain(ch);
    for (let i = 0; i < 200; i++) {
      const code = newCircleCode();
      expect(code).toHaveLength(CODE_LENGTH);
      for (const ch of code) expect(CODE_ALPHABET).toContain(ch);
    }
  });

  it("are read back however they were typed, and refuse anything else", () => {
    const code = newCircleCode();
    expect(normaliseCircleCode(formatCircleCode(code).toLowerCase())).toBe(code);
    expect(normaliseCircleCode(` ${code.slice(0, 4)} ${code.slice(4)} `)).toBe(code);
    expect(normaliseCircleCode("ABCD-EFG0")).toBeNull();
    expect(normaliseCircleCode("ABC")).toBeNull();
    expect(normaliseCircleCode(42)).toBeNull();
    expect(normaliseCircleCode("A".repeat(50))).toBeNull();
  });
});

describe("names and ids", () => {
  it("names are one cleaned line, without characters that could reorder text", () => {
    expect(cleanCircleName("  Dr.\n Mehta ")).toBe("Dr. Mehta");
    expect(cleanCircleName("a‮b")).toBe("a b");
    expect(cleanCircleName("x".repeat(100))).toHaveLength(40);
    expect(cleanCircleName(null)).toBe("");
  });

  it("link ids are 22 URL-safe characters", () => {
    expect(isCircleLinkId("A".repeat(22))).toBe(true);
    expect(isCircleLinkId("A".repeat(21))).toBe(false);
    expect(isCircleLinkId("../../etc/passwd/xxxxxx")).toBe(false);
  });
});

describe("what the screens offer", () => {
  it("never pre-ticks the person's own words, notes or plans", () => {
    for (const role of CIRCLE_ROLES) {
      for (const own of ["why", "notes", "plans"]) expect(CIRCLE_PRESETS[role] as readonly string[]).not.toContain(own);
    }
  });

  it("every role and every kind message has words in the dictionary", () => {
    for (const role of CIRCLE_ROLES) expect(en[`circle.role.${role}`]).toBeTruthy();
    for (const cheer of CHEERS) expect(en[`circle.cheer.${cheer}`]).toBeTruthy();
  });
});


describe("the pages for each kind of supporter", () => {
  it("every role has a page, and every page has a role", () => {
    expect(new Set(Object.values(PAGE_FOR_ROLE))).toEqual(new Set(CIRCLE_PAGES));
    expect(circlePagePath("supporter")).toBe("/circle/friend");
  });

  it("compares months only when there is something fair to compare", () => {
    const base = { v: 1 as const, createdAt: "2026-12-13T00:00:00.000Z" };
    const progress = (monthMl: number, previousMonthMl: number) => ({ ...base, progress: { since: null, checkIns: 1, monthMl, previousMonthMl, dailyAverageMl: 0, currentStreakDays: 0, longestStreakDays: 0, freeDaysThisMonth: 0, daysThisMonth: 1, weeklyGoalMl: null } });
    expect(monthChange(base)).toBeNull();
    expect(monthChange(progress(0, 0))).toBeNull();
    expect(monthChange(progress(500, 0))).toBeNull();
    expect(monthChange(progress(500, 1000))).toBe("less");
    expect(monthChange(progress(1000, 990))).toBe("same");
    expect(monthChange(progress(1500, 1000))).toBe("more");
  });

  it("counts the board the way the workspace does", () => {
    const now = 100 * 86_400_000;
    const day = 86_400_000;
    expect(boardCounts([{ updatedAt: now - day, expiresAt: now + 29 * day }, { updatedAt: now - 20 * day, expiresAt: now + 3 * day }], now)).toEqual({ sharing: 2, recent: 1, ending: 1 });
  });
});
