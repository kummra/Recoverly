/**
 * "Your next steps" on the organisation portal: what is left to do to get a programme in front of people, worked out
 * from what the portal already knows (a plan, a programme, approved words, the monthly report), plus three steps only
 * the organisation can do (put up posters, run a session, read the report). Those three are ticked on this device only.
 */
import type { PortalOverview } from "@/lib/org/model";

export const ORG_STEP_IDS = ["plan", "programme", "approved", "report", "posters", "session", "readReport"] as const;
export type OrgStepId = (typeof ORG_STEP_IDS)[number];

/** Steps the portal cannot see happen: the organisation ticks them, on this device. */
export const MANUAL_ORG_STEPS: readonly OrgStepId[] = ["posters", "session", "readReport"];

export type OrgStep = { id: OrgStepId; done: boolean };

export function orgNextSteps(overview: Pick<PortalOverview, "access" | "programmes">, ticked: ReadonlySet<string>): OrgStep[] {
  const { access, programmes } = overview;
  const auto: Record<Exclude<OrgStepId, "posters" | "session" | "readReport">, boolean> = {
    plan: access.active,
    programme: programmes.length > 0,
    approved: programmes.some((programme) => programme.live !== null),
    report: programmes.some((programme) => programme.features.headcount && programme.reportLinkOn)
  };
  return ORG_STEP_IDS.map((id) => ({ id, done: id in auto ? auto[id as keyof typeof auto] : ticked.has(id) }));
}

export const orgStepsKey = (uid: string) => `recoverly:org-steps:${uid}`;

export function parseTicked(raw: unknown): Set<string> {
  if (!Array.isArray(raw)) return new Set();
  return new Set(raw.filter((id): id is string => typeof id === "string" && (MANUAL_ORG_STEPS as readonly string[]).includes(id)));
}
