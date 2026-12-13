import { describe, expect, it } from "vitest";

import { orgNextSteps, parseTicked } from "@/lib/org/next-steps";
import type { PortalOverview } from "@/lib/org/model";

const access = (active: boolean) => ({ active, plan: null, status: active ? "active" : "none", periodEnd: null, inGrace: false, cancelAtPeriodEnd: false, source: null }) as PortalOverview["access"];
const programme = (live: boolean, report: boolean) =>
  ({ live: live ? { name: "X" } : null, features: { headcount: report, figures: false, challenge: false, workspace: false, pulse: false }, reportLinkOn: report }) as unknown as PortalOverview["programmes"][number];

describe("an organisation's next steps", () => {
  it("starts with nothing done", () => {
    expect(orgNextSteps({ access: access(false), programmes: [] }, new Set()).every((step) => !step.done)).toBe(true);
  });

  it("works out the portal's own steps and keeps the organisation's ticks", () => {
    const steps = orgNextSteps({ access: access(true), programmes: [programme(true, false)] }, new Set(["posters"]));
    const done = Object.fromEntries(steps.map((step) => [step.id, step.done]));
    expect(done).toEqual({ plan: true, programme: true, approved: true, report: false, posters: true, session: false, readReport: false });
  });

  it("does not let a tick mark a step the portal works out itself", () => {
    const steps = orgNextSteps({ access: access(false), programmes: [] }, new Set(["plan", "approved"]));
    expect(steps.find((step) => step.id === "plan")?.done).toBe(false);
    expect(parseTicked(["plan", "session", 3, "readReport"])).toEqual(new Set(["session", "readReport"]));
  });
});
