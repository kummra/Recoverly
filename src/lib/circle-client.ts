/**
 * The browser's side of "people who support someone" (`lib/circle.ts`): small wrappers over
 * the two routes, each answering a plain value or a reason it could not, never throwing.
 */
import { type Ask, type CircleProfile, type CircleRole, type OwnCircleLink, type Cheer } from "@/lib/circle";
import type { SupporterView } from "@/lib/circle-service";
import type { ShareSnapshot } from "@/lib/share";
import type { CircleExtras } from "@/lib/circle-extras";

type Fetch = typeof fetch;

export type Failure = "not-found" | "limit" | "full" | "busy" | "unavailable" | "network" | "invalid";

function headers(token: string | null): Record<string, string> {
  return token ? { "Content-Type": "application/json", Authorization: `Bearer ${token}` } : { "Content-Type": "application/json" };
}

type Answer<T> = { ok: true; value: T } | { ok: false; reason: Failure };

/**
 * The person's own list of supporters, as one request shared by whatever asks within a few seconds. A page
 * such as the dashboard has several parts that each want it (a cheer notice, the "ask for support" card, the
 * automatic update), and each used to make its own identical request. Any change the person makes (start,
 * update, stop, ask) clears it, so nothing is ever read stale after a press.
 */
const LIST_REUSE_MS = 3000;
let sharedList: { token: string | null; at: number; promise: Promise<Answer<OwnCircleLink[]>> } | null = null;

async function call<T>(path: string, init: RequestInit, token: string | null, read: (data: Record<string, unknown>) => T | null, fetchImpl: Fetch): Promise<Answer<T>> {
  const changes = (init.method ?? "GET") !== "GET";
  // Cleared before and after a change: a list asked for while it was still going through must not outlive it.
  if (changes) sharedList = null;
  try {
    return await send(path, init, token, read, fetchImpl);
  } finally {
    if (changes) sharedList = null;
  }
}

async function send<T>(path: string, init: RequestInit, token: string | null, read: (data: Record<string, unknown>) => T | null, fetchImpl: Fetch): Promise<Answer<T>> {
  try {
    const response = await fetchImpl(path, { ...init, headers: headers(token) });
    if (response.status === 429) return { ok: false, reason: "busy" };
    if (!response.ok) {
      let error = "";
      try {
        error = String(((await response.json()) as { error?: unknown }).error ?? "");
      } catch {
        /* no body */
      }
      if (response.status === 404) return { ok: false, reason: "not-found" };
      if (error === "limit" || error === "full" || error === "invalid") return { ok: false, reason: error };
      return { ok: false, reason: "unavailable" };
    }
    const data = (await response.json()) as Record<string, unknown>;
    const value = read(data);
    return value === null ? { ok: false, reason: "unavailable" } : { ok: true, value };
  } catch {
    return { ok: false, reason: "network" };
  }
}

// ─── Supporter ────────────────────────────────────────────────────────────

export function fetchSupporterView(token: string | null, fetchImpl: Fetch = fetch) {
  return call("/api/circle", { method: "GET" }, token, (data) => data as unknown as SupporterView, fetchImpl);
}

export function saveSupporterProfile(token: string | null, profile: { role: CircleRole; name: string }, fetchImpl: Fetch = fetch) {
  return call("/api/circle", { method: "PUT", body: JSON.stringify(profile) }, token, (data) => (data.profile as CircleProfile) ?? null, fetchImpl);
}

export function makeLinkCode(token: string | null, fetchImpl: Fetch = fetch) {
  return call(
    "/api/circle",
    { method: "POST", body: JSON.stringify({ action: "code" }) },
    token,
    (data) => (typeof data.code === "string" && typeof data.expiresAt === "number" ? { code: data.code, expiresAt: data.expiresAt } : null),
    fetchImpl
  );
}

