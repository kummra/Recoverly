/**
 * What the server does for people who support someone (`lib/circle.ts`), with no framework in
 * the way, so it can be tested without a database: a small `CircleStore` goes in, answers come
 * out. The routes in `app/api/circle` are thin wrappers over this, and `circle-firestore.ts` is
 * the real store.
 *
 * The rules that make it safe live here, so they are checked on every request:
 *  - Only the person can start sharing, and only by typing a supporter's live code, ticking that
 *    they understand, and sending a summary with something in it.
 *  - A supporter sees only links made to them, and only until the copy ends.
 *  - Anyone who is not part of a link is told it was not found, and a code that does not exist,
 *    has ended or belongs to the person themselves gives the same answer, so nothing can be
 *    learned by guessing.
 */
import {
  CIRCLE_CODE_MS,
  CIRCLE_EXPIRY_MS,
  CIRCLE_LIMITS,
  type Ask,
  type Cheer,
  type CircleProfile,
  type CircleRole,
  type OwnCircleLink,
  type SupportedPerson,
  cleanCircleName,
  isAsk,
  isCheer,
  isCircleLinkId,
  isCircleRole,
  liveAsk,
  newCircleCode,
  normaliseCircleCode
} from "@/lib/circle";
import { CIRCLE_SECTIONS, type CircleExtras, sanitiseCircleExtras } from "@/lib/circle-extras";
import { type ShareSnapshot, hasContent, sanitiseSnapshot, toBase64Url } from "@/lib/share";

export type CircleProfileRecord = { uid: string; role: CircleRole; name: string; createdAt: number; updatedAt: number };
export type CircleCodeRecord = { code: string; uid: string; expiresAt: number };
export type CircleLinkRecord = {
  id: string;
  /** The person in recovery who chose to share. */
  personUid: string;
  /** The supporter they share with. */
  supporterUid: string;
  /** The name the person chose to be shown as. Never taken from their account. */
  label: string;
  /** What they ticked, so "Send an update" sends the same kinds of thing. */
  sections: string[];
  snapshot: ShareSnapshot;
  /** Records, coach use and chats, band events, if the person ticked any (`lib/circle-extras.ts`). */
  extras: CircleExtras | null;
  /** The person chose to have their own device send a fresh copy each time they open Recoverly. */
  autoUpdate: boolean;
  cheer: { key: Cheer; at: number } | null;
  /** The person's ask for support (`ASKS`), one of a few fixed messages, shown for `ASK_HOURS`. */
  ask: { key: Ask; at: number } | null;
  createdAt: number;
  updatedAt: number;
  expiresAt: number;
};

export interface CircleStore {
  getProfile(uid: string): Promise<CircleProfileRecord | null>;
  putProfile(record: CircleProfileRecord): Promise<void>;
  deleteProfile(uid: string): Promise<void>;

  /** `false` if the code is already taken. */
  createCode(record: CircleCodeRecord): Promise<boolean>;
  getCode(code: string): Promise<CircleCodeRecord | null>;
  listCodesFor(uid: string): Promise<CircleCodeRecord[]>;
  deleteCode(code: string): Promise<void>;

  /** `false` if the id is already taken. */
  createLink(record: CircleLinkRecord): Promise<boolean>;
  getLink(id: string): Promise<CircleLinkRecord | null>;
  putLink(record: CircleLinkRecord): Promise<void>;
  deleteLink(id: string): Promise<void>;
  listByPerson(uid: string): Promise<CircleLinkRecord[]>;
  listBySupporter(uid: string): Promise<CircleLinkRecord[]>;
}

export type ServiceResult<T> = { ok: true; value: T } | { ok: false; status: number; error: string };

const fail = (status: number, error: string): { ok: false; status: number; error: string } => ({ ok: false, status, error });
const notFound = () => fail(404, "not-found");

/** The largest summary we keep, as JSON. A real one is a few kilobytes. */
export const SNAPSHOT_MAX_CHARS = 24_000;
/** The largest set of extras we keep, as JSON: the most the cleaner lets through (300 records, 40 coach messages, 100 band events) fits inside. */
export const EXTRAS_MAX_CHARS = 120_000;

function newLinkId(): string {
  return toBase64Url(globalThis.crypto.getRandomValues(new Uint8Array(16)));
}

/**
 * The summary as it will be kept: rebuilt by the viewer's own cleaner, without the two parts
 * that belong to a clinic's team workspace only, and refused if it is empty or too large.
 */
