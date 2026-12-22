"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { HeartHandshake, Sparkles, ArrowRight, BookOpen, Building2, TrendingDown, Calendar, Quote } from "lucide-react";

import { useAccountKind } from "@/components/account-kind-provider";
import { HomeAbout } from "@/components/home-about";
import { HeroIllustration } from "@/components/illustrations";
import { Photo } from "@/components/photos";
import { useI18n } from "@/components/i18n-provider";
import { useAuth } from "@/hooks/use-auth";
import { homeForKind } from "@/lib/account-kind";
import { ACCENTS } from "@/lib/accents";
import { getDrinkRecords } from "@/lib/firestore";
import { learnPath } from "@/lib/seo/alternates";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const QUOTE_KEYS = [
  "home.quote1",
  "home.quote2",
  "home.quote3",
  "home.quote4",
  "home.quote5",
  "home.quote6",
  "home.quote7"
];

function getGreetingKey() {
  const hour = new Date().getHours();
  if (hour < 12) return "home.greetingMorning";
  if (hour < 17) return "home.greetingAfternoon";
  return "home.greetingEvening";
}

/** The first three quotes are always shown as cards under the day's quote, so the day's quote is
 *  chosen from the rest: otherwise on three days in seven it said the same thing twice. */
const CARD_QUOTE_COUNT = 3;
const DAILY_QUOTE_KEYS = QUOTE_KEYS.slice(CARD_QUOTE_COUNT);

/** Same quote for everyone on a given day — the key is picked, not the text, so
 *  it follows whatever language the reader has chosen. */
