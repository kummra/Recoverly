"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

import { GA_MEASUREMENT_ID, pageForAnalytics, sendPageView, setAnalyticsEnabled, type AnalyticsWindow } from "@/lib/google-analytics";

/**
 * Loads Google Analytics and reports each page by its path alone (`lib/google-analytics.ts`).
 * On a page where it must not run, gtag.js is not loaded, and if it was loaded on an earlier page
 * its opt-out flag is set while rendering, before the address bar changes, so nothing is sent.
 */
export function GoogleAnalytics() {
  const pathname = usePathname() ?? "/";
  const allowed = pageForAnalytics(pathname) !== null;
  // While rendering, so the flag is set before the router changes the address bar.
  if (typeof window !== "undefined") setAnalyticsEnabled(window as unknown as AnalyticsWindow, allowed);

  useEffect(() => {
    if (!allowed) return;
    sendPageView(window as unknown as AnalyticsWindow, pathname, window.location.origin, document.title);
  }, [pathname, allowed]);

  if (!allowed) return null;
  return <Script id="ga4" src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`} strategy="afterInteractive" />;
}
