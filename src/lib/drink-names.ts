import type { Translator } from "@/lib/i18n/dictionaries";

/** The translation key for each kind of drink the app logs. The stored value stays the English word, which the export and the sharing code rely on. */
export const DRINK_TYPE_KEYS: Record<string, string> = {
  beer: "log.typeBeer",
  wine: "log.typeWine",
  whiskey: "log.typeWhiskey",
  vodka: "log.typeVodka",
  other: "log.typeOther"
};

/** What to call a drink on screen, in the reader's language: the name they typed for "other", otherwise the kind of drink. */
export function drinkName(type: string, otherType: string | undefined, t: Translator): string {
  const typed = otherType?.trim();
  if (typed) return typed;
  const key = DRINK_TYPE_KEYS[type];
  return key ? t(key) : type;
}

/** The first letter (a whole letter, never half of a character in Devanagari, Tamil and the other scripts) for a small badge. */
export function firstLetter(text: string): string {
  const Segmenter = (Intl as typeof Intl & { Segmenter?: new (locale?: string, options?: { granularity: "grapheme" }) => { segment(input: string): Iterable<{ segment: string }> } }).Segmenter;
  if (Segmenter) {
    for (const part of new Segmenter(undefined, { granularity: "grapheme" }).segment(text)) return part.segment.toLocaleUpperCase();
    return "";
  }
  return Array.from(text)[0]?.toLocaleUpperCase() ?? "";
}
