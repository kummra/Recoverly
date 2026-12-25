"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { HeartPulse, Watch, Wine } from "lucide-react";

import { useI18n } from "@/components/i18n-provider";
import { useAuth } from "@/hooks/use-auth";
import { BAND_LIVE, isLiveFresh, type BandAlcoholState, type BandLiveRow } from "@/lib/band";
import { cn } from "@/lib/utils";

/** Written out in full so the i18n test can see each key used. */
const ALCOHOL_KEYS: Record<BandAlcoholState, string> = {
  clear: "live.alcohol.clear",
  high: "live.alcohol.high",
  warming: "live.alcohol.warming"
};

/**
 * The Saiyam band's live readings, shown under the top bar on every page while the
 * signed-in person has a band linked: its pulse, and whether its alcohol sensor finds
 * alcohol. It asks every few seconds while the tab is open and visible, and shows
 * nothing at all for anyone without a band.
 */
export function LiveBand() {
  const { t } = useI18n();
  const { user, getIdToken } = useAuth();
  const [bands, setBands] = useState<BandLiveRow[]>([]);
  // Server time minus this device's time, so a wrong phone clock does not make the band look offline.
  const [skew, setSkew] = useState(0);
  // The time the screen shows "x seconds ago" against, moved on once a second.
  const [clockNow, setClockNow] = useState(0);
  const busy = useRef(false);

  const load = useCallback(async () => {
    if (busy.current || document.visibilityState !== "visible") return;
    busy.current = true;
    try {
      const token = await getIdToken();
      if (!token) return;
      const res = await fetch("/api/device/live", { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
      if (!res.ok) return;
      const body = (await res.json()) as { bands: BandLiveRow[]; now: string };
      setBands(body.bands);
      const serverNow = Date.parse(body.now);
      if (Number.isFinite(serverNow)) setSkew(serverNow - Date.now());
    } catch {
      // Keep showing the last reading; the next round tries again.
    } finally {
      busy.current = false;
    }
  }, [getIdToken]);

  useEffect(() => {
    if (!user) {
      setBands([]);
      return;
    }
    void load();
    const poll = window.setInterval(() => void load(), BAND_LIVE.pollEverySeconds * 1000);
    setClockNow(Date.now());
    const clock = window.setInterval(() => setClockNow(Date.now()), 1000);
    const visible = () => {
      if (document.visibilityState === "visible") void load();
    };
    document.addEventListener("visibilitychange", visible);
    return () => {
      window.clearInterval(poll);
      window.clearInterval(clock);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [user, load]);

  if (!user || bands.length === 0) return null;
  const now = clockNow + skew;

  return (
    <section aria-label={t("live.title")} className="mb-4 space-y-2">
      {bands.map((band) => (
        <LiveBandCard key={band.deviceId} band={band} now={now} />
      ))}
    </section>
  );
}

/** One band's live readings. `now` is the server's time, so the "seconds ago" is right whatever this device's clock says. */
export function LiveBandCard({ band, now }: { band: BandLiveRow; now: number }) {
  const { t } = useI18n();
  const online = isLiveFresh(band.at, now);
  const high = online && band.alcohol === "high";
  const ago = band.at ? Math.max(0, Math.round((now - Date.parse(band.at)) / 1000)) : null;
  return (
    <div
      className={cn(
        "rounded-2xl border px-4 py-3 shadow-sm",
        high ? "border-rose-300 bg-rose-50 dark:border-rose-800 dark:bg-rose-950/40" : "border-sky-200 bg-sky-50/70 dark:border-sky-900 dark:bg-sky-950/30"
      )}
    >
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <span className="flex items-center gap-2 text-sm font-semibold">
          <Watch className="h-4 w-4 text-sky-700 dark:text-sky-300" aria-hidden />
          {band.label || t("band.namePlaceholder")}
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-xs font-medium",
              online ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200" : "bg-muted text-muted-foreground"
            )}
          >
            {online ? t("live.online") : t("live.offline")}
          </span>
        </span>

        <span className="flex items-center gap-2" aria-live="polite">
          <HeartPulse
            className={cn("h-5 w-5 text-rose-600 dark:text-rose-400", online && band.bpm !== null && "animate-pulse")}
            aria-hidden
          />
          {online && band.bpm !== null ? (
            <span>
              <span className="text-lg font-bold tabular-nums">{band.bpm}</span>{" "}
              <span className="text-sm text-muted-foreground">{t("live.bpm")}</span>
            </span>
          ) : (
            <span className="text-sm text-muted-foreground">{online ? t("live.noPulse") : "–"}</span>
          )}
        </span>

        <span className="flex items-center gap-2" aria-live="assertive">
          <Wine className={cn("h-5 w-5", high ? "text-rose-700 dark:text-rose-300" : "text-emerald-700 dark:text-emerald-300")} aria-hidden />
          <span
            className={cn(
              "rounded-full px-2.5 py-0.5 text-sm font-semibold",
              !online
                ? "bg-muted text-muted-foreground"
                : high
                  ? "bg-rose-600 text-white"
                  : band.alcohol === "warming"
                    ? "bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-100"
                    : "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200"
            )}
          >
            {!online ? "–" : t(ALCOHOL_KEYS[band.alcohol])}
          </span>
        </span>

        <span className="text-xs text-muted-foreground">
          {ago === null ? t("band.neverSeen") : online ? t("live.updated", { seconds: ago }) : t("live.lastSeen", { minutes: Math.max(1, Math.round(ago / 60)) })}
        </span>
      </div>

      {high && (
        <p className="mt-2 text-sm text-rose-900 dark:text-rose-100">
          {t("live.highNote")}{" "}
          <Link href="/dashboard" className="font-semibold underline underline-offset-2">
            {t("live.openSos")}
          </Link>
        </p>
      )}
      <p className="mt-1 text-xs text-muted-foreground">{t("live.estimate")}</p>
    </div>
  );
}
