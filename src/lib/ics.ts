/**
 * A single calendar event as an .ics file, built on the device from what the person typed.
 * Nothing is sent anywhere: the browser saves the file and the person opens it in their own
 * calendar. Text is escaped and long lines are folded as RFC 5545 asks, and lines end in CRLF.
 */
const pad = (n: number) => String(n).padStart(2, "0");

/** `20261114T093000Z` */
export function icsUtc(date: Date): string {
  return `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`;
}

export function icsEscape(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

/** Fold to 75 characters a line, continuing with a leading space. */
function fold(line: string): string {
  const parts: string[] = [];
  let rest = line;
  while (rest.length > 75) {
    parts.push(rest.slice(0, 75));
    rest = ` ${rest.slice(75)}`;
  }
  parts.push(rest);
  return parts.join("\r\n");
}

export function buildAppointmentIcs(options: { start: Date; title: string; description?: string; minutes?: number; now?: Date; uid?: string; alarmMinutes?: number }): string {
  const { start, title, description, minutes = 30, now = new Date(), alarmMinutes = 60 } = options;
  const end = new Date(start.getTime() + minutes * 60_000);
  const uid = options.uid ?? `${icsUtc(now)}-${Math.abs(start.getTime()) % 1_000_000}@recoverly.co.in`;
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Recoverly//Appointment//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${icsUtc(now)}`,
    `DTSTART:${icsUtc(start)}`,
    `DTEND:${icsUtc(end)}`,
    `SUMMARY:${icsEscape(title)}`,
    ...(description ? [`DESCRIPTION:${icsEscape(description)}`] : []),
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${icsEscape(title)}`,
    `TRIGGER:-PT${alarmMinutes}M`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR"
  ];
  return `${lines.map(fold).join("\r\n")}\r\n`;
}

/** A local clock time as an iCalendar "floating" stamp (no zone): `20261219T210000`. It stays 21:00 wherever the phone is. */
function icsLocal(date: Date): string {
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}T${pad(date.getHours())}${pad(date.getMinutes())}00`;
}

/**
 * A daily reminder as a repeating event with an alarm at the start, at a local time ("HH:MM"). It is the
 * dependable way to be reminded when the browser is closed: the person's own calendar app does the reminding,
 * which no web page can promise. Made on the device from the time the person chose; nothing is sent. The
 * title is the neutral "Your daily check-in", and the event does not block the calendar. `null` for a bad time.
 */
export function buildDailyReminderIcs(options: { time: string; title: string; now?: Date; uid?: string }): string | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(options.time);
  if (!match) return null;
  const now = options.now ?? new Date();
  const first = new Date(now);
  first.setHours(Number(match[1]), Number(match[2]), 0, 0);
  if (first.getTime() <= now.getTime()) first.setDate(first.getDate() + 1);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Recoverly//Daily check-in//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    // A fixed id, so importing it again replaces the event instead of adding a second one.
    `UID:${options.uid ?? "daily-check-in@recoverly.co.in"}`,
    `DTSTAMP:${icsUtc(now)}`,
    `DTSTART:${icsLocal(first)}`,
    "DURATION:PT10M",
    "RRULE:FREQ=DAILY",
    `SUMMARY:${icsEscape(options.title)}`,
    "TRANSP:TRANSPARENT",
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${icsEscape(options.title)}`,
    "TRIGGER:PT0S",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR"
  ];
  return `${lines.map(fold).join("\r\n")}\r\n`;
}

/** Save a calendar file from the browser. The event lives in the person's own calendar; nothing is sent to us. */
export function downloadIcs(ics: string, filename: string): void {
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
