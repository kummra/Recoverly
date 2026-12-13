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
