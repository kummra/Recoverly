import type { Metadata } from "next";
import localFont from "next/font/local";

import { AccountKindProvider } from "@/components/account-kind-provider";
import { AppLockProvider } from "@/components/app-lock-provider";
import { AuthProvider } from "@/components/auth-provider";
import { GoogleAnalytics } from "@/components/google-analytics";
import { I18nProvider } from "@/components/i18n-provider";
import { LiveBand } from "@/components/live-band";
import { ServiceWorkerRegistrar } from "@/components/service-worker";
import { SiteFooter } from "@/components/site-footer";
import { AppStructuredData } from "@/components/structured-data";
import { ThemeProvider } from "@/components/theme-provider";
import { TopNav } from "@/components/top-nav";
import "./globals.css";

// The fonts are served from this app, not fetched from Google at build time.
// Google now hands some of these fonts out from URLs with a query string
// (fonts.gstatic.com/l/font?kit=...&skey=...), which both of Next's Google font
// loaders choke on, so every production build failed. The files are the same
// Google Fonts (SIL Open Font License), downloaded once into ./fonts.
// Each one carries its script's unicode-range, so a browser only downloads the
// fonts for the scripts a page actually shows.
const inter = localFont({
  src: "./fonts/inter-latin.woff2",
  weight: "100 900",
  display: "swap",
  variable: "--font-inter",
  declarations: [{ prop: "unicode-range", value: "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD" }]
});

// Inter has no Indic glyphs. Without these the app would fall back to whatever
// the device happens to have — inconsistent at best, tofu boxes at worst.
// next/font requires literal options (it statically analyses these calls), so
// each is spelled out rather than shared via a spread. They are not preloaded,
// because a page needs at most one of them.
const devanagari = localFont({
  src: "./fonts/noto-sans-devanagari.woff2",
  weight: "400 700",
  display: "swap",
  preload: false,
  variable: "--font-devanagari",
  declarations: [{ prop: "unicode-range", value: "U+0900-097F, U+1CD0-1CF4, U+1CF7-1CF9, U+200C-200D, U+20A8, U+20B9, U+20F0, U+25CC, U+A830-A839, U+A8E0-A8FF, U+11B00-11B0A" }]
});
const gurmukhi = localFont({
  src: "./fonts/noto-sans-gurmukhi.woff2",
  weight: "400 700",
  display: "swap",
  preload: false,
  variable: "--font-gurmukhi",
  declarations: [{ prop: "unicode-range", value: "U+0951-0952, U+0964-0965, U+0A01-0A76, U+200C-200D, U+20B9, U+25CC, U+262C, U+A830-A839" }]
});
const gujarati = localFont({
  src: "./fonts/noto-sans-gujarati.woff2",
  weight: "400 700",
  display: "swap",
  preload: false,
  variable: "--font-gujarati",
  declarations: [{ prop: "unicode-range", value: "U+0951-0952, U+0964-0965, U+0A80-0AFF, U+200C-200D, U+20B9, U+25CC, U+A830-A839" }]
});
const tamil = localFont({
  src: "./fonts/noto-sans-tamil.woff2",
  weight: "400 700",
  display: "swap",
  preload: false,
  variable: "--font-tamil",
  declarations: [{ prop: "unicode-range", value: "U+0964-0965, U+0B82-0BFA, U+200C-200D, U+20B9, U+25CC" }]
});
const telugu = localFont({
  src: "./fonts/noto-sans-telugu.woff2",
  weight: "400 700",
  display: "swap",
  preload: false,
  variable: "--font-telugu",
  declarations: [{ prop: "unicode-range", value: "U+0951-0952, U+0964-0965, U+0B83, U+0C00-0C7F, U+1CD5-1CD6, U+1CD8, U+1CDA, U+1CF2, U+200C-200D, U+25CC" }]
});
const kannada = localFont({
  src: "./fonts/noto-sans-kannada.woff2",
  weight: "400 700",
  display: "swap",
  preload: false,
  variable: "--font-kannada",
  declarations: [{ prop: "unicode-range", value: "U+0951-0952, U+0964-0965, U+0B83, U+0C80-0CF3, U+1CD0, U+1CD2-1CD3, U+1CDA, U+1CF2, U+1CF4, U+200C-200D, U+20B9, U+25CC, U+A830-A835" }]
});
const malayalam = localFont({
  src: "./fonts/noto-sans-malayalam.woff2",
  weight: "400 700",
  display: "swap",
  preload: false,
  variable: "--font-malayalam",
  declarations: [{ prop: "unicode-range", value: "U+0307, U+0323, U+0951-0952, U+0964-0965, U+0B83, U+0D00-0D7F, U+1CDA, U+1CF2, U+200C-200D, U+20B9, U+25CC, U+A830-A832" }]
});

