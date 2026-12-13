"use client";

import Link from "next/link";
import { useState } from "react";
import { HeartHandshake, MessageCircle, Phone, Printer, ShieldCheck, Smile, Trash2 } from "lucide-react";

import { useI18n } from "@/components/i18n-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/use-auth";
import {
  BOUNDARY_MAX_CHARS,
  CARE_MOODS,
  type CareCheckIns,
  type CareMood,
  EMERGENCY_FIELD_MAX,
  type EmergencyPlan,
  MAX_BOUNDARIES,
  TALK_FIELD_MAX,
  TALK_SITUATIONS,
  type TalkPlan,
  type TalkSituation,
  careKeys,
  dayKey,
  lastDays,
  needsCare,
  parseBoundaries,
  parseCheckIns,
  parseEmergencyPlan,
  parseTalkPlan,
  recordCheckIn
} from "@/lib/care";
import { HELPLINES } from "@/lib/safety";
import { learnPath } from "@/lib/seo/alternates";

/** Read one JSON value this device keeps, or `null`. */
function readStored(key: string): unknown {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as unknown) : null;
  } catch {
    return null;
  }
}

function writeStored(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or blocked: the tool still works for this visit */
  }
}

const MOOD_KEYS: Record<CareMood, string> = { 1: "care.mood1", 2: "care.mood2", 3: "care.mood3", 4: "care.mood4", 5: "care.mood5" };
const MOOD_COLOURS: Record<CareMood, string> = {
  1: "bg-sky-900/70",
  2: "bg-sky-700/70",
  3: "bg-sky-500/60",
  4: "bg-emerald-500/60",
  5: "bg-emerald-400/80"
};

const SITUATION_KEYS: Record<TalkSituation, { label: string; tips: string[] }> = {
  worry: { label: "care.talk.worry", tips: ["care.talk.worryTip1", "care.talk.worryTip2", "care.talk.worryTip3"] },
  slip: { label: "care.talk.slip", tips: ["care.talk.slipTip1", "care.talk.slipTip2", "care.talk.slipTip3"] },
  boundary: { label: "care.talk.boundary", tips: ["care.talk.boundaryTip1", "care.talk.boundaryTip2", "care.talk.boundaryTip3"] },
  praise: { label: "care.talk.praise", tips: ["care.talk.praiseTip1", "care.talk.praiseTip2", "care.talk.praiseTip3"] }
};

const TALK_FIELDS: { field: "when" | "feel" | "like"; label: string }[] = [
  { field: "when", label: "care.talk.when" },
  { field: "feel", label: "care.talk.feel" },
  { field: "like", label: "care.talk.like" }
];

/** "How am I doing?": one tap a day for the supporter themselves, two weeks kept, on this device only. */
function SelfCheckIn({ uid }: { uid: string }) {
  const { t } = useI18n();
  const key = careKeys(uid).checkIns;
  const [checkIns, setCheckIns] = useState<CareCheckIns>(() => parseCheckIns(readStored(key)));
  const now = new Date();
  const today = checkIns[dayKey(now)];

  const choose = (mood: CareMood) => {
    const next = recordCheckIn(checkIns, mood, new Date());
    setCheckIns(next);
    writeStored(key, next);
  };

  return (
    <section className="space-y-3" aria-labelledby="care-checkin">
      <h3 id="care-checkin" className="flex items-center gap-2 text-sm font-semibold">
        <Smile className="h-4 w-4 text-sky-600 dark:text-sky-400" aria-hidden />
        {t("care.checkinTitle")}
      </h3>
      <p className="text-sm leading-relaxed text-muted-foreground">{t("care.checkinIntro")}</p>
      <div className="flex flex-wrap gap-2" role="group" aria-label={t("care.checkinTitle")}>
        {CARE_MOODS.map((mood) => (
          <Button key={mood} type="button" size="sm" variant={today === mood ? "default" : "outline"} aria-pressed={today === mood} onClick={() => choose(mood)}>
            {t(MOOD_KEYS[mood])}
          </Button>
        ))}
      </div>
      <div className="flex items-end gap-1" aria-label={t("care.checkinStrip")}>
        {lastDays(now, 14).map((day) => {
          const mood = checkIns[day];
          return (
            <span
              key={day}
              title={mood ? `${day}: ${t(MOOD_KEYS[mood])}` : day}
              className={`h-6 w-4 rounded-sm ${mood ? MOOD_COLOURS[mood] : "bg-muted"}`}
            />
          );
        })}
      </div>
      <p className="text-xs text-subtle">{t("care.checkinPrivate")}</p>
      {needsCare(checkIns, now) && (
        <div role="status" className="space-y-1 rounded-xl border border-sky-500/30 bg-sky-500/10 p-3">
          <p className="text-sm font-semibold">{t("care.lowTitle")}</p>
          <p className="text-sm leading-relaxed text-body">{t("care.lowBody", { teleManas: HELPLINES.india.teleManas, teleManasAlt: HELPLINES.india.teleManasAlt })}</p>
        </div>
      )}
    </section>
  );
}

