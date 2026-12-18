import { describe, expect, it } from "vitest";

import { drinkName, firstLetter } from "@/lib/drink-names";
import { createTranslator } from "@/lib/i18n/dictionaries";

describe("drinkName", () => {
  const en = createTranslator("en");
  const hi = createTranslator("hi");

  it("names the kind of drink in the reader's language", () => {
    expect(drinkName("beer", undefined, en)).toBe("beer");
    expect(drinkName("beer", undefined, hi)).not.toBe("beer");
    expect(drinkName("wine", "", hi).length).toBeGreaterThan(0);
  });

  it("uses the name the person typed for another drink, as they typed it", () => {
    expect(drinkName("other", "toddy", hi)).toBe("toddy");
    expect(drinkName("other", "  ताड़ी ", en)).toBe("ताड़ी");
  });

  it("falls back to the stored word for a kind it does not know, never to nothing", () => {
    expect(drinkName("mead", undefined, en)).toBe("mead");
  });
});

describe("firstLetter", () => {
  it("takes a whole letter, in capitals where the script has them", () => {
    expect(firstLetter("beer")).toBe("B");
    expect(firstLetter("")).toBe("");
  });

  it("does not cut a letter of an Indian script in half", () => {
    // "बि" is a consonant plus a vowel sign: two code points, one letter.
    expect(firstLetter("बियर")).toBe("बि");
    expect(firstLetter("வோட்கா")).toBe("வோ");
  });
});