const fontVars = [
  inter.variable,
  devanagari.variable,
  gurmukhi.variable,
  gujarati.variable,
  tamil.variable,
  telugu.variable,
  kannada.variable,
  malayalam.variable
].join(" ");

export const metadata: Metadata = {
  metadataBase: new URL("https://recoverly.co.in"),
  alternates: { canonical: "/" },
  // The brand name alone is shared with unrelated products (a shop-cart app, a
  // pain tracker), so the title says what this one is. Brand last, as the
  // template does on every other page. Kept under about 60 characters so a
  // search result does not cut it off.
  title: {
    default: "Recoverly: free quit alcohol app & sobriety tracker",
    template: "%s · Recoverly"
  },
  description:
    "Free, private sobriety app for India to quit or cut down alcohol. Track drinks, get support for cravings and addiction, read guides. 9 Indian languages.",
  keywords: [
    "alcohol recovery app",
    "quit drinking app",
    "reduce alcohol",
    "sobriety tracker",
    "alcohol helpline India",
    "AUDIT self-check",
    "Tele-MANAS",
    "de-addiction support",
    "sobriety app",
    "sobriety counter",
    "quit alcohol app",
    "how to quit alcohol",
    "stop drinking app",
    "drink tracker",
    "alcohol tracker app",
    "cut down on drinking",
    "nasha mukti app",
    "de-addiction app",
    "alcohol craving help",
    "help for families of someone who drinks",
    "sharab chhodne ka app",
    "alcohol-free days counter",
    "Recoverly"
  ],
  applicationName: "Recoverly",
  openGraph: {
    title: "Recoverly: free quit alcohol app & sobriety tracker",
    description:
      "Track your drinking privately, get through cravings, read sourced guides and find helplines. In English, Hindi, Marathi, Punjabi, Tamil, Telugu, Kannada, Malayalam and Gujarati.",
    url: "https://recoverly.co.in",
    siteName: "Recoverly",
    locale: "en_IN",
    type: "website"
  },
  twitter: {
    card: "summary_large_image",
    title: "Recoverly: free quit alcohol app & sobriety tracker",
    description:
      "Track your drinking privately, get through cravings, read sourced guides and find helplines. Free, in nine Indian languages."
  },
  robots: {
    index: true,
    follow: true
  },
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "Recoverly" },
  // The SVG is the master and crisp at any size; the .ico is for older browsers,
  // crawlers and anything that asks for /favicon.ico by default ("any" lets the
  // SVG win where both are understood); the PNG is for the app-install icon.
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon-192.png", type: "image/png", sizes: "192x192" }
    ],
    shortcut: "/favicon.ico",
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }]
  }
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fontVars} suppressHydrationWarning>
      <body>
        <AppStructuredData />
        <GoogleAnalytics />
        <ThemeProvider>
        <I18nProvider>
        <ServiceWorkerRegistrar />
        <AuthProvider>
          {/* The privacy lock: shows a PIN screen in place of the app when it is
              closed, and nothing at all for anyone who has not turned it on. */}
          <AppLockProvider>
            <AccountKindProvider>
              <div className="mx-auto flex min-h-screen max-w-6xl flex-col px-4 py-6 sm:px-6">
                <TopNav />
                <LiveBand />
                <main className="flex-1">{children}</main>
                <SiteFooter />
              </div>
            </AccountKindProvider>
          </AppLockProvider>
        </AuthProvider>
        </I18nProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
