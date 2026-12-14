"use client";

import { useState } from "react";
import { Flag, Leaf } from "lucide-react";

import { useT } from "@/components/i18n-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { DrinkRecord } from "@/lib/firestore";
import {
  CHALLENGE_LENGTHS,
  GROUNDING_STEPS,
  type Challenge,
  type ChallengeDay,
  challengeProgress,
  loadChallenge,
  saveChallenge,
  startChallenge
} from "@/lib/challenge";

const DAY_STYLE: Record<ChallengeDay["state"], string> = {
  kept: "bg-emerald-500 border-emerald-500",
  drank: "bg-amber-400 border-amber-400",
  today: "border-emerald-500 bg-transparent",
  ahead: "border-border bg-transparent"
};
const DAY_LABEL: Record<ChallengeDay["state"], string> = {
  kept: "challenge.kept",
  drank: "challenge.drank",
  today: "challenge.today",
  ahead: "challenge.ahead"
};

/**
 * The alcohol-free challenge card. The dashboard renders it only once someone is signed in, so reading this device on
 * the first render has no server copy to disagree with.
 */
export function ChallengeCard({ userId, records }: { userId: string; records: readonly DrinkRecord[] }) {
  const t = useT();
  const [challenge, setChallenge] = useState<Challenge | null>(() => loadChallenge(userId));
  const progress = challenge ? challengeProgress(challenge, records, new Date()) : null;

  const set = (next: Challenge | null) => {
    setChallenge(next);
    saveChallenge(userId, next);
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <Flag className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden />
          {t("challenge.title")}
        </CardTitle>
        <CardDescription>{t("challenge.intro")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {!challenge || !progress ? (
          <>
            <p className="text-subtle">{t("challenge.pick")}</p>
            <div className="flex flex-wrap gap-2" role="group" aria-label={t("challenge.pick")}>
              {CHALLENGE_LENGTHS.map((n) => (
                <Button key={n} type="button" size="sm" variant="outline" onClick={() => set(startChallenge(n, new Date()))}>
                  {t("challenge.days", { n })}
                </Button>
              ))}
            </div>
          </>
        ) : (
          <>
            <p className="font-medium">
              {progress.finished
                ? t("challenge.finished", { kept: progress.kept, n: challenge.length })
                : t("challenge.dayOf", { day: progress.dayNumber, n: challenge.length, kept: progress.kept })}
            </p>
            <ul className="flex flex-wrap gap-1.5" aria-label={t("challenge.title")}>
              {progress.days.map((d, i) => (
                <li
                  key={i}
                  className={`h-4 w-4 rounded-full border-2 ${DAY_STYLE[d.state]}`}
                  title={`${i + 1}: ${t(DAY_LABEL[d.state])}`}
                  aria-label={`${i + 1}: ${t(DAY_LABEL[d.state])}`}
                />
              ))}
            </ul>
            {progress.drank > 0 && <p className="rounded-xl bg-amber-500/10 px-3 py-2">{t("challenge.slip")}</p>}
            <div className="flex flex-wrap gap-2">
              {progress.finished &&
                CHALLENGE_LENGTHS.map((n) => (
                  <Button key={n} type="button" size="sm" variant="outline" onClick={() => set(startChallenge(n, new Date()))}>
                    {t("challenge.again", { n })}
                  </Button>
                ))}
              <Button type="button" size="sm" variant="ghost" onClick={() => set(null)}>
                {progress.finished ? t("challenge.close") : t("challenge.stop")}
              </Button>
            </div>
          </>
        )}
        <p className="text-xs text-subtle">{t("challenge.private")}</p>
      </CardContent>
    </Card>
  );
}

/** The 5-4-3-2-1 grounding exercise: one sense at a time, to pull attention away from an urge and into the room. */
export function GroundingCard() {
  const t = useT();
  const [step, setStep] = useState(-1);
  const current = step >= 0 && step < GROUNDING_STEPS.length ? GROUNDING_STEPS[step] : null;
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <Leaf className="h-4 w-4 text-teal-600 dark:text-teal-400" aria-hidden />
          {t("ground.title")}
        </CardTitle>
        <CardDescription>{t("ground.intro")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-sm" aria-live="polite">
        {step < 0 && (
          <Button type="button" size="sm" onClick={() => setStep(0)}>
            {t("ground.start")}
          </Button>
        )}
        {current && (
          <>
            <p className="text-3xl font-bold tabular-nums">{current.count}</p>
            <p className="font-medium">{t(current.sense)}</p>
            <p className="text-subtle">{t(current.hint)}</p>
            <Button type="button" size="sm" onClick={() => setStep(step + 1)}>
              {step === GROUNDING_STEPS.length - 1 ? t("ground.finish") : t("ground.next")}
            </Button>
          </>
        )}
        {step >= GROUNDING_STEPS.length && (
          <>
            <p className="font-medium">{t("ground.done")}</p>
            <Button type="button" size="sm" variant="outline" onClick={() => setStep(0)}>
              {t("ground.again")}
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}
