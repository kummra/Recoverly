"use client";

import { useState } from "react";
import { AlertTriangle, Bot, ChevronDown, ChevronUp, ListChecks, Phone, Watch } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { useChartTheme } from "@/components/charts/chart-theme";
import { useI18n } from "@/components/i18n-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { bandEventKey } from "@/lib/band";
import { formatDayMonth, formatDateTime } from "@/lib/dates";
import type { SupportedPerson } from "@/lib/circle";
import { type DrinkType, EXTRAS_LIMITS, circleAlerts, dailyTotals } from "@/lib/circle-extras";
import { circleHeadingName, circleName } from "@/lib/circle-name";
import { HELPLINES } from "@/lib/safety";

const DRINK_KEYS: Record<DrinkType, string> = {
  beer: "log.typeBeer",
  wine: "log.typeWine",
  whiskey: "log.typeWhiskey",
  vodka: "log.typeVodka",
  other: "log.typeOther"
};


/**
 * Band events from the last 3 days that a supporter should act on first: SOS, a request for
 * help, a high breath check or the strap opened. Shown above everything else for that person,
 * with what to do. It is not an emergency service: it is only as new as the person's last update.
 */
export function CircleAlerts({ person }: { person: SupportedPerson }) {
  const { t, locale } = useI18n();
  const when = (iso: string) => formatDateTime(new Date(iso), locale);
  const [now] = useState(() => new Date());
  const alerts = circleAlerts(person.extras, now);
  if (!alerts.length) return null;
  const name = circleName(person.snapshot.label, t);
  return (
    <div role="alert" className="space-y-2 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-800 dark:text-red-200">
      <p className="flex items-center gap-2 font-semibold">
        <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden />
        {t("circle.alertTitle", { name })}
      </p>
      <ul className="space-y-1">
        {alerts.map((alert) => (
          <li key={`${alert.event}-${alert.at}`}>
            {t(bandEventKey(alert.event))} · {when(alert.at)}
          </li>
        ))}
      </ul>
      <p className="leading-relaxed">{t("circle.alertWhat", { emergency: HELPLINES.india.emergency, line: HELPLINES.india.teleManas })}</p>
      <p className="text-xs leading-relaxed">{t("circle.alertAge", { updated: formatDateTime(new Date(person.updatedAt), locale) })}</p>
    </div>
  );
}

function Fold({ title, icon: Icon, children, defaultOpen = false }: { title: string; icon: typeof Bot; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="rounded-xl border border-border">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-11 w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm font-medium print:hidden">
        <span className="flex items-center gap-2">
          <Icon className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden />
          {title}
        </span>
        {open ? <ChevronUp className="h-4 w-4" aria-hidden /> : <ChevronDown className="h-4 w-4" aria-hidden />}
      </button>
      <p className="hidden px-3 pt-2 text-sm font-medium print:block">{title}</p>
      <div className={open ? "border-t border-border px-3 py-3" : "hidden px-3 py-3 print:block"}>{children}</div>
    </div>
  );
}

/**
 * The extra things this person chose to share (`lib/circle-extras.ts`): a 30-day chart and the
 * list of what they logged, how they used the AI coach, their recent conversations with it, and
 * their band's events. Each part shows only if the person ticked it. Read-only.
 */
