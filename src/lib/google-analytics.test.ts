import { describe, expect, it } from "vitest";

import { DISABLE_FLAG, GA_MEASUREMENT_ID, initAnalytics, pageForAnalytics, sendPageView, setAnalyticsEnabled, titleIsSafe, type AnalyticsWindow } from "./google-analytics";

const calls = (win: AnalyticsWindow) => (win.dataLayer as IArguments[]).map((args) => Array.from(args));

describe("which page Google Analytics is told about", () => {
  it("reports an ordinary page by its path, without a query, a fragment or a trailing slash", () => {
    expect(pageForAnalytics("/learn/withdrawal?x=1#y")).toBe("/learn/withdrawal");
    expect(pageForAnalytics("/dashboard/")).toBe("/dashboard");
    expect(pageForAnalytics("/")).toBe("/");
  });

  it("never reports the secret part of a summary, workspace, report, group or programme-code link", () => {
    expect(pageForAnalytics("/share/abc123")).toBe("/share");
    expect(pageForAnalytics("/join/MYCODE")).toBe("/join");
    expect(pageForAnalytics("/partners/workspace/tok")).toBe("/partners/workspace");
    expect(pageForAnalytics("/partners/report/tok")).toBe("/partners/report");
    expect(pageForAnalytics("/partners/group/tok")).toBe("/partners/group");
    expect(titleIsSafe("/partners/report/tok")).toBe(false);
    expect(titleIsSafe("/partners")).toBe(true);
    expect(pageForAnalytics("/sharepoint")).toBe("/sharepoint");
  });

  it("does not run at all on the help card that other sites embed", () => {
    expect(pageForAnalytics("/embed/help")).toBeNull();
    expect(pageForAnalytics("/embed")).toBeNull();
    expect(titleIsSafe("/embed/help")).toBe(false);
  });
});

describe("sending a page view", () => {
  it("configures the tag once with automatic page views and every advertising feature off", () => {
    const win: AnalyticsWindow = {};
    const first = initAnalytics(win);
    expect(initAnalytics(win)).toBe(first);
    const config = calls(win).find((c) => c[0] === "config");
    expect(config).toEqual(["config", GA_MEASUREMENT_ID, { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false }]);
    expect(calls(win).filter((c) => c[0] === "config")).toHaveLength(1);
  });

  it("sends the cleaned page, and a plain title for a secret link", () => {
    const win: AnalyticsWindow = {};
    expect(sendPageView(win, "/share/abc", "https://recoverly.co.in", "Summary from Asha")).toBe(true);
    const event = calls(win).find((c) => c[0] === "event");
    expect(event).toEqual(["event", "page_view", { page_location: "https://recoverly.co.in/share", page_path: "/share", page_title: "Recoverly" }]);
    expect(JSON.stringify(calls(win))).not.toContain("abc");
    expect(JSON.stringify(calls(win))).not.toContain("Asha");
  });

  it("sends nothing on the embedded help card", () => {
    const win: AnalyticsWindow = {};
    expect(sendPageView(win, "/embed/help", "https://recoverly.co.in", "Help")).toBe(false);
    expect(win.dataLayer).toBeUndefined();
    expect(DISABLE_FLAG).toBe(`ga-disable-${GA_MEASUREMENT_ID}`);
    setAnalyticsEnabled(win, false);
    expect(win[DISABLE_FLAG]).toBe(true);
    setAnalyticsEnabled(win, true);
    expect(win[DISABLE_FLAG]).toBe(false);
  });
});
