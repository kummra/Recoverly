"use client";

import { useEffect, useState } from "react";
import { HeartHandshake, X } from "lucide-react";

import { CHEER_KEYS } from "@/components/circle-share";
import { useT } from "@/components/i18n-provider";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import type { Cheer } from "@/lib/circle";
import { listMySupporters } from "@/lib/circle-client";

const seenKey = (uid: string) => `recoverly:cheer-seen:${uid}`;

/** Forget which kind messages were seen. Called when the account is deleted. */
export function clearCheerSeen(uid: string): void {
  try {
    window.localStorage.removeItem(seenKey(uid));
  } catch {
    /* nothing to clear */
  }
}

/**
 * The newest kind message from someone the person shares with (`lib/circle.ts`), on the
 * dashboard, until they close it. The message is one of a few fixed ones written by us, so
 * nothing a supporter typed is ever shown. Which one was last seen is kept on this device only.
 * Nothing shows for someone who shares with nobody, and a failure shows nothing.
 */
export function CircleCheerNotice() {
  const t = useT();
  const { user, getIdToken } = useAuth();
  const [cheer, setCheer] = useState<{ name: string; key: Cheer; at: number } | null>(null);

  const uid = user?.uid;
  useEffect(() => {
    if (!uid) return;
    let cancelled = false;
    void (async () => {
      const result = await listMySupporters(await getIdToken());
      if (cancelled || !result.ok) return;
      let seen = 0;
      try {
        seen = Number(window.localStorage.getItem(seenKey(uid))) || 0;
      } catch {
        /* storage unavailable: show it */
      }
      const newest = result.value
        .filter((link) => link.cheer && link.cheer.at > seen)
        .map((link) => ({ name: link.name, key: link.cheer!.key, at: link.cheer!.at }))
        .sort((a, b) => b.at - a.at)[0];
      if (newest) setCheer(newest);
    })();
    return () => {
      cancelled = true;
    };
    // Once per visit to the page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid]);

  if (!cheer || !uid) return null;

  const dismiss = () => {
    try {
      window.localStorage.setItem(seenKey(uid), String(cheer.at));
    } catch {
      /* it will show again next time, which is harmless */
    }
    setCheer(null);
  };

  return (
    <div role="status" className="flex items-start gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
      <HeartHandshake className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden />
      <p className="flex-1 text-sm leading-relaxed text-body">{t("circle.cheerNotice", { name: cheer.name, message: t(CHEER_KEYS[cheer.key]) })}</p>
      <Button type="button" variant="ghost" size="icon" className="h-9 w-9 shrink-0" onClick={dismiss}>
        <X className="h-4 w-4" aria-hidden />
        <span className="sr-only">{t("common.close")}</span>
      </Button>
    </div>
  );
}
