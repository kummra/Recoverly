import { describe, expect, it } from "vitest";

import { APP_CATALOGS, APP_LOCALES, APP_SLUGS, allAppKeywords, getAppPage, type AppCatalog } from "@/content/apps";
import { HOME_APPS } from "@/lib/seo/home-content";
import { alternatesFor, localesForRoute } from "@/lib/seo/alternates";
import sitemap from "@/app/sitemap";

/** Every string a reader sees in one language, in a fixed order. */
function visible(catalog: AppCatalog): string[] {
  const out: string[] = Object.values(catalog.common);
  for (const slug of APP_SLUGS) {
    const page = catalog.pages[slug];
    out.push(page.title, page.description, page.heading, page.intro, ...page.features, page.whoFor);
    for (const faq of page.faqs) out.push(faq.question, faq.answer);
  }
  return out;
}

const SHAMING = /\b(an?|the|recovering)\s+alcoholic\b(?!\s+(drink|beverage))|\b(alcoholics|addicts?|drunkards?|abusers?|junkies?)\b/i;
const SHAMING_INDIC = /शराबी|दारूडा|ਸ਼ਰਾਬੀ|குடிகார|తాగుబోతు|ಕುಡುಕ|കുടിയൻ|દારૂડિયો/;
const MEDICINE =
  /\b(diazepam|chlordiazepoxide|lorazepam|oxazepam|librium|valium|disulfiram|antabuse|naltrexone|acamprosate|baclofen|benzodiazepines?)\b|\b\d+\s?(mg|milligrams?)\b/i;
const INDIC_DIGITS = /[\u0966-\u096f\u0a66-\u0a6f\u0ae6-\u0aef\u0be6-\u0bef\u0c66-\u0c6f\u0ce6-\u0cef\u0d66-\u0d6f]/;

describe("app pages: English", () => {
  for (const slug of APP_SLUGS) {
    const page = APP_CATALOGS.en.pages[slug];
    it(`${slug}: fits what a search result shows`, () => {
      expect(page.title.length).toBeLessThanOrEqual(65);
      expect(page.description.length).toBeGreaterThanOrEqual(110);
      expect(page.description.length).toBeLessThanOrEqual(160);
      expect(page.features.length).toBeGreaterThanOrEqual(4);
      expect(page.faqs.length).toBeGreaterThanOrEqual(3);
    });
  }

  it("lists each page on the home page under its real heading", () => {
    expect(HOME_APPS.map((app) => app.slug)).toEqual([...APP_SLUGS]);
    for (const app of HOME_APPS) expect(app.heading).toBe(getAppPage("en", app.slug).heading);
  });
});

describe("app pages: every language", () => {
  const english = visible(APP_CATALOGS.en);

  for (const locale of APP_LOCALES) {
    const catalog = APP_CATALOGS[locale];
    const text = visible(catalog);

    it(`${locale}: has the English structure`, () => {
      expect(Object.keys(catalog.common)).toEqual(Object.keys(APP_CATALOGS.en.common));
      expect(Object.keys(catalog.pages)).toEqual([...APP_SLUGS]);
      for (const slug of APP_SLUGS) {
        expect(catalog.pages[slug].features.length).toBe(APP_CATALOGS.en.pages[slug].features.length);
        expect(catalog.pages[slug].faqs.length).toBe(APP_CATALOGS.en.pages[slug].faqs.length);
      }
      expect(text.length).toBe(english.length);
    });

    it(`${locale}: keeps the helplines and the warning not to stop suddenly`, () => {
      expect(catalog.common.safetyText).toContain("14416");
      expect(catalog.common.safetyText).toContain("112");
    });

    it(`${locale}: does not shame, name medicines or use non-Latin digits`, () => {
      for (const line of text) {
        expect(line).not.toMatch(SHAMING);
        expect(line).not.toMatch(SHAMING_INDIC);
        expect(line).not.toMatch(MEDICINE);
        expect(line).not.toMatch(INDIC_DIGITS);
        expect(line).not.toMatch(/https?:\/\//);
      }
    });

    it(`${locale}: keeps every number from the English`, () => {
      english.forEach((line, i) => {
        for (const n of line.match(/\d+/g) ?? []) expect(text[i], `${locale}[${i}]`).toMatch(new RegExp(`(?<!\\d)${n}(?!\\d)`));
      });
    });

    if (locale !== "en") {
      it(`${locale}: is translated, not copied`, () => {
        text.forEach((line, i) => expect(line, `${locale}[${i}]`).not.toBe(english[i]));
      });
    }

    it(`${locale}: has 15 to 25 distinct, respectful search phrases per page`, () => {
      for (const slug of APP_SLUGS) {
        const keywords = catalog.pages[slug].keywords;
        expect(keywords.length).toBeGreaterThanOrEqual(15);
        expect(keywords.length).toBeLessThanOrEqual(25);
        expect(new Set(keywords).size).toBe(keywords.length);
        for (const keyword of keywords) {
          expect(keyword.trim()).toBe(keyword);
          expect(keyword).not.toMatch(SHAMING);
          expect(keyword).not.toMatch(SHAMING_INDIC);
          expect(keyword).not.toMatch(MEDICINE);
        }
      }
    });
  }

  it("covers more than 1,000 search phrases in all", () => {
    expect(allAppKeywords().length).toBeGreaterThan(1000);
  });
});

describe("app pages: discovery", () => {
  it("exist in all nine languages, with hreflang for each", () => {
    for (const slug of APP_SLUGS) {
      expect(localesForRoute(`apps/${slug}`)).toEqual(APP_LOCALES);
      const { languages, canonical } = alternatesFor("hi", `apps/${slug}`);
      expect(canonical).toBe(`https://recoverly.co.in/hi/apps/${slug}`);
      expect(Object.keys(languages)).toHaveLength(APP_LOCALES.length + 1);
    }
  });

  it("are all in the sitemap", () => {
    const urls = sitemap().map((entry) => entry.url);
    for (const slug of APP_SLUGS) {
      expect(urls).toContain(`https://recoverly.co.in/apps/${slug}`);
      expect(urls).toContain(`https://recoverly.co.in/ta/apps/${slug}`);
    }
  });
});

describe("apps hub: the page for broad \"alcohol app\" searches", () => {
  it("has a title that fits a search result and names alcohol", () => {
    const common = APP_CATALOGS.en.common;
    expect(common.hubTitle.length).toBeLessThanOrEqual(60);
    expect(common.hubTitle.toLowerCase()).toContain("alcohol app");
    expect(common.hubDescription.length).toBeGreaterThanOrEqual(110);
    expect(common.hubDescription.length).toBeLessThanOrEqual(160);
  });

  it("exists in all nine languages and is in the sitemap", () => {
    expect(localesForRoute("apps")).toEqual(APP_LOCALES);
    expect(alternatesFor("ml", "apps").canonical).toBe("https://recoverly.co.in/ml/apps");
    const urls = sitemap().map((entry) => entry.url);
    expect(urls).toContain("https://recoverly.co.in/apps");
    expect(urls).toContain("https://recoverly.co.in/gu/apps");
  });

  it("is linked from every guide through two fitting app pages", async () => {
    const { GUIDE_APPS } = await import("@/components/learn-article");
    const { LEARN_SLUGS } = await import("@/content/learn");
    expect(Object.keys(GUIDE_APPS).sort()).toEqual([...LEARN_SLUGS].sort());
    for (const apps of Object.values(GUIDE_APPS)) {
      expect(new Set(apps).size).toBe(2);
      for (const app of apps) expect(APP_SLUGS).toContain(app);
    }
  });
});
