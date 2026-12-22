import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { APP_SLUGS } from "@/content/apps";
import { LEARN_SLUGS } from "@/content/learn";
import { APP_SCENES, GUIDE_SCENES, WelcomeScene } from "@/components/scenes";
import { ACCENT_ORDER, ACCENTS, accentAt } from "@/lib/accents";

describe("scene pictures", () => {
  const scenes = [...new Set([...Object.values(APP_SCENES), ...Object.values(GUIDE_SCENES), WelcomeScene])];

  it("has a picture for every app page and every guide", () => {
    for (const slug of APP_SLUGS) expect(APP_SCENES[slug]).toBeTypeOf("function");
    for (const slug of LEARN_SLUGS) expect(GUIDE_SCENES[slug]).toBeTypeOf("function");
  });

  it("hides every picture from screen readers and keeps words out of them", () => {
    for (const Scene of scenes) {
      const svg = renderToStaticMarkup(<Scene />);
      expect(svg.startsWith("<svg")).toBe(true);
      expect(svg).toContain('aria-hidden="true"');
      // The pages are in nine languages, so a picture may hold symbols but no words.
      for (const [, text] of svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)) {
        expect(text.trim()).toMatch(/^[z%]?$/);
      }
    }
  });
});

describe("colour palette", () => {
  it("cycles through 13 colours with no colour twice in a row", () => {
    expect(ACCENT_ORDER).toHaveLength(13);
    expect(new Set(ACCENT_ORDER).size).toBe(13);
    expect(accentAt(13)).toBe(accentAt(0));
    expect(accentAt(-1)).toBe(ACCENTS[ACCENT_ORDER[12]]);
  });

  it("uses dark enough text shades for 4.5:1 contrast on the tinted cards", () => {
    for (const name of ACCENT_ORDER) {
      const shade = Number(ACCENTS[name].text.match(new RegExp(`text-${name}-(\\d+)`))?.[1]);
      expect(shade).toBeGreaterThanOrEqual(700);
      expect(ACCENTS[name].text).toContain(`dark:text-${name}-300`);
    }
  });
});

describe("photos", () => {
  it("has a file in /public/photos for every photo an app page uses", async () => {
    const { existsSync } = await import("fs");
    const { APP_PHOTOS } = await import("@/components/photos");
    for (const name of Object.values(APP_PHOTOS)) {
      expect(existsSync(`public/photos/${name}.jpg`)).toBe(true);
    }
  });
});
