/**
 * What kind of account is signed in, so each kind gets its own menu, home and settings: someone
 * cutting down or stopping ("member"), someone who supports a person ("circle": family or a
 * guardian, a friend, or a doctor or counsellor), or someone who runs an organisation such as an
 * employer, a college or a clinic ("organisation").
 *
 * The browser's choice (`lib/account-type.ts`) wins when there is one. Without one, the account
 * decides: an organisation, or a supporter page, makes it that kind, unless the account has
 * logged anything of its own, because hiding someone's own tracking from them would be the
 * worse mistake. Like the choice, this only decides what the app shows first. It is never a
 * permission: every route still checks the account itself.
 */
import { type AccountType, HOME_FOR } from "@/lib/account-type";
import { type CircleRole, circlePagePath } from "@/lib/circle";

/** What the account itself says, read once per visit. `null` while it is not known. */
export type AccountFacts = {
  /** The role on this account's supporter page, or `null` if it has none. */
  circleRole: CircleRole | null;
  /** Whether this account runs an organisation on the portal. */
  runsOrganisation: boolean;
  /** Whether this account has logged anything of its own: a drink, a goal or a reason. */
  tracksOwnDrinking: boolean;
};

export type AccountKind = {
  type: AccountType;
  /** The supporter's role, when the account has a supporter page. */
  circleRole: CircleRole | null;
  hasSupporterPage: boolean;
  runsOrganisation: boolean;
  /**
   * Whether the account has logged anything of its own (or this could not be read). A supporter
   * or organisation menu then keeps a way back to the person's own tracking, whatever the
   * browser's choice says: a choice left by someone else who used this browser must not hide it.
   */
  tracksOwnDrinking: boolean;
  /** Whether the browser's choice decided, rather than the account. */
  chosen: boolean;
};

export function resolveAccountKind(choice: AccountType | null, facts: AccountFacts | null): AccountKind {
  const circleRole = facts?.circleRole ?? null;
  const runsOrganisation = facts?.runsOrganisation ?? false;
  const base = { circleRole, hasSupporterPage: circleRole !== null, runsOrganisation, tracksOwnDrinking: facts?.tracksOwnDrinking ?? false };
  if (choice) return { ...base, type: choice, chosen: true };
  if (!facts || facts.tracksOwnDrinking) return { ...base, type: "member", chosen: false };
  if (runsOrganisation) return { ...base, type: "organisation", chosen: false };
  if (circleRole) return { ...base, type: "circle", chosen: false };
  return { ...base, type: "member", chosen: false };
}

/** Where each kind of account starts: a supporter goes straight to the page for their role. */
export function homeForKind(kind: Pick<AccountKind, "type" | "circleRole">): string {
  if (kind.type === "circle" && kind.circleRole) return circlePagePath(kind.circleRole);
  return HOME_FOR[kind.type];
}

/**
 * The pages for someone tracking their own drinking. A supporter or an organisation is sent
 * to their own page from these, with a way to use the account for their own tracking instead.
 */
export const MEMBER_ONLY_PATHS = ["/dashboard", "/records", "/assessment", "/ai", "/report"] as const;

export function isMemberOnlyPath(path: string): boolean {
  return (MEMBER_ONLY_PATHS as readonly string[]).some((base) => path === base || path.startsWith(`${base}/`));
}
