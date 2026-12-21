import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AppLandingView } from "@/components/app-landing";
import { AppLandingStructuredData } from "@/components/structured-data";
import { APP_SLUGS, getAppPage, isAppSlug } from "@/content/apps";
import { absoluteUrl, alternatesFor } from "@/lib/seo/alternates";

/** One static page per search intent. Unknown slugs are a real 404. */
export function generateStaticParams() {
  return APP_SLUGS.map((slug) => ({ slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  if (!isAppSlug(slug)) return {};
  const page = getAppPage("en", slug);
  return {
    title: page.title,
    description: page.description,
    keywords: page.keywords,
    alternates: alternatesFor("en", `apps/${slug}`),
    openGraph: { type: "website", title: page.title, description: page.description, url: absoluteUrl("en", `apps/${slug}`) }
  };
}

export default async function AppLandingPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!isAppSlug(slug)) notFound();
  return (
    <>
      <AppLandingStructuredData locale="en" slug={slug} />
      <AppLandingView locale="en" slug={slug} />
    </>
  );
}
