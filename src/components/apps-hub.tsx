import { ShieldAlert } from "lucide-react";
import Link from "next/link";

import { APP_SLUGS, getAppCommon, getAppPage } from "@/content/apps";
import { APP_LOOK } from "@/components/app-icons";
import { HeroIllustration } from "@/components/illustrations";
import { APP_PHOTOS, Photo } from "@/components/photos";
import { APP_SCENES } from "@/components/scenes";
import { Card, CardContent } from "@/components/ui/card";
import type { Locale } from "@/lib/i18n/types";
import { learnPath, localisedPath } from "@/lib/seo/alternates";
import { cn } from "@/lib/utils";

const LINK =
  "rounded underline underline-offset-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/**
 * The page for broad searches such as "alcohol app" or "sharab chhodne ka
 * app": what Recoverly is, then one card per thing it does, each linking to
 * that page. Rendered on the server in the language of its URL.
 */
export function AppsHubView({ locale }: { locale: Locale }) {
  const common = getAppCommon(locale);

  return (
    <article lang={locale} className="animate-fade-in-up mx-auto max-w-2xl space-y-6">
      <header className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-emerald-100 via-sky-100 to-fuchsia-100 p-6 dark:from-emerald-900/40 dark:via-indigo-950/40 dark:to-fuchsia-900/30">
        <div className="grid items-center gap-4 sm:grid-cols-[1.4fr_1fr]">
        <div className="space-y-3">
        <h1 className="text-2xl font-bold leading-tight sm:text-3xl">{common.hubHeading}</h1>
        <p className="text-base leading-relaxed text-body">{common.hubIntro}</p>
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
        </div>
        <HeroIllustration className="mx-auto hidden max-w-[14rem] sm:block" />
        </div>
      </header>

      <ul className="grid gap-4 sm:grid-cols-2">
        {APP_SLUGS.map((slug) => {
          const page = getAppPage(locale, slug);
          const { Icon, accent } = APP_LOOK[slug];
          const Scene = APP_SCENES[slug];
          const photo = APP_PHOTOS[slug];
          return (
            <li key={slug}>
              <Card className={cn("relative h-full overflow-hidden transition-all hover:-translate-y-0.5 hover:shadow-lg", accent.card, accent.hover)}>
                <div className={cn("absolute inset-x-0 top-0 h-1", accent.bar)} aria-hidden />
                <CardContent className="space-y-2 pt-6">
                  {photo ? (
                    <Photo name={photo} sizes="(min-width: 640px) 21rem, 100vw" className="mb-1 rounded-xl" />
                  ) : (
                    <Scene className="mb-1 rounded-xl" />
                  )}
                  <span className={cn("flex h-10 w-10 items-center justify-center rounded-xl", accent.tile)}>
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <h2 className="text-base font-semibold leading-snug">
                    <a href={localisedPath(locale, `apps/${slug}`)} className={LINK}>
                      {page.heading}
                    </a>
                  </h2>
                  <p className="text-sm leading-relaxed text-body">{page.description}</p>
                </CardContent>
              </Card>
            </li>
          );
        })}
      </ul>

      <div role="note" className="rounded-2xl border border-amber-500/40 bg-amber-500/5 p-4 leading-relaxed">
        <p className="flex items-center gap-2 text-base font-semibold text-amber-700 dark:text-amber-300">
          <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden />
          {common.safetyTitle}
        </p>
        <p className="mt-2 text-sm text-body">{common.safetyText}</p>
      </div>

      <p className="text-sm">
        <a href={learnPath(locale)} className={LINK}>
          {common.guidesLink}
        </a>
      </p>
    </article>
  );
}
