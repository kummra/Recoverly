import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AppsHubView } from "@/components/apps-hub";
import { AppsHubStructuredData } from "@/components/structured-data";
import { APP_LOCALES, getAppCommon } from "@/content/apps";
import { isLocale } from "@/lib/i18n/types";
import { absoluteUrl, alternatesFor } from "@/lib/seo/alternates";

/** The hub in every language; English stays unprefixed. */
export function generateStaticParams() {
  return APP_LOCALES.filter((locale) => locale !== "en").map((locale) => ({ locale }));
}

export const dynamicParams = false;

type Params = Promise<{ locale: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale) || locale === "en") return {};
  const common = getAppCommon(locale);
  return {
    title: { absolute: `${common.hubTitle} · Recoverly` },
    description: common.hubDescription,
    alternates: alternatesFor(locale, "apps"),
    openGraph: { type: "website", title: common.hubTitle, description: common.hubDescription, url: absoluteUrl(locale, "apps") }
  };
}

export default async function LocalisedAppsHubPage({ params }: { params: Params }) {
  const { locale } = await params;
  if (!isLocale(locale) || locale === "en") notFound();
  return (
    <>
      <AppsHubStructuredData locale={locale} />
      <AppsHubView locale={locale} />
    </>
  );
}
