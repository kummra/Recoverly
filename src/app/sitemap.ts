import type { MetadataRoute } from "next";

import { APP_SLUGS, APPS_UPDATED } from "@/content/apps";
import { LEARN_SLUGS, learnLastModified } from "@/content/learn";
import { BASE_URL, absoluteUrl, localesForRoute } from "@/lib/seo/alternates";

/**
 * Public, indexable pages only. Per-user app screens are excluded (see robots.ts).
 *
 * `lastModified` is a hand-maintained content date, not `new Date()`. Stamping
 * "now" on every route at build time told crawlers the whole site changed on
 * every deploy — including deploys that only touched app internals — which
 * makes the signal worthless. Bump a page's date when its copy actually changes.
 */
const CONTENT_UPDATED = "2026-08-11";
/** The sign-in page and the guide's first step were rewritten when phone
 *  sign-in was removed. */
const SIGN_IN_UPDATED = "2026-10-11";
/** The privacy policy gained a section on enquiries from organisations. */
const PRIVACY_UPDATED = "2026-11-12";
/** The "For organisations" page was added, and then the toolkit beneath it. */
const PARTNERS_UPDATED = "2026-11-12";
const TOOLKIT_UPDATED = "2026-11-12";
/** Plans and pricing, the organisation terms and the refund terms were added. */
const BILLING_UPDATED = "2026-11-19";
/** The home page gained plain text about what Recoverly is, the fact sheet gained
 *  its recognition line, and the English support page a title that names the helpline. */
const SEO_UPDATED = "2026-11-22";

type Route = {
  path: string;
  priority: number;
  changeFrequency: "monthly" | "yearly";
  lastModified: string;
};

/** Pages with language versions. The guides are listed only in the languages
 *  they are published in. */
const TRANSLATED: Route[] = [
  { path: "guide", priority: 0.8, changeFrequency: "monthly", lastModified: SIGN_IN_UPDATED },
  { path: "support", priority: 0.8, changeFrequency: "monthly", lastModified: SEO_UPDATED },
  { path: "faq", priority: 0.7, changeFrequency: "monthly", lastModified: CONTENT_UPDATED },
  { path: "privacy", priority: 0.3, changeFrequency: "yearly", lastModified: PRIVACY_UPDATED },
  { path: "terms", priority: 0.3, changeFrequency: "yearly", lastModified: CONTENT_UPDATED },
  // The Learn guides.
  {
    path: "learn",
    priority: 0.8,
    changeFrequency: "monthly",
    lastModified: LEARN_SLUGS.map(learnLastModified).sort().at(-1) ?? CONTENT_UPDATED
  },
  ...LEARN_SLUGS.map(
    (slug): Route => ({
      path: `learn/${slug}`,
      priority: 0.7,
      changeFrequency: "monthly",
      lastModified: learnLastModified(slug)
    })
  ),
  // What Recoverly is for: the hub for broad "alcohol app" searches, then one
  // search intent per page.
  { path: "apps", priority: 0.9, changeFrequency: "monthly", lastModified: APPS_UPDATED },
  ...APP_SLUGS.map(
    (slug): Route => ({ path: `apps/${slug}`, priority: 0.8, changeFrequency: "monthly", lastModified: APPS_UPDATED })
  )
];

/** English-only routes: the app shell and the sign-in screen. */
const ENGLISH_ONLY: Route[] = [
  { path: "", priority: 1, changeFrequency: "monthly", lastModified: SEO_UPDATED },
  { path: "partners", priority: 0.6, changeFrequency: "monthly", lastModified: PARTNERS_UPDATED },
  { path: "partners/toolkit", priority: 0.5, changeFrequency: "monthly", lastModified: TOOLKIT_UPDATED },
  // The sign-in page is deliberately not listed: it is a form with nothing to
  // search for, and listing it only asks Google to spend visits on it.
  { path: "trust", priority: 0.5, changeFrequency: "monthly", lastModified: PARTNERS_UPDATED },
  { path: "press", priority: 0.4, changeFrequency: "monthly", lastModified: SEO_UPDATED },
  { path: "accessibility", priority: 0.3, changeFrequency: "yearly", lastModified: PARTNERS_UPDATED },
  { path: "partners/faq", priority: 0.4, changeFrequency: "monthly", lastModified: PARTNERS_UPDATED },
  { path: "pricing", priority: 0.5, changeFrequency: "monthly", lastModified: BILLING_UPDATED },
  { path: "field", priority: 0.4, changeFrequency: "monthly", lastModified: BILLING_UPDATED },
  { path: "partners/terms", priority: 0.2, changeFrequency: "yearly", lastModified: BILLING_UPDATED },
  { path: "partners/refunds", priority: 0.2, changeFrequency: "yearly", lastModified: BILLING_UPDATED }
];

export default function sitemap(): MetadataRoute.Sitemap {
  const entries: MetadataRoute.Sitemap = ENGLISH_ONLY.map((route) => ({
    url: route.path ? `${BASE_URL}/${route.path}` : BASE_URL,
    lastModified: route.lastModified,
    changeFrequency: route.changeFrequency,
    priority: route.priority
  }));

  // Each translation is listed as its own URL and carries the alternates for
  // the whole set, which is what lets Google serve the right language rather
  // than treating the nine versions as duplicates of one another.
  for (const route of TRANSLATED) {
    const locales = localesForRoute(route.path);
    for (const locale of locales) {
      entries.push({
        url: absoluteUrl(locale, route.path),
        lastModified: route.lastModified,
        changeFrequency: route.changeFrequency,
        // The English page stays the primary; translations sit just below it.
        priority: locale === "en" ? route.priority : Math.round((route.priority - 0.1) * 10) / 10,
        alternates: {
          languages: Object.fromEntries(locales.map((l) => [l, absoluteUrl(l, route.path)]))
        }
      });
    }
  }

  return entries;
}
