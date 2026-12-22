import { ArrowRight, BookOpen } from "lucide-react";

import { listLearnArticles } from "@/content/learn";
import { BookSpot } from "@/components/illustrations";
import { Card, CardContent } from "@/components/ui/card";
import { createTranslator } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/types";
import { accentAt, ACCENTS } from "@/lib/accents";
import { localisedPath } from "@/lib/seo/alternates";
import { cn } from "@/lib/utils";

/** The index of Learn guides, server-rendered in the language of its URL. */
export function LearnHub({ locale }: { locale: Locale }) {
  const t = createTranslator(locale);
  return (
    <div className="animate-fade-in-up mx-auto max-w-2xl space-y-6">
      <div className="flex items-center gap-4 rounded-2xl border border-amber-500/25 bg-gradient-to-r from-amber-100 via-rose-100 to-violet-100 p-5 dark:from-amber-900/30 dark:via-rose-950/30 dark:to-violet-900/30">
        <div className="flex-1">
          <h1 className="flex items-center gap-2 text-xl font-bold">
            <BookOpen className={cn("h-5 w-5", ACCENTS.amber.text)} aria-hidden />
            {t("learn.hubTitle")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{t("learn.hubIntro")}</p>
        </div>
        <BookSpot className="hidden h-20 sm:block" />
      </div>

      <ul className="space-y-4">
        {listLearnArticles(locale).map(({ slug, article }, index) => (
          <li key={slug}>
            <Card className={cn("relative overflow-hidden transition-all hover:-translate-y-0.5 hover:shadow-lg", accentAt(index).hover)}>
              <div className={cn("absolute inset-y-0 left-0 w-1.5", accentAt(index).bar)} aria-hidden />
              <CardContent className="space-y-2 pl-7 pt-6">
                <h2 className="text-base font-semibold leading-snug">
                  <a
                    href={localisedPath(locale, `learn/${slug}`)}
                    className="rounded hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {article.title}
                  </a>
                </h2>
                <p className="text-sm leading-relaxed text-body">{article.summary}</p>
                <a
                  href={localisedPath(locale, `learn/${slug}`)}
                  aria-hidden
                  tabIndex={-1}
                  className={cn("inline-flex items-center gap-1 text-sm font-medium hover:underline", accentAt(index).text)}
                >
                  {t("learn.readGuide")}
                  <ArrowRight className="h-3.5 w-3.5" />
                </a>
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}
