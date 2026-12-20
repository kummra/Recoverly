"use client";

import { type ReactNode, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, BookOpen, Check, Copy, HeartHandshake, KeyRound, Stethoscope, UserMinus, Users } from "lucide-react";

import { CHEER_KEYS, ROLE_KEYS } from "@/components/circle-share";
import { AskBanner, CheckInSuggestion, DoctorBoard, FamilyTools, FriendTools, MilestoneLine, MonthChangeLine, NewBadge, useNewSinceLastVisit } from "@/components/circle-tools";
import { DeleteAccount } from "@/components/delete-account";
import { useI18n } from "@/components/i18n-provider";
import { CrisisHelpline, WithdrawalWarning } from "@/components/safety-notice";
import { CircleAlerts, CircleExtrasView, TooMuchCard } from "@/components/circle-extras-view";
import { SnapshotArticle } from "@/components/snapshot-article";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/use-auth";
import { datesFor } from "@/lib/dates";
import { loadAccountChoice, notifyAccountChanged, saveAccountType } from "@/lib/account-type";
import {
  CHEERS,
  CIRCLE_LIMITS,
  CIRCLE_ROLES,
  type Cheer,
  type CirclePage,
  type CircleRole,
  type SupportedPerson,
  PAGE_FOR_ROLE,
  circlePagePath,
  formatCircleCode,
  isCircleRole
} from "@/lib/circle";
import { cancelLinkCode, fetchSupporterView, makeLinkCode, removeSupportedPerson, saveSupporterProfile, sendCheer } from "@/lib/circle-client";
import type { SupporterView } from "@/lib/circle-service";
import { HELPLINES } from "@/lib/safety";
import { DoctorQuestionsCard, StoppingSafelyCard } from "@/components/doctor-questions";
import { learnPath } from "@/lib/seo/alternates";

const ROLE_HINT_KEYS: Record<CircleRole, string> = {
  family: "circle.roleHint.family",
  supporter: "circle.roleHint.supporter",
  doctor: "circle.roleHint.doctor"
};

const GUIDE_KEYS: Record<CircleRole, string> = {
  family: "circle.guide.family",
  supporter: "circle.guide.supporter",
  doctor: "circle.guide.doctor"
};

const PAGE_TITLE_KEYS: Record<CirclePage, string> = {
  family: "circle.page.family",
  friend: "circle.page.friend",
  doctor: "circle.page.doctor"
};

const PAGE_INTRO_KEYS: Record<CirclePage, string> = {
  family: "circle.pageIntro.family",
  friend: "circle.pageIntro.friend",
  doctor: "circle.pageIntro.doctor"
};


type State = { status: "loading" } | { status: "failed" } | { status: "ready"; view: SupporterView };

/** The supporter's own data, and a way to run an action and read it again. Shared by the hub and the three pages. */
function useSupporter() {
  const { getIdToken } = useAuth();
  const [state, setState] = useState<State>({ status: "loading" });
  const [busy, setBusy] = useState(false);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    const result = await fetchSupporterView(await getIdToken());
    if (!result.ok) {
      setState({ status: "failed" });
      return;
    }
    // Someone with a supporter page opens on it next time, with the supporter's menu.
    if (result.value.profile && loadAccountChoice() !== "circle") saveAccountType("circle");
    setState({ status: "ready", view: result.value });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    // The state is set after the request answers, not synchronously.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const run = async (action: (token: string | null) => Promise<{ ok: boolean }>, done?: string) => {
    setBusy(true);
    setErrorKey(null);
    setNotice(null);
    const result = await action(await getIdToken());
    setBusy(false);
    if (!result.ok) {
      setErrorKey("circle.errFailed");
      return false;
    }
    if (done) setNotice(done);
    await load();
    return true;
  };

  return { state, load, run, busy, errorKey, setErrorKey, notice };
}

function Messages({ errorKey, notice }: { errorKey: string | null; notice: string | null }) {
  const { t } = useI18n();
  return (
    <>
      {errorKey && (
        <p role="alert" className="flex items-start gap-2 rounded-xl bg-red-500/10 px-3 py-2.5 text-sm text-red-700 dark:text-red-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          {t(errorKey)}
        </p>
      )}
      {notice && (
        <p role="status" className="flex items-start gap-2 rounded-xl bg-emerald-500/10 px-3 py-2.5 text-sm text-emerald-700 dark:text-emerald-300">
          <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          {notice}
        </p>
      )}
    </>
  );
}

