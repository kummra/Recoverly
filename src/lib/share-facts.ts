import { buildAnalytics, buildProgress, buildTriggerInsights } from "@/lib/analytics";
import type { AuditRecord, CravingEvent, DrinkRecord, UserProfile } from "@/lib/firestore";
import type { ShareFacts } from "@/lib/share";

/**
 * Everything the report page works out for "Share a summary" and "People who support me", as
 * plain values. Kept here so the report page and the automatic update for supporters
 * (`components/circle-auto-update.tsx`) build the same summary from the same records.
 * It never takes the account: there is no email or display name here to leak.
 */
export function computeShareFacts(input: {
  records: DrinkRecord[];
  profile: UserProfile | null;
  audits: AuditRecord[];
  cravings: CravingEvent[];
  note: string;
  plans: Array<{ when: string; then: string }>;
}): ShareFacts {
  const { records, profile, audits, cravings } = input;
  // The first craving counts as the first day of tracking, the same as on the dashboard.
  const cravingDates = cravings.map((item) => item.createdAt);
  const summary = buildAnalytics(records, cravingDates);
  const progress = buildProgress(records, new Date(), cravingDates);
  const triggers = buildTriggerInsights(records);
  const latestAudit = audits.length ? audits[audits.length - 1] : null;
  return {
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
    goalQuit: profile?.goalType === "quit",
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
    note: input.note,
    plans: input.plans.map((plan) => ({ when: plan.when, then: plan.then }))
  };
}
