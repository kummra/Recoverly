"use client";

import { outsideQuiet, readQuietHours } from "@/lib/quiet-hours";

/**
 * Browser notification support for the daily check-in.
 *
 * Scope, stated honestly: a web page cannot wake itself up. This checks the clock while Recoverly is open
 * in a browser tab, window or installed app, and shows a real notification at the chosen time. It cannot
 * reach a closed browser, and it used to try to (a timer inside the service worker), but a browser stops an
 * idle service worker after about half a minute, so that reminder never came. For a reminder that works when
 * the browser is closed, the settings page offers a daily alarm for the person's own calendar app
 * (`buildDailyReminderIcs`). True guaranteed delivery would need Web Push with a server holding a
 * subscription for each person, which is a different privacy promise, so it is not done here.
 */

export type NotificationSupport = "unsupported" | "default" | "granted" | "denied";

export type ReminderText = { title: string; body: string };

/** How often the clock is looked at while the page is open. Wall-clock, so a sleeping laptop or a throttled tab cannot make it late. */
const CHECK_EVERY_MS = 30_000;

/** A reminder this much later than its time is dropped, not shown: a nudge at the wrong hour is noise. */
export const LATE_MS = 2 * 60 * 60 * 1000;

export function getNotificationSupport(): NotificationSupport {
  if (typeof window === "undefined") return "unsupported";
  if (!("Notification" in window) || !("serviceWorker" in navigator)) return "unsupported";
  return Notification.permission as NotificationSupport;
}

/** Must be called from a user gesture — browsers reject unprompted requests. */
export async function requestNotificationPermission(): Promise<NotificationSupport> {
  if (getNotificationSupport() === "unsupported") return "unsupported";
  try {
    return (await Notification.requestPermission()) as NotificationSupport;
  } catch {
    return "denied";
  }
}

/** Milliseconds until the next occurrence of HH:MM, local time. */
export function msUntilNext(timeHHMM: string, now: Date = new Date()): number | null {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(timeHHMM);
  if (!m) return null;
  const target = new Date(now);
  target.setHours(Number(m[1]), Number(m[2]), 0, 0);
  if (target.getTime() <= now.getTime()) target.setDate(target.getDate() + 1);
  return target.getTime() - now.getTime();
}

/** What to do at a look at the clock: not yet, show it, or it is too late to be kind. */
export function reminderAction(dueAt: number, now: number): "wait" | "show" | "skip" {
  if (now < dueAt) return "wait";
  return now - dueAt <= LATE_MS ? "show" : "skip";
}

type Armed = { dueAt: number; time: string; text: ReminderText };

let armed: Armed | null = null;
let checker: ReturnType<typeof setInterval> | null = null;
let listening = false;

/** Show the notification now: through the service worker when there is one, otherwise directly. */
export async function showReminder(text: ReminderText): Promise<boolean> {
  if (getNotificationSupport() !== "granted") return false;
  const options: NotificationOptions = {
    body: text.body,
    icon: "/icon-192.png",
    badge: "/icon-192.png",
    tag: "recoverly-daily-checkin",
    data: { url: "/dashboard" }
  };
  try {
    // `ready` never settles when no worker is registered (development), so do not wait for it for ever.
    const reg = await Promise.race([navigator.serviceWorker.ready, new Promise<null>((resolve) => setTimeout(() => resolve(null), 3000))]);
    if (reg) await reg.showNotification(text.title, options);
    else new Notification(text.title, options);
    return true;
  } catch {
    return false;
  }
}

function check() {
  if (!armed) return;
  const action = reminderAction(armed.dueAt, Date.now());
  if (action === "wait") return;
  const { time, text } = armed;
  if (action === "show") void showReminder(text);
  // Either way, arm tomorrow's.
  void scheduleDailyReminder(time, text);
}

function onVisible() {
  if (document.visibilityState === "visible") check();
}

/**
 * Arm the reminder: from now until the page is closed, look at the clock and show the notification at
 * `timeHHMM`, once a day. Calling it again replaces the earlier one. Returns false when notifications are
 * not allowed or the time is not a time.
 */
export async function scheduleDailyReminder(timeHHMM: string, text: ReminderText): Promise<boolean> {
  if (getNotificationSupport() !== "granted") return false;
  // A reminder that would land in the person's quiet hours (device only) waits until they end.
  const delayMs = msUntilNext(outsideQuiet(timeHHMM, readQuietHours()));
  if (delayMs == null) return false;
  armed = { dueAt: Date.now() + delayMs, time: timeHHMM, text };
  if (!checker) checker = setInterval(check, CHECK_EVERY_MS);
  if (!listening) {
    listening = true;
    document.addEventListener("visibilitychange", onVisible);
  }
  return true;
}

export async function cancelDailyReminder(): Promise<void> {
  armed = null;
  if (checker) clearInterval(checker);
  checker = null;
  if (listening) document.removeEventListener("visibilitychange", onVisible);
  listening = false;
}
