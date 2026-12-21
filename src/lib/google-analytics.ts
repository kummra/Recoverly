/**
 * Google Analytics (GA4), set up so that it counts which pages are visited and nothing more.
 *
 * - Page views are sent by hand, with the page's path only: never a query or a fragment, because a
 *   shared summary keeps its decryption key in the fragment and some links carry tokens.
 * - Pages whose address is itself a secret (a summary link, a team workspace, a report or group
 *   link, a programme code) are counted under their section's name only.
 * - The embeddable help card (`/embed`) promises other sites that it runs no script and sets no
 *   cookie, so Analytics never runs there.
 * - Google signals and ad personalisation are off, so nothing is used for advertising
 *   (the trust page says "no tracking for advertisers").
 * The privacy policy (`privacy.s5Body`) and the trust page describe this; change them with it.
 */

export const GA_MEASUREMENT_ID = "G-5BSKCY6W9N";

/** Pages where Analytics must not run at all. */
const NEVER = ["/embed"];

/** Sections whose sub-addresses are secrets: counted as the section alone. */
const COLLAPSED = ["/share", "/join", "/partners/group", "/partners/report", "/partners/workspace"];

const under = (path: string, prefix: string) => path === prefix || path.startsWith(`${prefix}/`);

/** The path to report for a page, or `null` where Analytics must not run. */
export function pageForAnalytics(pathname: string): string | null {
  const path = (pathname.split(/[?#]/)[0] || "/").replace(/\/+$/, "") || "/";
  if (NEVER.some((prefix) => under(path, prefix))) return null;
  const section = COLLAPSED.find((prefix) => under(path, prefix));
  return section ?? path;
}

/** True when the page's own title may be sent (not for a collapsed section, whose title could name an organisation). */
export function titleIsSafe(pathname: string): boolean {
  const page = pageForAnalytics(pathname);
  return page !== null && !COLLAPSED.includes(page);
}

type Gtag = (...args: unknown[]) => void;
export interface AnalyticsWindow {
  dataLayer?: unknown[];
  gtag?: Gtag;
  [key: string]: unknown;
}

/** The flag gtag.js reads before every hit: while it is true, nothing is sent. */
export const DISABLE_FLAG = `ga-disable-${GA_MEASUREMENT_ID}`;

/** Turns sending on or off for every later hit (idempotent, so safe to call while rendering). */
export function setAnalyticsEnabled(win: AnalyticsWindow, enabled: boolean): void {
  win[DISABLE_FLAG] = !enabled;
}

/** Sets up `gtag` once, with automatic page views and every advertising feature off. */
export function initAnalytics(win: AnalyticsWindow): Gtag {
  if (win.gtag) return win.gtag;
  win.dataLayer = win.dataLayer || [];
  const gtag: Gtag = function gtag() {
    // gtag.js reads the `arguments` object itself, as Google's snippet does.
    // eslint-disable-next-line prefer-rest-params
    (win.dataLayer as unknown[]).push(arguments);
  };
  win.gtag = gtag;
  gtag("js", new Date());
  gtag("config", GA_MEASUREMENT_ID, {
    send_page_view: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false
  });
  return gtag;
}

/** Sends one page view for `pathname`, or nothing where Analytics must not run. */
export function sendPageView(win: AnalyticsWindow, pathname: string, origin: string, title: string): boolean {
  const page = pageForAnalytics(pathname);
  if (page === null) return false;
  const gtag = initAnalytics(win);
  const params = {
    page_location: `${origin}${page}`,
    page_path: page,
    page_title: titleIsSafe(pathname) ? title : "Recoverly"
  };
  // Later events (from Google's own measurement) use these too, not the address bar.
  gtag("set", params);
  gtag("event", "page_view", params);
  return true;
}
