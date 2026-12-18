/**
 * Dates in the reader's language, with the same ordinary digits as every other
 * number in the app (Marathi would otherwise switch to Devanagari digits).
 * Uses the browser's own calendar names, so nothing extra is downloaded.
 */
import type { Locale } from "@/lib/i18n/types";

const tag = (locale: Locale) => `${locale}-IN-u-nu-latn`;

const formatter = (options: Intl.DateTimeFormatOptions) => (date: Date, locale: Locale) => new Intl.DateTimeFormat(tag(locale), options).format(date);

/** "5 Dec 2026" */
export const formatDate = formatter({ day: "numeric", month: "short", year: "numeric" });
/** "5 Dec" */
export const formatDayMonth = formatter({ day: "numeric", month: "short" });
/** "5 Dec, 9:40 pm" */
export const formatDayTime = formatter({ day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
/** "5 Dec 2026, 9:40 pm" */
export const formatDateTime = formatter({ day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
/** "Dec" */
export const formatMonthShort = formatter({ month: "short" });
/** "December" */
export const formatMonthLong = formatter({ month: "long" });

const UNITS: Array<[Intl.RelativeTimeFormatUnit, number]> = [
  ["year", 365 * 24 * 60 * 60],
  ["month", 30 * 24 * 60 * 60],
  ["day", 24 * 60 * 60],
  ["hour", 60 * 60],
  ["minute", 60]
];

/** "3 days ago" / "now", for lists such as past conversations. */
export function formatTimeAgo(date: Date, locale: Locale, now: Date = new Date()): string {
  const seconds = Math.max(0, Math.round((now.getTime() - date.getTime()) / 1000));
  const relative = new Intl.RelativeTimeFormat(tag(locale), { numeric: "auto" });
  for (const [unit, size] of UNITS) if (seconds >= size) return relative.format(-Math.floor(seconds / size), unit);
  return relative.format(0, "second");
}
