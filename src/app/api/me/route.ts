import { FieldValue } from "firebase-admin/firestore";
import { NextRequest, NextResponse } from "next/server";

import { adminDb, isAdminConfigured } from "@/lib/firebase-admin";
import { parseOwnWrite } from "@/lib/own-writes";
import { LIMITS, rateLimit, tooManyRequests } from "@/lib/rate-limit";
import { getUserIdFromRequest } from "@/lib/server-auth";

export const runtime = "nodejs";

/** A goal or a self-check is well under 2 KB. */
const MAX_BODY_BYTES = 8_000;

/**
 * Save the signed-in person's own goal, drink, self-check result, craving or new coach conversation, or delete their coach conversations, under `users/{uid}`, after the same checks
 * the Firestore rules make (`lib/own-writes.ts`). Only ever the caller's own account: the uid comes from their token,
 * never from the request.
 */
export async function POST(request: NextRequest) {
  try {
    if (!isAdminConfigured || !adminDb) return NextResponse.json({ error: "unavailable" }, { status: 503 });

    const uid = await getUserIdFromRequest(request);
    if (!uid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const limited = rateLimit(`own-write:${uid}`, LIMITS.ownWrite.limit, LIMITS.ownWrite.windowMs);
    if (!limited.allowed) return tooManyRequests(limited.retryAfter);

    const raw = await request.text();
    if (raw.length > MAX_BODY_BYTES) return NextResponse.json({ error: "too-large" }, { status: 413 });
    let body: unknown;
    try {
      body = JSON.parse(raw);
    } catch {
      return NextResponse.json({ error: "invalid" }, { status: 400 });
    }

    const write = parseOwnWrite(body);
    if (!write) return NextResponse.json({ error: "invalid" }, { status: 400 });

    const user = adminDb.collection("users").doc(uid);
    if (write.kind === "profile") {
      await user.set({ ...write.fields, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
      return NextResponse.json({ ok: true });
    }
    if (write.kind === "clear-chats") {
      const chats = await user.collection("aiChats").get();
      for (const chat of chats.docs) await adminDb.recursiveDelete(chat.ref);
      return NextResponse.json({ ok: true, count: chats.size });
    }
    const now = FieldValue.serverTimestamp();
    const created = await user.collection(write.collection).add({ ...write.fields, createdAt: now, ...(write.kind === "chat" ? { updatedAt: now } : {}) });
    return NextResponse.json({ ok: true, id: created.id });
  } catch (error) {
    // The message only: never what the person wrote.
    // eslint-disable-next-line no-console
    console.error("[POST /api/me]", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json({ error: "failed" }, { status: 500 });
  }
}
