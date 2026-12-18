"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { format } from "date-fns";
import { BookOpen, CalendarClock, CalendarPlus, ChevronDown, ChevronUp, HandHeart, HeartPulse, Lightbulb, MessageCircle, NotebookPen, PartyPopper, Printer, Sparkles, UserMinus } from "lucide-react";

import { ASK_KEYS } from "@/components/ask-for-support";
import { useI18n } from "@/components/i18n-provider";
import { CircleAlerts, CircleExtrasView } from "@/components/circle-extras-view";
import { SnapshotArticle } from "@/components/snapshot-article";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/hooks/use-auth";
import { HELP_STEPS, type HelpStep, type SupportedPerson, boardCounts, checkInPlan, milestoneFor, monthChange, newSinceLastVisit } from "@/lib/circle";
import { careKeys } from "@/lib/care";
import { circleHeadingName, circleName } from "@/lib/circle-name";
import { buildAppointmentIcs } from "@/lib/ics";
import { HELPLINES } from "@/lib/safety";
import { learnPath } from "@/lib/seo/alternates";
import type { ShareSnapshot } from "@/lib/share";

const dateTime = (ms: number) => format(new Date(ms), "d MMM yyyy, h:mm a");
const dateOnly = (ms: number) => format(new Date(ms), "d MMM yyyy");

const CHANGE_KEYS = { less: "circle.change.less", more: "circle.change.more", same: "circle.change.same" } as const;

const STEP_KEYS: Record<HelpStep, string> = {
  calm: "circle.step.calm",
  praise: "circle.step.praise",
  plan: "circle.step.plan",
  ask: "circle.step.ask",
  self: "circle.step.self"
};

const FAMILY_SAY = ["circle.say.family1", "circle.say.family2", "circle.say.family3"];
const FAMILY_AVOID = ["circle.avoid.1", "circle.avoid.2", "circle.avoid.3"];
const FRIEND_SAY = ["circle.say.friend1", "circle.say.friend2", "circle.say.friend3"];
const FRIEND_IDEAS = ["circle.idea.1", "circle.idea.2", "circle.idea.3", "circle.idea.4"];