export function CircleExtrasView({ person }: { person: SupportedPerson }) {
  const { t, locale } = useI18n();
  const when = (iso: string) => formatDateTime(new Date(iso), locale);
  const dayLabel = (day: string) => formatDayMonth(new Date(`${day}T12:00:00`), locale);
  const theme = useChartTheme();
  const [now] = useState(() => new Date());
  const extras = person.extras;
  if (!extras) return null;
  const name = circleName(person.snapshot.label, t);

  // Days before the first thing the person logged were never tracked, so they are not "days with
  // nothing logged". That needs the day they started, which only the progress section carries: when
  // it was not shared, the chart still shows the last 30 days but makes no claim about free days.
  const since = person.snapshot.progress?.since ?? null;
  const totals = extras.records ? dailyTotals(extras.records, EXTRAS_LIMITS.days, now, since) : [];
  const freeDays = totals.filter((d) => d.ml === 0).length;

  return (
    <div className="space-y-3">
      {extras.records && (
        <div className="space-y-2 rounded-xl border border-border p-3">
          <p className="text-sm font-medium">{t("circle.chartTitle", { days: EXTRAS_LIMITS.days })}</p>
          {since && totals.length > 0 && <p className="text-xs text-subtle">{t("circle.chartLine", { free: freeDays, days: totals.length, count: extras.records.length })}</p>}
          <div className="h-[180px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={totals.map((d) => ({ day: dayLabel(d.day), ml: d.ml }))}>
                <CartesianGrid strokeDasharray="3 3" stroke={theme.grid} />
                <XAxis dataKey="day" tick={{ fill: theme.tick, fontSize: 10 }} interval={4} />
                <YAxis tick={{ fill: theme.tick, fontSize: 10 }} width={40} />
                <Tooltip contentStyle={theme.tooltip} cursor={{ fill: theme.tooltipCursor }} formatter={(value) => [`${value} ml`, t("circle.chartMl")]} />
                <Bar dataKey="ml" fill="#38bdf8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <Fold title={t("circle.recordsTitle", { count: extras.records.length })} icon={ListChecks}>
            <ul className="divide-y divide-border text-sm">
              {extras.records.map((r, i) => (
                <li key={`${r.at}-${i}`} className="flex flex-wrap justify-between gap-x-3 py-1.5">
                  <span className="text-muted-foreground">{when(r.at)}</span>
                  <span>
                    {r.ml} ml · {r.type === "other" && r.other ? r.other : t(DRINK_KEYS[r.type])}
                    {r.mood ? ` · ${t("circle.recordMood", { mood: r.mood })}` : ""}
                  </span>
                </li>
              ))}
            </ul>
          </Fold>
        </div>
      )}

      {extras.aiUse && (
        <p className="flex items-start gap-2 rounded-xl border border-border p-3 text-sm">
          <Bot className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden />
          <span>
            {t("circle.aiUseLine", { name, conversations: extras.aiUse.conversations, messages: extras.aiUse.messages, days: EXTRAS_LIMITS.days })}
            {extras.aiUse.lastUsed ? ` ${t("circle.aiLast", { date: when(extras.aiUse.lastUsed) })}` : ""}
          </span>
        </p>
      )}

      {extras.aiChats && (
        <Fold title={t("circle.chatsTitle", { count: extras.aiChats.length })} icon={Bot}>
          <p className="mb-2 text-xs leading-relaxed text-subtle">{t("circle.chatsNote", { name })}</p>
          <ul className="space-y-2">
            {extras.aiChats.map((m, i) => (
              <li key={`${m.at}-${i}`} className={m.role === "user" ? "rounded-xl bg-emerald-500/10 p-2 text-sm" : "rounded-xl bg-surface-muted p-2 text-sm"}>
                <p className="text-xs font-medium text-muted-foreground">
                  {m.role === "user" ? circleHeadingName(person.snapshot.label, t) : t("circle.coach")} · {when(m.at)}
                </p>
                <p className="mt-1 whitespace-pre-wrap break-words">{m.text}</p>
              </li>
            ))}
          </ul>
        </Fold>
      )}

      {extras.band && (
        <Fold title={t("circle.bandTitle", { count: extras.band.length })} icon={Watch}>
          <ul className="divide-y divide-border text-sm">
            {extras.band.map((e, i) => (
              <li key={`${e.at}-${i}`} className="flex flex-wrap justify-between gap-x-3 py-1.5">
                <span className="text-muted-foreground">{when(e.at)}</span>
                <span>{t(bandEventKey(e.event))}</span>
              </li>
            ))}
          </ul>
        </Fold>
      )}
    </div>
  );
}

/**
 * For family and friends: what to do if someone has drunk far too much. General first aid,
 * with 112 first, so it is not advice about anyone's treatment (CLAUDE.md firm rule 1).
 */
export function TooMuchCard() {
  const { t } = useI18n();
  const signs = ["circle.tooMuch.sign1", "circle.tooMuch.sign2", "circle.tooMuch.sign3", "circle.tooMuch.sign4"];
  const steps = ["circle.tooMuch.step1", "circle.tooMuch.step2", "circle.tooMuch.step3", "circle.tooMuch.step4", "circle.tooMuch.step5"];
  return (
    <Card aria-labelledby="circle-toomuch-title">
      <CardHeader>
        <CardTitle id="circle-toomuch-title" className="flex items-center gap-2 text-base">
          <Phone className="h-4 w-4 text-red-600 dark:text-red-400" aria-hidden />
          {t("circle.tooMuch.title")}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm leading-relaxed text-body">
        <p className="font-medium">{t("circle.tooMuch.call", { emergency: HELPLINES.india.emergency })}</p>
        <ul className="list-disc space-y-1 pl-5">
          {signs.map((key) => (
            <li key={key}>{t(key)}</li>
          ))}
        </ul>
        <p className="font-medium">{t("circle.tooMuch.whileWaiting")}</p>
        <ul className="list-disc space-y-1 pl-5">
          {steps.map((key) => (
            <li key={key}>{t(key)}</li>
          ))}
        </ul>
        <Button asChild variant="outline" size="sm" className="gap-1.5">
          <a href={`tel:${HELPLINES.india.emergency}`}>
            <Phone className="h-4 w-4" aria-hidden />
            {t("circle.tooMuch.callButton", { emergency: HELPLINES.india.emergency })}
          </a>
        </Button>
      </CardContent>
    </Card>
  );
}
