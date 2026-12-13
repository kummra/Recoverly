"use client";

import { useEffect, useState } from "react";
import { CalendarCheck, FlaskConical, MessageSquareQuote, Star } from "lucide-react";

import { useT } from "@/components/i18n-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  COMMON_SERVES,
  OFFER_LINES,
  OFFER_SITUATIONS,
  type OfferSituation,
  SITUATION_LABELS,
  WEEKDAYS,
  type Weekday,
  alcoholThisWeek,
  loadDrinkFreeDays,
  loadMyLine,
  planWeek,
  saveDrinkFreeDays,
  saveMyLine,
  serveStandardDrinks,
  toggleDay
} from "@/lib/drink-tools";
import type { DrinkRecord } from "@/lib/firestore";

const TYPE_KEYS = { beer: "log.typeBeer", wine: "log.typeWine", whiskey: "log.typeWhiskey", vodka: "log.typeVodka" } as const;
const DAY_KEYS = ["tools.mon", "tools.tue", "tools.wed", "tools.thu", "tools.fri", "tools.sat", "tools.sun"] as const;

/** This week's drinks as grams of pure alcohol and standard drinks, plus what common serves hold. */
export function AlcoholWeekCard({ records }: { records: readonly DrinkRecord[] }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const week = alcoholThisWeek(records, new Date());
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <FlaskConical className="h-4 w-4 text-violet-600 dark:text-violet-400" aria-hidden />
          {t("tools.alcoholTitle")}
        </CardTitle>
        <CardDescription>{t("tools.alcoholIntro")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {week.byType.length === 0 && week.otherMl === 0 ? (
          <p className="text-subtle">{t("tools.alcoholNone")}</p>
        ) : (
          <>
            <p className="text-2xl font-bold">
              {String(week.standard)} <span className="text-sm font-normal text-muted-foreground">{t("tools.standardDrinks")}</span>
            </p>
            <p className="text-subtle">{t("tools.alcoholGrams", { grams: String(week.grams) })}</p>
            {week.byType.length > 0 && (
              <ul className="space-y-1">
                {week.byType.map((row) => (
                  <li key={row.type} className="flex justify-between rounded-lg bg-surface-muted px-3 py-1.5">
                    <span>
                      {t(TYPE_KEYS[row.type])} · {row.ml} ml
                    </span>
                    <span className="font-medium">{t("tools.aboutStandard", { n: String(row.standard) })}</span>
                  </li>
                ))}
              </ul>
            )}
            {week.otherMl > 0 && <p className="text-xs text-subtle">{t("tools.otherNotCounted", { ml: String(week.otherMl) })}</p>}
          </>
        )}
        <p className="text-xs leading-relaxed text-subtle">{t("tools.noSafeLevel")}</p>
        <Button type="button" variant="outline" size="sm" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          {t(open ? "tools.hideServes" : "tools.showServes")}
        </Button>
        {open && (
          <div className="space-y-1">
            <p className="text-xs text-subtle">{t("tools.servesIntro")}</p>
            <ul className="space-y-1">
              {COMMON_SERVES.map((s) => (
                <li key={s.key} className="flex justify-between rounded-lg border border-border px-3 py-1.5">
                  <span>{t(s.key)}</span>
                  <span className="font-medium">{t("tools.aboutStandard", { n: String(serveStandardDrinks(s.ml, s.type)) })}</span>
                </li>
              ))}
            </ul>
            <p className="text-xs text-subtle">{t("tools.estimateNote")}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

const STATE_STYLE: Record<string, string> = {
  kept: "border-emerald-500/40 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200",
  drank: "border-amber-500/40 bg-amber-500/15 text-amber-900 dark:text-amber-200",
  today: "border-sky-500/50 bg-sky-500/15 text-sky-900 dark:text-sky-200",
  planned: "border-sky-500/30 bg-transparent text-body",
  free: "border-border bg-transparent text-subtle"
};

const STATE_KEYS = {
  kept: "tools.stateKept",
  drank: "tools.stateDrank",
  today: "tools.stateToday",
  planned: "tools.statePlanned",
  free: "tools.stateFree"
} as const;

/** Days of the week the person plans to keep alcohol-free, and which of this week's they kept. */
export function DrinkFreeDaysCard({ userId, records }: { userId: string; records: readonly DrinkRecord[] }) {
  const t = useT();
  const [days, setDays] = useState<Weekday[]>([]);
  const [editing, setEditing] = useState(false);
  useEffect(() => {
    const saved = loadDrinkFreeDays(userId);
    setDays(saved);
    setEditing(saved.length === 0);
  }, [userId]);
  const { week, kept, planned } = planWeek(days, records, new Date());
  const toggle = (day: Weekday) => {
    const next = toggleDay(days, day);
    setDays(next);
    saveDrinkFreeDays(userId, next);
  };
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <CalendarCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden />
          {t("tools.freeTitle")}
        </CardTitle>
        <CardDescription>{t("tools.freeIntro")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {editing ? (
          <>
            <p className="text-subtle">{t("tools.freePick")}</p>
            <div className="flex flex-wrap gap-2" role="group" aria-label={t("tools.freePick")}>
              {WEEKDAYS.map((d) => (
                <Button
                  key={d}
                  type="button"
                  size="sm"
                  variant={days.includes(d) ? "default" : "outline"}
                  aria-pressed={days.includes(d)}
                  onClick={() => toggle(d)}
                >
                  {t(DAY_KEYS[d])}
                </Button>
              ))}
            </div>
            {days.length > 0 && (
              <Button type="button" size="sm" variant="secondary" onClick={() => setEditing(false)}>
                {t("tools.freeDone")}
              </Button>
            )}
          </>
        ) : (
          <>
            <ul className="grid grid-cols-7 gap-1.5">
              {week.map((d) => (
                <li
                  key={d.day}
                  className={`flex flex-col items-center rounded-xl border px-1 py-2 text-center text-xs ${STATE_STYLE[d.state]}`}
                  title={t(STATE_KEYS[d.state])}
                >
                  <span className="font-semibold">{t(DAY_KEYS[d.day])}</span>
                  <span className="mt-0.5 leading-tight">{d.planned ? t(STATE_KEYS[d.state]) : "·"}</span>
                </li>
              ))}
            </ul>
            <p>{t("tools.freeKept", { kept: String(kept), planned: String(planned) })}</p>
            <p className="text-xs text-subtle">{t("tools.freeWhy")}</p>
            <Button type="button" size="sm" variant="outline" onClick={() => setEditing(true)}>
              {t("tools.freeChange")}
            </Button>
          </>
        )}
        <p className="text-xs text-subtle">{t("tools.privateDevice")}</p>
      </CardContent>
    </Card>
  );
}

/** Ready lines for when someone offers a drink, with one kept as the person's own line. */
export function SayingNoCard({ userId }: { userId: string }) {
  const t = useT();
  const [situation, setSituation] = useState<OfferSituation>("friends");
  const [myLine, setMyLine] = useState<string | null>(null);
  useEffect(() => setMyLine(loadMyLine(userId)), [userId]);
  const keep = (line: string) => {
    const next = myLine === line ? null : line;
    setMyLine(next);
    saveMyLine(userId, next);
  };
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <MessageSquareQuote className="h-4 w-4 text-sky-600 dark:text-sky-400" aria-hidden />
          {t("tools.noTitle")}
        </CardTitle>
        <CardDescription>{t("tools.noIntro")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {myLine && (
          <div className="rounded-xl bg-sky-500/10 px-3 py-2.5">
            <p className="text-xs font-medium text-sky-800 dark:text-sky-200">{t("tools.myLine")}</p>
            <p className="mt-1 font-medium">{t(myLine)}</p>
          </div>
        )}
        <div className="flex flex-wrap gap-2" role="group" aria-label={t("tools.noWhen")}>
          {OFFER_SITUATIONS.map((s) => (
            <Button key={s} type="button" size="sm" variant={s === situation ? "default" : "outline"} aria-pressed={s === situation} onClick={() => setSituation(s)}>
              {t(SITUATION_LABELS[s])}
            </Button>
          ))}
        </div>
        <ul className="space-y-2">
          {OFFER_LINES[situation].map((line) => (
            <li key={line} className="flex items-start justify-between gap-3 rounded-xl border border-border px-3 py-2.5">
              <span>{t(line)}</span>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="shrink-0"
                aria-pressed={myLine === line}
                aria-label={t(myLine === line ? "tools.unkeepLine" : "tools.keepLine")}
                onClick={() => keep(line)}
              >
                <Star className={`h-4 w-4 ${myLine === line ? "fill-amber-400 text-amber-500" : ""}`} aria-hidden />
              </Button>
            </li>
          ))}
        </ul>
        <p className="text-xs leading-relaxed text-subtle">{t("tools.noTips")}</p>
      </CardContent>
    </Card>
  );
}