/** The supporter's own limits, written by them, kept on this device and printable. */
function Boundaries({ uid }: { uid: string }) {
  const { t } = useI18n();
  const key = careKeys(uid).boundaries;
  const [lines, setLines] = useState<string[]>(() => parseBoundaries(readStored(key)));
  const [draft, setDraft] = useState("");

  const save = (next: string[]) => {
    setLines(next);
    writeStored(key, next);
  };
  const add = () => {
    const text = draft.trim();
    if (!text || lines.length >= MAX_BOUNDARIES) return;
    save([...lines, text.slice(0, BOUNDARY_MAX_CHARS)]);
    setDraft("");
  };

  return (
    <section className="space-y-3" aria-labelledby="care-boundaries">
      <h3 id="care-boundaries" className="flex items-center gap-2 text-sm font-semibold">
        <ShieldCheck className="h-4 w-4 text-sky-600 dark:text-sky-400" aria-hidden />
        {t("care.boundariesTitle")}
      </h3>
      <p className="text-sm leading-relaxed text-muted-foreground print:hidden">{t("care.boundariesIntro")}</p>
      <ul className="list-inside list-disc space-y-1 text-sm leading-relaxed text-body print:hidden">
        <li>{t("care.boundaryExample1")}</li>
        <li>{t("care.boundaryExample2")}</li>
      </ul>
      {lines.length > 0 && (
        <ol className="space-y-1.5">
          {lines.map((line, index) => (
            <li key={`${index}-${line}`} className="flex items-start justify-between gap-2 rounded-lg border border-border p-2 text-sm">
              <span className="break-words">{line}</span>
              <button
                type="button"
                onClick={() => save(lines.filter((_, i) => i !== index))}
                className="shrink-0 text-muted-foreground hover:text-foreground print:hidden"
                aria-label={t("care.remove")}
              >
                <Trash2 className="h-4 w-4" aria-hidden />
              </button>
            </li>
          ))}
        </ol>
      )}
      {lines.length < MAX_BOUNDARIES && (
        <div className="flex gap-2 print:hidden">
          <Input
            value={draft}
            maxLength={BOUNDARY_MAX_CHARS}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") add();
            }}
            placeholder={t("care.boundaryPlaceholder")}
            aria-label={t("care.boundariesTitle")}
          />
          <Button type="button" variant="outline" onClick={add} disabled={!draft.trim()}>
            {t("care.add")}
          </Button>
        </div>
      )}
    </section>
  );
}

/** Plan a hard conversation: tips for the situation and an "I" sentence in the supporter's own words. */
function TalkPlanner({ uid }: { uid: string }) {
  const { t } = useI18n();
  const key = careKeys(uid).talk;
  const [plan, setPlan] = useState<TalkPlan>(() => parseTalkPlan(readStored(key)) ?? { situation: "worry", when: "", feel: "", like: "" });
  const [saved, setSaved] = useState(false);

  const update = (patch: Partial<TalkPlan>) => {
    setPlan((current) => ({ ...current, ...patch }));
    setSaved(false);
  };
  const sentence = plan.when.trim() && plan.feel.trim() && plan.like.trim() ? t("care.talk.sentence", { when: plan.when.trim(), feel: plan.feel.trim(), like: plan.like.trim() }) : null;

  return (
    <section className="space-y-3 print:hidden" aria-labelledby="care-talk">
      <h3 id="care-talk" className="flex items-center gap-2 text-sm font-semibold">
        <MessageCircle className="h-4 w-4 text-sky-600 dark:text-sky-400" aria-hidden />
        {t("care.talkTitle")}
      </h3>
      <p className="text-sm leading-relaxed text-muted-foreground">{t("care.talkIntro")}</p>
      <div className="flex flex-wrap gap-2" role="group" aria-label={t("care.talkTitle")}>
        {TALK_SITUATIONS.map((situation) => (
          <Button key={situation} type="button" size="sm" variant={plan.situation === situation ? "default" : "outline"} aria-pressed={plan.situation === situation} onClick={() => update({ situation })}>
            {t(SITUATION_KEYS[situation].label)}
          </Button>
        ))}
      </div>
      <ul className="list-inside list-disc space-y-1 text-sm leading-relaxed text-body">
        {SITUATION_KEYS[plan.situation].tips.map((tip) => (
          <li key={tip}>{t(tip)}</li>
        ))}
      </ul>
      <div className="grid gap-3 sm:grid-cols-3">
        {TALK_FIELDS.map(({ field, label }) => (
          <div key={field} className="space-y-1">
            <Label htmlFor={`care-talk-${field}`}>{t(label)}</Label>
            <Input id={`care-talk-${field}`} value={plan[field]} maxLength={TALK_FIELD_MAX} onChange={(event) => update({ [field]: event.target.value })} />
          </div>
        ))}
      </div>
      {sentence && <p className="rounded-xl bg-emerald-500/10 p-3 text-sm leading-relaxed text-body">“{sentence}”</p>}
      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            writeStored(key, plan);
            setSaved(true);
          }}
        >
          {t("care.saveOnDevice")}
        </Button>
        {saved && (
          <span role="status" className="text-xs text-emerald-700 dark:text-emerald-300">
            {t("care.savedOnDevice")}
          </span>
        )}
      </div>
    </section>
  );
}