export function cleanCircleSnapshot(input: unknown, options: { allowEmpty?: boolean } = {}): ShareSnapshot | null {
  const cleaned = sanitiseSnapshot(input);
  if (!cleaned) return null;
  delete cleaned.contact;
  delete cleaned.checkin;
  if (!options.allowEmpty && !hasContent(cleaned)) return null;
  if (JSON.stringify(cleaned).length > SNAPSHOT_MAX_CHARS) return null;
  return cleaned;
}

/**
 * The summary and the extras together, as they will be kept: refused if both are empty or
 * either is too large. Extras may be the only thing sent (for example, just the records).
 */
export function cleanCircleContent(snapshotInput: unknown, extrasInput: unknown): { snapshot: ShareSnapshot; extras: CircleExtras | null } | null {
  const snapshot = cleanCircleSnapshot(snapshotInput, { allowEmpty: true });
  if (!snapshot) return null;
  const extras = sanitiseCircleExtras(extrasInput);
  if (extras && JSON.stringify(extras).length > EXTRAS_MAX_CHARS) return null;
  if (!hasContent(snapshot) && !extras) return null;
  return { snapshot, extras };
}

function cleanSections(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return CIRCLE_SECTIONS.filter((section) => value.includes(section));
}

/** Remove what has ended. Housekeeping: a failure here must never fail the request. */
async function dropEnded(store: CircleStore, links: CircleLinkRecord[], now: number): Promise<CircleLinkRecord[]> {
  const live: CircleLinkRecord[] = [];
  for (const link of links) {
    if (link.expiresAt > now) live.push(link);
    else await store.deleteLink(link.id).catch(() => undefined);
  }
  return live;
}

// ─── The supporter's side ─────────────────────────────────────────────────

export type SupporterView = {
  profile: CircleProfile | null;
  code: { code: string; expiresAt: number } | null;
  people: SupportedPerson[];
};

export async function getSupporterView(store: CircleStore, uid: string, now: number): Promise<ServiceResult<SupporterView>> {
  const profile = await store.getProfile(uid);
  if (!profile) return { ok: true, value: { profile: null, code: null, people: [] } };

  const codes = await store.listCodesFor(uid);
  let code: SupporterView["code"] = null;
  for (const entry of codes) {
    if (entry.expiresAt <= now) await store.deleteCode(entry.code).catch(() => undefined);
    else if (!code || entry.expiresAt > code.expiresAt) code = { code: entry.code, expiresAt: entry.expiresAt };
  }

  const links = await dropEnded(store, await store.listBySupporter(uid), now);
  const people: SupportedPerson[] = [];
  for (const link of links) {
    // Cleaned again on the way out: what is shown never depends on what was stored being well-formed.
    const snapshot = sanitiseSnapshot(link.snapshot);
    if (!snapshot) continue;
    if (link.label) snapshot.label = link.label;
    const extras = sanitiseCircleExtras(link.extras);
    people.push({ id: link.id, snapshot, extras, updatedAt: link.updatedAt, expiresAt: link.expiresAt, cheer: link.cheer, ask: liveAsk(link.ask, now) });
  }
  people.sort((a, b) => b.updatedAt - a.updatedAt);

  return { ok: true, value: { profile: { role: profile.role, name: profile.name }, code, people } };
}

export async function saveProfile(store: CircleStore, uid: string, input: { role?: unknown; name?: unknown }, now: number): Promise<ServiceResult<CircleProfile>> {
  const name = cleanCircleName(input.name);
  if (!isCircleRole(input.role) || !name) return fail(400, "invalid");
  const existing = await store.getProfile(uid);
  await store.putProfile({ uid, role: input.role, name, createdAt: existing?.createdAt ?? now, updatedAt: now });
  return { ok: true, value: { role: input.role, name } };
}

/** A new link code for this supporter. Any earlier code stops working. */
export async function makeCode(store: CircleStore, uid: string, now: number): Promise<ServiceResult<{ code: string; expiresAt: number }>> {
  if (!(await store.getProfile(uid))) return fail(409, "no-profile");
  for (const entry of await store.listCodesFor(uid)) await store.deleteCode(entry.code);
  const expiresAt = now + CIRCLE_CODE_MS;
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = newCircleCode();
    if (await store.createCode({ code, uid, expiresAt })) return { ok: true, value: { code, expiresAt } };
  }
  return fail(500, "unavailable");
}

