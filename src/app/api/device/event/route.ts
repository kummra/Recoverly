import { NextRequest, NextResponse } from "next/server";

import { bandEventSchema } from "@/lib/band";
import { recordBandEvent } from "@/lib/band-firestore";
import { readDeviceCredentials, verifyDevice } from "@/lib/device-auth";
import { adminDb, isAdminConfigured } from "@/lib/firebase-admin";
import { LIMITS, rateLimit, tooManyRequests } from "@/lib/rate-limit";

export const runtime = "nodejs";

/**
 * One event from a Saiyam band (`lib/band.ts`), sent by its link board with the device
 * token minted in Settings. The band is identified by its token alone, never by an
 * account password, and it can only add an event of a fixed kind to its owner's records.
 */
export async function POST(request: NextRequest) {
  try {
    if (!isAdminConfigured || !adminDb) {
      return NextResponse.json({ error: "Server not configured." }, { status: 500 });
    }

    const credentials = readDeviceCredentials(request);
    if (!credentials) {
      return NextResponse.json({ error: "Missing device credentials." }, { status: 401 });
    }

    // Keyed on the device and checked before the lookup, so a guessed token cannot hammer Firestore.
    const limited = rateLimit(`band:${credentials.deviceId}`, LIMITS.deviceEvent.limit, LIMITS.deviceEvent.windowMs);
    if (!limited.allowed) return tooManyRequests(limited.retryAfter);

    const device = await verifyDevice(adminDb, credentials);
    if (!device || device.kind !== "saiyam_band") {
      return NextResponse.json({ error: "Invalid device." }, { status: 401 });
    }

    const parsed = bandEventSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid event." }, { status: 400 });
    }

    const id = await recordBandEvent(adminDb, device.uid, device.deviceId, parsed.data.event);
    return NextResponse.json({ ok: true, id });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error("[POST /api/device/event]", err);
    return NextResponse.json({ error: "Could not save the event." }, { status: 500 });
  }
}
