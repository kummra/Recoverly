import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { listBandEvents, listDevices, unlinkDevice } from "@/lib/band-firestore";
import { adminAuth, adminDb, isAdminConfigured } from "@/lib/firebase-admin";
import { LIMITS, rateLimit, tooManyRequests } from "@/lib/rate-limit";

export const runtime = "nodejs";

async function getUserIdFromRequest(request: NextRequest): Promise<string | null> {
  if (!adminAuth) return null;
  const authHeader = request.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) return null;
  try {
    const decoded = await adminAuth.verifyIdToken(authHeader.slice(7));
    return decoded.uid;
  } catch {
    return null;
  }
}

/** The signed-in person's linked bands and their recent events (Settings → Saiyam band). */
export async function GET(request: NextRequest) {
  try {
    if (!isAdminConfigured || !adminDb || !adminAuth) {
      return NextResponse.json({ error: "Server not configured." }, { status: 500 });
    }
    const uid = await getUserIdFromRequest(request);
    if (!uid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const limited = rateLimit(`devlist:${uid}`, LIMITS.deviceManage.limit, LIMITS.deviceManage.windowMs);
    if (!limited.allowed) return tooManyRequests(limited.retryAfter);

    const [devices, events] = await Promise.all([listDevices(adminDb, uid), listBandEvents(adminDb, uid)]);
    return NextResponse.json({ devices, events });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error("[GET /api/device]", err);
    return NextResponse.json({ error: "Could not load your devices." }, { status: 500 });
  }
}

const unlinkSchema = z.object({ deviceId: z.string().trim().min(1).max(64) }).strict();

/** Unlinks one of the signed-in person's devices. Its token stops working straight away. */
export async function DELETE(request: NextRequest) {
  try {
    if (!isAdminConfigured || !adminDb || !adminAuth) {
      return NextResponse.json({ error: "Server not configured." }, { status: 500 });
    }
    const uid = await getUserIdFromRequest(request);
    if (!uid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const limited = rateLimit(`devlist:${uid}`, LIMITS.deviceManage.limit, LIMITS.deviceManage.windowMs);
    if (!limited.allowed) return tooManyRequests(limited.retryAfter);

    const parsed = unlinkSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success || parsed.data.deviceId.includes("/")) {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }
    const removed = await unlinkDevice(adminDb, uid, parsed.data.deviceId);
    if (!removed) return NextResponse.json({ error: "Not found." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error("[DELETE /api/device]", err);
    return NextResponse.json({ error: "Could not unlink the device." }, { status: 500 });
  }
}
