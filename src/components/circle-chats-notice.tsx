"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Eye } from "lucide-react";

import { useT } from "@/components/i18n-provider";
import { useAuth } from "@/hooks/use-auth";
import { listMySupporters } from "@/lib/circle-client";
import { sharesChats } from "@/lib/circle-extras";

/**
 * On the AI coach page: who can read these conversations, if the person chose to share them
 * with a supporter (`lib/circle-extras.ts`). So nobody types to the coach without knowing that
 * someone else may read it. Shows nothing for someone who shares their chats with nobody.
 */
export function CircleChatsNotice() {
  const t = useT();
  const { user, getIdToken } = useAuth();
  const [names, setNames] = useState<string[]>([]);
  const uid = user?.uid;

  useEffect(() => {
    if (!uid) return;
    let cancelled = false;
    void (async () => {
      const result = await listMySupporters(await getIdToken());
      if (!cancelled && result.ok) setNames(result.value.filter((link) => sharesChats(link.sections)).map((link) => link.name));
    })();
    return () => {
      cancelled = true;
    };
    // Once per visit to the page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid]);

  if (!names.length) return null;
  return (
    <p className="flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2.5 text-sm text-amber-900 dark:text-amber-200">
      <Eye className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <span>
        {t("circle.chatsShared", { names: names.join(", ") })}{" "}
        <Link href="/report" className="underline underline-offset-2">
          {t("circle.chatsSharedChange")}
        </Link>
      </span>
    </p>
  );
}
