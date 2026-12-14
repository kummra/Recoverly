import Groq from "groq-sdk";
import { randomUUID } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { FieldValue, Timestamp, type Firestore } from "firebase-admin/firestore";

import { scoreAudit, interpretAudit } from "@/lib/audit";
import { askForSupport, clearAsk, listOwnLinks } from "@/lib/circle-service";
import { firestoreCircleStore } from "@/lib/circle-firestore";
import { GROQ_MODEL, SYSTEM_PROMPT, stripThinking } from "@/lib/coach";
import { readDeviceCredentials, verifyDevice } from "@/lib/device-auth";
import { adminDb, isAdminConfigured } from "@/lib/firebase-admin";
import { syncAuditResult, syncChatMessage, syncChatSession, syncCravingEvent, syncDrinkRecord } from "@/lib/oracle-storage";
import { directory } from "@/lib/org/server";
import { normaliseCode } from "@/lib/programme";
import { LIMITS, rateLimit, tooManyRequests } from "@/lib/rate-limit";
import { CRISIS_HELP_MESSAGE, detectCrisis } from "@/lib/safety";
import {
  ASK_INDEX,
  AUDIT_ZONE_INDEX,
  CHEER_INDEX,
  DRINK_TYPE_INDEX,
  OUTCOME_INDEX,
  ROLE_INDEX,
  WATCH_COACH_RULE,
  WATCH_LIMITS,
  answer,
  line,
  watchDocId,
  watchRequestSchema,
  watchText,
  watchTime,
  type WatchRequest
} from "@/lib/watch";

export const runtime = "nodejs";

