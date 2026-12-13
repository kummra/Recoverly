/**
 * The person's own writes (goal and profile, drinks, self-check results, cravings), checked and turned into the
 * documents stored under `users/{uid}`. The browser sends them to `POST /api/me`, which writes them with the Admin
 * SDK, so saving no longer depends on the Firestore rules deployed to the live project matching `firestore.rules`.
 * The same checks as those rules apply here: the same fields, the same limits, and nothing else is stored.
 */
import { auditResultSchema, cravingEventSchema, drinkRecordSchema, goalSchema } from "@/lib/schemas";

export const OWN_WRITE_KINDS = ["profile", "drink", "audit", "craving", "chat", "clear-chats"] as const;
export type OwnWriteKind = (typeof OWN_WRITE_KINDS)[number];

/** A checked write: the document's fields (without its time) and where it goes. */
export type OwnWrite =
  | { kind: "profile"; fields: Record<string, unknown> }
  | { kind: "drink" | "audit" | "craving" | "chat"; collection: "drinkRecords" | "auditResults" | "cravingEvents" | "aiChats"; fields: Record<string, unknown> }
  /** Delete every coach conversation (the button in Settings). */
  | { kind: "clear-chats" };

export function parseOwnWrite(body: unknown): OwnWrite | null {
  if (!body || typeof body !== "object") return null;
  const { kind, data } = body as { kind?: unknown; data?: unknown };
  if (kind === "profile") {
    const parsed = goalSchema.safeParse(data);
    if (!parsed.success) return null;
    const goal = parsed.data;
    return {
      kind,
      fields: {
        goalWeeklyMl: goal.goalWeeklyMl,
        goalType: goal.goalType ?? null,
        reminderTime: goal.reminderTime ?? null,
        motivation: goal.motivation || null,
        displayName: goal.displayName || null
      }
    };
  }
  if (kind === "drink") {
    const parsed = drinkRecordSchema.omit({ createdAt: true }).strict().safeParse(data);
    if (!parsed.success) return null;
    const r = parsed.data;
    return { kind, collection: "drinkRecords", fields: { quantity: r.quantity, type: r.type, otherType: r.otherType || null, mood: r.mood || null } };
  }
  if (kind === "audit") {
    const parsed = auditResultSchema.omit({ createdAt: true }).strict().safeParse(data);
    if (!parsed.success || Object.keys(parsed.data.answers).length > 20) return null;
    const r = parsed.data;
    return { kind, collection: "auditResults", fields: { score: r.score, zone: r.zone, answers: r.answers } };
  }
  if (kind === "craving") {
    const parsed = cravingEventSchema.omit({ createdAt: true }).strict().safeParse(data);
    if (!parsed.success) return null;
    const e = parsed.data;
    return { kind, collection: "cravingEvents", fields: { intensity: e.intensity, outcome: e.outcome, trigger: e.trigger || null, secondsElapsed: e.secondsElapsed ?? null } };
  }
  if (kind === "chat") {
    const title = typeof (data as { title?: unknown } | null)?.title === "string" ? (data as { title: string }).title.trim() : "";
    if (title.length < 1 || title.length > 120) return null;
    return { kind, collection: "aiChats", fields: { title } };
  }
  if (kind === "clear-chats") return { kind };
  return null;
}
