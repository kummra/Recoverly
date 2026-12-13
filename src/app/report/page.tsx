"use client";

import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { CalendarPlus, Printer } from "lucide-react";

import { PlanItem } from "@/components/plan-list";
import { ProtectedRoute } from "@/components/protected-route";
import { useT } from "@/components/i18n-provider";
import { CircleShare } from "@/components/circle-share";
import { ShareSummary } from "@/components/share-summary";
import { buildAppointmentIcs } from "@/lib/ics";
import { SupporterMessage } from "@/components/supporter-message";
import { WorkspaceShare } from "@/components/workspace-share";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import {
  buildAnalytics,
  buildProgress,
  buildTriggerInsights
} from "@/lib/analytics";
import { AUDIT_MAX_SCORE, interpretAudit } from "@/lib/audit";
import {
  type AuditRecord,
  type CravingEvent,
  type DrinkRecord,
  type UserProfile,
  getAuditResults,
  getCravingEvents,
  getDrinkRecords,
  getUserProfile
} from "@/lib/firestore";
import { type Plan, loadPlans } from "@/lib/plans";
import type { ShareFacts } from "@/lib/share";

/** What someone may write for their appointment. A page of notes is not a summary. */
const MAX_NOTES = 1000;

/**
 * A one-page summary to take to a doctor or counsellor.
 *
 * Printed via the browser (no PDF dependency): "Save as PDF" in the print
 * dialog produces the file. Print styles hide the app chrome so the sheet
 * contains only the clinical summary.
 *
 * This reports what the user logged. It draws no clinical conclusions — that is
 * the clinician's job, and the footer says so.
 *
 * "Get ready for your appointment" lets the person add what they want to say or
 * ask, and (if they choose) the plans they wrote for hard moments. Both exist
 * only on this page and in the printout: the notes are never saved or sent, and
 * the plans stay where they always were (this device) unless the person chooses to
 * put them on a sheet of paper they hand over. Plans are off by default.
 */
export default function ReportPage() {
  return (
    <ProtectedRoute>
      <ReportContent />
    </ProtectedRoute>
  );
}

