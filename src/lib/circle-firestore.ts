/**
 * The real store for supporters (`lib/circle-service.ts`): three server-only Firestore
 * collections written and read with the Admin SDK. Firestore's default deny gives browsers no
 * access to any of them (like `shares` and `workspaceCopies`), so no rules change was needed and
 * none was made.
 *
 *  - `circleProfiles/{uid}`: `{ role, name, createdAt, updatedAt }`, what a supporter account
 *    calls itself.
 *  - `circleCodes/{CODE}`: `{ uid, expiresAt }`, a supporter's short-lived link code.
 *  - `circleLinks/{id}`: `{ personUid, supporterUid, label, sections, snapshot, extras, autoUpdate,
 *    cheer, ask, createdAt, updatedAt, expiresAt }`, the copy a person chose to share, and nothing else.
 *
 * Times are real timestamps, so a TTL policy on `circleLinks.expiresAt` and `circleCodes.expiresAt`
 * can be switched on later; until then ended copies are removed whenever either side lists them.
 * Only equality queries on one field are used, which Firestore indexes by itself.
 */
import type { Firestore } from "firebase-admin/firestore";

import { isAsk, isCheer, isCircleRole } from "@/lib/circle";
import type { CircleCodeRecord, CircleLinkRecord, CircleProfileRecord, CircleStore } from "@/lib/circle-service";
import { sanitiseCircleExtras } from "@/lib/circle-extras";
import { sanitiseSnapshot } from "@/lib/share";

export const CIRCLE_PROFILES = "circleProfiles";
export const CIRCLE_CODES = "circleCodes";
export const CIRCLE_LINKS = "circleLinks";

function millis(value: unknown): number {
  if (value instanceof Date) return value.getTime();
  if (typeof value === "number") return value;
  if (typeof value === "object" && value !== null && typeof (value as { toMillis?: unknown }).toMillis === "function") {
    return (value as { toMillis: () => number }).toMillis();
  }
  return 0;
}

function isAlreadyExists(error: unknown): boolean {
  const e = error as { code?: unknown; message?: unknown } | null;
  return e?.code === 6 || e?.code === "already-exists" || (typeof e?.message === "string" && /already exists|ALREADY_EXISTS/.test(e.message));
}

function toProfile(uid: string, data: Record<string, unknown> | undefined): CircleProfileRecord | null {
  if (!data || !isCircleRole(data.role) || typeof data.name !== "string") return null;
  return { uid, role: data.role, name: data.name, createdAt: millis(data.createdAt), updatedAt: millis(data.updatedAt) };
}

function toCode(code: string, data: Record<string, unknown> | undefined): CircleCodeRecord | null {
  if (!data || typeof data.uid !== "string") return null;
  return { code, uid: data.uid, expiresAt: millis(data.expiresAt) };
}

function toLink(id: string, data: Record<string, unknown> | undefined): CircleLinkRecord | null {
  if (!data || typeof data.personUid !== "string" || typeof data.supporterUid !== "string") return null;
  const snapshot = sanitiseSnapshot(data.snapshot);
  if (!snapshot) return null;
  const rawCheer = data.cheer as { key?: unknown; at?: unknown } | null | undefined;
  const cheer = rawCheer && isCheer(rawCheer.key) ? { key: rawCheer.key, at: millis(rawCheer.at) } : null;
  const rawAsk = data.ask as { key?: unknown; at?: unknown } | null | undefined;
  const ask = rawAsk && isAsk(rawAsk.key) ? { key: rawAsk.key, at: millis(rawAsk.at) } : null;
  return {
    id,
    personUid: data.personUid,
    supporterUid: data.supporterUid,
    label: typeof data.label === "string" ? data.label : "",
    sections: Array.isArray(data.sections) ? data.sections.filter((s): s is string => typeof s === "string") : [],
    snapshot,
    extras: sanitiseCircleExtras(data.extras),
    autoUpdate: data.autoUpdate === true,
    cheer,
    ask,
    createdAt: millis(data.createdAt),
    updatedAt: millis(data.updatedAt),
    expiresAt: millis(data.expiresAt)
  };
}

function linkData(record: CircleLinkRecord) {
  return {
    personUid: record.personUid,
    supporterUid: record.supporterUid,
    label: record.label,
    sections: record.sections,
    snapshot: record.snapshot,
    extras: record.extras ?? null,
    autoUpdate: record.autoUpdate,
    cheer: record.cheer ? { key: record.cheer.key, at: new Date(record.cheer.at) } : null,
    ask: record.ask ? { key: record.ask.key, at: new Date(record.ask.at) } : null,
    createdAt: new Date(record.createdAt),
    updatedAt: new Date(record.updatedAt),
    expiresAt: new Date(record.expiresAt)
  };
}

export function firestoreCircleStore(db: Firestore): CircleStore {
  const profiles = () => db.collection(CIRCLE_PROFILES);
  const codes = () => db.collection(CIRCLE_CODES);
  const links = () => db.collection(CIRCLE_LINKS);

  return {
    async getProfile(uid) {
      const doc = await profiles().doc(uid).get();
      return doc.exists ? toProfile(doc.id, doc.data()) : null;
    },
    async putProfile(record) {
      await profiles()
        .doc(record.uid)
        .set({ role: record.role, name: record.name, createdAt: new Date(record.createdAt), updatedAt: new Date(record.updatedAt) });
    },
    async deleteProfile(uid) {
      await profiles().doc(uid).delete();
    },

    async createCode(record) {
      try {
        await codes().doc(record.code).create({ uid: record.uid, expiresAt: new Date(record.expiresAt) });
        return true;
      } catch (error) {
        if (isAlreadyExists(error)) return false;
        throw error;
      }
    },
    async getCode(code) {
      const doc = await codes().doc(code).get();
      return doc.exists ? toCode(doc.id, doc.data()) : null;
    },
    async listCodesFor(uid) {
      const snapshot = await codes().where("uid", "==", uid).get();
      return snapshot.docs.map((doc) => toCode(doc.id, doc.data())).filter((r): r is CircleCodeRecord => r !== null);
    },
    async deleteCode(code) {
      await codes().doc(code).delete();
    },

    async createLink(record) {
      try {
        await links().doc(record.id).create(linkData(record));
        return true;
      } catch (error) {
        if (isAlreadyExists(error)) return false;
        throw error;
      }
    },
    async getLink(id) {
      const doc = await links().doc(id).get();
      return doc.exists ? toLink(doc.id, doc.data()) : null;
    },
    async putLink(record) {
      await links().doc(record.id).set(linkData(record));
    },
    async deleteLink(id) {
      await links().doc(id).delete();
    },
    async listByPerson(uid) {
      const snapshot = await links().where("personUid", "==", uid).get();
      return snapshot.docs.map((doc) => toLink(doc.id, doc.data())).filter((r): r is CircleLinkRecord => r !== null);
    },
    async listBySupporter(uid) {
      const snapshot = await links().where("supporterUid", "==", uid).get();
      return snapshot.docs.map((doc) => toLink(doc.id, doc.data())).filter((r): r is CircleLinkRecord => r !== null);
    }
  };
}
