"use client";

import { useEffect, useMemo, useState } from "react";

import { ProtectedRoute } from "@/components/protected-route";
import { useI18n } from "@/components/i18n-provider";
import { PrintButton } from "@/components/print-button";
import { useAuth } from "@/hooks/use-auth";
import { loadDrinkFreeDays, loadMyLine, type Weekday } from "@/lib/drink-tools";
import { getUserProfile } from "@/lib/firestore";
import { buildHelplineCard } from "@/lib/helplines";
import { type Plan, loadPlans } from "@/lib/plans";
import { type SupportPerson, loadPerson } from "@/lib/support-person";
import { loadNote } from "@/lib/wins";

const DAY_KEYS = ["tools.mon", "tools.tue", "tools.wed", "tools.thu", "tools.fri", "tools.sat", "tools.sun"] as const;

export default function PocketCardPage() {
  return (
    <ProtectedRoute memberOnly="redirect">
      <PocketCard />
    </ProtectedRoute>
  );
}

/**
 * One printable page with what helps in a hard moment: the person's own reason, their plans, the person they can call,
 * their drink-free days, their line for saying no, and the national helplines. Put together on this device from what is
 * already here; nothing on it is sent anywhere.
 */
function PocketCard() {
  const { t, locale } = useI18n();
  const { user } = useAuth();
  const [reason, setReason] = useState<string>("");
  const uid = user?.uid ?? null;
  // Read from this device once the account is known. The page only renders after sign-in, so there is no server copy to match.
  const saved = useMemo(() => {
    if (!uid) return { plans: [] as Plan[], person: null as SupportPerson | null, days: [] as Weekday[], line: null as string | null, note: "" };
    return { plans: loadPlans(uid), person: loadPerson(uid), days: loadDrinkFreeDays(uid), line: loadMyLine(uid), note: loadNote(uid).trim() };
  }, [uid]);
  const { plans, person, days, line, note } = saved;

  useEffect(() => {
    if (!user) return;
    getUserProfile(user.uid)
      .then((profile) => setReason(profile?.motivation ?? ""))
      .catch(() => setReason(""));
  }, [user]);

  const card = buildHelplineCard(locale);
  const empty = !reason && plans.length === 0 && !person && days.length === 0 && !line && !note;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header className="space-y-2 print:hidden">
        <h1 className="text-2xl font-bold">{t("pocket.title")}</h1>
        <p className="text-sm leading-relaxed text-muted-foreground">{t("pocket.intro")}</p>
        <PrintButton label={t("pocket.print")} />
      </header>

      <article className="space-y-4 rounded-2xl border-2 border-foreground/20 p-5 text-sm print:border-black print:text-black">
        <h2 className="text-lg font-bold">{t("pocket.cardTitle")}</h2>

        {reason && (
          <section>
            <h3 className="font-semibold">{t("pocket.reason")}</h3>
            <p>{reason}</p>
          </section>
        )}

        {note && (
          <section>
            <h3 className="font-semibold">{t("note.pocketHeading")}</h3>
            <p className="whitespace-pre-wrap italic">{note}</p>
          </section>
        )}

        {plans.length > 0 && (
          <section>
            <h3 className="font-semibold">{t("pocket.plans")}</h3>
            <ul className="list-disc space-y-1 pl-5">
              {plans.map((plan) => (
                <li key={plan.id}>
                  <span className="font-medium">{t("plan.whenLabel")}</span> {plan.when}. <span className="font-medium">{t("plan.thenLabel")}</span> {plan.then}.
                </li>
              ))}
            </ul>
          </section>
        )}

        {person && (
          <section>
            <h3 className="font-semibold">{t("pocket.call")}</h3>
            <p>
              {person.name}: <span className="font-mono">{person.phone}</span>
            </p>
          </section>
        )}

        {days.length > 0 && (
          <section>
            <h3 className="font-semibold">{t("pocket.days")}</h3>
            <p>{days.map((d) => t(DAY_KEYS[d])).join(", ")}</p>
          </section>
        )}

        {line && (
          <section>
            <h3 className="font-semibold">{t("pocket.line")}</h3>
            <p>{t(line)}</p>
          </section>
        )}

        {empty && <p className="text-muted-foreground print:hidden">{t("pocket.empty")}</p>}

        <section className="border-t border-border pt-3">
          <h3 className="font-semibold">{card.title}</h3>
          <ul className="space-y-1">
            {card.helplines.map((h) => (
              <li key={h.id}>
                {h.name}: <span className="font-mono font-semibold">{h.number}</span>
                {h.alternateNumber ? <span className="font-mono"> / {h.alternateNumber}</span> : null}
              </li>
            ))}
          </ul>
        </section>
      </article>

      <p className="text-xs leading-relaxed text-subtle print:hidden">{t("pocket.private")}</p>
    </div>
  );
}
