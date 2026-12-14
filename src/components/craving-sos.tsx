"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Bot, Heart, LifeBuoy, LifeBuoy as Ring, Waves, X, MessageCircle, Phone } from "lucide-react";

import { useT } from "@/components/i18n-provider";
import { AskForSupport } from "@/components/ask-for-support";
import { PlanList } from "@/components/plan-list";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import { usePlans } from "@/hooks/use-plans";
import { useSupportPerson } from "@/hooks/use-support-person";
import { breathPhaseAt } from "@/lib/analytics";
import { addCravingEvent } from "@/lib/firestore";
import { HELPLINES } from "@/lib/safety";
import { CRAVING_OUTCOMES } from "@/lib/schemas";
import { smsHref, telHref } from "@/lib/support-person";
import { loadNote } from "@/lib/wins";

/**
 * Craving SOS — an urge-surfing companion for the hardest moment.
 *
 * The premise (standard in relapse-prevention work): a craving is a wave. It
 * rises, peaks and passes, usually within a few minutes, whether or not you act
 * on it. Riding it out once makes the next one easier.
 *
 * Design rules that matter more than the UI here:
 *  - Opening this is itself a win. We log the event regardless of outcome and
 *    never imply failure if they drank.
 *  - Real help is always one tap away — the AI coach and live helplines are on
 *    screen the whole time, not buried behind the timer.
 *  - It can be closed instantly. Trapping someone mid-craving would be cruel.
 */

/** Cravings typically crest and fall within a few minutes. */
const SUGGESTED_SECONDS = 300;

type Phase = "intro" | "surfing" | "outcome" | "done";

/** `breathPhaseAt` stays language-neutral (and unit-tested on these labels); the
 *  translation happens here at the edge. */
const BREATH_LABEL_KEYS: Record<string, string> = {
  "Breathe in": "sos.breatheIn",
  Hold: "sos.hold",
  "Breathe out": "sos.breatheOut"
};

/**
 * Opens the SOS flow when the page is reached as /dashboard?sos=1, which is what
 * the installed app's "I'm struggling right now" shortcut and the coach's error
 * message point at. It had been opening the plain dashboard. The parameter is
 * removed afterwards so a refresh does not reopen it.
 */