function ReportContent() {
  const t = useT();
  // Streaks read as "3 days" / "1 day"; the unit keys already exist for the dashboard.
  const days = (n: number) =>
    `${n} ${t(n === 1 ? "dashboard.dayUnit" : "dashboard.daysUnit")}`;
  const { user } = useAuth();
  const [records, setRecords] = useState<DrinkRecord[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [audits, setAudits] = useState<AuditRecord[]>([]);
  const [cravings, setCravings] = useState<CravingEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState("");
  const [plans, setPlans] = useState<Plan[]>([]);
  const [includePlans, setIncludePlans] = useState(false);
  const [apptAt, setApptAt] = useState("");

  /** Saves a calendar file on this device. Nothing about it is sent anywhere. */
  const saveAppointment = () => {
    const start = new Date(apptAt);
    if (Number.isNaN(start.getTime())) return;
    const ics = buildAppointmentIcs({ start, title: t("report.apptTitle") });
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "appointment.ics";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  // Plans live only in this browser; read them after mount.
  useEffect(() => {
    setPlans(user ? loadPlans(user.uid) : []);
  }, [user?.uid]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    Promise.all([
      getDrinkRecords(user.uid),
      getUserProfile(user.uid),
      getAuditResults(user.uid).catch(() => [] as AuditRecord[]),
      getCravingEvents(user.uid).catch(() => [] as CravingEvent[])
    ])
      .then(([r, p, a, c]) => {
        if (cancelled) return;
        setRecords(r);
        setProfile(p);
        setAudits(a);
        setCravings(c);
      })
      .catch(() => undefined)
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [user?.uid]);

  const summary = useMemo(() => buildAnalytics(records), [records]);
  const progress = useMemo(() => buildProgress(records), [records]);
  const triggers = useMemo(() => buildTriggerInsights(records), [records]);
  const latestAudit = audits.length ? audits[audits.length - 1] : null;

  // What the "Share a summary" card may put in a link, as plain values. It takes only what
  // the person ticks, and never the account (no email, no display name): see lib/share.ts.
  const facts = useMemo<ShareFacts>(
    () => ({
      recordsSince: records.length ? records[0].createdAt : null,
      totalLogged: records.length,
      monthMl: summary.currentMonthTotal,
      previousMonthMl: summary.previousMonthTotal,
      dailyAverageMl: summary.dailyAverage,
      currentStreakDays: progress.currentStreakDays,
      longestStreakDays: progress.longestStreakDays,
      freeDaysThisMonth: progress.alcoholFreeDaysThisMonth,
      daysThisMonth: progress.daysElapsedThisMonth,
      weeklyGoalMl: profile?.goalWeeklyMl ? profile.goalWeeklyMl : null,
      audit: latestAudit ? { score: latestAudit.score, date: latestAudit.createdAt, assessments: audits.length } : null,
      cravings: cravings.length
        ? {
            total: cravings.length,
            passed: cravings.filter((c) => c.outcome === "passed").length,
            avgIntensity: cravings.reduce((sum, c) => sum + c.intensity, 0) / cravings.length
          }
        : null,
      patterns: triggers.map((insight) => ({ labelKey: insight.labelKey, mood: insight.mood, share: insight.share })),
      motivation: profile?.motivation?.trim() ? profile.motivation.trim() : null,
      note: notes,
      plans: plans.map((plan) => ({ when: plan.when, then: plan.then }))
    }),
    [records, summary, progress, profile, latestAudit, audits.length, cravings, triggers, notes, plans]
  );

  if (loading) return <p className="text-sm text-muted-foreground">{t("report.preparing")}</p>;

  const rows: Array<[string, string]> = [
    [t("report.recordsSince"), records.length ? format(records[0].createdAt, "d MMM yyyy") : "—"],
    [t("report.totalLogged"), String(records.length)],
    [t("report.thisMonth"), `${summary.currentMonthTotal} ml`],
    [t("report.previousMonth"), `${summary.previousMonthTotal} ml`],
    [t("report.dailyAverage"), `${summary.dailyAverage} ml`],
    [t("report.currentStreak"), days(progress.currentStreakDays)],
    [t("report.longestStreak"), days(progress.longestStreakDays)],
    [
      t("report.freeDaysThisMonth"),
      t("report.ofTotal", {
        n: progress.alcoholFreeDaysThisMonth,
        total: progress.daysElapsedThisMonth
      })
    ],
    [t("report.weeklyGoal"), profile?.goalWeeklyMl ? `${profile.goalWeeklyMl} ml` : t("report.notSet")]
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3 print:hidden">
        <div>
          <h2 className="text-xl font-bold">{t("report.title")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{t("report.subtitle")}</p>
        </div>
        <Button type="button" onClick={() => window.print()} className="gap-1.5">
          <Printer className="h-4 w-4" /> {t("report.print")}
        </Button>
      </div>

      <section className="space-y-3 rounded-2xl border border-border p-5 print:hidden" aria-labelledby="report-prep">
        <div>
          <h3 id="report-prep" className="text-base font-semibold">
            {t("report.prepTitle")}
          </h3>
          <p className="mt-1 text-xs text-subtle">{t("report.prepHint")}</p>
        </div>
        <div className="space-y-2">
          <label htmlFor="report-notes" className="text-sm font-medium">
            {t("report.notesLabel")}
          </label>
          <textarea
            id="report-notes"
            value={notes}
            onChange={(event) => setNotes(event.target.value.slice(0, MAX_NOTES))}
            rows={3}
            maxLength={MAX_NOTES}
            className="w-full rounded-xl border border-border bg-surface-muted px-3 py-2 text-sm text-foreground placeholder:text-subtle focus:border-emerald-500/50 focus:outline-none"
          />
        </div>
        <div className="space-y-2">
          <label htmlFor="report-appt" className="text-sm font-medium">
            {t("report.apptWhen")}
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <input
              id="report-appt"
              type="datetime-local"
              value={apptAt}
              onChange={(event) => setApptAt(event.target.value)}
              className="h-11 rounded-xl border border-border bg-surface-muted px-3 text-sm text-foreground focus:border-emerald-500/50 focus:outline-none"
            />
            <Button type="button" variant="outline" disabled={apptAt === ""} onClick={saveAppointment} className="gap-1.5">
              <CalendarPlus className="h-4 w-4" aria-hidden /> {t("report.apptSave")}
            </Button>
          </div>
        </div>
        {plans.length > 0 && (
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input type="checkbox" checked={includePlans} onChange={(event) => setIncludePlans(event.target.checked)} className="h-4 w-4 accent-emerald-600" />
            {t("report.includePlans")}
          </label>
        )}
      </section>

      <ShareSummary facts={facts} />
      <WorkspaceShare facts={facts} />
      <CircleShare facts={facts} />
      <SupporterMessage facts={facts} />

      <article className="space-y-6 rounded-2xl border border-border bg-card p-6 print:border-0 print:p-0">
        <header className="border-b border-border pb-4">
          <h1 className="text-lg font-semibold">{t("report.docTitle")}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {profile?.displayName ? `${profile.displayName} · ` : ""}
            {user?.email ?? ""}
          </p>
          <p className="text-sm text-muted-foreground">{t("report.generated", { date: format(new Date(), "d MMM yyyy") })}</p>
        </header>

        <section>
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            {t("report.consumption")}
          </h2>
          <table className="w-full text-sm">
            <tbody>
              {rows.map(([label, value]) => (
                <tr key={label} className="border-b border-border/60 last:border-0">
                  <td className="py-1.5 pr-4 text-body">{label}</td>
                  <td className="py-1.5 text-right font-medium tabular-nums">{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {latestAudit && (
          <section>
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              {t("report.auditHeading")}
            </h2>
            <p className="text-sm text-body">
              {t("report.auditLine", {
                score: latestAudit.score,
                max: AUDIT_MAX_SCORE,
                label: t(interpretAudit(latestAudit.score).labelKey),
                date: format(latestAudit.createdAt, "d MMM yyyy"),
                extra: audits.length > 1 ? t("report.auditExtra", { n: audits.length }) : ""
              })}
            </p>
            <p className="mt-1 text-xs text-subtle">{t("report.auditNote")}</p>
          </section>
        )}

        {cravings.length > 0 && (
          <section>
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              {t("report.cravingsHeading")}
            </h2>
            <p className="text-sm text-body">
              {t("report.cravingsLine", {
                total: cravings.length,
                passed: cravings.filter((c) => c.outcome === "passed").length,
                avg: (cravings.reduce((s, c) => s + c.intensity, 0) / cravings.length).toFixed(1)
              })}
            </p>
          </section>
        )}

        {triggers.length > 0 && (
          <section>
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              {t("report.patternsHeading")}
            </h2>
            <ul className="list-inside list-disc text-sm text-body">
              {triggers.map((insight) => (
                <li key={insight.labelKey}>
                  {t("report.clusterLine", {
                    pattern: t(insight.labelKey, insight.mood ? { mood: insight.mood } : undefined),
                    percent: Math.round(insight.share * 100)
                  })}
                </li>
              ))}
            </ul>
          </section>
        )}

        {profile?.motivation && (
          <section>
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              {t("report.motivationHeading")}
            </h2>
            <p className="text-sm italic text-body">&ldquo;{profile.motivation}&rdquo;</p>
          </section>
        )}

        {notes.trim() !== "" && (
          <section>
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">{t("report.notesLabel")}</h2>
            <p className="whitespace-pre-wrap break-words text-sm text-body">{notes.trim()}</p>
          </section>
        )}

        {includePlans && plans.length > 0 && (
          <section>
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">{t("report.plansHeading")}</h2>
            <ul className="space-y-3">
              {plans.map((plan) => (
                <li key={plan.id}>
                  <PlanItem plan={plan} />
                </li>
              ))}
            </ul>
          </section>
        )}

        <footer className="border-t border-border pt-4 text-xs leading-relaxed text-subtle">
          {t("report.disclaimer")}
        </footer>
      </article>
    </div>
  );
}
