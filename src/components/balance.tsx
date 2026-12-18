"use client";

import { useState } from "react";
import { FastForward, Scale, X } from "lucide-react";

import { useT } from "@/components/i18n-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  BALANCE_BOXES,
  BALANCE_HINT_KEYS,
  BALANCE_ITEMS_PER_BOX,
  BALANCE_ITEM_MAX_LENGTH,
  BALANCE_TITLE_KEYS,
  TAPE_ANSWER_MAX_LENGTH,
  TAPE_STEPS,
  type Balance,
  type BalanceBox,
  addBalanceItem,
  loadBalance,
  removeBalanceItem,
  saveBalance
} from "@/lib/balance";

const BOX_STYLE: Record<BalanceBox, string> = {
  drinkGood: "bg-amber-500/10",
  drinkBad: "bg-rose-500/10",
  changeGood: "bg-emerald-500/10",
  changeBad: "bg-sky-500/10"
};

function BalanceList({
  box,
  items,
  onAdd,
  onRemove
}: {
  box: BalanceBox;
  items: readonly string[];
  onAdd: (text: string) => void;
  onRemove: (index: number) => void;
}) {
  const t = useT();
  const [text, setText] = useState("");
  const full = items.length >= BALANCE_ITEMS_PER_BOX;
  return (
    <section className={`space-y-2 rounded-xl px-3 py-3 ${BOX_STYLE[box]}`} aria-label={t(BALANCE_TITLE_KEYS[box])}>
      <h3 className="font-medium">{t(BALANCE_TITLE_KEYS[box])}</h3>
      <p className="text-xs text-muted-foreground">{t(BALANCE_HINT_KEYS[box])}</p>
      {items.length > 0 && (
        <ul className="space-y-1.5">
          {items.map((item, i) => (
            <li key={`${box}-${i}`} className="flex items-start justify-between gap-2 rounded-lg bg-background/70 px-2.5 py-1.5">
              <span>{item}</span>
              <button
                type="button"
                className="shrink-0 text-muted-foreground hover:text-foreground"
                aria-label={t("balance.remove")}
                onClick={() => onRemove(i)}
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
      {full ? (
        <p className="text-xs text-muted-foreground">{t("balance.full", { n: BALANCE_ITEMS_PER_BOX })}</p>
      ) : (
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!text.trim()) return;
            onAdd(text);
            setText("");
          }}
        >
          <Input
            value={text}
            maxLength={BALANCE_ITEM_MAX_LENGTH}
            onChange={(e) => setText(e.target.value)}
            placeholder={t("balance.placeholder")}
            aria-label={t(BALANCE_TITLE_KEYS[box])}
          />
          <Button type="submit" size="sm" disabled={!text.trim()}>
            {t("balance.add")}
          </Button>
        </form>
      )}
    </section>
  );
}

/**
 * Pros and cons of drinking and of changing, kept on this device. The dashboard renders it only once someone is signed
 * in, so reading this device on the first render has no server copy to disagree with.
 */
export function BalanceCard({ userId }: { userId: string }) {
  const t = useT();
  const [balance, setBalance] = useState<Balance>(() => loadBalance(userId));
  const update = (next: Balance) => {
    setBalance(next);
    saveBalance(userId, next);
  };
  const reasons = balance.changeGood.length;
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <Scale className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden />
          {t("balance.title")}
        </CardTitle>
        <CardDescription>{t("balance.intro")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <div className="grid gap-3 sm:grid-cols-2">
          {BALANCE_BOXES.map((box) => (
            <BalanceList
              key={box}
              box={box}
              items={balance[box]}
              onAdd={(text) => update(addBalanceItem(balance, box, text))}
              onRemove={(i) => update(removeBalanceItem(balance, box, i))}
            />
          ))}
        </div>
        {reasons > 0 && <p className="font-medium">{t("balance.reasons", { n: reasons })}</p>}
        <p className="text-xs text-muted-foreground">{t("balance.private")}</p>
      </CardContent>
    </Card>
  );
}

/**
 * Play it forward: walk an urge past the first drink, to the rest of the night, the next morning and the week after,
 * then picture the night without it. Nothing typed here is stored.
 */
export function PlayItForwardCard() {
  const t = useT();
  const [step, setStep] = useState(-1);
  const [answers, setAnswers] = useState<string[]>(() => TAPE_STEPS.map(() => ""));
  const current = step >= 0 && step < TAPE_STEPS.length ? TAPE_STEPS[step] : null;
  const restart = () => {
    setAnswers(TAPE_STEPS.map(() => ""));
    setStep(0);
  };
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <FastForward className="h-4 w-4 text-sky-600 dark:text-sky-400" aria-hidden />
          {t("tape.title")}
        </CardTitle>
        <CardDescription>{t("tape.intro")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-sm" aria-live="polite">
        {step < 0 && (
          <>
            <Button type="button" size="sm" onClick={() => setStep(0)}>
              {t("tape.start")}
            </Button>
            <p className="text-xs text-muted-foreground">{t("tape.private")}</p>
          </>
        )}
        {current && (
          <>
            <p className="text-xs text-muted-foreground">{t("tape.step", { n: step + 1, total: TAPE_STEPS.length })}</p>
            <p className="font-medium">{t(current.title)}</p>
            <p>{t(current.question)}</p>
            <Textarea
              value={answers[step]}
              maxLength={TAPE_ANSWER_MAX_LENGTH}
              rows={3}
              onChange={(e) => setAnswers(answers.map((a, i) => (i === step ? e.target.value : a)))}
              placeholder={t("tape.placeholder")}
              aria-label={t(current.question)}
            />
            <div className="flex flex-wrap gap-2">
              {step > 0 && (
                <Button type="button" size="sm" variant="ghost" onClick={() => setStep(step - 1)}>
                  {t("tape.back")}
                </Button>
              )}
              <Button type="button" size="sm" onClick={() => setStep(step + 1)}>
                {step === TAPE_STEPS.length - 1 ? t("tape.finish") : t("tape.next")}
              </Button>
            </div>
          </>
        )}
        {step >= TAPE_STEPS.length && (
          <>
            <p className="font-medium">{t("tape.done")}</p>
            {answers.some((a) => a.trim()) && (
              <ul className="space-y-2">
                {TAPE_STEPS.map((s, i) =>
                  answers[i].trim() ? (
                    <li key={s.title} className="rounded-xl bg-sky-500/10 px-3 py-2">
                      <p className="text-xs font-medium">{t(s.title)}</p>
                      <p className="whitespace-pre-wrap">{answers[i].trim()}</p>
                    </li>
                  ) : null
                )}
              </ul>
            )}
            <div className="flex flex-wrap gap-2">
              <Button type="button" size="sm" variant="outline" onClick={restart}>
                {t("tape.again")}
              </Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => setStep(-1)}>
                {t("tape.close")}
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
