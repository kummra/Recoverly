import type { Metadata } from "next";

import { AppsHubView } from "@/components/apps-hub";
import { AppsHubStructuredData } from "@/components/structured-data";
import { getAppCommon } from "@/content/apps";
import { absoluteUrl, alternatesFor } from "@/lib/seo/alternates";

export function generateMetadata(): Metadata {
  const common = getAppCommon("en");
  return {
    title: { absolute: `${common.hubTitle} · Recoverly` },
    description: common.hubDescription,
    alternates: alternatesFor("en", "apps"),
    openGraph: { type: "website", title: common.hubTitle, description: common.hubDescription, url: absoluteUrl("en", "apps") }
  };
}

export default function AppsHubPage() {
  return (
    <>
      <AppsHubStructuredData locale="en" />
      <AppsHubView locale="en" />
    </>
  );
}
