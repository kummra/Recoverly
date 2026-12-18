import { describe, expect, it } from "vitest";

import { type AccountFacts, homeForKind, isMemberOnlyPath, resolveAccountKind } from "@/lib/account-kind";

const none: AccountFacts = { circleRole: null, runsOrganisation: false, tracksOwnDrinking: false };

describe("resolveAccountKind", () => {
  it("is someone's own account until the account is known, with no choice", () => {
    expect(resolveAccountKind(null, null).type).toBe("member");
  });

  it("follows the browser's choice whatever the account looks like", () => {
    expect(resolveAccountKind("circle", null).type).toBe("circle");
    expect(resolveAccountKind("organisation", { ...none, tracksOwnDrinking: true }).type).toBe("organisation");
    // "Use this account to track my own drinking" wins over a supporter page.
    const own = resolveAccountKind("member", { ...none, circleRole: "family" });
    expect(own.type).toBe("member");
    expect(own.hasSupporterPage).toBe(true);
    expect(own.chosen).toBe(true);
  });

  it("with no choice, a supporter page or an organisation decides", () => {
    expect(resolveAccountKind(null, { ...none, circleRole: "doctor" })).toMatchObject({ type: "circle", circleRole: "doctor", chosen: false });
    expect(resolveAccountKind(null, { ...none, runsOrganisation: true }).type).toBe("organisation");
    expect(resolveAccountKind(null, none).type).toBe("member");
  });

  it("never hides someone's own tracking from them", () => {
    expect(resolveAccountKind(null, { circleRole: "family", runsOrganisation: true, tracksOwnDrinking: true }).type).toBe("member");
  });

  it("says whether the account has its own tracking, even when a leftover choice opens the supporter pages", () => {
    // Someone else on a shared phone chose "family"; this person has a goal and drinks logged.
    const stale = resolveAccountKind("circle", { ...none, tracksOwnDrinking: true });
    expect(stale.type).toBe("circle");
    expect(stale.tracksOwnDrinking).toBe(true);
    expect(resolveAccountKind("organisation", { ...none, tracksOwnDrinking: true }).tracksOwnDrinking).toBe(true);
    // A supporter with nothing of their own, or an account that has not been read yet, is not offered it.
    expect(resolveAccountKind("circle", { ...none, circleRole: "family" }).tracksOwnDrinking).toBe(false);
    expect(resolveAccountKind("circle", null).tracksOwnDrinking).toBe(false);
  });
});

describe("homeForKind", () => {
  it("sends each kind to its own page", () => {
    expect(homeForKind({ type: "member", circleRole: null })).toBe("/dashboard");
    expect(homeForKind({ type: "organisation", circleRole: null })).toBe("/portal");
    expect(homeForKind({ type: "circle", circleRole: null })).toBe("/circle");
    expect(homeForKind({ type: "circle", circleRole: "family" })).toBe("/circle/family");
    expect(homeForKind({ type: "circle", circleRole: "supporter" })).toBe("/circle/friend");
    expect(homeForKind({ type: "circle", circleRole: "doctor" })).toBe("/circle/doctor");
  });
});

describe("isMemberOnlyPath", () => {
  it("covers the tracking pages and nothing else", () => {
    for (const path of ["/dashboard", "/records", "/assessment", "/ai", "/report", "/ai/chat"]) expect(isMemberOnlyPath(path)).toBe(true);
    for (const path of ["/", "/settings", "/circle/family", "/portal", "/learn", "/support", "/aid", "/reports"]) expect(isMemberOnlyPath(path)).toBe(false);
  });
});
