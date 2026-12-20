"use client";

import { useState } from "react";
import { Check, ClipboardList, Copy, Phone, ShieldAlert, X } from "lucide-react";

import { useT } from "@/components/i18n-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  OWN_QUESTIONS_MAX,
  OWN_QUESTION_MAX_LENGTH,
  STOPPING_DOCTOR,
  STOPPING_HELP,
  STOPPING_URGENT,
  SUGGESTED_QUESTIONS,
  type DoctorQuestions,
  addOwn,
  emptyQuestions,
  loadQuestions,
  questionsText,
  removeOwn,
  saveQuestions,
  togglePicked
} from "@/lib/doctor-questions";
import { HELPLINES } from "@/lib/safety";

/**
 * Questions for the doctor: tick the suggested ones, add a few of your own, and copy the list into your phone's
 * notes. Pass `userId` to keep the list on this device; without one it lives only while the page is open. Pages that
 * render it are signed in, so reading this device on the first render has no server copy to disagree with.
 */
export function DoctorQuestionsCard({ userId }: { userId?: string }) {
  const t = useT();
  const [questions, setQuestions] = useState<DoctorQuestions>(() => (userId ? loadQuestions(userId) : emptyQuestions()));
  const [text, setText] = useState("");
  const [copied, setCopied] = useState<"idle" | "copied" | "failed">("idle");

  const update = (next: DoctorQuestions) => {
    setQuestions(next);
    setCopied("idle");
    if (userId) saveQuestions(userId, next);
  };
  const list = questionsText(questions, t);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(list);
      setCopied("copied");
    } catch {
      setCopied("failed");
    }
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <ClipboardList className="h-4 w-4 text-sky-600 dark:text-sky-400" aria-hidden />
          {t("doctorQ.title")}
        </CardTitle>
        <CardDescription>{t("doctorQ.intro")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <ul className="space-y-1.5">
          {SUGGESTED_QUESTIONS.map((q) => (
            <li key={q}>
              <label className="flex min-h-11 cursor-pointer items-start gap-2 rounded-xl px-2 py-1.5 hover:bg-surface">
                <input
                  type="checkbox"
                  checked={questions.picked.includes(q)}
                  onChange={() => update(togglePicked(questions, q))}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-sky-600"
                />
                <span>{t(q)}</span>
              </label>
            </li>
          ))}
        </ul>
        {questions.own.length > 0 && (
          <ul className="space-y-1.5">
            {questions.own.map((q, i) => (
              <li key={`${i}-${q}`} className="flex items-start justify-between gap-2 rounded-xl bg-sky-500/10 px-3 py-2">
                <span>{q}</span>
                <button type="button" className="shrink-0 text-muted-foreground hover:text-foreground" aria-label={t("doctorQ.remove")} onClick={() => update(removeOwn(questions, i))}>
                  <X className="h-4 w-4" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
        {questions.own.length < OWN_QUESTIONS_MAX && (
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!text.trim()) return;
              update(addOwn(questions, text));
              setText("");
            }}
          >
            <Input value={text} maxLength={OWN_QUESTION_MAX_LENGTH} onChange={(e) => setText(e.target.value)} placeholder={t("doctorQ.placeholder")} aria-label={t("doctorQ.placeholder")} />
            <Button type="submit" size="sm" disabled={!text.trim()}>
              {t("doctorQ.add")}
            </Button>
          </form>
        )}
        {list ? (
          <div className="space-y-2">
            <p className="font-medium">{t("doctorQ.count", { n: questions.picked.length + questions.own.length })}</p>
            <Button type="button" size="sm" variant="outline" className="gap-1.5" onClick={() => void copy()}>
              {copied === "copied" ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
              {copied === "copied" ? t("share.copied") : t("doctorQ.copy")}
            </Button>
            {copied === "failed" && <p className="text-xs text-muted-foreground">{t("doctorQ.copyFailed")}</p>}
            <span className="sr-only" role="status">
              {copied === "copied" ? t("share.copied") : ""}
            </span>
          </div>
        ) : (
          <p className="text-muted-foreground">{t("doctorQ.empty")}</p>
        )}
        <p className="text-xs text-muted-foreground">{t("doctorQ.private")}</p>
      </CardContent>
    </Card>
  );
}

/**
 * For family and friends of someone who is stopping: the signs of alcohol withdrawal that mean call the emergency
 * number now, and those that mean speak to a doctor today. General safety information, with the emergency number
 * first, like the card for someone who has drunk far too much. It is not advice about anyone's treatment.
 */
export function StoppingSafelyCard() {
  const t = useT();
  const emergency = HELPLINES.india.emergency;
  return (
    <Card aria-labelledby="stopping-title">
      <CardHeader className="pb-2">
        <CardTitle id="stopping-title" className="flex items-center gap-2 text-base">
          <ShieldAlert className="h-4 w-4 text-amber-600 dark:text-amber-400" aria-hidden />
          {t("stopping.title")}
        </CardTitle>
        <CardDescription>{t("stopping.intro")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-sm leading-relaxed text-body">
        <p className="font-medium text-red-700 dark:text-red-300">{t("stopping.urgentLead", { emergency })}</p>
        <ul className="list-disc space-y-1 pl-5">
          {STOPPING_URGENT.map((key) => (
            <li key={key}>{t(key)}</li>
          ))}
        </ul>
        <p className="font-medium">{t("stopping.doctorLead")}</p>
        <ul className="list-disc space-y-1 pl-5">
          {STOPPING_DOCTOR.map((key) => (
            <li key={key}>{t(key)}</li>
          ))}
        </ul>
        <p className="font-medium">{t("stopping.helpLead")}</p>
        <ul className="list-disc space-y-1 pl-5">
          {STOPPING_HELP.map((key) => (
            <li key={key}>{t(key)}</li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm" className="gap-1.5">
            <a href={`tel:${emergency}`}>
              <Phone className="h-4 w-4" aria-hidden />
              {t("stopping.callEmergency", { emergency })}
            </a>
          </Button>
          <Button asChild variant="outline" size="sm" className="gap-1.5">
            <a href={`tel:${HELPLINES.india.deaddiction}`}>
              <Phone className="h-4 w-4" aria-hidden />
              {t("stopping.callHelpline", { number: HELPLINES.india.deaddiction })}
            </a>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
