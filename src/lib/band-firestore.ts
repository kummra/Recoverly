import { FieldValue, type Firestore } from "firebase-admin/firestore";

import {
  BAND_ALCOHOL_STATES,
  BAND_EVENTS,
  BAND_RECENT_EVENTS,
  startsAlcoholAlert,
  type BandAlcoholState,
  type BandEvent,
  type BandLive,
  type BandLiveRow
} from "@/lib/band";

export type LinkedDevice = {
  deviceId: string;
  label: string;
  kind: string;
  createdAt: string | null;
  lastSeenAt: string | null;
};

export type BandEventRow = { id: string; event: BandEvent; deviceId: string; createdAt: string | null };

function iso(value: unknown): string | null {
  if (value && typeof value === "object" && "toDate" in value && typeof (value as { toDate: unknown }).toDate === "function") {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  return null;
}

/** Saves one event from a band under the owner's own document, and notes when the band was last heard from. */
export async function recordBandEvent(db: Firestore, uid: string, deviceId: string, event: BandEvent): Promise<string> {
  const now = FieldValue.serverTimestamp();
  const ref = db.collection("users").doc(uid).collection("bandEvents").doc();
  await ref.set({ event, deviceId, createdAt: now });
  await db.collection("users").doc(uid).collection("deviceStatus").doc(deviceId).set(
    { lastEvent: event, lastSeenAt: now },
    { merge: true }
  );
  await db.collection("devices").doc(deviceId).set({ lastSeenAt: now }, { merge: true });
  return ref.id;
}

/** The devices this account has linked, newest first. Token hashes never leave this function. */
export async function listDevices(db: Firestore, uid: string): Promise<LinkedDevice[]> {
  const snap = await db.collection("devices").where("ownerUid", "==", uid).get();
  const rows = snap.docs.map((d) => {
    const data = d.data();
    return {
      deviceId: d.id,
      label: typeof data.label === "string" ? data.label : "",
      kind: typeof data.kind === "string" ? data.kind : "",
      createdAt: iso(data.createdAt),
      lastSeenAt: iso(data.lastSeenAt)
    };
  });
  return rows.sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
}

/** The most recent band events for this account. */
export async function listBandEvents(db: Firestore, uid: string): Promise<BandEventRow[]> {
  const snap = await db
    .collection("users")
    .doc(uid)
    .collection("bandEvents")
    .orderBy("createdAt", "desc")
    .limit(BAND_RECENT_EVENTS)
    .get();
  return snap.docs
    .map((d) => {
      const data = d.data();
      return { id: d.id, event: data.event as BandEvent, deviceId: String(data.deviceId ?? ""), createdAt: iso(data.createdAt) };
    })
    .filter((row) => (BAND_EVENTS as readonly string[]).includes(row.event));
}

/**
 * Unlinks one device: its registry entry goes, so its token stops working at once. Its
 * past events stay in the person's own records until they delete them with the account.
 * Returns false when the device is not this account's.
 */
export async function unlinkDevice(db: Firestore, uid: string, deviceId: string): Promise<boolean> {
  const ref = db.collection("devices").doc(deviceId);
  const snap = await ref.get();
  if (!snap.exists || snap.data()?.ownerUid !== uid) return false;
  await ref.delete();
  await db.collection("users").doc(uid).collection("deviceStatus").doc(deviceId).delete();
  return true;
}

/** Account deletion: every device this account linked. Their data under `users/{uid}` goes with that document. */
export async function deleteDevicesOf(db: Firestore, uid: string): Promise<number> {
  const snap = await db.collection("devices").where("ownerUid", "==", uid).get();
  await Promise.all(snap.docs.map((d) => d.ref.delete()));
  return snap.size;
}

function alcoholState(value: unknown): BandAlcoholState | null {
  return typeof value === "string" && (BAND_ALCOHOL_STATES as readonly string[]).includes(value) ? (value as BandAlcoholState) : null;
}

/**
 * Saves the band's latest live reading over the last one (only the newest is kept, so
 * this is not a history of the pulse). When alcohol is newly detected, it also adds a
 * "breath_high" event, so it shows in the band's history and in what supporters can see.
 */
export async function recordBandLive(db: Firestore, uid: string, deviceId: string, live: BandLive): Promise<{ alert: boolean }> {
  const now = FieldValue.serverTimestamp();
  const statusRef = db.collection("users").doc(uid).collection("deviceStatus").doc(deviceId);
  const previous = alcoholState((await statusRef.get()).data()?.live?.alcohol);
  const alert = startsAlcoholAlert(previous, live.alcohol);
  await statusRef.set({ live: { bpm: live.bpm, alcohol: live.alcohol, at: now }, lastSeenAt: now }, { merge: true });
  await db.collection("devices").doc(deviceId).set({ lastSeenAt: now }, { merge: true });
  if (alert) {
    await db.collection("users").doc(uid).collection("bandEvents").doc().set({ event: "breath_high", deviceId, createdAt: now, source: "live" });
  }
  return { alert };
}

/** The latest live reading of each band this account has linked, newest band first. */
export async function readBandLive(db: Firestore, uid: string): Promise<BandLiveRow[]> {
  const devices = (await listDevices(db, uid)).filter((d) => d.kind === "saiyam_band");
  if (!devices.length) return [];
  const statuses = await Promise.all(devices.map((d) => db.collection("users").doc(uid).collection("deviceStatus").doc(d.deviceId).get()));
  return devices.map((d, i) => {
    const live = statuses[i].data()?.live as { bpm?: unknown; alcohol?: unknown; at?: unknown } | undefined;
    const bpm = typeof live?.bpm === "number" && Number.isFinite(live.bpm) ? Math.round(live.bpm) : null;
    return { deviceId: d.deviceId, label: d.label, bpm, alcohol: alcoholState(live?.alcohol) ?? "warming", at: iso(live?.at) };
  });
}
