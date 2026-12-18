import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));
vi.mock("@/hooks/use-auth", () => ({ useAuth: () => ({ user: null, signOutUser: () => undefined }) }));
vi.mock("@/components/app-lock-context", () => ({ useAppLock: () => ({ enabled: false, lockNow: () => undefined }) }));
vi.mock("@/components/account-kind-provider", () => ({ useAccountKind: () => ({}) }));
vi.mock("@/components/theme-toggle", () => ({ ThemeToggle: () => null }));
vi.mock("@/components/i18n-provider", () => ({ useT: () => (key: string) => key }));

import { itemsFor } from "@/components/top-nav";
import { type AccountFacts, resolveAccountKind } from "@/lib/account-kind";

const none: AccountFacts = { circleRole: null, runsOrganisation: false, tracksOwnDrinking: false };
const hrefs = (items: ReturnType<typeof itemsFor>) => items.map((item) => item.href);

describe("the menu for each kind of account", () => {
  it("keeps a way back to their own tracking for a supporter who has logged something of their own", () => {
    // A person with a goal and drinks signed in while the browser still held someone else's "family" choice.
    const kind = resolveAccountKind("circle", { ...none, tracksOwnDrinking: true });
    const items = itemsFor(kind);
    const mine = items.find((item) => item.href === "/dashboard");
    expect(mine).toMatchObject({ labelKey: "nav.myDashboard", own: true });
    expect(hrefs(items)).toContain("/settings");
    expect(hrefs(items)).toContain("/support");
  });

  it("does the same for an account that runs an organisation and also tracks its own drinking", () => {
    const kind = resolveAccountKind("organisation", { ...none, runsOrganisation: true, tracksOwnDrinking: true });
    expect(itemsFor(kind).find((item) => item.href === "/dashboard")?.own).toBe(true);
  });

  it("does not offer the tracking pages to a supporter or an organisation with nothing of their own", () => {
    expect(hrefs(itemsFor(resolveAccountKind("circle", { ...none, circleRole: "doctor" })))).not.toContain("/dashboard");
    expect(hrefs(itemsFor(resolveAccountKind("organisation", { ...none, runsOrganisation: true })))).not.toContain("/dashboard");
  });

  it("shows someone tracking their own drinking the usual menu, with no extra link", () => {
    const items = itemsFor(resolveAccountKind(null, { ...none, tracksOwnDrinking: true }));
    expect(hrefs(items)).toEqual(["/", "/dashboard", "/records", "/assessment", "/ai", "/settings"]);
    expect(items.some((item) => item.own)).toBe(false);
  });
});