/** Stop the current code early. */
export async function cancelCodes(store: CircleStore, uid: string): Promise<ServiceResult<true>> {
  for (const entry of await store.listCodesFor(uid)) await store.deleteCode(entry.code);
  return { ok: true, value: true };
}

/** The supporter stops receiving updates from one person. Their copy is deleted. */
export async function removePerson(store: CircleStore, supporterUid: string, id: unknown): Promise<ServiceResult<true>> {
  if (!isCircleLinkId(id)) return notFound();
  const link = await store.getLink(id);
  if (!link || link.supporterUid !== supporterUid) return notFound();
  await store.deleteLink(id);
  return { ok: true, value: true };
}

/** One of the fixed kind messages, back to a person who shares with this supporter. */
export async function sendCheer(store: CircleStore, supporterUid: string, input: { id?: unknown; cheer?: unknown }, now: number): Promise<ServiceResult<true>> {
  if (!isCheer(input.cheer)) return fail(400, "invalid");
  if (!isCircleLinkId(input.id)) return notFound();
  const link = await store.getLink(input.id);
  if (!link || link.supporterUid !== supporterUid || link.expiresAt <= now) return notFound();
  await store.putLink({ ...link, cheer: { key: input.cheer, at: now } });
  return { ok: true, value: true };
}

// ─── The person's side ────────────────────────────────────────────────────

/** Whose code is this? The same "not found" for a code that never existed, has ended, or is the person's own. */
async function resolveCode(store: CircleStore, personUid: string, raw: unknown, now: number): Promise<CircleProfileRecord | null> {
  const code = normaliseCircleCode(raw);
  if (!code) return null;
  const entry = await store.getCode(code);
  if (!entry || entry.expiresAt <= now || entry.uid === personUid) return null;
  return store.getProfile(entry.uid);
}

export async function lookupCode(store: CircleStore, personUid: string, raw: unknown, now: number): Promise<ServiceResult<CircleProfile>> {
  const profile = await resolveCode(store, personUid, raw, now);
  if (!profile) return notFound();
  return { ok: true, value: { role: profile.role, name: profile.name } };
}

export type StartInput = { code?: unknown; label?: unknown; sections?: unknown; snapshot?: unknown; extras?: unknown; autoUpdate?: unknown; understood?: unknown };

/**
 * Start sharing with the supporter whose code this is. If the person already shares with them,
 * this is an update to that copy, not a second one.
 */
export async function startSharing(store: CircleStore, personUid: string, input: StartInput, now: number): Promise<ServiceResult<{ id: string; expiresAt: number }>> {
  if (input.understood !== true) return fail(400, "not-confirmed");
  const content = cleanCircleContent(input.snapshot, input.extras);
  if (!content) return fail(400, "invalid");
  const { snapshot, extras } = content;
  const autoUpdate = input.autoUpdate === true;
  const supporter = await resolveCode(store, personUid, input.code, now);
  if (!supporter) return notFound();

  const mine = await dropEnded(store, await store.listByPerson(personUid), now);
  const existing = mine.find((link) => link.supporterUid === supporter.uid);
  const label = cleanCircleName(input.label);
  const sections = cleanSections(input.sections);
  const expiresAt = now + CIRCLE_EXPIRY_MS;

  if (existing) {
    await store.putLink({ ...existing, label, sections, snapshot, extras, autoUpdate, updatedAt: now, expiresAt });
    return { ok: true, value: { id: existing.id, expiresAt } };
  }
  if (mine.length >= CIRCLE_LIMITS.supportersMax) return fail(409, "limit");
  const theirs = await dropEnded(store, await store.listBySupporter(supporter.uid), now);
  if (theirs.length >= CIRCLE_LIMITS.peopleMax) return fail(409, "full");

  for (let attempt = 0; attempt < 3; attempt++) {
    const id = newLinkId();
    const created = await store.createLink({ id, personUid, supporterUid: supporter.uid, label, sections, snapshot, extras, autoUpdate, cheer: null, ask: null, createdAt: now, updatedAt: now, expiresAt });
    if (created) return { ok: true, value: { id, expiresAt } };
  }
  return fail(500, "unavailable");
}

