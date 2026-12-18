/**
 * Which kind of account this browser was last chosen for: someone cutting down or stopping
 * ("member", the default), someone who supports a person ("circle"), or someone who runs an
 * organisation ("organisation").
 *
 * It only decides where the app opens after sign-in and which menu and pages it shows. It is a
 * convenience, never a permission: every page and route checks the account itself. Kept in
 * this browser only (a `recoverly:` key, so the shared-phone page clears it). Nothing is kept
 * for the default, so a phone used only by someone in recovery holds no trace of this. With no
 * choice kept, the account itself decides (`lib/account-kind.ts`): an account with a supporter
 * page or an organisation, and nothing logged of its own, opens as that. The one time "member"
 * is kept is when someone with such an account presses "Use this account to track my own
 * drinking" (`chooseOwnTracking`), so that their choice wins over what the account looks like.
 * It is not cleared on sign-out, but the sign-in screen does not start from it: it starts on
 * "me" (a link can say `?as=family`), and signing in as "me" clears the choice, so on a shared
 * phone the next person is never sent to someone else's pages. A supporter who comes back
 * still lands on their own page, because with no choice the account decides. And an account
 * that has logged anything of its own always has a way back to its tracking in the menu.
 */
export const ACCOUNT_TYPES = ["member", "circle", "organisation"] as const;
export type AccountType = (typeof ACCOUNT_TYPES)[number];

const KEY = "recoverly:account-type";

export function isAccountType(value: unknown): value is AccountType {
  return typeof value === "string" && (ACCOUNT_TYPES as readonly string[]).includes(value);
}

/** The kind this browser was chosen for, or `null` when nobody chose (the account then decides). */
export function loadAccountChoice(): AccountType | null {
  try {
    const saved = window.localStorage.getItem(KEY);
    return isAccountType(saved) ? saved : null;
  } catch {
    return null;
  }
}

export function saveAccountType(type: AccountType): void {
  try {
    if (type === "member") window.localStorage.removeItem(KEY);
    else window.localStorage.setItem(KEY, type);
    window.dispatchEvent(new Event("recoverly:account-type"));
  } catch {
    /* storage unavailable: the app opens on the default page, which is survivable */
  }
}

export function clearAccountType(): void {
  saveAccountType("member");
}

/** "Use this account to track my own drinking": keeps "member" as a choice, so it wins over a supporter page or an organisation. */
export function chooseOwnTracking(): void {
  try {
    window.localStorage.setItem(KEY, "member");
    window.dispatchEvent(new Event("recoverly:account-type"));
  } catch {
    /* storage unavailable: the account decides, which is survivable */
  }
}

/** Where to go after signing in, for each kind of account. */
export const HOME_FOR: Record<AccountType, string> = {
  member: "/dashboard",
  circle: "/circle",
  organisation: "/portal"
};

/** Tells the app that the account changed (a new supporter page or role, a new organisation), so its menu is worked out again. */
export function notifyAccountChanged(): void {
  try {
    window.dispatchEvent(new Event("recoverly:account-type"));
  } catch {
    /* not in a browser */
  }
}