const TEXT = { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" };

function plain(body: string, status = 200) {
  return new NextResponse(body, { status, headers: TEXT });
}

function fail(status: number, message: string) {
  return plain(`ERR\t${message}\n`, status);
}

const seconds = (value: unknown): number => {
  if (value instanceof Timestamp) return Math.floor(value.toMillis() / 1000);
  if (value instanceof Date) return Math.floor(value.getTime() / 1000);
  return 0;
};

/** Oracle is a best-effort mirror: it must never fail or delay what the band is waiting for. */
async function mirror(work: Array<Promise<unknown>>) {
  await Promise.allSettled(work);
}

async function sync(db: Firestore, uid: string, deviceId: string, body: Extract<WatchRequest, { action: "sync" }>, nowMs: number) {
  const user = db.collection("users").doc(uid);
  const mirrors: Array<Promise<unknown>> = [];

  // What the band logged. Each record keeps the band's own id, so a resend after a lost answer
  // overwrites itself instead of making a copy.
  for (const d of body.drinks) {
    const id = watchDocId(deviceId, d.id);
    const createdAt = watchTime(d.at, nowMs);
    await user.collection("drinkRecords").doc(id).set({ quantity: d.ml, type: d.type, otherType: null, mood: d.mood || null, createdAt, source: "saiyam_watch" });
    mirrors.push(syncDrinkRecord(id, uid, { quantity: d.ml, type: d.type, mood: d.mood ?? null, createdAt: createdAt.toISOString() }));
  }
  for (const c of body.cravings) {
    const id = watchDocId(deviceId, c.id);
    const createdAt = watchTime(c.at, nowMs);
    await user.collection("cravingEvents").doc(id).set({ intensity: c.intensity, outcome: c.outcome, trigger: null, secondsElapsed: c.secs ?? null, createdAt, source: "saiyam_watch" });
    mirrors.push(syncCravingEvent(id, uid, c.intensity, c.outcome, { secondsElapsed: c.secs ?? null, createdAt: createdAt.toISOString() }));
  }
  for (const a of body.audits) {
    const id = watchDocId(deviceId, a.id);
    const createdAt = watchTime(a.at, nowMs);
    // Scored here, from the answers, so a band can never store a score that does not match them.
    const answers = Object.fromEntries(a.answers.map((v, i) => [String(i + 1), v]));
    const score = scoreAudit(Object.fromEntries(a.answers.map((v, i) => [i + 1, v])));
    const { zone } = interpretAudit(score);
    await user.collection("auditResults").doc(id).set({ score, zone, answers, createdAt, source: "saiyam_watch" });
    mirrors.push(syncAuditResult(id, uid, score, zone, { createdAt: createdAt.toISOString() }));
  }

  const since = Timestamp.fromMillis(nowMs - WATCH_LIMITS.backDays * 86_400_000);
  const [profileSnap, drinksSnap, cravingsSnap, auditsSnap] = await Promise.all([
    user.get(),
    user.collection("drinkRecords").where("createdAt", ">=", since).orderBy("createdAt", "desc").limit(WATCH_LIMITS.backDrinks).get(),
    user.collection("cravingEvents").orderBy("createdAt", "desc").limit(WATCH_LIMITS.backCravings).get(),
    user.collection("auditResults").orderBy("createdAt", "desc").limit(WATCH_LIMITS.backAudits).get()
  ]);

  const out: string[] = [line("T", Math.floor(nowMs / 1000))];
  const p = profileSnap.data() ?? {};
  const goalType = p.goalType === "quit" || p.goalType === "reduce" ? p.goalType : "-";
  out.push(line("P", goalType, Number(p.goalWeeklyMl ?? 0) || 0, watchText(p.displayName, 30), watchText(p.motivation, 160)));

  // Oldest first, so the band can read them straight into its list.
  for (const doc of [...drinksSnap.docs].reverse()) {
    const r = doc.data();
    out.push(line("D", seconds(r.createdAt), Number(r.quantity ?? 0), DRINK_TYPE_INDEX[String(r.type)] ?? 4, watchText(r.mood, 30)));
  }
  for (const doc of [...cravingsSnap.docs].reverse()) {
    const c = doc.data();
    out.push(line("C", seconds(c.createdAt), Number(c.intensity ?? 0), OUTCOME_INDEX[String(c.outcome)] ?? 2, Number(c.secondsElapsed ?? 0) || 0));
  }
  for (const doc of [...auditsSnap.docs].reverse()) {
    const a = doc.data();
    out.push(line("A", seconds(a.createdAt), Number(a.score ?? 0), AUDIT_ZONE_INDEX[String(a.zone)] ?? 0));
  }

  // Supporters: only their own chosen names, roles and the fixed messages they can send.
  const links = await listOwnLinks(firestoreCircleStore(db), uid, nowMs);
  if (links.ok) {
    for (const person of links.value.slice(0, WATCH_LIMITS.backSupporters)) {
      out.push(line("S", watchText(person.name, 24), ROLE_INDEX[person.role] ?? 1, person.cheer ? (CHEER_INDEX[person.cheer.key] ?? -1) : -1, person.cheer ? Math.floor(person.cheer.at / 1000) : 0));
    }
    const ask = links.value.find((person) => person.ask)?.ask ?? null;
    const sentTo = links.value.filter((person) => person.ask).length;
    out.push(line("K", ask ? (ASK_INDEX[ask.key] ?? -1) : -1, ask ? Math.floor(ask.at / 1000) : 0, sentTo, links.value.length));
  }

  const code = body.programme ? normaliseCode(body.programme) : null;
  if (code) {
    const programme = await directory.findProgramme(code).catch(() => null);
    if (programme) {
      out.push(line("G", watchText(programme.name, 40), watchText(programme.welcome.en, 300)));
      for (const c of programme.contacts.slice(0, 4)) out.push(line("H", watchText(c.label, 40), watchText(c.phone ?? c.email ?? c.url ?? "", 60)));
    } else {
      out.push(line("G", "", ""));
    }
  }

  await mirror(mirrors);
  return answer(out);
}

async function coach(db: Firestore, uid: string, body: Extract<WatchRequest, { action: "coach" }>) {
  const crisis = detectCrisis(body.text);
  const chatId = body.chat ?? randomUUID();
  const session = db.collection("users").doc(uid).collection("aiChats").doc(chatId);

  // The last few turns of this chat, so the coach remembers what was just said.
  const history = body.chat
    ? (await session.collection("messages").orderBy("createdAt", "desc").limit(6).get()).docs
        .reverse()
        .map((doc) => ({ role: doc.data().role === "assistant" ? ("assistant" as const) : ("user" as const), content: String(doc.data().content ?? "") }))
    : [];

  let modelReply = "";
  try {
    const apiKey = process.env.GROQ_API_KEY;
    if (apiKey) {
      const completion = await new Groq({ apiKey }).chat.completions.create({
        model: GROQ_MODEL,
        temperature: 0.4,
        max_tokens: 800,
        messages: [{ role: "system", content: `${SYSTEM_PROMPT}\n${WATCH_COACH_RULE}` }, ...history, { role: "user", content: body.text }]
      });
      modelReply = stripThinking(completion.choices?.[0]?.message?.content ?? "");
    }
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error("[POST /api/device/watch coach]", err instanceof Error ? err.message : "error");
  }
  // Someone in crisis always gets real help first, even when the model is down.
  if (!modelReply && !crisis) return fail(503, "coach-unavailable");
  const reply = crisis ? `${CRISIS_HELP_MESSAGE}${modelReply ? `\n\n${modelReply}` : ""}` : modelReply;

  const now = FieldValue.serverTimestamp();
  const snap = await session.get();
  if (snap.exists) await session.update({ updatedAt: now });
  else await session.set({ title: body.text.slice(0, 60), createdAt: now, updatedAt: now, source: "saiyam_watch" });
  const userRef = await session.collection("messages").add({ role: "user", content: body.text, createdAt: now });
  const botRef = await session.collection("messages").add({ role: "assistant", content: reply, createdAt: now });
  const iso = new Date().toISOString();
  await mirror([
    syncChatSession(chatId, uid, { title: body.text.slice(0, 60), updatedAt: iso }),
    syncChatMessage(userRef.id, uid, chatId, { role: "user", content: body.text, createdAt: iso }),
    syncChatMessage(botRef.id, uid, chatId, { role: "assistant", content: reply, createdAt: iso })
  ]);
  return plain(answer([line("R", chatId, watchText(reply, WATCH_LIMITS.replyChars))]));
}

async function ask(db: Firestore, uid: string, body: Extract<WatchRequest, { action: "ask" }>, nowMs: number) {
  const store = firestoreCircleStore(db);
  if (body.ask === "none") {
    await clearAsk(store, uid, nowMs);
    return plain(answer([line("K", -1, 0, 0, 0)]));
  }
  const result = await askForSupport(store, uid, { ask: body.ask }, nowMs);
  if (!result.ok) return fail(result.status, result.error);
  return plain(answer([line("K", ASK_INDEX[body.ask], Math.floor(result.value.at / 1000), result.value.sent, result.value.sent)]));
}

/** The Saiyam watch's one door into Recoverly (`lib/watch.ts`). */
export async function POST(request: NextRequest) {
  try {
    if (!isAdminConfigured || !adminDb) return fail(500, "not-configured");

    const credentials = readDeviceCredentials(request);
    if (!credentials) return fail(401, "no-device");

    // Keyed on the device and checked before the lookup, so a guessed token cannot hammer Firestore.
    const limited = rateLimit(`watch:${credentials.deviceId}`, LIMITS.watch.limit, LIMITS.watch.windowMs);
    if (!limited.allowed) return tooManyRequests(limited.retryAfter);

    const device = await verifyDevice(adminDb, credentials);
    if (!device || device.kind !== "saiyam_band") return fail(401, "bad-device");

    const parsed = watchRequestSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail(400, "invalid");

    const nowMs = Date.now();
    const body = parsed.data;
    if (body.action === "sync") return plain(await sync(adminDb, device.uid, device.deviceId, body, nowMs));
    if (body.action === "ask") return await ask(adminDb, device.uid, body, nowMs);

    // Each coach call costs money: the same per-person limit as the web chat.
    const ai = rateLimit(`ai:${device.uid}`, LIMITS.ai.limit, LIMITS.ai.windowMs);
    if (!ai.allowed) return tooManyRequests(ai.retryAfter);
    return await coach(adminDb, device.uid, body);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error("[POST /api/device/watch]", err instanceof Error ? err.message : "error");
    return fail(500, "failed");
  }
}