function OpenFromLink({ onOpen }: { onOpen: () => void }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const wanted = searchParams.get("sos") === "1";

  useEffect(() => {
    if (!wanted) return;
    onOpen();
    const rest = new URLSearchParams(searchParams.toString());
    rest.delete("sos");
    const query = rest.toString();
    router.replace(query ? `?${query}` : window.location.pathname, { scroll: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wanted]);

  return null;
}

export function CravingSos({ userId, motivation }: { userId: string; motivation?: string }) {
  const t = useT();
  const [plans] = usePlans(userId);
  const [person] = useSupportPerson(userId);
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState<Phase>("intro");
  const [intensity, setIntensity] = useState(3);
  const [elapsed, setElapsed] = useState(0);
  const [saving, setSaving] = useState(false);
  const savedRef = useRef(false);
  // Their note for a hard moment, read fresh each time the dialog is open (it lives on this device only).
  const note = open ? loadNote(userId).trim() : "";

  const reset = useCallback(() => {
    setPhase("intro");
    setIntensity(3);
    setElapsed(0);
    setSaving(false);
    savedRef.current = false;
  }, []);

  // One timer, one piece of state: the breath step is derived from elapsed.
  useEffect(() => {
    if (phase !== "surfing") return;
    const id = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(id);
  }, [phase]);

  const record = async (outcome: (typeof CRAVING_OUTCOMES)[number]) => {
    if (savedRef.current) return;
    savedRef.current = true;
    setSaving(true);
    try {
      await addCravingEvent(userId, { intensity, outcome, secondsElapsed: elapsed });
    } catch {
      // Never block the user on a logging failure in this moment.
    } finally {
      setSaving(false);
      setPhase("done");
    }
  };

  const close = () => {
    setOpen(false);
    // Let the dialog animate out before resetting.
    setTimeout(reset, 200);
  };

  const step = breathPhaseAt(elapsed);
  const mins = Math.floor(elapsed / 60);
  const secs = elapsed % 60;
  const progress = Math.min(elapsed / SUGGESTED_SECONDS, 1);

  return (
    <>
      <Suspense fallback={null}>
        <OpenFromLink onOpen={() => setOpen(true)} />
      </Suspense>
      <Button
        type="button"
        variant="outline"
        onClick={() => setOpen(true)}
        className="w-full justify-center gap-2 border-sky-500/40 text-sky-700 hover:bg-sky-500/10 dark:text-sky-300 sm:w-auto"
      >
        <Waves className="h-4 w-4" />
        {t("sos.trigger")}
      </Button>

      <Dialog open={open} onOpenChange={(v) => (v ? setOpen(true) : close())}>
        <DialogContent className="sm:max-w-md">
          {phase === "intro" && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Waves className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                  {t("sos.title")}
                </DialogTitle>
                <DialogDescription>{t("sos.intro")}</DialogDescription>
              </DialogHeader>

              <div className="space-y-4 py-2">
                <div className="space-y-2">
                  <p className="text-sm font-medium">{t("sos.howStrong")}</p>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setIntensity(n)}
                        aria-label={t("sos.intensityAria", { n })}
                        aria-pressed={intensity === n}
                        className={`h-11 flex-1 rounded-xl border text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                          intensity === n
                            ? "border-sky-500 bg-sky-500/15 text-sky-700 dark:text-sky-200"
                            : "border-border text-muted-foreground hover:bg-surface"
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                  <p className="text-xs text-subtle">{t("sos.scaleHint")}</p>
                </div>

                <Button type="button" className="w-full" onClick={() => setPhase("surfing")}>
                  {t("sos.start")}
                </Button>
              </div>
            </>
          )}

          {phase === "surfing" && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Waves className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                  {t("sos.riding")}
                </DialogTitle>
              </DialogHeader>

              <div className="space-y-5 py-2 text-center">
                {/* Breathing pacer — the circle expands on the in-breath. */}
                <div className="flex flex-col items-center gap-3">
                  <div
                    className="flex h-32 w-32 items-center justify-center rounded-full bg-sky-500/10 transition-transform duration-1000 ease-in-out"
                    style={{ transform: `scale(${step.scale})` }}
                  >
                    <div className="text-center">
                      <p className="text-base font-semibold text-sky-700 dark:text-sky-200">
                        {t(BREATH_LABEL_KEYS[step.label] ?? "sos.breatheIn")}
                      </p>
                      <p className="text-2xl font-bold tabular-nums">{step.remaining}</p>
                    </div>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface">
                    <div
                      className="h-full rounded-full bg-sky-500 transition-all duration-1000 ease-linear"
                      style={{ width: `${progress * 100}%` }}
                    />
                  </div>
                  <p className="text-xs text-subtle tabular-nums">
                    {mins}:{secs.toString().padStart(2, "0")} — {t("sos.easeHint")}
                  </p>
                </div>

                {note && (
                  <div className="rounded-xl bg-violet-500/10 px-3 py-2 text-left text-sm">
                    <p className="text-xs font-medium text-violet-800 dark:text-violet-200">{t("note.pocketHeading")}</p>
                    <p className="mt-0.5 whitespace-pre-wrap italic">{note}</p>
                  </div>
                )}

                {motivation && (
                  <p className="flex items-start gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-left text-sm italic text-emerald-800 dark:bg-emerald-950/20 dark:text-emerald-200/80">
                    <Heart className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {motivation}
                  </p>
                )}

                {/* What they decided to do, in their own words. The point of a plan
                    is that nobody has to work out a response mid-craving. */}
                <PlanList plans={plans} />

                {/* Reaching a real person beats any in-app support, so offer it
                    first. If the user has saved someone (on this device only),
                    one tap calls or texts them. Otherwise the sms: link carries
                    no recipient and the user chooses from their own contacts.
                    Either way these open the phone's own apps: nothing is sent
                    by Recoverly and nothing touches the server. */}
                {person ? (
                  <div className="grid gap-2 sm:grid-cols-2">
                    <Button asChild variant="outline" className="gap-1.5">
                      <a href={telHref(person)}>
                        <Phone className="h-4 w-4" /> {t("person.call", { name: person.name })}
                      </a>
                    </Button>
                    <Button asChild variant="outline" className="gap-1.5">
                      <a href={smsHref(person, t("sos.textBody"))}>
                        <MessageCircle className="h-4 w-4" /> {t("person.text", { name: person.name })}
                      </a>
                    </Button>
                  </div>
                ) : (
                  <Button asChild variant="outline" className="w-full gap-1.5">
                    <a href={`sms:?&body=${encodeURIComponent(t("sos.textBody"))}`}>
                      <MessageCircle className="h-4 w-4" /> {t("sos.textSomeone")}
                    </a>
                  </Button>
                )}

                {/* Only for someone who shares with at least one supporter. */}
                <AskForSupport compact />

                <div className="grid gap-2 sm:grid-cols-2">
                  <Button asChild variant="outline" className="gap-1.5">
                    <Link href="/ai">
                      <Bot className="h-4 w-4" /> {t("sos.talkItThrough")}
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="gap-1.5">
                    <Link href="/support">
                      <LifeBuoy className="h-4 w-4" /> {t("sos.getHelpNow")}
                    </Link>
                  </Button>
                </div>

                <p className="text-xs text-subtle">
                  {t("sos.crisisPrefix")} Tele-MANAS{" "}
                  <a href={`tel:${HELPLINES.india.teleManas}`} className="font-medium text-sky-700 underline underline-offset-2 dark:text-sky-300">
                    {HELPLINES.india.teleManas}
                  </a>{" "}
                  · {t("common.emergency")}{" "}
                  <a href={`tel:${HELPLINES.india.emergency}`} className="font-medium text-sky-700 underline underline-offset-2 dark:text-sky-300">
                    {HELPLINES.india.emergency}
                  </a>
                </p>

                <Button type="button" className="w-full" onClick={() => setPhase("outcome")}>
                  {t("sos.done")}
                </Button>
              </div>
            </>
          )}

          {phase === "outcome" && (
            <>
              <DialogHeader>
                <DialogTitle>{t("sos.outcomeTitle")}</DialogTitle>
                <DialogDescription>{t("sos.outcomeBody")}</DialogDescription>
              </DialogHeader>
              <div className="space-y-2 py-2">
                <Button type="button" variant="outline" className="w-full justify-start" disabled={saving} onClick={() => record("passed")}>
                  {t("sos.outcomePassed")}
                </Button>
                <Button type="button" variant="outline" className="w-full justify-start" disabled={saving} onClick={() => record("drank")}>
                  {t("sos.outcomeDrank")}
                </Button>
                <Button type="button" variant="outline" className="w-full justify-start" disabled={saving} onClick={() => record("unresolved")}>
                  {t("sos.outcomeUnresolved")}
                </Button>
              </div>
            </>
          )}

          {phase === "done" && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Ring className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  {t("sos.doneTitle")}
                </DialogTitle>
                <DialogDescription>{t("sos.doneBody")}</DialogDescription>
              </DialogHeader>
              <Button type="button" className="mt-2 w-full" onClick={close}>
                {t("sos.close")}
              </Button>
            </>
          )}

          {phase !== "done" && (
            <button
              type="button"
              onClick={close}
              className="absolute right-4 top-4 rounded-lg p-1 text-muted-foreground transition-colors hover:bg-surface"
              aria-label={t("common.close")}
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
