"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Watch } from "lucide-react";

import { CopyButton } from "@/components/copy-button";
import { useI18n } from "@/components/i18n-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/use-auth";
import { BAND_EVENTS, BAND_MAX_PER_ACCOUNT, bandEventKey, isUrgentBandEvent, type BandEvent } from "@/lib/band";

type Device = { deviceId: string; label: string; kind: string; createdAt: string | null; lastSeenAt: string | null };
type EventRow = { id: string; event: BandEvent; deviceId: string; createdAt: string | null };

/**
 * Settings → Saiyam band. Links the band's link board to this account with a one-time
 * device token, lists linked bands, and shows the band's recent events. See `lib/band.ts`
 * for what a band can send, and `firmware/saiyam_link` for the board's code.
 */
export function SaiyamBand() {
  const { t, locale } = useI18n();
  const { user, getIdToken } = useAuth();
  const [devices, setDevices] = useState<Device[]>([]);
  const [events, setEvents] = useState<EventRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [consent, setConsent] = useState(false);
  const [name, setName] = useState("");
  const [linking, setLinking] = useState(false);
  const [minted, setMinted] = useState<{ deviceId: string; token: string } | null>(null);

  const when = (value: string | null) =>
    value ? new Date(value).toLocaleString(locale === "en" ? "en-IN" : `${locale}-IN`, { dateStyle: "medium", timeStyle: "short" }) : "";

  const authHeaders = useCallback(async (): Promise<Record<string, string>> => {
    const token = await getIdToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  }, [getIdToken]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/device", { headers: await authHeaders() });
      if (!res.ok) throw new Error("load");
      const body = (await res.json()) as { devices: Device[]; events: EventRow[] };
      setDevices(body.devices.filter((d) => d.kind === "saiyam_band"));
      setEvents(body.events.filter((e) => (BAND_EVENTS as readonly string[]).includes(e.event)));
    } catch {
      setError(t("band.loadFailed"));
    } finally {
      setLoading(false);
    }
  }, [authHeaders, t]);

  useEffect(() => {
    if (user) void load();
  }, [user, load]);

  const link = async () => {
    setLinking(true);
    setError("");
    try {
      const res = await fetch("/api/device/register", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(await authHeaders()) },
        body: JSON.stringify({ label: name.trim() || t("band.namePlaceholder"), kind: "saiyam_band" })
      });
      if (res.status === 409) {
        setError(t("band.tooMany", { max: BAND_MAX_PER_ACCOUNT }));
        return;
      }
      if (!res.ok) throw new Error("link");
      setMinted((await res.json()) as { deviceId: string; token: string });
      setName("");
      setConsent(false);
      await load();
    } catch {
      setError(t("band.linkFailed"));
    } finally {
      setLinking(false);
    }
  };

  const remove = async (device: Device) => {
    if (!window.confirm(t("band.removeConfirm", { name: device.label }))) return;
    setError("");
    try {
      const res = await fetch("/api/device", {
        method: "DELETE",
        headers: { "Content-Type": "application/json", ...(await authHeaders()) },
        body: JSON.stringify({ deviceId: device.deviceId })
      });
      if (!res.ok) throw new Error("remove");
      if (minted?.deviceId === device.deviceId) setMinted(null);
      await load();
    } catch {
      setError(t("band.loadFailed"));
    }
  };

  const atLimit = devices.length >= BAND_MAX_PER_ACCOUNT;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Watch className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden />
          {t("band.title")}
        </CardTitle>
        <CardDescription>{t("band.desc")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5 text-sm">
        <div className="space-y-2 rounded-xl border border-amber-500/20 bg-amber-50 p-3 text-xs leading-relaxed text-muted-foreground dark:bg-amber-950/10">
          <p>{t("band.whatSent")}</p>
          <p>{t("live.whatSent")}</p>
          <p>{t("band.estimate")}</p>
          <p className="font-medium text-amber-700 dark:text-amber-300">{t("band.sosNote")}</p>
        </div>

        {error ? (
          <p role="alert" className="rounded-xl bg-red-500/10 px-3 py-2 text-sm text-red-700 dark:text-red-300">
            {error}
          </p>
        ) : null}

        {minted ? (
          <div className="space-y-3 rounded-xl border border-emerald-500/30 bg-emerald-50 p-3 dark:bg-emerald-950/10">
            <p className="font-medium">{t("band.tokenTitle")}</p>
            <p className="text-xs text-muted-foreground">{t("band.tokenBody")}</p>
            {(
              [
                ["band.deviceId", minted.deviceId],
                ["band.deviceToken", minted.token]
              ] as const
            ).map(([key, value]) => (
              <div key={key} className="space-y-1">
                <p className="text-xs text-subtle">{t(key)}</p>
                <div className="flex flex-wrap items-center gap-2">
                  <code className="break-all rounded-lg bg-surface-muted px-2 py-1 text-xs">{value}</code>
                  <CopyButton text={value} />
                </div>
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" onClick={() => setMinted(null)}>
              {t("band.done")}
            </Button>
          </div>
        ) : null}

        {!atLimit && !minted ? (
          <div className="space-y-3">
            <div className="space-y-2">
              <Label htmlFor="band-name">{t("band.nameLabel")}</Label>
              <Input
                id="band-name"
                value={name}
                maxLength={60}
                placeholder={t("band.namePlaceholder")}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <label className="flex items-start gap-2 text-xs text-muted-foreground">
              <input type="checkbox" className="mt-0.5" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
              <span>{t("band.consent")}</span>
            </label>
            <Button type="button" onClick={link} disabled={!consent || linking}>
              {linking ? t("band.linking") : t("band.link")}
            </Button>
          </div>
        ) : null}

        <div className="space-y-2">
          <p className="font-medium">{t("band.yourBands")}</p>
          {loading ? null : devices.length === 0 ? (
            <p className="text-xs text-muted-foreground">{t("band.none")}</p>
          ) : (
            <ul className="space-y-2">
              {devices.map((device) => (
                <li key={device.deviceId} className="flex items-center justify-between gap-2 rounded-xl border border-border p-3">
                  <div>
                    <p>{device.label}</p>
                    <p className="text-xs text-muted-foreground">
                      {device.lastSeenAt ? t("band.lastSeen", { when: when(device.lastSeenAt) }) : t("band.neverSeen")}
                    </p>
                  </div>
                  <Button type="button" variant="ghost" size="sm" onClick={() => remove(device)}>
                    {t("band.remove")}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="font-medium">{t("band.recent")}</p>
            <Button type="button" variant="outline" size="sm" onClick={() => void load()} disabled={loading}>
              {t("band.refresh")}
            </Button>
          </div>
          {loading ? null : events.length === 0 ? (
            <p className="text-xs text-muted-foreground">{t("band.noEvents")}</p>
          ) : (
            <ul className="space-y-1">
              {events.map((row) => (
                <li key={row.id} className="flex items-center justify-between gap-2 text-xs">
                  <span className={isUrgentBandEvent(row.event) ? "flex items-center gap-1 font-medium text-amber-700 dark:text-amber-300" : ""}>
                    {isUrgentBandEvent(row.event) ? <AlertTriangle className="h-3 w-3" aria-hidden /> : null}
                    {t(bandEventKey(row.event))}
                  </span>
                  <span className="text-muted-foreground">{when(row.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
