import { describe, expect, it } from "vitest";

import {
  BALANCE_ITEMS_PER_BOX,
  BALANCE_ITEM_MAX_LENGTH,
  TAPE_STEPS,
  addBalanceItem,
  balanceIsEmpty,
  emptyBalance,
  parseBalance,
  removeBalanceItem
} from "@/lib/balance";

describe("pros and cons", () => {
  it("reads back only well-formed lists and ignores anything else", () => {
    expect(parseBalance(null)).toEqual(emptyBalance());
    expect(parseBalance("nope")).toEqual(emptyBalance());
    expect(parseBalance("[1,2]")).toEqual(emptyBalance());
    const raw = JSON.stringify({ drinkGood: ["  relaxing  ", 4, ""], changeGood: "sleep", extra: ["x"] });
    expect(parseBalance(raw)).toEqual({ drinkGood: ["relaxing"], drinkBad: [], changeGood: [], changeBad: [] });
  });

  it("adds trimmed lines, skips blanks and repeats, and stops when a list is full", () => {
    let b = addBalanceItem(emptyBalance(), "changeGood", "  Better   sleep ");
    expect(b.changeGood).toEqual(["Better sleep"]);
    b = addBalanceItem(b, "changeGood", "better sleep");
    b = addBalanceItem(b, "changeGood", "   ");
    expect(b.changeGood).toHaveLength(1);
    for (let i = 0; i < BALANCE_ITEMS_PER_BOX + 3; i++) b = addBalanceItem(b, "drinkBad", `cost ${i}`);
    expect(b.drinkBad).toHaveLength(BALANCE_ITEMS_PER_BOX);
    expect(addBalanceItem(emptyBalance(), "drinkGood", "a".repeat(500)).drinkGood[0]).toHaveLength(BALANCE_ITEM_MAX_LENGTH);
  });

  it("removes a line and knows when everything is empty", () => {
    const b = addBalanceItem(emptyBalance(), "changeBad", "Friends may ask why");
    expect(balanceIsEmpty(b)).toBe(false);
    expect(balanceIsEmpty(removeBalanceItem(b, "changeBad", 0))).toBe(true);
  });

  it("walks an urge forward in five steps, ending with the night without a drink", () => {
    expect(TAPE_STEPS).toHaveLength(5);
    expect(TAPE_STEPS[TAPE_STEPS.length - 1].title).toBe("tape.otherTitle");
  });
});
