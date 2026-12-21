import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AppLandingView } from "@/components/app-landing";
import { AppLandingStructuredData } from "@/components/structured-data";
import { APP_LOCALES, APP_SLUGS, getAppPage, isAppSlug } from "@/content/apps";
import { isLocale } from "@/lib/i18n/types";
import { absoluteUrl, alternatesFor } from "@/lib/seo/alternates";

/** Every page in every language; English stays unprefixed. */
export function generateStaticParams() {
  return APP_LOCALES.filter((locale) => locale !== "en").flatMap((locale) => APP_SLUGS.map((slug) => ({ locale, slug })));
}

export const dynamicParams = false;

type Params = Promise<{ locale: string; slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale) || locale === "en" || !isAppSlug(slug)) return {};
  const page = getAppPage(locale, slug);
  return {
    title: page.title,
    description: page.description,
    keywords: page.keywords,
    alternates: alternatesFor(locale, `apps/${slug}`),
    openGraph: { type: "website", title: page.title, description: page.description, url: absoluteUrl(locale, `apps/${slug}`) }
  };
}

export default async function LocalisedAppLandingPage({ params }: { params: Params }) {
  const { locale, slug } = await params;
  if (!isLocale(locale) || locale === "en" || !isAppSlug(slug)) notFound();
  return (
    <>
      <AppLandingStructuredData locale={locale} slug={slug} />
      <AppLandingView locale={locale} slug={slug} />
    </>
  );
}