function Loading({ state, retry }: { state: State; retry: () => void }) {
  const { t } = useI18n();
  if (state.status === "loading") return <p className="text-sm text-muted-foreground">{t("common.loading")}</p>;
  return (
    <div className="space-y-4">
      <p role="alert" className="rounded-xl bg-red-500/10 px-3 py-2.5 text-sm text-red-700 dark:text-red-300">
        {t("circle.errLoad")}
      </p>
      <Button type="button" variant="outline" onClick={retry}>
        {t("common.tryAgain")}
      </Button>
    </div>
  );
}

/** Choosing (or changing) the role and the name the person will see. */
function ProfileForm({ initialRole, initialName, busy, onSave, onCancel }: { initialRole: CircleRole; initialName: string; busy: boolean; onSave: (role: CircleRole, name: string) => void; onCancel?: () => void }) {
  const { t } = useI18n();
  const [role, setRole] = useState<CircleRole>(initialRole);
  const [name, setName] = useState(initialName);
  return (
    <div className="space-y-4">
      <fieldset className="space-y-2">
        <legend className="mb-1 text-sm font-medium">{t("circle.roleLabel")}</legend>
        {CIRCLE_ROLES.map((option) => (
          <label key={option} className="flex min-h-11 items-start gap-2 rounded-xl border border-border px-3 py-2 text-sm">
            <input type="radio" name="circle-role" value={option} checked={role === option} onChange={() => setRole(option)} className="mt-1 h-4 w-4 accent-emerald-600" />
            <span>
              <span className="font-medium">{t(ROLE_KEYS[option])}</span>
              <span className="block text-xs text-subtle">{t(ROLE_HINT_KEYS[option])}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <div className="space-y-1.5">
        <Label htmlFor="circle-name">{t("circle.yourName")}</Label>
        <Input id="circle-name" value={name} maxLength={CIRCLE_LIMITS.nameMax} autoComplete="name" onChange={(event) => setName(event.target.value)} />
        <p className="text-xs text-subtle">{t("circle.yourNameHint")}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={() => onSave(role, name.trim())} disabled={busy}>
          {t("common.save")}
        </Button>
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel} disabled={busy}>
            {t("common.cancel")}
          </Button>
        )}
      </div>
    </div>
  );
}

/**
 * `/circle`: set up a supporter page, then go to the page for that kind of supporter.
 * Someone who already has one is sent straight on.
 */
export function CircleHub() {
  const { t } = useI18n();
  const router = useRouter();
  const { state, load, run, busy, errorKey, setErrorKey, notice } = useSupporter();
  // A sign-in link may say which kind of supporter this is; it is only the starting choice on the form.
  // Read once on the first render: this page only renders in the browser, after sign-in.
  const [askedRole] = useState<CircleRole>(() => {
    const asked = typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("role");
    return isCircleRole(asked) ? asked : "family";
  });

  const profile = state.status === "ready" ? state.view.profile : null;
  useEffect(() => {
    if (profile) router.replace(circlePagePath(profile.role));
  }, [profile, router]);

  if (state.status !== "ready") return <Loading state={state} retry={() => void load()} />;
  if (profile) return <p className="text-sm text-muted-foreground">{t("common.loading")}</p>;

  const save = async (role: CircleRole, name: string) => {
    if (!name) {
      setErrorKey("circle.errName");
      return;
    }
    if (await run((token) => saveSupporterProfile(token, { role, name }))) notifyAccountChanged();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold">{t("circle.setupTitle")}</h1>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{t("circle.setupIntro")}</p>
      </div>
      <Card>
        <CardContent className="space-y-4 pt-6">
          <ProfileForm initialRole={askedRole} initialName="" busy={busy} onSave={save} />
          <Messages errorKey={errorKey} notice={notice} />
        </CardContent>
      </Card>
      <p className="text-xs leading-relaxed text-subtle">
        {t("circle.organisationHint")}{" "}
        <Link href="/portal" className="underline underline-offset-2 hover:text-foreground">
          {t("circle.organisationLink")}
        </Link>
      </p>
    </div>
  );
}

