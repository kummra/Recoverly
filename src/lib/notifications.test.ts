import { describe, expect, it } from "vitest";

import { LATE_MS, msUntilNext, reminderAction } from "@/lib/notifications";

describe("msUntilNext", () => {
  const at = (h: number, m: number) => new Date(2026, 7, 6, h, m, 0, 0);

  it("returns time until later today", () => {
    expect(msUntilNext("21:00", at(20, 0))).toBe(60 * 60 * 1000);
  });

  it("rolls over to tomorrow when the time has passed", () => {
    const ms = msUntilNext("09:00", at(20, 0));
    expect(ms).toBe(13 * 60 * 60 * 1000);
  });

  it("rolls over when the time is exactly now (never fires instantly)", () => {
    expect(msUntilNext("20:00", at(20, 0))).toBe(24 * 60 * 60 * 1000);
  });

  it("rejects a malformed time", () => {
    expect(msUntilNext("25:00", at(10, 0))).toBeNull();
    expect(msUntilNext("9pm", at(10, 0))).toBeNull();
    expect(msUntilNext("", at(10, 0))).toBeNull();
  });

  it("never returns a negative delay", () => {
    for (const t of ["00:00", "12:30", "23:59"]) {
      const ms = msUntilNext(t, at(13, 15));
      expect(ms).not.toBeNull();
      expect(ms as number).toBeGreaterThan(0);
    }
  });
});

describe("reminderAction", () => {
  const due = new Date(2026, 7, 6, 21, 0, 0).getTime();

  it("waits until the time comes, then shows the reminder", () => {
    expect(reminderAction(due, due - 1)).toBe("wait");
    expect(reminderAction(due, due)).toBe("show");
    expect(reminderAction(due, due + 30_000)).toBe("show");
  });

  it("still shows it a little late, because a sleeping laptop or a throttled tab wakes up late", () => {
    expect(reminderAction(due, due + LATE_MS)).toBe("show");
  });

  it("drops it when it is hours late, rather than nudging at an odd hour", () => {
    expect(reminderAction(due, due + LATE_MS + 1)).toBe("skip");
    expect(reminderAction(due, due + 10 * 60 * 60 * 1000)).toBe("skip");
  });
});
