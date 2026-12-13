"use client";

import { type CircleSection, type ExtrasInput, EXTRAS_LIMITS } from "@/lib/circle-extras";
import { type DrinkRecord, listChatMessages, listChatSessions } from "@/lib/firestore";

/** At most this many recent coach conversations are read to find the last 30 days of messages. */
const SESSIONS_READ = 10;

/**
 * Read, on the person's own device, what the ticked extra sections need: their recent coach
 * conversations (from their own Firestore data) and their band's recent events (from
 * `/api/device`, which only ever answers about the signed-in account). Nothing is read for a
 * section that is not ticked, and a part that cannot be read is left out rather than failing.
 */
export async function gatherExtrasInput(
  uid: string,
  token: string | null,
  records: DrinkRecord[],
  sections: readonly CircleSection[],
  fetchImpl: typeof fetch = fetch
): Promise<ExtrasInput> {
  const wantChats = sections.includes("aiUse") || sections.includes("aiChats");
  const wantBand = sections.includes("band");

  const [chats, band] = await Promise.all([wantChats ? readChats(uid) : Promise.resolve(null), wantBand ? readBand(token, fetchImpl) : Promise.resolve(null)]);
  return { records, chats, band };
}

async function readChats(uid: string): Promise<ExtrasInput["chats"]> {
  try {
    const sessions = await listChatSessions(uid);
    const since = Date.now() - EXTRAS_LIMITS.days * 86_400_000;
    const recent = sessions.filter((s) => s.updatedAt.getTime() >= since).slice(0, SESSIONS_READ);
    const lists = await Promise.all(recent.map((s) => listChatMessages(uid, s.id).catch(() => [])));
    return { conversations: sessions.length, messages: lists.flat() };
  } catch {
    return null;
  }
}

async function readBand(token: string | null, fetchImpl: typeof fetch): Promise<ExtrasInput["band"]> {
  if (!token) return null;
  try {
    const response = await fetchImpl("/api/device", { headers: { Authorization: `Bearer ${token}` } });
    if (!response.ok) return null;
    const data = (await response.json()) as { events?: Array<{ event?: unknown; createdAt?: unknown }> };
    if (!Array.isArray(data.events)) return null;
    return data.events.map((e) => ({ event: String(e.event ?? ""), createdAt: typeof e.createdAt === "string" ? e.createdAt : null }));
  } catch {
    return null;
  }
}

/** Does this account have any coach conversations or band events at all? Used to decide which boxes to offer. */
export async function whatCanBeShared(uid: string, token: string | null, fetchImpl: typeof fetch = fetch): Promise<{ chats: boolean; band: boolean }> {
  const [sessions, band] = await Promise.all([listChatSessions(uid).catch(() => []), readBand(token, fetchImpl)]);
  return { chats: sessions.length > 0, band: Boolean(band && band.length > 0) };
}
