"use client";

import Link from "next/link";
import { useState } from "react";
import { Hand } from "lucide-react";

import { useT } from "@/components/i18n-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

/** HALT: Hungry, Angry, Lonely, Tired. Four states that often sit behind an urge, each with something to do instead. */
const HALT = [
  { label: "halt.hungry", tip: "halt.hungryTip" },
  { label: "halt.angry", tip: "halt.angryTip" },
  { label: "halt.lonely", tip: "halt.lonelyTip" },
  { label: "halt.tired", tip: "halt.tiredTip" }
] as const;

export function HaltCheck() {
  const t = useT();
  const [picked, setPicked] = useState<number[]>([]);
  const toggle = (i: number) => setPicked((cur) => (cur.includes(i) ? cur.filter((x) => x !== i) : [...cur, i]));
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <Hand className="h-4 w-4 text-rose-600 dark:text-rose-400" aria-hidden />
          {t("halt.title")}
        </CardTitle>
        <CardDescription>{t("halt.intro")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <div className="flex flex-wrap gap-2" role="group" aria-label={t("halt.title")}>
          {HALT.map((h, i) => (
            <Button key={h.label} type="button" size="sm" variant={picked.includes(i) ? "default" : "outline"} aria-pressed={picked.includes(i)} onClick={() => toggle(i)}>
              {t(h.label)}
            </Button>
          ))}
        </div>
        {picked.length > 0 && (
          <ul className="space-y-2">
            {HALT.map((h, i) =>
              picked.includes(i) ? (
                <li key={h.tip} className="rounded-xl bg-surface-muted px-3 py-2.5">
                  <span className="font-medium">{t(h.label)}:</span> {t(h.tip)}
                </li>
              ) : null
            )}
          </ul>
        )}
        <p className="text-xs text-subtle">{t("halt.note")}</p>
      </CardContent>
    </Card>
  );
}

/** A link to the printable pocket card. */
export function PocketCardLink() {
  const t = useT();
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">{t("pocket.title")}</CardTitle>
        <CardDescription>{t("pocket.linkBody")}</CardDescription>
      </CardHeader>
      <CardContent>
        <Link href="/pocket-card" className="inline-flex h-9 items-center rounded-xl border border-input px-3 text-sm font-medium hover:bg-accent">
          {t("pocket.open")}
        </Link>
      </CardContent>
    </Card>
  );
}
