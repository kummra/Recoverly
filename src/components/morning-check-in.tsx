"use client";

import { useEffect, useMemo, useState } from "react";
import { GlassWater, Sunrise } from "lucide-react";

import { useT } from "@/components/i18n-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { DrinkRecord } from "@/lib/firestore";
import {
  EFFECT_KEYS,
  FEEL_KEYS,
  MORNING_EFFECTS,
  type MorningEffect,
  type MorningEntry,
  SCORES,
  SLEEP_KEYS,
  SWAPS,
  type Score,
  dayKey,
  effectCounts,
  loadMorning,
  morningInsight,
  recordMorning,
  saveMorning
} from "@/lib/morning";

function ScoreRow({ label, keys, value, onPick }: { label: string; keys: Record<Score, string>; value: Score | null; onPick: (s: Score) => void }) {
  const t = useT();
  return (
    <fieldset className="space-y-1.5">
      <legend className="text-sm font-medium">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {SCORES.map((s) => (
          <Button key={s} type="button" size="sm" variant={value === s ? "default" : "outline"} aria-pressed={value === s} onClick={() => onPick(s)}>
            {t(keys[s])}
          </Button>
        ))}
      </div>
    </fieldset>
  );
}

/** One quick note each morning, and, after a few weeks, how mornings after drinking compare. */
export function MorningCheckIn({ userId, records }: { userId: string; records: readonly DrinkRecord[] }) {
  const t = useT();
  const [entries, setEntries] = useState<MorningEntry[]>([]);
  const [editing, setEditing] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [sleep, setSleep] = useState<Score | null>(null);
  const [feel, setFeel] = useState<Score | null>(null);
  const [effects, setEffects] = useState<MorningEffect[]>([]);
  const today = dayKey(new Date());

  useEffect(() => {
    const saved = loadMorning(userId, new Date());
    setEntries(saved);
    setEditing(!saved.some((e) => e.day === dayKey(new Date())));
    setLoaded(true);
  }, [userId]);

  const drinkDays = useMemo(() => new Set(records.map((r) => dayKey(r.createdAt))), [records]);
  const insight = morningInsight(entries, drinkDays);
  const counts = effectCounts(entries);
  const todays = entries.find((e) => e.day === today);

  const toggle = (x: MorningEffect) => setEffects((cur) => (cur.includes(x) ? cur.filter((y) => y !== x) : [...cur, x]));
  const startEdit = () => {
    setSleep(todays?.sleep ?? null);
    setFeel(todays?.feel ?? null);
    setEffects(todays?.effects ?? []);
    setEditing(true);
  };
  const save = () => {
    if (!sleep || !feel) return;
    const next = recordMorning(entries, { day: today, sleep, feel, effects }, new Date());
    setEntries(next);
    saveMorning(userId, next);
    setEditing(false);
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <Sunrise className="h-4 w-4 text-amber-600 dark:text-amber-400" aria-hidden />
          {t("morning.title")}
        </CardTitle>
        <CardDescription>{t("morning.intro")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        {!loaded ? null : editing ? (
          <div className="space-y-3">
            <ScoreRow label={t("morning.sleepQuestion")} keys={SLEEP_KEYS} value={sleep} onPick={setSleep} />
            <ScoreRow label={t("morning.feelQuestion")} keys={FEEL_KEYS} value={feel} onPick={setFeel} />
            <fieldset className="space-y-1.5">
              <legend className="text-sm font-medium">{t("morning.effectsQuestion")}</legend>
              <div className="flex flex-wrap gap-1.5">
                {MORNING_EFFECTS.map((x) => (
                  <Button key={x} type="button" size="sm" variant={effects.includes(x) ? "default" : "outline"} aria-pressed={effects.includes(x)} onClick={() => toggle(x)}>
                    {t(EFFECT_KEYS[x])}
                  </Button>
                ))}
              </div>
            </fieldset>
            <Button type="button" size="sm" disabled={!sleep || !feel} onClick={save}>
              {t("morning.save")}
            </Button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface-muted px-3 py-2.5">
            <span>{t("morning.savedToday")}</span>
            <Button type="button" size="sm" variant="outline" onClick={startEdit}>
              {t("morning.change")}
            </Button>
          </div>
        )}

        {insight ? (
          <div className="space-y-1.5 rounded-xl border border-border px-3 py-2.5">
            <p className="font-medium">{t("morning.insightTitle")}</p>
            <p>{t("morning.insightAfter", { n: String(insight.afterDrinking.mornings), sleep: String(insight.afterDrinking.sleep), feel: String(insight.afterDrinking.feel) })}</p>
            <p>{t("morning.insightFree", { n: String(insight.afterFree.mornings), sleep: String(insight.afterFree.sleep), feel: String(insight.afterFree.feel) })}</p>
            <p className="text-xs text-subtle">{t("morning.insightScale")}</p>
          </div>
        ) : (
          entries.length > 0 && <p className="text-xs text-subtle">{t("morning.insightLater")}</p>
        )}

        {counts.length > 0 && (
          <div className="space-y-1">
            <p className="font-medium">{t("morning.effectsTitle")}</p>
            <ul className="flex flex-wrap gap-1.5">
              {counts.map((c) => (
                <li key={c.effect} className="rounded-lg bg-surface-muted px-2.5 py-1 text-xs">
                  {t(EFFECT_KEYS[c.effect])}: {c.count}
                </li>
              ))}
            </ul>
          </div>
        )}
        <p className="text-xs text-subtle">{t("morning.private")}</p>
      </CardContent>
    </Card>
  );
}

/** Ideas for something else to hold and drink. */
export function SwapsCard() {
  const t = useT();
  const [open, setOpen] = useState(false);
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <GlassWater className="h-4 w-4 text-teal-600 dark:text-teal-400" aria-hidden />
          {t("swaps.title")}
        </CardTitle>
        <CardDescription>{t("swaps.intro")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <Button type="button" size="sm" variant="outline" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          {t(open ? "swaps.hide" : "swaps.show")}
        </Button>
        {open && (
          <>
            <ul className="space-y-2">
              {SWAPS.map((s) => (
                <li key={s.title} className="rounded-xl border border-border px-3 py-2.5">
                  <p className="font-medium">{t(s.title)}</p>
                  <p className="text-subtle">{t(s.body)}</p>
                </li>
              ))}
            </ul>
            <p className="text-xs leading-relaxed text-subtle">{t("swaps.zeroBeer")}</p>
          </>
        )}
      </CardContent>
    </Card>
  );
}
