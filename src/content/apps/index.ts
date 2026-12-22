import type { Locale } from "@/lib/i18n/types";

import { en } from "./en";
import { gu } from "./gu";
import { hi } from "./hi";
import { kn } from "./kn";
import { ml } from "./ml";
import { mr } from "./mr";
import { pa } from "./pa";
import { ta } from "./ta";
import { te } from "./te";
import { APP_SLUGS, type AppCatalog, type AppCommon, type AppPage, type AppSlug } from "./types";

export const APP_CATALOGS: Record<Locale, AppCatalog> = { en, hi, mr, pa, ta, te, kn, ml, gu };

/** When the pages were written, for the sitemap. Bump when the copy changes. */
export const APPS_UPDATED = "2026-12-22";

export function getAppPage(locale: Locale, slug: AppSlug): AppPage {
  return APP_CATALOGS[locale].pages[slug];
}

export function getAppCommon(locale: Locale): AppCommon {
  return APP_CATALOGS[locale].common;
}

/** Every search phrase across every page and language, for counting. */
export function allAppKeywords(): string[] {
  return Object.values(APP_CATALOGS).flatMap((catalog) => APP_SLUGS.flatMap((slug) => catalog.pages[slug].keywords));
}

export { APP_LOCALES, APP_SLUGS, isAppSlug } from "./types";
export type { AppCatalog, AppCommon, AppFaq, AppPage, AppSlug } from "./types";
