import { LOCALES } from "@/lib/i18n/types";

/**
 * Pages that answer what people type into a search box about Recoverly
 * itself ("sobriety app", "nasha mukti app", "drink tracker"), one search
 * intent per page, in all nine languages.
 *
 * Each page says only what the app really does today, so the words people
 * searched for are matched by a page that delivers them. The keyword lists
 * go into each page's meta keywords and nowhere else: they are never shown
 * as a bare list, because hidden or stuffed keywords are a spam signal.
 */
export const APP_SLUGS = [
  "sobriety-app",
  "quit-drinking-app",
  "drink-tracker-app",
  "de-addiction-app",
  "family-support-app",
  "craving-help-app"
] as const;

export type AppSlug = (typeof APP_SLUGS)[number];

export function isAppSlug(value: unknown): value is AppSlug {
  return typeof value === "string" && (APP_SLUGS as readonly string[]).includes(value);
}

/** Published in every language the app itself speaks. */
export const APP_LOCALES = LOCALES;

export type AppFaq = { question: string; answer: string };

export type AppPage = {
  /** <title>, under about 60 characters in English. */
  title: string;
  /** Meta description. */
  description: string;
  /** The page's h1. */
  heading: string;
  intro: string;
  /** Things the app really does, one sentence each. */
  features: string[];
  whoFor: string;
  faqs: AppFaq[];
  /** What people search for, in this language. Meta keywords only. */
  keywords: string[];
};

export type AppCommon = {
  featuresHeading: string;
  whoForHeading: string;
  faqHeading: string;
  moreHeading: string;
  safetyTitle: string;
  safetyText: string;
  startCta: string;
  howItWorks: string;
  guidesLink: string;
  /** The /apps hub: <title> (under about 60 characters in English), meta description, h1, intro and the words of a link to it. */
  hubTitle: string;
  hubDescription: string;
  hubHeading: string;
  hubIntro: string;
  hubLink: string;
};

export type AppCatalog = { common: AppCommon; pages: Record<AppSlug, AppPage> };
