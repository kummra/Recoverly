"use client";

import Link from "next/link";
import { useState } from "react";
import { ClipboardList, FileText, MessageSquareHeart, Printer, Stethoscope } from "lucide-react";

import { useI18n } from "@/components/i18n-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AUDIT_C_QUESTIONS, auditCPositive, auditCScore } from "@/lib/care";
import { CIRCLE_LIMITS } from "@/lib/circle";
import { HELPLINES } from "@/lib/safety";

const FRAMES: { title: string; body: string }[] = [
  { title: "clinic.frames.feedback", body: "clinic.frames.feedbackBody" },
  { title: "clinic.frames.responsibility", body: "clinic.frames.responsibilityBody" },
  { title: "clinic.frames.advice", body: "clinic.frames.adviceBody" },
  { title: "clinic.frames.menu", body: "clinic.frames.menuBody" },
  { title: "clinic.frames.empathy", body: "clinic.frames.empathyBody" },
  { title: "clinic.frames.selfEfficacy", body: "clinic.frames.selfEfficacyBody" }
];

/**
 * AUDIT-C in the room: three questions read with the patient, scored on the page. Nothing is kept or sent, not even on
 * this device, and the answers are gone when the page closes or "Start again" is pressed.
 */
function AuditCCalculator() {
  const { t } = useI18n();
  const [answers, setAnswers] = useState<(number | null)[]>([null, null, null]);
  const score = auditCScore(answers);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <ClipboardList className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden />
          {t("clinic.auditCTitle")}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <p className="text-sm leading-relaxed text-muted-foreground">{t("clinic.auditCIntro")}</p>
        {AUDIT_C_QUESTIONS.map((question, qi) => (
          <fieldset key={question.id} className="space-y-2">
            <legend className="text-sm font-medium">
              {qi + 1}. {t(question.textKey)}
            </legend>
            <div className="flex flex-wrap gap-2">
              {question.optionKeys.map((optionKey, oi) => (
                <Button
                  key={optionKey}
                  type="button"
                  size="sm"
                  variant={answers[qi] === oi ? "default" : "outline"}
                  aria-pressed={answers[qi] === oi}
                  onClick={() => setAnswers((current) => current.map((value, i) => (i === qi ? oi : value)))}
                >
                  {t(optionKey)} <span className="ml-1 text-xs opacity-70">({question.points[oi]})</span>
                </Button>
              ))}
            </div>
          </fieldset>
        ))}
        <div role="status" aria-live="polite" className="space-y-2 rounded-xl border border-border bg-muted/40 p-3 text-sm leading-relaxed">
          {score === null ? (
            <p className="text-muted-foreground">{t("clinic.auditCPending")}</p>
          ) : (
            <>
              <p className="text-base font-semibold">{t("clinic.auditCScore", { score })}</p>
              <p>{auditCPositive(score, "female") ? (auditCPositive(score, "male") ? t("clinic.auditCPositiveBoth") : t("clinic.auditCPositiveWomen")) : t("clinic.auditCNegative")}</p>
              {auditCPositive(score, "female") && <p>{t("clinic.auditCHigh")}</p>}
            </>
          )}
          <p className="text-xs text-subtle">{t("clinic.auditCNote")}</p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={() => setAnswers([null, null, null])}>
          {t("clinic.startAgain")}
        </Button>
      </CardContent>
    </Card>
  );
}

/** Brief advice in five to ten minutes (FRAMES), as a reminder card. Fixed words; nothing is kept. */
function BriefAdvice() {
  const { t } = useI18n();
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <MessageSquareHeart className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden />
          {t("clinic.framesTitle")}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm leading-relaxed text-body">
        <p className="text-muted-foreground">{t("clinic.framesIntro")}</p>
        <dl className="space-y-2">
          {FRAMES.map((step) => (
            <div key={step.title}>
              <dt className="font-semibold">{t(step.title)}</dt>
              <dd>{t(step.body)}</dd>
            </div>
          ))}
        </dl>
        <p>{t("clinic.framesWithdrawal")}</p>
      </CardContent>
    </Card>
  );
}

/**
 * A handout to give a patient: what Recoverly is, and how they can choose to share their progress with this doctor
 * or counsellor. It says plainly that sharing is their choice and never a condition of care.
 */
function PatientHandout() {
  const { t } = useI18n();
  return (
    <Card className="print:border-0 print:shadow-none" id="clinic-handout">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <FileText className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden />
          {t("clinic.handoutTitle")}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm leading-relaxed text-body">
        <p>{t("clinic.handoutIntro")}</p>
        <ol className="list-inside list-decimal space-y-1">
          <li>{t("clinic.handoutStep1")}</li>
          <li>{t("clinic.handoutStep2")}</li>
          <li>{t("clinic.handoutStep3", { hours: CIRCLE_LIMITS.codeHours })}</li>
          <li>{t("clinic.handoutStep4")}</li>
        </ol>
        <p className="font-medium">{t("clinic.handoutChoice")}</p>
        <p>{t("clinic.handoutCodeLine")} ____ ____</p>
        <p>{t("clinic.handoutHelp", { emergency: HELPLINES.india.emergency, teleManas: HELPLINES.india.teleManas, deaddiction: HELPLINES.india.deaddiction })}</p>
        <Button type="button" variant="outline" size="sm" className="print:hidden" onClick={() => window.print()}>
          <Printer className="mr-1.5 h-4 w-4" aria-hidden />
          {t("care.print")}
        </Button>
      </CardContent>
    </Card>
  );
}

/** "Clinic tools": for a doctor or counsellor, things to use with patients in the room. Nothing on it is stored. */
export function ClinicTools() {
  const { t } = useI18n();
  return (
    <div className="space-y-6">
      <div className="print:hidden">
        <h1 className="flex items-center gap-2 text-xl font-bold">
          <Stethoscope className="h-5 w-5 text-emerald-600 dark:text-emerald-400" aria-hidden />
          {t("clinic.title")}
        </h1>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{t("clinic.intro")}</p>
      </div>
      <div className="space-y-6 print:hidden">
        <AuditCCalculator />
        <BriefAdvice />
      </div>
      <PatientHandout />
      <p className="text-sm text-muted-foreground print:hidden">
        <Link href="/circle" className="underline underline-offset-2 hover:text-foreground">
          {t("clinic.backToBoard")}
        </Link>
      </p>
    </div>
  );
}
