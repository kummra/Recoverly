import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/hooks/use-auth", () => ({ useAuth: () => ({ user: { uid: "u1" } }) }));

import { CareSpace } from "@/components/care-space";
import { ClinicTools } from "@/components/clinic-tools";
import { OrgNextSteps } from "@/components/portal/next-steps";
import type { PortalOverview } from "@/lib/org/model";

describe("a supporter's own pages", () => {
  it("shows My space: the check-in, limits, a conversation plan and an emergency plan with 112 and Tele-MANAS", () => {
    const html = renderToStaticMarkup(<CareSpace />);
    for (const text of ["My space", "How am I doing today?", "My limits", "Plan a hard conversation", "My emergency plan", "112", "14416", "Only you see this"]) {
      expect(html).toContain(text);
    }
    expect(html).toContain("/learn/helping-someone-who-drinks");
  });

  it("shows the clinic tools: AUDIT-C, FRAMES, and a handout that says sharing is the patient's choice", () => {
    const html = renderToStaticMarkup(<ClinicTools />);
    for (const text of ["Clinic tools", "AUDIT-C quick screen", "How often do you have a drink containing alcohol?", "Answer all three questions", "FRAMES", "Self-efficacy", "Handout for patients", "Your care does not depend on it", "48 hours"]) {
      expect(html).toContain(text);
    }
  });

  it("shows an organisation its next steps, with links to the toolkit for the steps still to do", () => {
    const overview = {
      access: { active: true, plan: null, status: "active", periodEnd: null, inGrace: false, cancelAtPeriodEnd: false, source: null },
      programmes: []
    } as unknown as PortalOverview;
    const html = renderToStaticMarkup(<OrgNextSteps overview={overview} uid="u1" />);
    expect(html).toContain("Your next steps");
    expect(html).toContain("1 of 7 done");
    expect(html).toContain("/partners/toolkit/poster");
    expect(html).toContain("/partners/toolkit/session-outline");
  });
});

import { DoctorQuestionsCard, StoppingSafelyCard } from "@/components/doctor-questions";

describe("withdrawal signs and questions for the doctor", () => {
  it("puts the emergency number first, then when to see a doctor today", () => {
    const html = renderToStaticMarkup(<StoppingSafelyCard />);
    for (const text of ["If they are stopping drinking", "Call 112 straight away if they:", "have a fit (seizure)", "Speak to a doctor today if they:", 'href="tel:112"', 'href="tel:14446"']) {
      expect(html).toContain(text);
    }
    expect(html.indexOf("Call 112 straight away")).toBeLessThan(html.indexOf("Speak to a doctor today"));
  });

  it("offers suggested questions to tick before any are chosen", () => {
    const html = renderToStaticMarkup(<DoctorQuestionsCard />);
    for (const text of ["Questions for the doctor", "Is it safe to stop drinking suddenly", "When should the next appointment be?", "Tick a question or add your own.", "Kept on this device only"]) {
      expect(html).toContain(text);
    }
    expect(html).not.toContain("Copy my questions");
  });
});