export function cancelLinkCode(token: string | null, fetchImpl: Fetch = fetch) {
  return call("/api/circle", { method: "POST", body: JSON.stringify({ action: "cancel-code" }) }, token, () => true, fetchImpl);
}

export function sendCheer(token: string | null, id: string, cheer: Cheer, fetchImpl: Fetch = fetch) {
  return call("/api/circle", { method: "POST", body: JSON.stringify({ action: "cheer", id, cheer }) }, token, () => true, fetchImpl);
}

export function removeSupportedPerson(token: string | null, id: string, fetchImpl: Fetch = fetch) {
  return call(`/api/circle?id=${encodeURIComponent(id)}`, { method: "DELETE" }, token, () => true, fetchImpl);
}

// ─── Person ───────────────────────────────────────────────────────────────

export function listMySupporters(token: string | null, fetchImpl?: Fetch): Promise<Answer<OwnCircleLink[]>> {
  const ask = (impl: Fetch) => call("/api/circle/share", { method: "GET" }, token, (data) => (Array.isArray(data.links) ? (data.links as OwnCircleLink[]) : null), impl);
  // A caller that passes its own fetch (a test) always gets its own request.
  if (fetchImpl) return ask(fetchImpl);
  const now = Date.now();
  if (sharedList && sharedList.token === token && now - sharedList.at < LIST_REUSE_MS) return sharedList.promise;
  const promise = ask(fetch);
  const mine = { token, at: now, promise };
  sharedList = mine;
  // A failed answer is not kept: the next ask tries again.
  void promise.then((answer) => {
    if (!answer.ok && sharedList === mine) sharedList = null;
  });
  return promise;
}

export function lookupSupporter(token: string | null, code: string, fetchImpl: Fetch = fetch) {
  return call(
    "/api/circle/share",
    { method: "POST", body: JSON.stringify({ action: "lookup", code }) },
    token,
    (data) => (data.supporter as CircleProfile) ?? null,
    fetchImpl
  );
}

export function startSharingWith(
  token: string | null,
  input: { code: string; label: string; sections: string[]; snapshot: ShareSnapshot; extras: CircleExtras | null; autoUpdate: boolean },
  fetchImpl: Fetch = fetch
) {
  return call(
    "/api/circle/share",
    { method: "POST", body: JSON.stringify({ action: "start", understood: true, ...input }) },
    token,
    (data) => (typeof data.expiresAt === "number" ? { expiresAt: data.expiresAt } : null),
    fetchImpl
  );
}

export function sendUpdateTo(
  token: string | null,
  input: { id: string; label: string; sections: string[]; snapshot: ShareSnapshot; extras: CircleExtras | null; autoUpdate?: boolean },
  fetchImpl: Fetch = fetch
) {
  return call(
    "/api/circle/share",
    { method: "POST", body: JSON.stringify({ action: "update", ...input }) },
    token,
    (data) => (typeof data.expiresAt === "number" ? { expiresAt: data.expiresAt } : null),
    fetchImpl
  );
}

export function stopSharingWith(token: string | null, id: string, fetchImpl: Fetch = fetch) {
  return call(`/api/circle/share?id=${encodeURIComponent(id)}`, { method: "DELETE" }, token, () => true, fetchImpl);
}

/** Ask everyone the person shares with for support, with one of the fixed asks. "not-found" if they share with nobody. */
export function askSupporters(token: string | null, ask: Ask, fetchImpl: Fetch = fetch) {
  return call(
    "/api/circle/share",
    { method: "POST", body: JSON.stringify({ action: "ask", ask }) },
    token,
    (data) => (typeof data.sent === "number" && typeof data.at === "number" ? { sent: data.sent, at: data.at } : null),
    fetchImpl
  );
}

/** Take the ask back, from everyone at once. */
export function clearSupportAsk(token: string | null, fetchImpl: Fetch = fetch) {
  return call("/api/circle/share", { method: "POST", body: JSON.stringify({ action: "ask-clear" }) }, token, () => true, fetchImpl);
}
