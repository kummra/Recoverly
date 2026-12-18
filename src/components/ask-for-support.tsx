"use client";

import { useEffect, useState } from "react";
import { HandHeart } from "lucide-react";

import { useI18n } from "@/components/i18n-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/hooks/use-auth";
import { datesFor } from "@/lib/dates";
import { ASKS, ASK_HOURS, type Ask } from "@/lib/circle";
import { askSupporters, clearSupportAsk, listMySupporters } from "@/lib/circle-client";
import { HELPLINES } from "@/lib/safety";

export const ASK_KEYS: Record<Ask, string> = { call: "ask.call", company: "ask.company", checkIn: "ask.checkIn" };


type State = { status: "loading" } | { status: "none" } | { status: "ready"; count: number; ask: { key: Ask; at: number } | null };

/**
 * "Ask for support" (`lib/circle.ts`, `ASKS`): one tap tells everyone the person shares with that
 * they would like support, with one of a few fixed messages. Shown only to someone who shares with
 * at least one supporter. It is not a phone alert, and the card says so, with the crisis lines,
 * because a person in danger must never wait on someone opening an app.
 */
export function AskForSupport({ compact }: { compact?: boolean }) {
  const { t, locale } = useI18n();
  const dates = datesFor(locale);
  const { user, getIdToken } = useAuth();
  const [state, setState] = useState<State>({ status: "loading" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const uid = user?.uid;

  useEffect(() => {
    if (!uid) return;
    let cancelled = false;
    void (async () => {
      const result = await listMySupporters(await getIdToken());
      if (cancelled) return;
      if (!result.ok || result.value.length === 0) {
        setState({ status: "none" });
        return;
      }
      const newest = result.value.map((link) => link.ask).filter((ask): ask is { key: Ask; at: number } => ask !== null).sort((a, b) => b.at - a.at)[0] ?? null;
      setState({ status: "ready", count: result.value.length, ask: newest });
    })();
    return () => {
      cancelled = true;
    };
    // Once per visit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid]);

  if (state.status !== "ready") return null;

  const ask = async (key: Ask) => {
    setBusy(true);
    setError(null);
    const result = await askSupporters(await getIdToken(), key);
    setBusy(false);
    if (result.ok) setState({ status: "ready", count: result.value.sent, ask: { key, at: result.value.at } });
    else setError(result.reason === "busy" ? "ask.busy" : "ask.failed");
  };

  const takeBack = async () => {
    setBusy(true);
    setError(null);
    const result = await clearSupportAsk(await getIdToken());
    setBusy(false);
    if (result.ok) setState({ ...state, ask: null });
    else setError("ask.failed");
  };

  const body = (
    <div className="space-y-3">
      {state.ask ? (
        <div className="space-y-2 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3" role="status">
          <p className="text-sm font-medium text-body">{t("ask.sent", { count: state.count, time: dates.clock(state.ask.at) })}</p>
          <p className="text-sm text-body">&ldquo;{t(ASK_KEYS[state.ask.key])}&rdquo;</p>
          <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => void takeBack()}>
            {t("ask.takeBack")}
          </Button>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {ASKS.map((key) => (
            <Button key={key} type="button" size="sm" variant="outline" disabled={busy} onClick={() => void ask(key)}>
              {t(ASK_KEYS[key])}
            </Button>
          ))}
        </div>
      )}
      {error && (
        <p className="text-sm text-amber-700 dark:text-amber-300" role="alert">
          {t(error)}
        </p>
      )}
      <p className="text-xs leading-relaxed text-subtle">{t("ask.danger", { emergency: HELPLINES.india.emergency, teleManas: HELPLINES.india.teleManas })}</p>
    </div>
  );

  if (compact) {
    return (
      <div className="space-y-2 rounded-xl border border-border p-3">
        <p className="flex items-center gap-2 text-sm font-semibold">
          <HandHeart className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden />
          {t("ask.title")}
        </p>
        <p className="text-xs leading-relaxed text-subtle">{t("ask.introShort")}</p>
        {body}
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <HandHeart className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden />
          {t("ask.title")}
        </CardTitle>
        <CardDescription className="leading-relaxed">{t("ask.intro", { hours: ASK_HOURS })}</CardDescription>
      </CardHeader>
      <CardContent>{body}</CardContent>
    </Card>
  );
}
