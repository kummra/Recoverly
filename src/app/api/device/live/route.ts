import { NextRequest, NextResponse } from "next/server";

import { bandLiveSchema } from "@/lib/band";
import { readBandLive, recordBandLive } from "@/lib/band-firestore";
import { readDeviceCredentials, verifyDevice } from "@/lib/device-auth";
import { adminAuth, adminDb, isAdminConfigured } from "@/lib/firebase-admin";
import { LIMITS, rateLimit, tooManyRequests } from "@/lib/rate-limit";

export const runtime = "nodejs";

const NO_STORE = { "Cache-Control": "no-store" };

/**
 * POST: a Saiyam band's live reading (`lib/band.ts`): its pulse and whether its alcohol
 * sensor finds alcohol, sent every few seconds with the band's device token. Only those two
 * fields are accepted. Answers `ok` and whether this reading started a new alcohol alert.
 */
export async function POST(request: NextRequest) {
  try {
    if (!isAdminConfigured || !adminDb) {
      return NextResponse.json({ error: "Server not configured." }, { status: 500 });
    }
    const credentials = readDeviceCredentials(request);
    if (!credentials) return NextResponse.json({ error: "Missing device credentials." }, { status: 401 });

    const limited = rateLimit(`bandlive:${credentials.deviceId}`, LIMITS.deviceLive.limit, LIMITS.deviceLive.windowMs);
    if (!limited.allowed) return tooManyRequests(limited.retryAfter);

    const device = await verifyDevice(adminDb, credentials);
    if (!device || device.kind !== "saiyam_band") {
      return NextResponse.json({ error: "Invalid device." }, { status: 401 });
    }

    const parsed = bandLiveSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: "Invalid reading." }, { status: 400 });

    const { alert } = await recordBandLive(adminDb, device.uid, device.deviceId, parsed.data);
    return NextResponse.json({ ok: true, alert }, { headers: NO_STORE });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error("[POST /api/device/live]", err);
    return NextResponse.json({ error: "Could not save the reading." }, { status: 500 });
  }
}

/** GET: the signed-in person's bands and each one's latest live reading. */
export async function GET(request: NextRequest) {
  try {
    if (!isAdminConfigured || !adminDb || !adminAuth) {
      return NextResponse.json({ error: "Server not configured." }, { status: 500 });
    }
    const authHeader = request.headers.get("authorization") ?? "";
    if (!authHeader.startsWith("Bearer ")) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    let uid: string;
    try {
      uid = (await adminAuth.verifyIdToken(authHeader.slice(7))).uid;
    } catch {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const limited = rateLimit(`bandliveread:${uid}`, LIMITS.bandLiveRead.limit, LIMITS.bandLiveRead.windowMs);
    if (!limited.allowed) return tooManyRequests(limited.retryAfter);

    const bands = await readBandLive(adminDb, uid);
    return NextResponse.json({ bands, now: new Date().toISOString() }, { headers: NO_STORE });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error("[GET /api/device/live]", err);
    return NextResponse.json({ error: "Could not load the band." }, { status: 500 });
  }
}
