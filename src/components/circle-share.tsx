"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { format } from "date-fns";
import { AlertCircle, Check, HeartHandshake } from "lucide-react";

import { useI18n } from "@/components/i18n-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/use-auth";
import { CIRCLE_LIMITS, CIRCLE_PRESETS, type Cheer, type CircleProfile, type CircleRole, type OwnCircleLink, normaliseCircleCode } from "@/lib/circle";
import { type Failure, listMySupporters, lookupSupporter, sendUpdateTo, startSharingWith, stopSharingWith } from "@/lib/circle-client";
import { SHARE_SECTIONS, type ShareFacts, type ShareSection, buildSnapshot } from "@/lib/share";

/** The words for each thing that can go in: the headings on the report itself, as for a summary link. */
const SECTION_LABEL_KEYS: Record<ShareSection, string> = {
  progress: "report.consumption",
  audit: "report.auditHeading",
  cravings: "report.cravingsHeading",
  patterns: "report.patternsHeading",
  why: "report.motivationHeading",
  notes: "report.notesLabel",
  plans: "report.plansHeading"
};

export const ROLE_KEYS: Record<CircleRole, string> = {
  family: "circle.role.family",
  supporter: "circle.role.supporter",
  doctor: "circle.role.doctor"
};

export const CHEER_KEYS: Record<Cheer, string> = {
  proud: "circle.cheer.proud",
  thinking: "circle.cheer.thinking",
  here: "circle.cheer.here",
  dayAtATime: "circle.cheer.dayAtATime"
};

const FAILURE_KEYS: Record<Failure, string> = {
  "not-found": "circle.errNotFound",
  limit: "circle.errLimit",
  full: "circle.errFull",
  busy: "circle.errFailed",
  unavailable: "circle.errFailed",
  network: "circle.errFailed",
  invalid: "circle.errFailed"
};

const dateTime = (ms: number) => format(new Date(ms), "d MMM yyyy, h:mm a");
const dateOnly = (ms: number) => format(new Date(ms), "d MMM yyyy");

/**
 * "People who support me": share progress with a family member, guardian, friend, doctor or
 * counsellor who has a supporter account of their own (`lib/circle.ts`).
 *
 * Only this person can start it: they type the supporter's code, see who it belongs to and the
 * role that account gives itself (which we do not check, and the card says so), tick what to
 * share, tick that they understand, and press Start sharing. Each supporter is listed with when
 * the copy ends, a button that sends a fresh copy, and a button that stops and deletes it.
 * Nothing is ever sent without a press here.
 */