/** Download a calendar file. The event lives in the supporter's own calendar; nothing is sent to us. */
function downloadIcs(ics: string, filename: string) {
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

/**
 * One gentle line about how this month compares with last month, from what the person shared.
 * Never a score and never red: a harder month gets a line about kindness, not blame.
 */
export function MonthChangeLine({ snapshot }: { snapshot: ShareSnapshot }) {
  const { t } = useI18n();
  const change = monthChange(snapshot);
  if (!change) return null;
  return (
    <p className="flex items-start gap-2 text-sm leading-relaxed text-body">
      <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden />
      {t(CHANGE_KEYS[change], { name: circleName(snapshot.label, t) })}
    </p>
  );
}

/** A list of short lines under a heading. */
function Lines({ title, keys, icon: Icon }: { title: string; keys: string[]; icon: typeof MessageCircle }) {
  const { t } = useI18n();
  return (
    <div className="space-y-2">
      <h3 className="flex items-center gap-2 text-sm font-semibold">
        <Icon className="h-4 w-4 text-sky-600 dark:text-sky-400" aria-hidden />
        {title}
      </h3>
      <ul className="list-inside list-disc space-y-1 text-sm leading-relaxed text-body">
        {keys.map((key) => (
          <li key={key}>{t(key)}</li>
        ))}
      </ul>
    </div>
  );
}

const stepsKey = (uid: string) => `recoverly:circle-steps:${uid}`;
const seenKey = (uid: string) => `recoverly:circle-seen:${uid}`;
const notesKey = (uid: string) => `recoverly:circle-notes:${uid}`;

/** Forget what this device keeps for a supporter: ticked steps, when they last looked, a doctor's notes, and "My space" (`lib/care.ts`). Called when the account is deleted. */
export function clearCircleSteps(uid: string): void {
  try {
    window.localStorage.removeItem(stepsKey(uid));
    window.localStorage.removeItem(seenKey(uid));
    window.localStorage.removeItem(notesKey(uid));
    for (const key of Object.values(careKeys(uid))) window.localStorage.removeItem(key);
  } catch {
    /* nothing to clear */
  }
}

function readRecord(key: string): Record<string, unknown> | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const value: unknown = JSON.parse(raw);
    return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/**
 * Who has sent something new since the supporter last looked (`newSinceLastVisit`). Worked out once
 * per visit, so the marks stay while they read; then this visit is kept as the last one. Only when
 * each copy was last updated is kept, on this device (a `recoverly:` key), never what it said.
 */
export function useNewSinceLastVisit(people: SupportedPerson[] | null): ReadonlySet<string> {
  const { user } = useAuth();
  const uid = user?.uid;
  const [fresh, setFresh] = useState<ReadonlySet<string>>(new Set());
  const done = useRef(false);

  useEffect(() => {
    if (!uid || !people || done.current) return;
    done.current = true;
    const saved = readRecord(seenKey(uid));
    const seen = saved ? Object.fromEntries(Object.entries(saved).filter((entry): entry is [string, number] => typeof entry[1] === "number")) : null;
    // Read from this device after the first render, so the server's markup and the browser's agree.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFresh(newSinceLastVisit(people, seen));
    try {
      window.localStorage.setItem(seenKey(uid), JSON.stringify(Object.fromEntries(people.map((person) => [person.id, person.updatedAt]))));
    } catch {
      /* not kept: everyone looks new next time, which is survivable */
    }
  }, [uid, people]);

  return fresh;
}

/** A small mark on someone who sent something new since the supporter last looked. */
export function NewBadge() {
  const { t } = useI18n();
  return <span className="inline-flex items-center rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">{t("circle.newBadge")}</span>;
}

/**
 * A run worth celebrating, from what the person shared (`milestoneFor`), with a nudge towards the
 * kind messages. Only ever good news: nothing is said when there is no milestone.
 */
export function MilestoneLine({ person, withHint }: { person: SupportedPerson; withHint?: boolean }) {
  const { t } = useI18n();
  const days = milestoneFor(person.snapshot);
  if (!days) return null;
  const name = circleName(person.snapshot.label, t);
  return (
    <div className="space-y-1 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3">
      <p className="flex items-start gap-2 text-sm font-medium leading-relaxed text-body">
        <PartyPopper className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden />
        {days >= 365 ? t("circle.milestoneYear", { name }) : t("circle.milestone", { name, days })}
      </p>
      {withHint && <p className="text-xs text-subtle">{t("circle.milestoneHint")}</p>}
    </div>
  );
}

const askTime = (ms: number) => format(new Date(ms), "d MMM, h:mm a");

/**
 * A person's ask for support (`ASKS`), on the supporter's page while it is showing. The words are
 * one of our fixed messages. The hint says how to answer and that it is not an emergency service.
 */
export function AskLine({ person }: { person: SupportedPerson }) {
  const { t } = useI18n();
  if (!person.ask) return null;
  const name = circleName(person.snapshot.label, t);
  return (
    <div className="space-y-1 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3" role="status">
      <p className="flex items-start gap-2 text-sm font-semibold text-body">
        <HandHeart className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" aria-hidden />
        {t("circle.askLine", { name, time: askTime(person.ask.at) })}
      </p>
      <p className="pl-6 text-sm text-body">&ldquo;{t(ASK_KEYS[person.ask.key])}&rdquo;</p>
      <p className="pl-6 text-xs leading-relaxed text-subtle">{t("circle.askHint", { emergency: HELPLINES.india.emergency })}</p>
    </div>
  );
}

/** At the top of a supporter's page: everyone who has asked for support in the last day, newest first. */
export function AskBanner({ people }: { people: SupportedPerson[] }) {
  const asking = people.filter((person) => person.ask).sort((a, b) => (b.ask?.at ?? 0) - (a.ask?.at ?? 0));
  if (asking.length === 0) return null;
  return (
    <section className="space-y-2 print:hidden" aria-live="polite">
      {asking.map((person) => (
        <AskLine key={person.id} person={person} />
      ))}
    </section>
  );
}

/**
 * When to reach out, from the harder times the person shared (`checkInPlan`), with a reminder for
 * the supporter's own calendar. Only a file on their device; nothing is sent.
 */
export function CheckInSuggestion({ person }: { person: SupportedPerson }) {
  const { t } = useI18n();
  // Read once per visit, so the suggestion does not move while they read.
  const [now] = useState(() => new Date());
  const plan = checkInPlan(person.snapshot.patterns, now);
  if (!plan) return null;
  const name = circleName(person.snapshot.label, t);
  const times = [plan.dayKey, plan.timeKey].filter((key): key is string => key !== null).map((key) => t(key)).join(", ");
  const save = () => downloadIcs(buildAppointmentIcs({ start: plan.at, title: t("circle.reminderEvent", { name }), minutes: 15 }), "check-in.ics");
  return (
    <div className="space-y-2 rounded-xl border border-sky-500/20 bg-sky-500/5 p-3">
      <p className="flex items-start gap-2 text-sm font-medium leading-relaxed text-body">
        <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" aria-hidden />
        {t("circle.harderTimes", { name, times })}
      </p>
      <p className="pl-6 text-sm text-body">{t("circle.checkInAt", { when: format(plan.at, "EEE d MMM, h:mm a") })}</p>
      <div className="pl-6">
        <Button type="button" size="sm" variant="outline" className="gap-1.5" onClick={save}>
          <CalendarPlus className="h-4 w-4" aria-hidden />
          {t("circle.reminderSave")}
        </Button>
      </div>
    </div>
  );
}

/** What to do after a slip, for family and friends, with the guide on slips. */
function SlipNote() {
  const { t, locale } = useI18n();
  return (
    <div className="space-y-2">
      <h3 className="flex items-center gap-2 text-sm font-semibold">
        <BookOpen className="h-4 w-4 text-sky-600 dark:text-sky-400" aria-hidden />
        {t("circle.slipTitle")}
      </h3>
      <p className="text-sm leading-relaxed text-body">{t("circle.slipBody")}</p>
      <Link href={learnPath(locale, "after-a-drinking-slip")} className="inline-flex text-sm font-medium text-emerald-700 underline underline-offset-2 dark:text-emerald-300">
        {t("circle.slipLink")}
      </Link>
    </div>
  );
}

const NOTES_MAX = 2000;

/**
 * A doctor's or counsellor's own notes about one person, for the next appointment. Kept on this
 * device only (a `recoverly:` key, so the shared-phone page clears it, and deleting the account
 * clears it): never sent to the person, to us, or anywhere else. Printed with the summary.
 */
function DoctorNotes({ person }: { person: SupportedPerson }) {
  const { t } = useI18n();
  const { user } = useAuth();
  const uid = user?.uid;
  const [text, setText] = useState("");
  const [saved, setSaved] = useState(false);
  const name = circleName(person.snapshot.label, t);

  useEffect(() => {
    if (!uid) return;
    const value = readRecord(notesKey(uid))?.[person.id];
    // Read from this device after the first render, so the server's markup and the browser's agree.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setText(typeof value === "string" ? value.slice(0, NOTES_MAX) : "");
  }, [uid, person.id]);

  const save = (value: string) => {
    setText(value);
    setSaved(false);
    if (!uid) return;
    try {
      const all = readRecord(notesKey(uid)) ?? {};
      if (value.trim()) all[person.id] = value;
      else delete all[person.id];
      window.localStorage.setItem(notesKey(uid), JSON.stringify(all));
      setSaved(true);
    } catch {
      /* not kept on this device */
    }
  };

  return (
    <div className="space-y-2 rounded-xl border border-border p-3">
      <h3 className="flex items-center gap-2 text-sm font-semibold">
        <NotebookPen className="h-4 w-4 text-sky-600 dark:text-sky-400" aria-hidden />
        {t("circle.notesTitle")}
      </h3>
      <p className="text-xs leading-relaxed text-subtle print:hidden">{t("circle.notesHint")}</p>
      <textarea
        value={text}
        maxLength={NOTES_MAX}
        rows={4}
        aria-label={t("circle.notesLabel", { name })}
        onChange={(event) => save(event.target.value)}
        className="w-full rounded-xl border border-border bg-surface-muted px-3 py-2 text-sm text-foreground focus:border-emerald-500/50 focus:outline-none print:hidden"
      />
      {saved && <p className="text-xs text-subtle print:hidden">{t("circle.notesSaved")}</p>}
      <p className="hidden whitespace-pre-wrap text-sm print:block">{text}</p>
    </div>
  );
}

/**
 * Small things to do this week, ticked off on this device only (a `recoverly:` key, so the
 * shared-phone page clears it). Nothing about it reaches the person or our servers.
 */
function WeekSteps() {
  const { t } = useI18n();
  const { user } = useAuth();
  const uid = user?.uid;
  const [done, setDone] = useState<ReadonlySet<HelpStep>>(new Set());

  useEffect(() => {
    if (!uid) return;
    let saved: unknown = [];
    try {
      saved = JSON.parse(window.localStorage.getItem(stepsKey(uid)) ?? "[]");
    } catch {
      saved = [];
    }
    const list: unknown[] = Array.isArray(saved) ? saved : [];
    const valid = HELP_STEPS.filter((step) => list.includes(step));
    // Read from this device after the first render, so the server's markup and the browser's agree.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDone(new Set(valid));
  }, [uid]);

  const save = (next: ReadonlySet<HelpStep>) => {
    setDone(next);
    if (!uid) return;
    try {
      window.localStorage.setItem(stepsKey(uid), JSON.stringify([...next]));
    } catch {
      /* not kept: the ticks last until the page closes, which is survivable */
    }
  };

  const toggle = (step: HelpStep) => {
    const next = new Set(done);
    if (next.has(step)) next.delete(step);
    else next.add(step);
    save(next);
  };

  return (
    <div className="space-y-2">
      <h3 className="flex items-center gap-2 text-sm font-semibold">
        <HeartPulse className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden />
        {t("circle.stepsTitle")}
      </h3>
      <p className="text-xs text-subtle">{t("circle.stepsHint")}</p>
      {HELP_STEPS.map((step) => (
        <label key={step} className="flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" checked={done.has(step)} onChange={() => toggle(step)} className="h-4 w-4 accent-emerald-600" />
          {t(STEP_KEYS[step])}
        </label>
      ))}
      {done.size > 0 && (
        <Button type="button" size="sm" variant="outline" onClick={() => save(new Set())}>
          {t("circle.stepsReset")}
        </Button>
      )}
    </div>
  );
}

/** A reminder in the supporter's own calendar to check in. Only a file on their device; nothing is sent. */
function CheckInReminder({ people }: { people: SupportedPerson[] }) {
  const { t } = useI18n();
  const [when, setWhen] = useState("");
  const [who, setWho] = useState("");
  const names = people.map((person) => person.snapshot.label).filter((name): name is string => Boolean(name));

  const save = () => {
    const start = new Date(when);
    if (Number.isNaN(start.getTime())) return;
    const title = who ? t("circle.reminderEvent", { name: who }) : t("circle.reminderEventPlain");
    downloadIcs(buildAppointmentIcs({ start, title, minutes: 15 }), "check-in.ics");
  };

  return (
    <div className="space-y-2">
      <h3 className="flex items-center gap-2 text-sm font-semibold">
        <CalendarPlus className="h-4 w-4 text-sky-600 dark:text-sky-400" aria-hidden />
        {t("circle.reminderTitle")}
      </h3>
      <p className="text-xs text-subtle">{t("circle.reminderHint")}</p>
      <div className="flex flex-wrap items-center gap-2">
        {names.length > 0 && (
          <select
            value={who}
            aria-label={t("circle.reminderWho")}
            onChange={(event) => setWho(event.target.value)}
            className="h-11 rounded-xl border border-border bg-surface-muted px-3 text-sm text-foreground focus:border-emerald-500/50 focus:outline-none"
          >
            <option value="">{t("circle.reminderWho")}</option>
            {names.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        )}
        <input
          type="datetime-local"
          value={when}
          aria-label={t("circle.reminderWhen")}
          onChange={(event) => setWhen(event.target.value)}
          className="h-11 rounded-xl border border-border bg-surface-muted px-3 text-sm text-foreground focus:border-emerald-500/50 focus:outline-none"
        />
        <Button type="button" variant="outline" disabled={when === ""} onClick={save} className="gap-1.5">
          <CalendarPlus className="h-4 w-4" aria-hidden />
          {t("circle.reminderSave")}
        </Button>
      </div>
    </div>
  );
}

/** The family and guardian page's own tools. */
export function FamilyTools({ people }: { people: SupportedPerson[] }) {
  const { t } = useI18n();
  return (
    <Card className="print:hidden">
      <CardHeader>
        <CardTitle className="text-base">{t("circle.toolsTitle.family")}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <WeekSteps />
        <Lines title={t("circle.sayTitle")} keys={FAMILY_SAY} icon={MessageCircle} />
        <Lines title={t("circle.avoidTitle")} keys={FAMILY_AVOID} icon={MessageCircle} />
        <SlipNote />
        <CheckInReminder people={people} />
        <div className="space-y-1 rounded-xl border border-sky-500/20 bg-sky-500/5 p-3">
          <h3 className="text-sm font-semibold">{t("circle.careTitle")}</h3>
          <p className="text-sm leading-relaxed text-body">{t("circle.careBody", { teleManas: HELPLINES.india.teleManas, deaddiction: HELPLINES.india.deaddiction })}</p>
        </div>
      </CardContent>
    </Card>
  );
}

/** The friend and supporter page's own tools. */
export function FriendTools({ people }: { people: SupportedPerson[] }) {
  const { t } = useI18n();
  return (
    <Card className="print:hidden">
      <CardHeader>
        <CardTitle className="text-base">{t("circle.toolsTitle.friend")}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <Lines title={t("circle.ideasTitle")} keys={FRIEND_IDEAS} icon={Lightbulb} />
        <Lines title={t("circle.sayTitle")} keys={FRIEND_SAY} icon={MessageCircle} />
        <WeekSteps />
        <SlipNote />
        <CheckInReminder people={people} />
      </CardContent>
    </Card>
  );
}

/**
 * The doctor and counsellor page's board: live counts like the team workspace's, then one row per
 * person. A summary opens one at a time, so printing prints only that one. An appointment can go
 * into the doctor's own calendar as a file. Nothing here is sent anywhere.
 */
export function DoctorBoard({ people, busy, onRemove, fresh }: { people: SupportedPerson[]; busy: boolean; onRemove: (id: string) => void; fresh: ReadonlySet<string> }) {
  const { t } = useI18n();
  const [open, setOpen] = useState<string | null>(null);
  const [appt, setAppt] = useState<Record<string, string>>({});
  // The board's clock, read once per visit, so the counts are the same on every render.
  const [now] = useState(() => Date.now());
  const counts = boardCounts(people, now);

  // Soonest to end first: those are the people whose copy a clinician may want to read before it goes.
  const sorted = [...people].sort((a, b) => a.expiresAt - b.expiresAt);

  const saveAppointment = (person: SupportedPerson) => {
    const start = new Date(appt[person.id] ?? "");
    if (Number.isNaN(start.getTime())) return;
    const name = circleName(person.snapshot.label, t);
    downloadIcs(buildAppointmentIcs({ start, title: t("circle.apptEvent", { name }) }), "appointment.ics");
  };

  return (
    <section className="space-y-4" aria-labelledby="circle-board-title">
      <div className="print:hidden">
        <h2 id="circle-board-title" className="text-base font-semibold">
          {t("circle.peopleTitle")}
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-subtle">{t("circle.doctorNote")}</p>
      </div>

      <div className="grid grid-cols-3 gap-3 print:hidden">
        {([
          ["circle.board.sharing", counts.sharing],
          ["circle.board.recent", counts.recent],
          ["circle.board.ending", counts.ending]
        ] as const).map(([key, value]) => (
          <div key={key} className="rounded-xl border border-border p-3 text-center">
            <p className="text-2xl font-semibold tabular-nums">{value}</p>
            <p className="text-xs text-muted-foreground">{t(key)}</p>
          </div>
        ))}
      </div>

      {people.length === 0 ? (
        <p className="text-sm leading-relaxed text-muted-foreground print:hidden">{t("circle.noPeople")}</p>
      ) : (
        <ul className="space-y-3">
          {sorted.map((person) => {
            const isOpen = open === person.id;
            return (
              <li key={person.id} className={isOpen ? "space-y-3" : "space-y-3 print:hidden"}>
                <div className="space-y-2 rounded-xl border border-border p-3 print:hidden">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                        {circleHeadingName(person.snapshot.label, t)}
                        {fresh.has(person.id) && <NewBadge />}
                      </p>
                      <p className="text-xs text-muted-foreground">{t("circle.boardLine", { updated: dateOnly(person.updatedAt), expires: dateTime(person.expiresAt) })}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button type="button" size="sm" variant="outline" className="gap-1.5" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : person.id)}>
                        {isOpen ? <ChevronUp className="h-4 w-4" aria-hidden /> : <ChevronDown className="h-4 w-4" aria-hidden />}
                        {isOpen ? t("common.close") : t("circle.open")}
                      </Button>
                      {isOpen && (
                        <Button type="button" size="sm" variant="outline" className="gap-1.5" onClick={() => window.print()}>
                          <Printer className="h-4 w-4" aria-hidden />
                          {t("circle.print")}
                        </Button>
                      )}
                    </div>
                  </div>
                  <AskLine person={person} />
                  <MonthChangeLine snapshot={person.snapshot} />
                  <MilestoneLine person={person} />
                  <CircleAlerts person={person} />
                  {isOpen && (
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="datetime-local"
                        value={appt[person.id] ?? ""}
                        aria-label={t("circle.apptLabel")}
                        onChange={(event) => setAppt((current) => ({ ...current, [person.id]: event.target.value }))}
                        className="h-11 rounded-xl border border-border bg-surface-muted px-3 text-sm text-foreground focus:border-emerald-500/50 focus:outline-none"
                      />
                      <Button type="button" size="sm" variant="outline" className="gap-1.5" disabled={!appt[person.id]} onClick={() => saveAppointment(person)}>
                        <CalendarPlus className="h-4 w-4" aria-hidden />
                        {t("circle.apptSave")}
                      </Button>
                      <Button type="button" size="sm" variant="ghost" className="gap-1.5 text-muted-foreground" disabled={busy} onClick={() => onRemove(person.id)}>
                        <UserMinus className="h-4 w-4" aria-hidden />
                        {t("circle.remove")}
                      </Button>
                    </div>
                  )}
                </div>
                {isOpen && <SnapshotArticle snapshot={person.snapshot} meta={t("circle.readUntil", { updated: dateOnly(person.updatedAt), expires: dateTime(person.expiresAt) })} />}
                {isOpen && <DoctorNotes person={person} />}
                {isOpen && <CircleExtrasView person={person} />}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
