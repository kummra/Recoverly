/**
 * Two tools for thinking an urge or a decision through, both from motivational interviewing and CBT:
 * - pros and cons ("decisional balance"): four short lists, the good and the not-so-good things about drinking and
 *   about changing. Writing both sides down, honestly, tends to show a person their own reasons for change better than
 *   being told them. Kept in this browser only, like the other personal notes.
 * - play it forward: a few questions that walk an urge past the first drink to the next morning and the week after.
 *   The answers are never stored; they only stay on screen while the exercise is open.
 */
export const BALANCE_BOXES = ["drinkGood", "drinkBad", "changeGood", "changeBad"] as const;
export type BalanceBox = (typeof BALANCE_BOXES)[number];
export type Balance = Record<BalanceBox, string[]>;

export const BALANCE_ITEMS_PER_BOX = 8;
export const BALANCE_ITEM_MAX_LENGTH = 120;

export const BALANCE_TITLE_KEYS: Record<BalanceBox, string> = {
  drinkGood: "balance.drinkGood",
  drinkBad: "balance.drinkBad",
  changeGood: "balance.changeGood",
  changeBad: "balance.changeBad"
};
export const BALANCE_HINT_KEYS: Record<BalanceBox, string> = {
  drinkGood: "balance.drinkGoodHint",
  drinkBad: "balance.drinkBadHint",
  changeGood: "balance.changeGoodHint",
  changeBad: "balance.changeBadHint"
};

export const emptyBalance = (): Balance => ({ drinkGood: [], drinkBad: [], changeGood: [], changeBad: [] });

const balanceKey = (userId: string) => `recoverly:balance:${userId}`;

function cleanItem(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, BALANCE_ITEM_MAX_LENGTH);
}

/** Reads a stored balance, keeping only well-formed items, at most BALANCE_ITEMS_PER_BOX in each list. */
export function parseBalance(raw: string | null): Balance {
  const balance = emptyBalance();
  if (!raw) return balance;
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object" || Array.isArray(value)) return balance;
    for (const box of BALANCE_BOXES) {
      const list = (value as Record<string, unknown>)[box];
      if (!Array.isArray(list)) continue;
      for (const item of list) {
        const clean = cleanItem(item);
        if (clean) balance[box].push(clean);
        if (balance[box].length >= BALANCE_ITEMS_PER_BOX) break;
      }
    }
    return balance;
  } catch {
    return balance;
  }
}

/** Adds an item to the end of a list. Blank text, a duplicate or a full list changes nothing. */
export function addBalanceItem(balance: Balance, box: BalanceBox, text: string): Balance {
  const clean = cleanItem(text);
  const list = balance[box];
  if (!clean || list.length >= BALANCE_ITEMS_PER_BOX || list.some((i) => i.toLowerCase() === clean.toLowerCase())) {
    return { ...balance };
  }
  return { ...balance, [box]: [...list, clean] };
}

export function removeBalanceItem(balance: Balance, box: BalanceBox, index: number): Balance {
  return { ...balance, [box]: balance[box].filter((_, i) => i !== index) };
}

export function balanceIsEmpty(balance: Balance): boolean {
  return BALANCE_BOXES.every((box) => balance[box].length === 0);
}

export function loadBalance(userId: string): Balance {
  try {
    return parseBalance(window.localStorage.getItem(balanceKey(userId)));
  } catch {
    return emptyBalance();
  }
}

export function saveBalance(userId: string, balance: Balance): boolean {
  try {
    if (balanceIsEmpty(balance)) window.localStorage.removeItem(balanceKey(userId));
    else window.localStorage.setItem(balanceKey(userId), JSON.stringify(balance));
    return true;
  } catch {
    return false;
  }
}

export function clearBalance(userId: string): void {
  try {
    window.localStorage.removeItem(balanceKey(userId));
  } catch {
    // Nothing stored, or storage blocked: nothing to clear.
  }
}

/** The play-it-forward questions, in order. The last one turns the picture round to the night without a drink. */
export const TAPE_STEPS = [
  { title: "tape.firstTitle", question: "tape.firstQuestion" },
  { title: "tape.nightTitle", question: "tape.nightQuestion" },
  { title: "tape.morningTitle", question: "tape.morningQuestion" },
  { title: "tape.weekTitle", question: "tape.weekQuestion" },
  { title: "tape.otherTitle", question: "tape.otherQuestion" }
] as const;

export const TAPE_ANSWER_MAX_LENGTH = 300;
