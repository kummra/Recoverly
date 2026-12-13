import { createHash, timingSafeEqual } from "crypto";
import type { NextRequest } from "next/server";
import type { DocumentReference, Firestore } from "firebase-admin/firestore";

const sha256Hex = (s: string) => createHash("sha256").update(s).digest("hex");

/** Constant-time compare of two hex digests of equal length. */
export function hashesMatch(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  try {
    return timingSafeEqual(Buffer.from(a, "hex"), Buffer.from(b, "hex"));
  } catch {
    return false;
  }
}

/** The device id and token a device sends: `x-device-id` and `Authorization: Bearer <token>`. */
export function readDeviceCredentials(request: NextRequest): { deviceId: string; token: string } | null {
  const deviceId = request.headers.get("x-device-id")?.trim() ?? "";
  const authHeader = request.headers.get("authorization") ?? "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  if (!deviceId || !token || deviceId.length > 64 || deviceId.includes("/")) return null;
  return { deviceId, token };
}

export type VerifiedDevice = { uid: string; deviceId: string; kind: string; ref: DocumentReference };

/**
 * Looks the device up in `devices/{deviceId}` and checks its token against the stored
 * hash. Returns null for an unknown device or a wrong token, so the caller answers 401
 * without saying which.
 */
export async function verifyDevice(
  db: Firestore,
  credentials: { deviceId: string; token: string }
): Promise<VerifiedDevice | null> {
  const ref = db.collection("devices").doc(credentials.deviceId);
  const snap = await ref.get();
  if (!snap.exists) return null;
  const device = snap.data() as { ownerUid?: string; tokenHash?: string; kind?: string } | undefined;
  if (!device?.ownerUid || !device.tokenHash) return null;
  if (!hashesMatch(sha256Hex(credentials.token), device.tokenHash)) return null;
  return { uid: device.ownerUid, deviceId: credentials.deviceId, kind: device.kind ?? "", ref };
}