export function CircleShare({ facts }: { facts: ShareFacts }) {
  const { t } = useI18n();
  const { user, getIdToken } = useAuth();
  const tokenRef = useRef(getIdToken);
  useEffect(() => {
    tokenRef.current = getIdToken;
  }, [getIdToken]);

  const available = useMemo<Record<ShareSection, boolean>>(
    () => ({
      progress: true,
      audit: facts.audit !== null,
      cravings: facts.cravings !== null,
      patterns: facts.patterns.length > 0,
      why: Boolean(facts.motivation),
      notes: facts.note.trim() !== "",
      plans: facts.plans.length > 0
    }),
    [facts]
  );

  const [links, setLinks] = useState<OwnCircleLink[]>([]);
  const [code, setCode] = useState("");
  const [found, setFound] = useState<(CircleProfile & { code: string }) | null>(null);
  const [picked, setPicked] = useState<ReadonlySet<ShareSection>>(new Set());
  const [label, setLabel] = useState("");
  const [understood, setUnderstood] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const result = await listMySupporters(await tokenRef.current());
    if (result.ok) setLinks(result.value);
  }, []);

  const uid = user?.uid;
  useEffect(() => {
    if (uid) void refresh();
  }, [uid, refresh]);

  const roleName = (role: CircleRole) => t(ROLE_KEYS[role]);
  const chosen = SHARE_SECTIONS.filter((section) => picked.has(section) && available[section]);

  const find = async () => {
    setErrorKey(null);
    setStatus(null);
    const normalised = normaliseCircleCode(code);
    if (!normalised) {
      setErrorKey("circle.errNotFound");
      return;
    }
    setBusy(true);
    const result = await lookupSupporter(await getIdToken(), normalised);
    setBusy(false);
    if (!result.ok) {
      setErrorKey(FAILURE_KEYS[result.reason]);
      return;
    }
    setFound({ ...result.value, code: normalised });
    setPicked(new Set(CIRCLE_PRESETS[result.value.role]));
    setUnderstood(false);
  };

  const toggle = (section: ShareSection) => {
    setErrorKey(null);
    setPicked((current) => {
      const next = new Set(current);
      if (next.has(section)) next.delete(section);
      else next.add(section);
      return next;
    });
  };

  const cancel = () => {
    setFound(null);
    setCode("");
    setUnderstood(false);
    setErrorKey(null);
  };

  const start = async () => {
    if (!found || busy) return;
    setErrorKey(null);
    if (chosen.length === 0) {
      setErrorKey("share.pick");
      return;
    }
    if (!understood) return;
    setBusy(true);
    const name = label.trim();
    const snapshot = buildSnapshot(facts, chosen, { label: name || undefined });
    const result = await startSharingWith(await getIdToken(), { code: found.code, label: name, sections: chosen, snapshot });
    setBusy(false);
    if (!result.ok) {
      setErrorKey(FAILURE_KEYS[result.reason]);
      return;
    }
    setStatus(t("circle.sent", { name: found.name, expires: dateTime(result.value.expiresAt) }));
    cancel();
    await refresh();
  };

  const update = async (link: OwnCircleLink) => {
    setErrorKey(null);
    setStatus(null);
    const sections = SHARE_SECTIONS.filter((section) => link.sections.includes(section) && available[section]);
    if (sections.length === 0) {
      setErrorKey("share.pick");
      return;
    }
    setBusy(true);
    const snapshot = buildSnapshot(facts, sections, { label: link.label || undefined });
    const result = await sendUpdateTo(await getIdToken(), { id: link.id, label: link.label, sections, snapshot });
    setBusy(false);
    if (!result.ok) {
      setErrorKey(FAILURE_KEYS[result.reason]);
      return;
    }
    setStatus(t("circle.sent", { name: link.name, expires: dateTime(result.value.expiresAt) }));
    await refresh();
  };

  const stop = async (link: OwnCircleLink) => {
    setErrorKey(null);
    setStatus(null);
    setBusy(true);
    const result = await stopSharingWith(await getIdToken(), link.id);
    setBusy(false);
    if (!result.ok && result.reason !== "not-found") {
      setErrorKey(FAILURE_KEYS[result.reason]);
      return;
    }
    setStatus(t("circle.stopped", { name: link.name }));
    await refresh();
  };

  return (
    <Card className="print:hidden" aria-labelledby="circle-title">
      <CardHeader>
        <CardTitle id="circle-title" className="flex items-center gap-2 text-base">
          <HeartHandshake className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden />
          {t("circle.shareTitle")}
        </CardTitle>
        <CardDescription className="leading-relaxed">{t("circle.shareIntro", { days: CIRCLE_LIMITS.expiryDays })}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <p className="text-xs leading-relaxed text-subtle">{t("circle.shareCareful")}</p>

        {!found ? (
          <div className="space-y-1.5">
            <Label htmlFor="circle-code">{t("circle.codeLabel")}</Label>
            <div className="flex flex-wrap gap-2">
              <Input
                id="circle-code"
                value={code}
                maxLength={12}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                placeholder="ABCD-2345"
                onChange={(event) => setCode(event.target.value)}
                className="w-40 font-mono uppercase"
              />
              <Button type="button" variant="outline" onClick={find} disabled={busy || code.trim() === ""}>
                {t("circle.find")}
              </Button>
            </div>
            <p className="text-xs text-subtle">{t("circle.codeHint")}</p>
          </div>
        ) : (
          <div className="space-y-4 rounded-xl border border-border p-4">
            <div>
              <p className="text-sm font-semibold">
                {found.name} · {roleName(found.role)}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-subtle">{t("circle.notChecked", { role: roleName(found.role) })}</p>
            </div>

            <fieldset className="space-y-1">
              <legend className="mb-1 text-sm font-medium">{t("share.includeLabel")}</legend>
              {SHARE_SECTIONS.filter((section) => available[section]).map((section) => (
                <label key={section} className="flex min-h-11 items-center gap-2 text-sm">
                  <input type="checkbox" checked={picked.has(section)} onChange={() => toggle(section)} className="h-4 w-4 accent-emerald-600" />
                  {t(SECTION_LABEL_KEYS[section])}
                </label>
              ))}
            </fieldset>

            <div className="space-y-1.5">
              <Label htmlFor="circle-label">{t("circle.nameLabel")}</Label>
              <Input id="circle-label" value={label} maxLength={CIRCLE_LIMITS.nameMax} autoComplete="off" onChange={(event) => setLabel(event.target.value)} />
            </div>

            <label className="flex items-start gap-2 text-sm leading-relaxed">
              <input type="checkbox" checked={understood} onChange={(event) => setUnderstood(event.target.checked)} className="mt-1 h-4 w-4 shrink-0 accent-emerald-600" />
              <span>{t("circle.understand", { name: found.name, days: CIRCLE_LIMITS.expiryDays })}</span>
            </label>

            <div className="flex flex-wrap gap-2">
              <Button type="button" onClick={start} disabled={busy || !understood}>
                {t("circle.start")}
              </Button>
              <Button type="button" variant="outline" onClick={cancel} disabled={busy}>
                {t("common.cancel")}
              </Button>
            </div>
          </div>
        )}

        {errorKey && (
          <p role="alert" className="flex items-start gap-2 rounded-xl bg-red-500/10 px-3 py-2.5 text-sm text-red-700 dark:text-red-300">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            {t(errorKey, { max: CIRCLE_LIMITS.supportersMax, hours: CIRCLE_LIMITS.codeHours })}
          </p>
        )}
        {status && (
          <p role="status" className="flex items-start gap-2 rounded-xl bg-emerald-500/10 px-3 py-2.5 text-sm text-emerald-700 dark:text-emerald-300">
            <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            {status}
          </p>
        )}

        {links.length > 0 && (
          <div className="space-y-2 border-t border-border pt-4">
            <h3 className="text-sm font-semibold">{t("circle.sharingWith")}</h3>
            <ul className="space-y-2">
              {links.map((link) => (
                <li key={link.id} className="space-y-2 rounded-xl border border-border px-3 py-2 text-sm">
                  <p className="font-medium">
                    {link.name} · {roleName(link.role)}
                  </p>
                  <p className="text-xs text-body">{t("circle.lastSent", { updated: dateOnly(link.updatedAt), expires: dateTime(link.expiresAt) })}</p>
                  {link.cheer && (
                    <p className="text-xs text-emerald-800 dark:text-emerald-200">
                      {t("circle.cheerFrom", { name: link.name, message: t(CHEER_KEYS[link.cheer.key]), date: dateOnly(link.cheer.at) })}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <Button type="button" size="sm" variant="outline" onClick={() => update(link)} disabled={busy}>
                      {t("circle.update")}
                    </Button>
                    <Button type="button" size="sm" variant="outline" onClick={() => stop(link)} disabled={busy}>
                      {t("circle.stop")}
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
