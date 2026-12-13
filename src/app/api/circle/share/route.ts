import { NextRequest, NextResponse } from "next/server";

import { firestoreCircleStore } from "@/lib/circle-firestore";
import { EXTRAS_MAX_CHARS, SNAPSHOT_MAX_CHARS, askForSupport, clearAsk, listOwnLinks, lookupCode, startSharing, stopSharing, updateSharing } from "@/lib/circle-service";
import { adminDb, isAdminConfigured } from "@/lib/firebase-admin";
import { LIMITS, rateLimit, tooManyRequests } from "@/lib/rate-limit";
import { getUserIdFromRequest } from "@/lib/server-auth";

export const runtime = "nodejs";

/** A summary and its extras, plus a little JSON around them. */
const MAX_BODY_BYTES = SNAPSHOT_MAX_CHARS + EXTRAS_MAX_CHARS + 4_000;

const unavailable = () => NextResponse.json({ error: "unavailable" }, { status: 503 });

function answer<T>(result: { ok: true; value: T } | { ok: false; status: number; error: string }, wrap: (value: T) => object) {
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json(wrap(result.value));
}

/**
 * The person's side of "people who support someone" (`lib/circle.ts`): look up a supporter's
 * code, start sharing with them, send an update, see who they share with, and stop. Every
 * check that makes this safe is in `lib/circle-service.ts`. The summary is never logged.
 */
export async function GET(request: NextRequest) {
  try {
    if (!isAdminConfigured || !adminDb) return unavailable();
    const uid = await getUserIdFromRequest(request);
    if (!uid) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    const limited = rateLimit(`circle-manage:${uid}`, LIMITS.circleManage.limit, LIMITS.circleManage.windowMs);
    if (!limited.allowed) return tooManyRequests(limited.retryAfter);
    return answer(await listOwnLinks(firestoreCircleStore(adminDb), uid, Date.now()), (links) => ({ links }));
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error("[GET /api/circle/share]", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json({ error: "unavailable" }, { status: 500 });
  }
}

/**
 * `{ action: "lookup", code }`, `{ action: "start", code, label, sections, snapshot, extras, autoUpdate, understood }`,
 * `{ action: "update", id, label, sections, snapshot, extras, autoUpdate? }`, `{ action: "ask", ask }` (ask everyone the
 * person shares with for support, one of the fixed `ASKS`) or `{ action: "ask-clear" }` (take it back).
 */
export async function POST(request: NextRequest) {
  try {
    if (!isAdminConfigured || !adminDb) return unavailable();
    const uid = await getUserIdFromRequest(request);
    if (!uid) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

    const raw = await request.text();
    if (raw.length > MAX_BODY_BYTES) return NextResponse.json({ error: "too-large" }, { status: 413 });
    let body: Record<string, unknown>;
    try {
      const parsed: unknown = JSON.parse(raw);
      if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) throw new Error("not an object");
      body = parsed as Record<string, unknown>;
    } catch {
      return NextResponse.json({ error: "invalid" }, { status: 400 });
    }

    const store = firestoreCircleStore(adminDb);
    const now = Date.now();

    // Anything that takes a code is held to a small number of tries, so a code cannot be guessed.
    if (body.action === "lookup" || body.action === "start") {
      const tries = rateLimit(`circle-code:${uid}`, LIMITS.circleCodeTry.limit, LIMITS.circleCodeTry.windowMs);
      if (!tries.allowed) return tooManyRequests(tries.retryAfter);
    }
    if (body.action === "start" || body.action === "update") {
      const sends = rateLimit(`circle-send:${uid}`, LIMITS.circleSend.limit, LIMITS.circleSend.windowMs);
      if (!sends.allowed) return tooManyRequests(sends.retryAfter);
    }

    if (body.action === "ask") {
      const asks = rateLimit(`circle-ask:${uid}`, LIMITS.circleAsk.limit, LIMITS.circleAsk.windowMs);
      if (!asks.allowed) return tooManyRequests(asks.retryAfter);
      return answer(await askForSupport(store, uid, body, now), (value) => ({ ok: true, ...value }));
    }
    if (body.action === "ask-clear") return answer(await clearAsk(store, uid, now), () => ({ ok: true }));

    if (body.action === "lookup") return answer(await lookupCode(store, uid, body.code, now), (supporter) => ({ supporter }));
    if (body.action === "start") return answer(await startSharing(store, uid, body, now), (value) => ({ ok: true, ...value }));
    if (body.action === "update") return answer(await updateSharing(store, uid, body, now), (value) => ({ ok: true, ...value }));
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error("[POST /api/circle/share]", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json({ error: "unavailable" }, { status: 500 });
  }
}

/** `?id=…`: stop sharing with one supporter. Our copy is deleted straight away. */
export async function DELETE(request: NextRequest) {
  try {
    if (!isAdminConfigured || !adminDb) return unavailable();
    const uid = await getUserIdFromRequest(request);
    if (!uid) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    const limited = rateLimit(`circle-manage:${uid}`, LIMITS.circleManage.limit, LIMITS.circleManage.windowMs);
    if (!limited.allowed) return tooManyRequests(limited.retryAfter);
    return answer(await stopSharing(firestoreCircleStore(adminDb), uid, request.nextUrl.searchParams.get("id")), () => ({ ok: true }));
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error("[DELETE /api/circle/share]", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json({ error: "unavailable" }, { status: 500 });
  }
}