/** Send a fresh copy to someone the person already shares with. It replaces the old one. */
export async function updateSharing(
  store: CircleStore,
  personUid: string,
  input: { id?: unknown; label?: unknown; sections?: unknown; snapshot?: unknown; extras?: unknown; autoUpdate?: unknown },
  now: number
): Promise<ServiceResult<{ id: string; expiresAt: number }>> {
  if (!isCircleLinkId(input.id)) return notFound();
  const content = cleanCircleContent(input.snapshot, input.extras);
  if (!content) return fail(400, "invalid");
  const { snapshot, extras } = content;
  const link = await store.getLink(input.id);
  if (!link || link.personUid !== personUid || link.expiresAt <= now) return notFound();
  if (!(await store.getProfile(link.supporterUid))) return notFound();
  const expiresAt = now + CIRCLE_EXPIRY_MS;
  // An automatic update keeps the person's earlier choice; only a press can change it.
  const autoUpdate = typeof input.autoUpdate === "boolean" ? input.autoUpdate : link.autoUpdate;
  await store.putLink({ ...link, label: cleanCircleName(input.label), sections: cleanSections(input.sections), snapshot, extras, autoUpdate, updatedAt: now, expiresAt });
  return { ok: true, value: { id: link.id, expiresAt } };
}

/** Everyone this person shares with, newest first, with the name and role each account gives itself. */
export async function listOwnLinks(store: CircleStore, personUid: string, now: number): Promise<ServiceResult<OwnCircleLink[]>> {
  const live = await dropEnded(store, await store.listByPerson(personUid), now);
  const out: OwnCircleLink[] = [];
  for (const link of live) {
    const profile = await store.getProfile(link.supporterUid);
    if (!profile) {
      // The supporter's account is gone: so is the copy.
      await store.deleteLink(link.id).catch(() => undefined);
      continue;
    }
    out.push({ id: link.id, name: profile.name, role: profile.role, sections: link.sections, label: link.label, updatedAt: link.updatedAt, expiresAt: link.expiresAt, cheer: link.cheer, autoUpdate: link.autoUpdate, ask: liveAsk(link.ask, now) });
  }
  out.sort((a, b) => b.updatedAt - a.updatedAt);
  return { ok: true, value: out };
}

/**
 * The person asks everyone they share with for support, with one of the fixed asks (`ASKS`). It is
 * kept with each copy and shown to the supporter for `ASK_HOURS`. Nothing else is sent: no words of
 * their own, no location. "none" if they share with nobody, so the screen can say so.
 */
export async function askForSupport(store: CircleStore, personUid: string, input: { ask?: unknown }, now: number): Promise<ServiceResult<{ sent: number; at: number }>> {
  if (!isAsk(input.ask)) return fail(400, "invalid");
  const live = await dropEnded(store, await store.listByPerson(personUid), now);
  let sent = 0;
  for (const link of live) {
    if (!(await store.getProfile(link.supporterUid))) continue;
    await store.putLink({ ...link, ask: { key: input.ask, at: now } });
    sent++;
  }
  if (sent === 0) return fail(404, "none");
  return { ok: true, value: { sent, at: now } };
}

/** The person takes their ask back, from everyone at once. */
export async function clearAsk(store: CircleStore, personUid: string, now: number): Promise<ServiceResult<true>> {
  const live = await dropEnded(store, await store.listByPerson(personUid), now);
  for (const link of live) if (link.ask) await store.putLink({ ...link, ask: null });
  return { ok: true, value: true };
}

/** The person stops sharing with one supporter. The copy is deleted straight away. */
export async function stopSharing(store: CircleStore, personUid: string, id: unknown): Promise<ServiceResult<true>> {
  if (!isCircleLinkId(id)) return notFound();
  const link = await store.getLink(id);
  if (!link || link.personUid !== personUid) return notFound();
  await store.deleteLink(id);
  return { ok: true, value: true };
}

// ─── Account deletion ─────────────────────────────────────────────────────

/**
 * Everything this account has to do with supporters, on both sides: what it shared, what was
 * shared with it, its codes and its profile. Called when an account is deleted.
 */
export async function deleteAllCircleData(store: CircleStore, uid: string): Promise<number> {
  let removed = 0;
  for (const link of [...(await store.listByPerson(uid)), ...(await store.listBySupporter(uid))]) {
    await store.deleteLink(link.id);
    removed++;
  }
  for (const entry of await store.listCodesFor(uid)) await store.deleteCode(entry.code);
  await store.deleteProfile(uid);
  return removed;
}
