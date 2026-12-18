import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { AlcoholWeekCard, DrinkFreeDaysCard, SayingNoCard } from "@/components/drink-tools";
import type { DrinkRecord } from "@/lib/firestore";

const today = new Date();
const record = (quantity: number, type: string) => ({ id: `${type}-${quantity}`, quantity, type, createdAt: today }) as DrinkRecord;

describe("the drinker's own tools", () => {
  it("shows this week's alcohol in standard drinks and leaves out drinks of unknown strength", () => {
    const html = renderToStaticMarkup(<AlcoholWeekCard records={[record(60, "whiskey"), record(100, "other")]} />);
    for (const text of ["Alcohol this week", "standard drinks", "about 2", "100 ml logged as other drinks is not counted", "No amount of alcohol is completely safe"]) {
      expect(html).toContain(text);
    }
  });

  it("asks which days to keep drink-free before any are chosen", () => {
    const html = renderToStaticMarkup(<DrinkFreeDaysCard userId="u1" records={[]} />);
    for (const text of ["My drink-free days", "Mon", "Sun", "Kept on this device only"]) {
      expect(html).toContain(text);
    }
  });

  it("offers ready lines for saying no, starting with friends", () => {
    const html = renderToStaticMarkup(<SayingNoCard userId="u1" />);
    for (const text of ["When someone offers you a drink", "With friends", "Wedding or party", "Get me a cola", "Keep this as my line", "you never owe anyone a reason"]) {
      expect(html).toContain(text);
    }
  });
});

import { MorningCheckIn, SwapsCard } from "@/components/morning-check-in";

describe("the morning check-in and drink ideas", () => {
  it("asks about sleep, feeling and after-effects", () => {
    const html = renderToStaticMarkup(<MorningCheckIn userId="u1" records={[]} />);
    for (const text of ["Morning check-in", "Kept on this device only, for 30 days."]) expect(html).toContain(text);
  });

  it("offers alcohol-free drink ideas behind a button", () => {
    const html = renderToStaticMarkup(<SwapsCard />);
    expect(html).toContain("Something else to drink");
    expect(html).toContain("Show ideas");
  });
});

import { HaltCheck, PocketCardLink } from "@/components/halt-check";

describe("the HALT check and the pocket card link", () => {
  it("offers the four HALT states before any is picked, with no tips shown yet", () => {
    const html = renderToStaticMarkup(<HaltCheck />);
    for (const text of ["Before a drink: HALT", "Hungry", "Angry", "Lonely", "Tired", "It often fades within 20 minutes."]) expect(html).toContain(text);
    expect(html).not.toContain("Eat something first");
  });

  it("links to the printable pocket card", () => {
    const html = renderToStaticMarkup(<PocketCardLink />);
    for (const text of ["My pocket card", "Make my pocket card", 'href="/pocket-card"']) expect(html).toContain(text);
  });
});

import { HardMomentNote, WinsCard } from "@/components/wins";

describe("small wins and the note for a hard moment", () => {
  it("invites a first win when none are written", () => {
    const html = renderToStaticMarkup(<WinsCard userId="u1" />);
    for (const text of ["Small wins", "No wins written yet. The first one can be today.", "Supporters never see these."]) expect(html).toContain(text);
  });

  it("offers to write a note when there is none yet", () => {
    const html = renderToStaticMarkup(<HardMomentNote userId="u1" />);
    for (const text of ["A note for a hard moment", "Save my note", "Kept on this device only."]) expect(html).toContain(text);
  });
});

import { ChallengeCard, GroundingCard } from "@/components/challenge";

describe("the alcohol-free challenge and grounding exercise", () => {
  it("offers 7, 14 and 30 days before a challenge is started", () => {
    const html = renderToStaticMarkup(<ChallengeCard userId="u1" records={[]} />);
    for (const text of ["Alcohol-free challenge", "How many days, starting today?", "7 days", "14 days", "30 days", "Kept on this device only."]) {
      expect(html).toContain(text);
    }
  });

  it("starts the grounding exercise with one button", () => {
    const html = renderToStaticMarkup(<GroundingCard />);
    for (const text of ["5-4-3-2-1 grounding", "about two minutes", "Start"]) expect(html).toContain(text);
  });
});

import { BalanceCard, PlayItForwardCard } from "@/components/balance";

describe("pros and cons and play it forward", () => {
  it("shows the four pros and cons lists, kept on this device", () => {
    const html = renderToStaticMarkup(<BalanceCard userId="u1" />);
    for (const text of [
      "Pros and cons",
      "Good things about drinking",
      "Not-so-good things about drinking",
      "Good things about changing",
      "Hard things about changing",
      "Kept on this device only and not shared with anyone."
    ]) {
      expect(html).toContain(text);
    }
  });

  it("starts play it forward with a button and says nothing is saved", () => {
    const html = renderToStaticMarkup(<PlayItForwardCard />);
    for (const text of ["Play it forward", "Start", "Nothing you type here is saved."]) expect(html).toContain(text);
    expect(html).not.toContain("The first drink");
  });
});
