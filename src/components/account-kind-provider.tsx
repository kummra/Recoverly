"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

import { useAuth } from "@/hooks/use-auth";
import { type AccountFacts, type AccountKind, resolveAccountKind } from "@/lib/account-kind";
import { type AccountType, loadAccountChoice } from "@/lib/account-type";
import { fetchSupporterView } from "@/lib/circle-client";
import { hasOwnTrackingData } from "@/lib/firestore";
import { getOverview } from "@/lib/org/client";

type AccountKindValue = AccountKind & {
  /** False until the account has been read, unless the browser's choice already decides. */
  ready: boolean;
};

const DEFAULT: AccountKindValue = { type: "member", circleRole: null, hasSupporterPage: false, runsOrganisation: false, tracksOwnDrinking: false, chosen: false, ready: false };

const AccountKindContext = createContext<AccountKindValue>(DEFAULT);

/**
 * Works out which kind of account is signed in (`lib/account-kind.ts`) and keeps it current
 * when the choice changes in this tab or another. What the account says is read once per
 * visit, in memory only: nothing about it is written to this browser.
 */
export function AccountKindProvider({ children }: { children: React.ReactNode }) {
  const { user, loading, getIdToken } = useAuth();
  // Read after the first render, so the server's markup and the browser's first render match.
  const [choice, setChoice] = useState<AccountType | null>(null);
  const [choiceRead, setChoiceRead] = useState(false);
  const [facts, setFacts] = useState<AccountFacts | null>(null);
  const [factsFor, setFactsFor] = useState<string | null>(null);
  const request = useRef(0);

  const readFacts = useCallback(async (uid: string) => {
    const mine = ++request.current;
    const token = await getIdToken().catch(() => null);
    const [circle, org, own] = await Promise.all([
      fetchSupporterView(token).catch(() => null),
      getOverview(token).catch(() => null),
      hasOwnTrackingData(uid).catch(() => null)
    ]);
    if (mine !== request.current) return;
    // A part that could not be read counts as absent, and an unknown "logged anything" as yes:
    // hiding someone's own tracking from them would be worse than showing a supporter the usual menu.
    const next: AccountFacts = {
      circleRole: circle && circle.ok ? (circle.value.profile?.role ?? null) : null,
      runsOrganisation: Boolean(org && org.ok && org.data.overview),
      tracksOwnDrinking: own !== false
    };
    setFacts(next);
    setFactsFor(uid);
  }, [getIdToken]);

  useEffect(() => {
    const read = () => {
      setChoice(loadAccountChoice());
      setChoiceRead(true);
    };
    read();
    const changed = () => {
      read();
      // A new supporter page or organisation: read the account again.
      if (user) void readFacts(user.uid);
    };
    window.addEventListener("recoverly:account-type", changed);
    window.addEventListener("storage", read);
    return () => {
      window.removeEventListener("recoverly:account-type", changed);
      window.removeEventListener("storage", read);
    };
  }, [user, readFacts]);

  useEffect(() => {
    if (!user) {
      // Drop any answer still on its way; what was read for an earlier account is never used for another (`factsFor`).
      request.current++;
      return;
    }
    if (factsFor !== user.uid) void readFacts(user.uid);
  }, [user, factsFor, readFacts]);

  const value = useMemo<AccountKindValue>(() => {
    if (loading || !choiceRead) return DEFAULT;
    if (!user) return { ...DEFAULT, ready: true };
    const known = factsFor === user.uid ? facts : null;
    const kind = resolveAccountKind(choice, known);
    return { ...kind, ready: known !== null || choice !== null };
  }, [loading, choiceRead, user, factsFor, facts, choice]);

  return <AccountKindContext.Provider value={value}>{children}</AccountKindContext.Provider>;
}

export function useAccountKind(): AccountKindValue {
  return useContext(AccountKindContext);
}
