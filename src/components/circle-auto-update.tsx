"use client";

import { useEffect } from "react";

import { useAuth } from "@/hooks/use-auth";
import { listMySupporters, sendUpdateTo } from "@/lib/circle-client";
import { CIRCLE_SECTIONS, type CircleSection, buildCircleExtras } from "@/lib/circle-extras";
import { gatherExtrasInput } from "@/lib/circle-gather";
import { type AuditRecord, type CravingEvent, getAuditResults, getCravingEvents, getDrinkRecords, getUserProfile } from "@/lib/firestore";
import { loadPlans } from "@/lib/plans";
import { SHARE_SECTIONS, type ShareSection, buildSnapshot } from "@/lib/share";
import { computeShareFacts } from "@/lib/share-facts";

/** A copy is refreshed by itself at most this often. */
export const AUTO_UPDATE_EVERY_MS = 6 * 60 * 60_000;

const isShareSection = (section: CircleSection): section is ShareSection => (SHARE_SECTIONS as readonly string[]).includes(section);

/**
 * "Send them an update by itself each time I open Recoverly" (`lib/circle.ts`, CLAUDE.md firm
 * rule 4 (e)). When the person has turned this on for a supporter, opening the dashboard sends
 * that supporter a fresh copy of the same sections, built on this device, if the last one is more
 * than 6 hours old. Nothing is ever sent from the server or while the app is closed, and the
 * notes typed on the report page are never part of an automatic copy (they are not kept).
 * It shows nothing, and a failure is silent: the person can always press "Send an update".
 */
export function CircleAutoUpdate() {
  const { user, getIdToken } = useAuth();
  const uid = user?.uid;

  useEffect(() => {
    if (!uid) return;
    let cancelled = false;
    void (async () => {
      try {
        const listed = await listMySupporters(await getIdToken());
        if (cancelled || !listed.ok) return;
        const now = Date.now();
        const due = listed.value.filter((link) => link.autoUpdate && now - link.updatedAt >= AUTO_UPDATE_EVERY_MS);
        if (!due.length) return;

        const [records, profile, audits, cravings] = await Promise.all([
          getDrinkRecords(uid),
          getUserProfile(uid),
          getAuditResults(uid).catch(() => [] as AuditRecord[]),
          getCravingEvents(uid).catch(() => [] as CravingEvent[])
        ]);
        const facts = computeShareFacts({ records, profile, audits, cravings, note: "", plans: loadPlans(uid) });

        for (const link of due) {
          if (cancelled) return;
          // The notes are empty here (they are never kept), so they are left out of the copy but stay ticked.
          const sections = CIRCLE_SECTIONS.filter((section) => link.sections.includes(section));
          if (!sections.length) continue;
          const snapshot = buildSnapshot(facts, sections.filter(isShareSection), { label: link.label || undefined });
          const extraSections = sections.filter((section) => !isShareSection(section));
          const extras = extraSections.length ? buildCircleExtras(await gatherExtrasInput(uid, await getIdToken(), records, extraSections), extraSections) : null;
          await sendUpdateTo(await getIdToken(), { id: link.id, label: link.label, sections, snapshot, extras });
        }
      } catch {
        /* The person can always send an update by hand. */
      }
    })();
    return () => {
      cancelled = true;
    };
    // Once per visit to the page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid]);

  return null;
}