function getDailyQuoteKey() {
  const dayOfYear = Math.floor(
    (Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000
  );
  return DAILY_QUOTE_KEYS[dayOfYear % DAILY_QUOTE_KEYS.length];
}

export default function HomePage() {
  const { t, locale } = useI18n();
  const { user } = useAuth();
  const kind = useAccountKind();
  // Someone's own figures, only for an account that tracks its own drinking; a supporter or an organisation gets their own page instead.
  const tracking = Boolean(user) && kind.ready && kind.type === "member";
  const elsewhere = Boolean(user) && kind.ready && kind.type !== "member";
  const [monthlyTotal, setMonthlyTotal] = useState<number | null>(null);
  const [recordCount, setRecordCount] = useState(0);

  // Both depend on the reader's clock, which the server does not have, so they
  // are filled in after the page loads (a mismatch is React error #418).
  const [greetingKey, setGreetingKey] = useState<ReturnType<typeof getGreetingKey> | null>(null);
  const [dailyQuoteKey, setDailyQuoteKey] = useState<ReturnType<typeof getDailyQuoteKey> | null>(null);
  useEffect(() => {
    setGreetingKey(getGreetingKey());
    setDailyQuoteKey(getDailyQuoteKey());
  }, []);

  useEffect(() => {
    if (!user || !tracking) {
      setMonthlyTotal(null);
      setRecordCount(0);
      return;
    }
    getDrinkRecords(user.uid).then((records) => {
      const now = new Date();
      const thisMonth = records.filter(
        (item) => item.createdAt.getMonth() === now.getMonth() && item.createdAt.getFullYear() === now.getFullYear()
      );
      setMonthlyTotal(thisMonth.reduce((sum, item) => sum + item.quantity, 0));
      setRecordCount(records.length);
    }).catch(() => {
      // Decorative summary only — leave it blank rather than surfacing an error here.
      setMonthlyTotal(null);
      setRecordCount(0);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.uid, tracking]);

  const quotes = (
    <>
      {/* Daily spotlight quote */}
      <Card className="relative overflow-hidden border-violet-500/20 bg-gradient-to-r from-violet-50 via-card to-indigo-50 dark:from-violet-950/30 dark:via-card dark:to-indigo-950/30">
        <div className="absolute right-4 top-4 text-indigo-500/10">
          <Quote className="h-16 w-16" />
        </div>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            {t("home.todaysFocus")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="relative text-lg font-medium leading-relaxed text-foreground">
            {dailyQuoteKey ? <>&ldquo;{t(dailyQuoteKey)}&rdquo;</> : "\u00a0"}
          </p>
          <p className="mt-3 text-xs text-subtle">{t("home.quoteFooter")}</p>
        </CardContent>
      </Card>

      {/* Motivational cards */}
      <div className="grid gap-4 md:grid-cols-3">
        {QUOTE_KEYS.slice(0, CARD_QUOTE_COUNT).map((quoteKey, index) => (
          <Card
            key={quoteKey}
            className={cn(
              "group relative overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-lg",
              [ACCENTS.amber, ACCENTS.rose, ACCENTS.sky][index].card,
              [ACCENTS.amber, ACCENTS.rose, ACCENTS.sky][index].hover
            )}
          >
            <div className={cn("absolute inset-x-0 top-0 h-1", [ACCENTS.amber, ACCENTS.rose, ACCENTS.sky][index].bar)} aria-hidden />
            <CardHeader>
              <CardTitle className={cn("text-sm font-semibold", [ACCENTS.amber, ACCENTS.rose, ACCENTS.sky][index].text)}>
                {t("home.recoveryMindset")}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm leading-relaxed text-muted-foreground">{t(quoteKey)}</CardContent>
          </Card>
        ))}
      </div>
    </>
  );

  return (
    <div className="stagger-children space-y-6">
      {/* First-time visitors (and search engines, which see the signed-out page) get what the app is,
          in one heading, before anything else. The greeting and the day's quote are for people who
          already use it. */}
      {!user ? (
        <section className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-emerald-100 via-sky-100 to-fuchsia-100 p-6 dark:from-emerald-900/40 dark:via-indigo-950/40 dark:to-fuchsia-900/30 sm:p-8">
          <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-violet-400/15 blur-3xl" aria-hidden />
          <div className="absolute -bottom-20 -left-20 h-56 w-56 rounded-full bg-amber-300/20 blur-3xl" aria-hidden />
          <div className="relative grid items-center gap-6 md:grid-cols-[1.15fr_1fr]">
          <div>
            <h1 className="text-rainbow mb-3 text-2xl font-extrabold leading-tight sm:text-4xl">{t("home.visitorTitle")}</h1>
            <div className="mb-4 flex gap-1.5" aria-hidden>
              <span className={cn("h-1.5 w-10 rounded-full", ACCENTS.emerald.dot)} />
              <span className={cn("h-1.5 w-6 rounded-full", ACCENTS.sky.dot)} />
              <span className={cn("h-1.5 w-4 rounded-full", ACCENTS.violet.dot)} />
              <span className={cn("h-1.5 w-3 rounded-full", ACCENTS.amber.dot)} />
              <span className={cn("h-1.5 w-2 rounded-full", ACCENTS.rose.dot)} />
            </div>
            <p className="mb-5 max-w-2xl text-sm leading-relaxed text-body sm:text-base">{t("home.visitorBody")}</p>
            <div className="flex flex-wrap gap-2">
              <Button asChild size="lg" className="gap-2">
                <Link href="/login?mode=signup">
                  {t("home.getStarted")}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="gap-2">
                <Link href={learnPath(locale)}>
                  <BookOpen className="h-4 w-4" aria-hidden />
                  {t("learn.allGuides")}
                </Link>
              </Button>
            </div>
            <p className="mt-4 max-w-2xl text-xs leading-relaxed text-muted-foreground">{t("home.visitorSafety")}</p>
          </div>
          <HeroIllustration className="mx-auto max-w-sm" />
          </div>
        </section>
      ) : null}
      {!user ? (
        // A fresh start, a day ticked off and someone to talk to: what the app is for, in pictures.
        <div className="grid gap-4 sm:grid-cols-3" aria-hidden>
          <Photo name="sunrise-walk" sizes="(min-width: 640px) 22rem, 100vw" className="rounded-2xl shadow-md ring-1 ring-amber-500/30" />
          <Photo name="calendar-tick" sizes="(min-width: 640px) 22rem, 100vw" className="rounded-2xl shadow-md ring-1 ring-emerald-500/30" />
          <Photo name="counsellor-talk" sizes="(min-width: 640px) 22rem, 100vw" className="rounded-2xl shadow-md ring-1 ring-violet-500/30" />
        </div>
      ) : (
      <section className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-emerald-100 via-sky-100 to-fuchsia-100 p-6 dark:from-emerald-900/40 dark:via-indigo-950/40 dark:to-fuchsia-900/30 sm:p-8">
        <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-violet-400/15 blur-3xl" aria-hidden />
        <div className="absolute -bottom-20 -left-20 h-56 w-56 rounded-full bg-amber-300/20 blur-3xl" aria-hidden />

        <div className="relative grid items-center gap-6 md:grid-cols-[1.4fr_1fr]">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <HeartHandshake className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            <span className="text-sm font-medium text-emerald-700 dark:text-emerald-400">{greetingKey ? t(greetingKey) : "\u00a0"}</span>
          </div>
          <h1 className="mb-3 text-2xl font-bold leading-tight sm:text-3xl">
            {(() => {
              const [before, after = ""] = t("home.heroTitle").split("{identity}");
              return (
                <>
                  {before}
                  <span className="text-rainbow">
                    {t("home.heroIdentity")}
                  </span>
                  {after}
                </>
              );
            })()}
          </h1>
          <p className="mb-5 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            {t("home.heroBody")}
          </p>
          <div className="flex flex-wrap gap-2">
            <Badge variant="secondary" className="gap-1">
              <Sparkles className="h-3 w-3" />
              {t("home.badgeProgress")}
            </Badge>
            <Badge variant="outline">{t("home.badgeCalm")}</Badge>
            {tracking && (
              <Button asChild size="sm" className="gap-1.5">
                <Link href="/dashboard">
                  {t("home.logCheckIn")}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            )}

          </div>
        </div>
        <HeroIllustration className="mx-auto hidden max-w-xs md:block" />
        </div>
      </section>
      )}

      {/* Plain text about what this is: right under the heading for first-time visitors (it shows only to them). */}
      <HomeAbout />

      {/* A supporter or an organisation: the way to their own page, in place of someone's own figures. */}
      {elsewhere && (
        <Card className="border-emerald-500/20">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">{t(kind.type === "organisation" ? "roles.homeOrganisationTitle" : "roles.homeCircleTitle")}</CardTitle>
            <CardDescription className="leading-relaxed">{t(kind.type === "organisation" ? "roles.homeOrganisation" : "roles.homeCircle")}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild size="sm" className="gap-1.5">
              <Link href={homeForKind(kind)}>
                {t(kind.type === "organisation" ? "roles.goPortal" : "roles.goHome")}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Someone's own figures: only for an account that tracks its own drinking. */}
      {tracking && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Card className="border-emerald-500/20 bg-emerald-50 dark:bg-emerald-950/20">
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                <Calendar className="h-3.5 w-3.5" />
                {t("home.thisMonth")}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{monthlyTotal ?? 0} <span className="text-sm font-normal text-muted-foreground">ml</span></p>
            </CardContent>
          </Card>
          <Card className="border-sky-500/20 bg-sky-50 dark:bg-sky-950/20">
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-1.5 text-sky-600 dark:text-sky-400">
                <TrendingDown className="h-3.5 w-3.5" />
                {t("home.totalCheckIns")}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{recordCount} <span className="text-sm font-normal text-muted-foreground">{t("home.logged")}</span></p>
            </CardContent>
          </Card>
          <Card className={cn("sm:col-span-2 lg:col-span-1", ACCENTS.violet.card)}>
            <CardHeader className="pb-2">
              <CardDescription className={ACCENTS.violet.text}>{t("home.quickActions")}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              <Button asChild size="sm" variant="secondary">
                <Link href="/records">{t("home.viewRecords")}</Link>
              </Button>
              <Button asChild size="sm" variant="secondary">
                <Link href="/ai">{t("home.talkToAi")}</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {user && quotes}

      {/* The guides: useful whether or not someone ever makes an account. */}
      <Card className={ACCENTS.amber.card}>
        <CardContent className="flex flex-col gap-4 py-6 sm:flex-row sm:items-center">
          <div className="flex-1">
            <h3 className="flex items-center gap-3 text-lg font-semibold">
              <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", ACCENTS.amber.tile)}>
                <BookOpen className="h-5 w-5" aria-hidden />
              </span>
              {t("learn.hubTitle")}
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">{t("learn.hubIntro")}</p>
          </div>
          <Button asChild variant="outline" className="gap-2">
            <Link href={learnPath(locale)}>
              {t("learn.allGuides")}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </CardContent>
      </Card>

      {/* Organisations that might run a pilot. Kept below the help, never above it. */}
      <Card className={ACCENTS.indigo.card}>
        <CardContent className="flex flex-col gap-4 py-6 sm:flex-row sm:items-center">
          <div className="flex-1">
            <h3 className="flex items-center gap-3 text-lg font-semibold">
              <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", ACCENTS.indigo.tile)}>
                <Building2 className="h-5 w-5" aria-hidden />
              </span>
              {t("home.orgTitle")}
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">{t("home.orgBody")}</p>
          </div>
          <Button asChild variant="outline" className="gap-2">
            <Link href="/partners">
              {t("footer.organisations")}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </CardContent>
      </Card>

      {/* CTA for non-logged-in */}
      {!user && (
        <Card className="border-rose-500/20 bg-gradient-to-r from-rose-50 via-amber-50 to-emerald-50 dark:from-rose-950/30 dark:via-card dark:to-emerald-950/30">
          <CardContent className="flex flex-col items-center gap-4 py-8 text-center sm:flex-row sm:text-left">
            <div className="flex-1">
              <h3 className="text-lg font-semibold">{t("home.ctaTitle")}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{t("home.ctaBody")}</p>
            </div>
            <Button asChild size="lg" className="gap-2">
              <Link href="/login?mode=signup">
                {t("home.getStarted")}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {/* For first-time visitors the day's quote and the mindset cards come last, after what the app is. */}
      {!user && quotes}
    </div>
  );
}