/** The person's summary with what a family member or friend can do about it: a gentle line, kind messages, and stop. */
export function PersonCard({ person, busy, onCheer, onRemove, extra, isNew }: { person: SupportedPerson; busy: boolean; onCheer: (cheer: Cheer) => void; onRemove: () => void; extra?: ReactNode; isNew?: boolean }) {
  const { t, locale } = useI18n();
  const dates = datesFor(locale);
  return (
    <div className="space-y-3">
      {isNew && <NewBadge />}
      <CircleAlerts person={person} />
      <SnapshotArticle snapshot={person.snapshot} meta={t("circle.readUntil", { updated: dates.dateOnly(person.updatedAt), expires: dates.dateTime(person.expiresAt) })} />
      <CircleExtrasView person={person} />
      <div className="space-y-3 rounded-xl border border-border p-3 print:hidden">
        <MonthChangeLine snapshot={person.snapshot} />
        <MilestoneLine person={person} withHint />
        <CheckInSuggestion person={person} />
        {extra}
        <div className="space-y-2">
          <p className="text-sm font-medium">{t("circle.cheerTitle")}</p>
          <p className="text-xs text-subtle">{t("circle.cheerHint")}</p>
          <div className="flex flex-wrap gap-2">
            {CHEERS.map((cheer) => (
              <Button key={cheer} type="button" size="sm" variant={person.cheer?.key === cheer ? "default" : "outline"} disabled={busy} onClick={() => onCheer(cheer)}>
                {t(CHEER_KEYS[cheer])}
              </Button>
            ))}
          </div>
        </div>
        <Button type="button" size="sm" variant="ghost" className="gap-1.5 text-muted-foreground" disabled={busy} onClick={onRemove}>
          <UserMinus className="h-4 w-4" aria-hidden />
          {t("circle.remove")}
        </Button>
      </div>
    </div>
  );
}

/**
 * `/circle/family`, `/circle/friend` and `/circle/doctor`: the supporter's own page, shaped for the
 * kind of supporter they are (`lib/circle.ts`).
 *
 * Every page has the same core: the code to give, what each person chose to send (read-only, until
 * it ends), a few fixed kind messages, and stopping. Each then adds what that kind of supporter
 * needs. A family member or guardian gets small weekly steps, words to try and to avoid, and help
 * for themselves. A friend gets ideas for time together without alcohol. A doctor or counsellor
 * gets a board of who is sharing, one summary at a time to read or print, and a calendar reminder
 * for the next appointment. None of it can ask for, pull or see anything the person did not send.
 * The sudden-stop warning and the crisis lines are on every page.
 */
/** The supporter's own tools, linked from their role page: "My space" for family and friends, "Clinic tools" for a doctor. */
function OwnToolsLink({ page }: { page: CirclePage }) {
  const { t } = useI18n();
  const doctor = page === "doctor";
  return (
    <Link
      href={doctor ? "/circle/clinic" : "/circle/me"}
      className="flex items-start gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-4 transition-colors hover:bg-emerald-500/10 print:hidden"
    >
      <HeartHandshake className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden />
      <span>
        <span className="block text-sm font-semibold">{t(doctor ? "clinic.title" : "care.title")}</span>
        <span className="block text-sm leading-relaxed text-muted-foreground">{t(doctor ? "clinic.linkBody" : "care.linkBody")}</span>
      </span>
    </Link>
  );
}

