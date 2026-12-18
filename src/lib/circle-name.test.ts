import { describe, expect, it } from "vitest";

import { circleHeadingName, circleName } from "@/lib/circle-name";
import { DICTIONARIES, createTranslator, translate } from "@/lib/i18n/dictionaries";
import { en } from "@/lib/i18n/en";
import { LOCALES } from "@/lib/i18n/types";

const t = createTranslator("en");

describe("what a supporter's page calls a person", () => {
  it("uses the name the person gave, trimmed", () => {
    expect(circleName("  Asha ", t)).toBe("Asha");
    expect(circleHeadingName("asha", t)).toBe("Asha");
  });

  it("falls back to a noun, never to a pronoun that cannot stand where a name does", () => {
    for (const label of [undefined, null, "", "   "]) {
      expect(circleName(label, t)).toBe("this person");
      expect(circleHeadingName(label, t)).toBe("This person");
    }
  });

  it("reads correctly in every supporter-side sentence that takes the name, with a name or without", () => {
    // The sentences a supporter sees about a person (the person's own screens name the supporter instead).
    const keys = [
      "circle.change.less", "circle.change.same", "circle.change.more", "circle.reminderEvent", "circle.apptEvent", "circle.alertTitle",
      "circle.aiUseLine", "circle.chatsNote", "circle.milestone", "circle.milestoneYear", "circle.notesLabel", "circle.askLine", "circle.harderTimes"
    ];
    for (const key of keys) {
      expect(en[key], key).toContain("{name}");
      const sentence = translate(en, key, { name: circleName(undefined, t), days: 7, conversations: 1, messages: 2, time: "today", times: "Fri" });
      // "They's band sent an alert", "Check in with They": the old fallback was the pronoun "They".
      expect(sentence, key).not.toMatch(/\bThey\b|\bthey['’]s\b/);
      // A sentence that opens with the fallback opens with a capital.
      if (en[key].startsWith("{name}")) expect(sentence, key).toMatch(/^This person/);
    }
    expect(translate(en, "circle.alertTitle", { name: "this person" })).toBe("This person's band sent an alert");
    expect(translate(en, "circle.reminderEvent", { name: "this person" })).toBe("Check in with this person");
    expect(translate(en, "circle.milestone", { name: "this person", days: 7 })).toBe("This person has reached 7 alcohol-free days in a row.");
    expect(translate(en, "circle.notesLabel", { name: "this person" })).toBe("Your notes about this person");
  });

  it("gives every language a fallback that is not empty and not the English one", () => {
    for (const locale of LOCALES) {
      const word = DICTIONARIES[locale]["circle.anon"];
      expect(word.trim().length, locale).toBeGreaterThan(0);
      if (locale !== "en") expect(word, locale).not.toBe(en["circle.anon"]);
    }
  });
});

describe("translate", () => {
  it("capitalises only a name that opens the sentence", () => {
    expect(translate({ a: "{name} logged less" }, "a", { name: "ravi" })).toBe("Ravi logged less");
    expect(translate({ a: "Check in with {name}" }, "a", { name: "ravi" })).toBe("Check in with ravi");
    expect(translate({ a: "{unit} per day" }, "a", { unit: "ml" })).toBe("ml per day");
    expect(translate({ a: "{name} said hi" }, "a", { name: "Asha" })).toBe("Asha said hi");
  });
});
