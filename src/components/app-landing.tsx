import { CheckCircle2, ShieldAlert } from "lucide-react";
import Link from "next/link";

import { APP_SLUGS, getAppCommon, getAppPage, type AppSlug } from "@/content/apps";
import { APP_LOOK } from "@/components/app-icons";
import { APP_PHOTOS, Photo } from "@/components/photos";
import { APP_SCENES } from "@/components/scenes";
import { Card, CardContent } from "@/components/ui/card";
import { accentAt } from "@/lib/accents";
import type { Locale } from "@/lib/i18n/types";
import { learnPath, localisedPath } from "@/lib/seo/alternates";
import { cn } from "@/lib/utils";

const LINK =
  "rounded underline underline-offset-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/**
 * One "what Recoverly is for" page, rendered on the server in the language of
 * its URL. Everything a search engine reads here is also what a reader sees:
 * the FAQ markup is built from the same questions shown on the page.
 */
export function AppLandingView({ locale, slug }: { locale: Locale; slug: AppSlug }) {
  const page = getAppPage(locale, slug);
  const common = getAppCommon(locale);
  const others = APP_SLUGS.filter((other) => other !== slug);
  const { Icon, accent } = APP_LOOK[slug];
  const Scene = APP_SCENES[slug];
  const photo = APP_PHOTOS[slug];

  return (
    <article lang={locale} className="animate-fade-in-up mx-auto max-w-2xl space-y-6">
      <header className={cn("relative space-y-3 overflow-hidden rounded-2xl border p-6", accent.card)}>
        <div className={cn("absolute inset-x-0 top-0 h-1.5", accent.bar)} aria-hidden />
        {photo ? <Photo name={photo} priority className="rounded-xl" /> : <Scene className="rounded-xl" />}
        <span className={cn("flex h-12 w-12 items-center justify-center rounded-2xl", accent.tile)}>
          <Icon className="h-6 w-6" aria-hidden />
        </span>
        <h1 className="text-2xl font-bold leading-tight sm:text-3xl">{page.heading}</h1>
        <p className="text-base leading-relaxed text-body">{page.intro}</p>
        <p className="flex flex-wrap gap-x-4 gap-y-2 pt-1 text-sm">
          <Link
            href="/login"
            className="inline-flex items-center rounded-full bg-primary px-4 py-2 font-medium text-primary-foreground hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {common.startCta}
          </Link>
          <a href={localisedPath(locale, "guide")} className={cn(LINK, "self-center")}>
            {common.howItWorks}
          </a>
        </p>
      </header>

      <Card>
        <CardContent className="pt-6">
          <h2 className="text-lg font-semibold">{common.featuresHeading}</h2>
          <ul className="mt-3 space-y-2 text-base leading-relaxed text-body">
            {page.features.map((feature, index) => (
              <li key={feature} className="flex gap-2">
                <CheckCircle2 className={cn("mt-1 h-4 w-4 shrink-0", accentAt(index).text)} aria-hidden />
                <span>{feature}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">{common.whoForHeading}</h2>
        <p className="text-base leading-relaxed text-body">{page.whoFor}</p>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">{common.faqHeading}</h2>
        <dl className="space-y-4">
          {page.faqs.map((faq) => (
            <div key={faq.question}>
              <dt className="text-base font-semibold">{faq.question}</dt>
              <dd className="mt-1 text-base leading-relaxed text-body">{faq.answer}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div role="note" className="rounded-2xl border border-amber-500/40 bg-amber-500/5 p-4 leading-relaxed">
        <p className="flex items-center gap-2 text-base font-semibold text-amber-700 dark:text-amber-300">
          <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden />
          {common.safetyTitle}
        </p>
        <p className="mt-2 text-sm text-body">{common.safetyText}</p>
      </div>

      <section className="space-y-2">
        <h2 className="text-base font-semibold">{common.moreHeading}</h2>
        <ul className="space-y-1.5 text-sm">
          {others.map((other) => {
            const look = APP_LOOK[other];
            return (
              <li key={other} className="flex items-center gap-2">
                <look.Icon className={cn("h-4 w-4 shrink-0", look.accent.text)} aria-hidden />
                <a href={localisedPath(locale, `apps/${other}`)} className={LINK}>
                  {getAppPage(locale, other).heading}
                </a>
              </li>
            );
          })}
          <li>
            <a href={localisedPath(locale, "apps")} className={LINK}>
              {common.hubLink}
            </a>
          </li>
          <li>
            <a href={learnPath(locale)} className={LINK}>
              {common.guidesLink}
            </a>
          </li>
        </ul>
      </section>
    </article>
  );
}
