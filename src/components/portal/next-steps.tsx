"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckCircle2, Circle } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { MANUAL_ORG_STEPS, type OrgStepId, orgNextSteps, orgStepsKey, parseTicked } from "@/lib/org/next-steps";
import type { PortalOverview } from "@/lib/org/model";

const LINK = "font-medium text-emerald-700 underline underline-offset-2 dark:text-emerald-300";

const STEP_TEXT: Record<OrgStepId, { title: string; body: string; href?: string; linkText?: string }> = {
  plan: { title: "Choose a plan when you need more", body: "The free plan gives you one programme code with a poster. A plan adds more codes, the monthly report, your logo and local referrals. Recoverly stays free for the people who use it." },
  programme: { title: "Create a programme", body: "Give it your organisation's name, a short welcome and the support contacts your people should see." },
  approved: { title: "Wait for the words to be approved", body: "We read every programme before people can join it, usually within a working day." },
  report: { title: "Turn on the monthly report", body: "Only anonymous totals of 20 people or more, never who joined. Switch it on in the programme below." },
  posters: { title: "Put up posters and share the join link", body: "Posters carry the code and a QR code. Put them where people can scan them privately.", href: "/partners/toolkit/poster", linkText: "Open the poster maker" },
  session: { title: "Run a short session", body: "Fifteen minutes is enough to explain what the app is, and that nobody can see what anyone logs.", href: "/partners/toolkit/session-outline", linkText: "Open the session outline" },
  readReport: { title: "Read your first monthly report", body: "It arrives once 20 or more people are counted. Use it to plan the next month, not to find anyone.", href: "/partners/toolkit/manager-guide", linkText: "Read the manager guide" }
};

function readTicked(uid: string): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(orgStepsKey(uid));
    return parseTicked(raw ? (JSON.parse(raw) as unknown) : null);
  } catch {
    return new Set();
  }
}

/** "Your next steps" for an organisation: worked out from the portal, plus three steps ticked on this device only. */
export function OrgNextSteps({ overview, uid }: { overview: PortalOverview; uid: string }) {
  const [ticked, setTicked] = useState<Set<string>>(() => readTicked(uid));
  const steps = orgNextSteps(overview, ticked);
  const doneCount = steps.filter((step) => step.done).length;

  const toggle = (id: OrgStepId) => {
    const next = new Set(ticked);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setTicked(next);
    try {
      window.localStorage.setItem(orgStepsKey(uid), JSON.stringify([...next]));
    } catch {
      /* the tick still shows for this visit */
    }
  };

  return (
    <section aria-labelledby="next-steps-heading" className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="next-steps-heading" className="text-xl font-semibold">
          Your next steps
        </h2>
        <p className="text-sm text-muted-foreground">
          {doneCount} of {steps.length} done
        </p>
      </div>
      <Card>
        <CardContent className="py-5">
          <ol className="space-y-4">
            {steps.map((step) => {
              const text = STEP_TEXT[step.id];
              const manual = (MANUAL_ORG_STEPS as readonly string[]).includes(step.id);
              const Icon = step.done ? CheckCircle2 : Circle;
              return (
                <li key={step.id} className="flex items-start gap-3">
                  {manual ? (
                    <button type="button" onClick={() => toggle(step.id)} aria-pressed={step.done} aria-label={`${text.title}: ${step.done ? "done" : "not done yet"}`} className="mt-0.5 shrink-0">
                      <Icon className={`h-5 w-5 ${step.done ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"}`} aria-hidden />
                    </button>
                  ) : (
                    <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${step.done ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"}`} aria-hidden />
                  )}
                  <div className="space-y-1">
                    <p className={`text-sm font-medium ${step.done ? "text-muted-foreground line-through" : ""}`}>{text.title}</p>
                    {!step.done && <p className="text-sm leading-relaxed text-body">{text.body}</p>}
                    {!step.done && text.href && (
                      <Link href={text.href} className={`text-sm ${LINK}`}>
                        {text.linkText}
                      </Link>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
          <p className="mt-4 text-xs text-muted-foreground">The last three are ticked by you, on this device only. Everything else updates by itself.</p>
        </CardContent>
      </Card>
    </section>
  );
}