/** Who to call and where to go, written ahead of a bad night, kept on this device and printable. */
function EmergencyPlanCard({ uid }: { uid: string }) {
  const { t } = useI18n();
  const key = careKeys(uid).emergency;
  const [plan, setPlan] = useState<EmergencyPlan>(() => parseEmergencyPlan(readStored(key)));
  const [saved, setSaved] = useState(false);
  const fields: { field: keyof EmergencyPlan; label: string }[] = [
    { field: "firstCall", label: "care.emergency.firstCall" },
    { field: "hospital", label: "care.emergency.hospital" },
    { field: "doctor", label: "care.emergency.doctor" }
  ];

  return (
    <section className="space-y-3" aria-labelledby="care-emergency">
      <h3 id="care-emergency" className="flex items-center gap-2 text-sm font-semibold">
        <Phone className="h-4 w-4 text-red-600 dark:text-red-400" aria-hidden />
        {t("care.emergencyTitle")}
      </h3>
      <p className="text-sm leading-relaxed text-body">{t("care.emergencyFixed", { emergency: HELPLINES.india.emergency, teleManas: HELPLINES.india.teleManas })}</p>
      <div className="grid gap-3 sm:grid-cols-3">
        {fields.map(({ field, label }) => (
          <div key={field} className="space-y-1">
            <Label htmlFor={`care-emergency-${field}`}>{t(label)}</Label>
            <Input
              id={`care-emergency-${field}`}
              value={plan[field]}
              maxLength={EMERGENCY_FIELD_MAX}
              onChange={(event) => {
                setPlan((current) => ({ ...current, [field]: event.target.value }));
                setSaved(false);
              }}
            />
          </div>
        ))}
      </div>
      <div className="space-y-1">
        <Label htmlFor="care-emergency-notes">{t("care.emergency.notes")}</Label>
        <Textarea
          id="care-emergency-notes"
          value={plan.notes}
          maxLength={EMERGENCY_FIELD_MAX}
          rows={2}
          onChange={(event) => {
            setPlan((current) => ({ ...current, notes: event.target.value }));
            setSaved(false);
          }}
        />
      </div>
      <p className="text-xs leading-relaxed text-subtle">{t("care.emergencySigns", { emergency: HELPLINES.india.emergency })}</p>
      <div className="flex flex-wrap items-center gap-3 print:hidden">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            writeStored(key, plan);
            setSaved(true);
          }}
        >
          {t("care.saveOnDevice")}
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={() => window.print()}>
          <Printer className="mr-1.5 h-4 w-4" aria-hidden />
          {t("care.print")}
        </Button>
        {saved && (
          <span role="status" className="text-xs text-emerald-700 dark:text-emerald-300">
            {t("care.savedOnDevice")}
          </span>
        )}
      </div>
    </section>
  );
}

/**
 * "My space": the family member's, guardian's or friend's own page, about them rather than the person they support.
 * Nothing on it is sent anywhere; it is kept on this device and cleared with the account.
 */
export function CareSpace() {
  const { t, locale } = useI18n();
  const { user } = useAuth();
  if (!user) return null;
  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-xl font-bold">
          <HeartHandshake className="h-5 w-5 text-emerald-600 dark:text-emerald-400" aria-hidden />
          {t("care.title")}
        </h1>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{t("care.intro")}</p>
      </div>
      <Card>
        <CardHeader className="print:hidden">
          <CardTitle className="text-base">{t("care.yourselfTitle")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-8">
          <div className="print:hidden">
            <SelfCheckIn uid={user.uid} />
          </div>
          <Boundaries uid={user.uid} />
          <TalkPlanner uid={user.uid} />
          <EmergencyPlanCard uid={user.uid} />
        </CardContent>
      </Card>
      <p className="text-sm text-muted-foreground print:hidden">
        <Link href={learnPath(locale, "helping-someone-who-drinks")} className="underline underline-offset-2 hover:text-foreground">
          {t("care.guideLink")}
        </Link>{" "}
        · <Link href="/circle" className="underline underline-offset-2 hover:text-foreground">{t("care.backToPeople")}</Link>
      </p>
    </div>
  );
}
