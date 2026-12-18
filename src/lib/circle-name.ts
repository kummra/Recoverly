import type { Translator } from "@/lib/i18n/dictionaries";

/**
 * What a supporter's page calls a person: the name they chose to give, or, when they gave none, a
 * plain noun ("this person"). It is a noun and never a pronoun, because it stands where a name
 * would in every sentence ("{name}'s band sent an alert"), and "They's band" is not one. A line
 * that begins with it gets its capital from `translate`.
 */
export function circleName(label: string | null | undefined, t: Translator): string {
  const given = label?.trim();
  return given ? given : t("circle.anon");
}

/** The same, for a heading or a line of its own, where it starts with a capital ("This person"). */
export function circleHeadingName(label: string | null | undefined, t: Translator): string {
  const name = circleName(label, t);
  return name.charAt(0).toLocaleUpperCase() + name.slice(1);
}