export function CircleRolePage({ page }: { page: CirclePage }) {
  const { t, locale } = useI18n();
  const dates = datesFor(locale);
  const router = useRouter();
  const { state, load, run, busy, errorKey, setErrorKey, notice } = useSupporter();
  const { user } = useAuth();
  // Who sent something new since this supporter last looked, worked out once per visit.
  const fresh = useNewSinceLastVisit(state.status === "ready" ? state.view.people : null);
  const [editing, setEditing] = useState(false);
  const [copied, setCopied] = useState(false);

  const profile = state.status === "ready" ? state.view.profile : null;
  const ready = state.status === "ready";
  useEffect(() => {
    if (!ready) return;
    // No supporter page yet: set one up first. A page for another kind of supporter: go to the right one.
    if (!profile) router.replace("/circle");
    else if (PAGE_FOR_ROLE[profile.role] !== page) router.replace(circlePagePath(profile.role));
  }, [ready, profile, page, router]);

  if (state.status !== "ready") return <Loading state={state} retry={() => void load()} />;
  if (!profile || PAGE_FOR_ROLE[profile.role] !== page) return <p className="text-sm text-muted-foreground">{t("common.loading")}</p>;

  const { code, people } = state.view;

  const saveProfile = async (role: CircleRole, name: string) => {
    if (!name) {
      setErrorKey("circle.errName");
      return;
    }
    if (await run((token) => saveSupporterProfile(token, { role, name }))) {
      setEditing(false);
      notifyAccountChanged();
    }
  };

  const copyCode = async (value: string) => {
    try {
      await navigator.clipboard.writeText(formatCircleCode(value));
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const cheer = (id: string, key: Cheer) => void run((token) => sendCheer(token, id, key), t("circle.cheerSent"));
  const remove = (id: string) => void run((token) => removeSupportedPerson(token, id), t("circle.removed"));

  const RoleIcon = page === "doctor" ? Stethoscope : Users;

  return (
    <div className="space-y-6">
      <div className="print:hidden">
        <h1 className="flex items-center gap-2 text-xl font-bold">
          <RoleIcon className="h-5 w-5 text-emerald-600 dark:text-emerald-400" aria-hidden />
          {t(PAGE_TITLE_KEYS[page])}
        </h1>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{t(PAGE_INTRO_KEYS[page])}</p>
        <p className="mt-2 text-sm text-muted-foreground">
          {profile.name} · {t(ROLE_KEYS[profile.role])}{" "}
          {!editing && (
            <button type="button" onClick={() => setEditing(true)} className="underline underline-offset-2 hover:text-foreground">
              {t("circle.editProfile")}
            </button>
          )}
        </p>
      </div>

      {editing && (
        <Card>
          <CardContent className="pt-6">
            <ProfileForm initialRole={profile.role} initialName={profile.name} busy={busy} onSave={saveProfile} onCancel={() => setEditing(false)} />
          </CardContent>
        </Card>
      )}

      <Messages errorKey={errorKey} notice={notice} />

      {/* Anyone who asked for support in the last day, first. The doctor's board shows it on each row instead. */}
      {page !== "doctor" && <AskBanner people={state.view.people} />}

      <Card aria-labelledby="circle-code-title" className="print:hidden">
        <CardHeader>
          <CardTitle id="circle-code-title" className="flex items-center gap-2 text-base">
            <KeyRound className="h-4 w-4 text-sky-600 dark:text-sky-400" aria-hidden />
            {t("circle.codeTitle")}
          </CardTitle>
          <CardDescription className="leading-relaxed">{t(page === "doctor" ? "circle.codeIntroDoctor" : "circle.codeIntro", { hours: CIRCLE_LIMITS.codeHours })}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {code ? (
            <>
              <div className="flex flex-wrap items-center gap-3">
                <p className="rounded-xl bg-surface-muted px-4 py-2 font-mono text-2xl font-semibold tracking-widest">{formatCircleCode(code.code)}</p>
                <Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={() => copyCode(code.code)}>
                  {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
                  {copied ? t("share.copied") : t("share.copy")}
                </Button>
              </div>
              <p className="text-xs text-subtle">{t("circle.codeUntil", { date: dates.dateTime(code.expiresAt) })}</p>
              <div className="flex flex-wrap gap-2">
                <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => void run((token) => makeLinkCode(token))}>
                  {t("circle.newCode")}
                </Button>
                <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => void run((token) => cancelLinkCode(token))}>
                  {t("circle.endCode")}
                </Button>
              </div>
            </>
          ) : (
            <Button type="button" disabled={busy} onClick={() => void run((token) => makeLinkCode(token))}>
              {t("circle.makeCode")}
            </Button>
          )}
        </CardContent>
      </Card>

      {page === "doctor" ? (
        <DoctorBoard people={people} busy={busy} onRemove={remove} fresh={fresh} />
      ) : (
        <section className="space-y-4" aria-labelledby="circle-people-title">
          <h2 id="circle-people-title" className="text-base font-semibold">
            {t("circle.peopleTitle")}
          </h2>
          {people.length === 0 ? (
            <p className="text-sm leading-relaxed text-muted-foreground">{t("circle.noPeople")}</p>
          ) : (
            people.map((person) => <PersonCard key={person.id} person={person} busy={busy} isNew={fresh.has(person.id)} onCheer={(key) => cheer(person.id, key)} onRemove={() => remove(person.id)} />)
          )}
        </section>
      )}

      <OwnToolsLink page={page} />

      {page === "family" && <FamilyTools people={people} />}
      {page === "friend" && <FriendTools people={people} />}
      {page !== "doctor" && <TooMuchCard />}
      {page !== "doctor" && <StoppingSafelyCard />}
      {page !== "doctor" && <DoctorQuestionsCard key={user?.uid ?? "none"} userId={user?.uid} />}

      <Card aria-labelledby="circle-guide-title" className="print:hidden">
        <CardHeader>
          <CardTitle id="circle-guide-title" className="flex items-center gap-2 text-base">
            <HeartHandshake className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden />
            {t("circle.guideTitle")}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm leading-relaxed text-body">
          <p>{t(GUIDE_KEYS[profile.role])}</p>
          <p>{t("circle.deaddiction", { number: HELPLINES.india.deaddiction })}</p>
          <Link href={learnPath(locale, "helping-someone-who-drinks")} className="inline-flex items-center gap-1.5 font-medium text-emerald-700 underline underline-offset-2 dark:text-emerald-300">
            <BookOpen className="h-4 w-4" aria-hidden />
            {t("circle.guideLink")}
          </Link>
        </CardContent>
      </Card>

      <div className="space-y-4 print:hidden">
        <WithdrawalWarning />
        <CrisisHelpline />
        <DeleteAccount />
      </div>
    </div>
  );
}
