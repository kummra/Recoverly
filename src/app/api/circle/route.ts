import { NextRequest, NextResponse } from "next/server";

import { firestoreCircleStore } from "@/lib/circle-firestore";
import { cancelCodes, getSupporterView, makeCode, removePerson, saveProfile, sendCheer } from "@/lib/circle-service";
import { adminDb, isAdminConfigured } from "@/lib/firebase-admin";
import { LIMITS, rateLimit, tooManyRequests } from "@/lib/rate-limit";
import { getUserIdFromRequest } from "@/lib/server-auth";

export const runtime = "nodejs";

const MAX_BODY_BYTES = 2_000;

const unavailable = () => NextResponse.json({ error: "unavailable" }, { status: 503 });

type Handler = (uid: string, request: NextRequest) => Promise<NextResponse>;

/** Signed in, rate-limited, and never a stack trace or a summary in the log. */
async function guarded(request: NextRequest, label: string, handler: Handler): Promise<Response> {
  try {
    if (!isAdminConfigured || !adminDb) return unavailable();
    const uid = await getUserIdFromRequest(request);
    if (!uid) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    const limited = rateLimit(`circle-manage:${uid}`, LIMITS.circleManage.limit, LIMITS.circleManage.windowMs);
    if (!limited.allowed) return tooManyRequests(limited.retryAfter);
    return await handler(uid, request);
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error(`[${label} /api/circle]`, error instanceof Error ? error.message : "unknown error");
    return NextResponse.json({ error: "unavailable" }, { status: 500 });
  }
}

async function readBody(request: NextRequest): Promise<Record<string, unknown> | null> {
  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) return null;
  try {
    const body: unknown = JSON.parse(raw);
    return typeof body === "object" && body !== null && !Array.isArray(body) ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function answer<T>(result: { ok: true; value: T } | { ok: false; status: number; error: string }, wrap: (value: T) => object) {
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json(wrap(result.value));
}

/**
 * The supporter's side of "people who support someone" (`lib/circle.ts`): their own profile,
 * their link code, the people who chose to share with them, a fixed kind message back, and
 * removing someone. Nothing here can start sharing or read anything a person did not send:
 * that is the person's route, `share/route.ts`.
 */
export async function GET(request: NextRequest) {
  return guarded(request, "GET", async (uid) => {
    const result = await getSupporterView(firestoreCircleStore(adminDb!), uid, Date.now());
    return answer(result, (value) => value);
  });
}

/** `{ role, name }`: create or change this account's supporter profile. */
export async function PUT(request: NextRequest) {
  return guarded(request, "PUT", async (uid) => {
    const body = await readBody(request);
    if (!body) return NextResponse.json({ error: "invalid" }, { status: 400 });
    const result = await saveProfile(firestoreCircleStore(adminDb!), uid, body, Date.now());
    return answer(result, (profile) => ({ ok: true, profile }));
  });
}

/** `{ action: "code" }` makes a new link code, `{ action: "cancel-code" }` ends it, `{ action: "cheer", id, cheer }` sends a kind message. */
export async function POST(request: NextRequest) {
  return guarded(request, "POST", async (uid) => {
    const body = await readBody(request);
    if (!body) return NextResponse.json({ error: "invalid" }, { status: 400 });
    const store = firestoreCircleStore(adminDb!);
    if (body.action === "code") return answer(await makeCode(store, uid, Date.now()), (value) => ({ ok: true, ...value }));
    if (body.action === "cancel-code") return answer(await cancelCodes(store, uid), () => ({ ok: true }));
    if (body.action === "cheer") return answer(await sendCheer(store, uid, body, Date.now()), () => ({ ok: true }));
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  });
}

/** `?id=…`: stop receiving updates from one person. Their copy is deleted. */
export async function DELETE(request: NextRequest) {
  return guarded(request, "DELETE", async (uid) => {
    const result = await removePerson(firestoreCircleStore(adminDb!), uid, request.nextUrl.searchParams.get("id"));
    return answer(result, () => ({ ok: true }));
  });
}
