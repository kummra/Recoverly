/**
 * Which kind of account this browser was last used for: someone cutting down or stopping
 * ("member", the default), someone who supports a person ("circle"), or someone who runs an
 * organisation ("organisation").
 *
 * It only decides where the app opens after sign-in and which menu it shows. It is a
 * convenience, never a permission: every page and route checks the account itself. Kept in
 * this browser only (a `recoverly:` key, so the shared-phone page clears it). Nothing is kept
 * for the default, so a phone used only by someone in recovery holds no trace of this. It is
 * not cleared on sign-out, so a supporter who comes back lands on their own page; the sign-in
 * screen always shows the choice, and anyone can change it there.
 */
export const ACCOUNT_TYPES = ["member", "circle", "organisation"] as const;
export type AccountType = (typeof ACCOUNT_TYPES)[number];

const KEY = "recoverly:account-type";

export function isAccountType(value: unknown): value is AccountType {
  return typeof value === "string" && (ACCOUNT_TYPES as readonly string[]).includes(value);
}

export function loadAccountType(): AccountType {
  try {
    const saved = window.localStorage.getItem(KEY);
    return isAccountType(saved) ? saved : "member";
  } catch {
    return "member";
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

/** Where to go after signing in, for each kind of account. */
export const HOME_FOR: Record<AccountType, string> = {
  member: "/dashboard",
  circle: "/circle",
  organisation: "/portal"
};
