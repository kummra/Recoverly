import { describe, expect, it } from "vitest";

import { CIRCLE_EXPIRY_MS, CIRCLE_LIMITS, formatCircleCode } from "@/lib/circle";
import {
  type CircleCodeRecord,
  type CircleLinkRecord,
  type CircleProfileRecord,
  type CircleStore,
  cleanCircleSnapshot,
  deleteAllCircleData,
  getSupporterView,
  listOwnLinks,
  lookupCode,
  makeCode,
  removePerson,
  saveProfile,
  sendCheer,
  startSharing,
  stopSharing,
  updateSharing
} from "@/lib/circle-service";

function memoryStore(): CircleStore & { links: Map<string, CircleLinkRecord>; codes: Map<string, CircleCodeRecord>; profiles: Map<string, CircleProfileRecord> } {
  const profiles = new Map<string, CircleProfileRecord>();
  const codes = new Map<string, CircleCodeRecord>();
  const links = new Map<string, CircleLinkRecord>();
  const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
  return {
    profiles,
    codes,
    links,
    async getProfile(uid) {
      return profiles.has(uid) ? copy(profiles.get(uid)!) : null;
    },
    async putProfile(record) {
      profiles.set(record.uid, copy(record));
    },
    async deleteProfile(uid) {
      profiles.delete(uid);
    },
    async createCode(record) {
      if (codes.has(record.code)) return false;
      codes.set(record.code, copy(record));
      return true;
    },
    async getCode(code) {
      return codes.has(code) ? copy(codes.get(code)!) : null;
    },
    async listCodesFor(uid) {
      return [...codes.values()].filter((c) => c.uid === uid).map(copy);
    },
    async deleteCode(code) {
      codes.delete(code);
    },
    async createLink(record) {
      if (links.has(record.id)) return false;
      links.set(record.id, copy(record));
      return true;
    },
    async getLink(id) {
      return links.has(id) ? copy(links.get(id)!) : null;
    },
    async putLink(record) {
      links.set(record.id, copy(record));
    },
    async deleteLink(id) {
      links.delete(id);
    },
    async listByPerson(uid) {
      return [...links.values()].filter((l) => l.personUid === uid).map(copy);
    },
    async listBySupporter(uid) {
      return [...links.values()].filter((l) => l.supporterUid === uid).map(copy);
    }
  };
}

const NOW = Date.UTC(2026, 11, 13, 10, 0, 0);
const snapshot = (extra: Record<string, unknown> = {}) => ({
  v: 1,
  createdAt: new Date(NOW).toISOString(),
  progress: { since: "2026-11-01", checkIns: 12, monthMl: 600, previousMonthMl: 900, dailyAverageMl: 20, currentStreakDays: 4, longestStreakDays: 9, freeDaysThisMonth: 8, daysThisMonth: 13, weeklyGoalMl: null },
  ...extra
});

async function supporterWithCode(store: CircleStore, uid = "mum", role = "family") {
  await saveProfile(store, uid, { role, name: "Asha" }, NOW);
  const made = await makeCode(store, uid, NOW);
  if (!made.ok) throw new Error("no code");
  return made.value.code;
}

async function share(store: CircleStore, person: string, code: string, now = NOW) {
  return startSharing(store, person, { code, label: "Ravi", sections: ["progress"], snapshot: snapshot(), understood: true }, now);
}

describe("a supporter's profile and code", () => {
  it("keeps only a known role and a cleaned name", async () => {
    const store = memoryStore();
    expect((await saveProfile(store, "u", { role: "boss", name: "X" }, NOW)).ok).toBe(false);
    expect((await saveProfile(store, "u", { role: "doctor", name: "   " }, NOW)).ok).toBe(false);
    const saved = await saveProfile(store, "u", { role: "doctor", name: "  Dr\u0000  Mehta  " }, NOW);
    expect(saved).toEqual({ ok: true, value: { role: "doctor", name: "Dr Mehta" } });
  });

  it("needs a profile before a code, and a new code replaces the old one", async () => {
    const store = memoryStore();
    expect((await makeCode(store, "u", NOW)).ok).toBe(false);
    await saveProfile(store, "u", { role: "supporter", name: "Sam" }, NOW);
    const first = await makeCode(store, "u", NOW);
    const second = await makeCode(store, "u", NOW);
    expect(first.ok && second.ok).toBe(true);
    expect(store.codes.size).toBe(1);
    if (second.ok) expect(second.value.expiresAt).toBe(NOW + CIRCLE_LIMITS.codeHours * 3_600_000);
  });

  it("a fresh account has nothing to see", async () => {
    const view = await getSupporterView(memoryStore(), "nobody", NOW);
    expect(view).toEqual({ ok: true, value: { profile: null, code: null, people: [] } });
  });
});

describe("looking up and starting", () => {
  it("shows whose code it is, typed in any case and with the dash", async () => {
    const store = memoryStore();
    const code = await supporterWithCode(store);
    const found = await lookupCode(store, "ravi", formatCircleCode(code).toLowerCase(), NOW);
    expect(found).toEqual({ ok: true, value: { role: "family", name: "Asha" } });
  });

  it("gives the same not-found for a wrong code, an ended code and the person's own code", async () => {
    const store = memoryStore();
    const code = await supporterWithCode(store);
    expect(await lookupCode(store, "ravi", "ZZZZZZZZ", NOW)).toEqual({ ok: false, status: 404, error: "not-found" });
    expect(await lookupCode(store, "mum", code, NOW)).toEqual({ ok: false, status: 404, error: "not-found" });
    expect(await lookupCode(store, "ravi", code, NOW + CIRCLE_LIMITS.codeHours * 3_600_000)).toEqual({ ok: false, status: 404, error: "not-found" });
  });

  it("will not start without the person's own 'I understand', or with nothing in the summary", async () => {
    const store = memoryStore();
    const code = await supporterWithCode(store);
    expect((await startSharing(store, "ravi", { code, snapshot: snapshot(), understood: "yes" }, NOW)).ok).toBe(false);
    expect((await startSharing(store, "ravi", { code, snapshot: { v: 1, createdAt: new Date(NOW).toISOString() }, understood: true }, NOW)).ok).toBe(false);
    expect(store.links.size).toBe(0);
  });

  it("keeps the cleaned summary and never the team-only parts", async () => {
    const store = memoryStore();
    const code = await supporterWithCode(store);
    const started = await startSharing(store, "ravi", { code, label: "Ravi", sections: ["progress", "bogus"], snapshot: snapshot({ contact: { note: "call me" }, checkin: [{ q: "q", a: "a" }], email: "x@y" }), understood: true }, NOW);
    expect(started.ok).toBe(true);
    const [link] = [...store.links.values()];
    expect(link.sections).toEqual(["progress"]);
    expect(link.snapshot.contact).toBeUndefined();
    expect(link.snapshot.checkin).toBeUndefined();
    expect(JSON.stringify(link.snapshot)).not.toContain("x@y");
    expect(link.expiresAt).toBe(NOW + CIRCLE_EXPIRY_MS);
  });

  it("sharing again with the same supporter updates the one copy", async () => {
    const store = memoryStore();
    const code = await supporterWithCode(store);
    await share(store, "ravi", code);
    await share(store, "ravi", code, NOW + 1000);
    expect(store.links.size).toBe(1);
  });

  it(`stops at ${CIRCLE_LIMITS.supportersMax} supporters`, async () => {
    const store = memoryStore();
    for (let i = 0; i < CIRCLE_LIMITS.supportersMax; i++) {
      const code = await supporterWithCode(store, `s${i}`);
      expect((await share(store, "ravi", code)).ok).toBe(true);
    }
    const extra = await supporterWithCode(store, "one-more");
    expect(await share(store, "ravi", extra)).toEqual({ ok: false, status: 409, error: "limit" });
  });
});

describe("what each side sees", () => {
  it("the supporter sees only what was sent to them, under the name the person chose", async () => {
    const store = memoryStore();
    const code = await supporterWithCode(store);
    await share(store, "ravi", code);
    const other = await supporterWithCode(store, "stranger");
    await share(store, "priya", other);

    const view = await getSupporterView(store, "mum", NOW);
    expect(view.ok).toBe(true);
    if (!view.ok) return;
    expect(view.value.people).toHaveLength(1);
    expect(view.value.people[0].snapshot.label).toBe("Ravi");
    expect(view.value.people[0].snapshot.progress?.monthMl).toBe(600);
  });

  it("the copy ends by itself and is then deleted", async () => {
    const store = memoryStore();
    const code = await supporterWithCode(store);
    await share(store, "ravi", code);
    const later = NOW + CIRCLE_EXPIRY_MS + 1;
    const view = await getSupporterView(store, "mum", later);
    expect(view.ok && view.value.people).toEqual([]);
    expect(store.links.size).toBe(0);
  });

  it("the person sees each supporter's name, role and latest kind message", async () => {
    const store = memoryStore();
    const code = await supporterWithCode(store, "doc", "doctor");
    const started = await share(store, "ravi", code);
    if (!started.ok) throw new Error("not started");
    expect((await sendCheer(store, "doc", { id: started.value.id, cheer: "proud" }, NOW + 5)).ok).toBe(true);
    expect((await sendCheer(store, "doc", { id: started.value.id, cheer: "anything I like" }, NOW)).ok).toBe(false);
    const mine = await listOwnLinks(store, "ravi", NOW);
    expect(mine.ok && mine.value[0]).toMatchObject({ name: "Asha", role: "doctor", cheer: { key: "proud", at: NOW + 5 } });
  });

  it("an update replaces the copy and gives it another full period", async () => {
    const store = memoryStore();
    const code = await supporterWithCode(store);
    const started = await share(store, "ravi", code);
    if (!started.ok) throw new Error("not started");
    const later = NOW + 10 * 86_400_000;
    const updated = await updateSharing(store, "ravi", { id: started.value.id, label: "R", sections: ["progress"], snapshot: snapshot() }, later);
    expect(updated.ok && updated.value.expiresAt).toBe(later + CIRCLE_EXPIRY_MS);
    // Someone else cannot update it.
    expect((await updateSharing(store, "mum", { id: started.value.id, snapshot: snapshot() }, later)).ok).toBe(false);
  });
});

describe("ending it", () => {
  it("the person can stop, and only the person or the supporter can end a link", async () => {
    const store = memoryStore();
    const code = await supporterWithCode(store);
    const started = await share(store, "ravi", code);
    if (!started.ok) throw new Error("not started");
    expect(await stopSharing(store, "stranger", started.value.id)).toEqual({ ok: false, status: 404, error: "not-found" });
    expect(await removePerson(store, "ravi", started.value.id)).toEqual({ ok: false, status: 404, error: "not-found" });
    expect((await stopSharing(store, "ravi", started.value.id)).ok).toBe(true);
    expect(store.links.size).toBe(0);
  });

  it("the supporter can stop receiving, which deletes the copy", async () => {
    const store = memoryStore();
    const code = await supporterWithCode(store);
    const started = await share(store, "ravi", code);
    if (!started.ok) throw new Error("not started");
    expect((await removePerson(store, "mum", started.value.id)).ok).toBe(true);
    expect(store.links.size).toBe(0);
  });

  it("deleting either account deletes every copy on both sides, the codes and the profile", async () => {
    const store = memoryStore();
    const code = await supporterWithCode(store);
    await share(store, "ravi", code);
    const other = await supporterWithCode(store, "friend", "supporter");
    await share(store, "ravi", other);
    expect(await deleteAllCircleData(store, "mum")).toBe(1);
    expect(store.profiles.has("mum")).toBe(false);
    expect([...store.codes.values()].some((c) => c.uid === "mum")).toBe(false);
    expect(await deleteAllCircleData(store, "ravi")).toBe(1);
    expect(store.links.size).toBe(0);
  });

  it("a copy whose supporter account is gone is not listed, and is deleted", async () => {
    const store = memoryStore();
    const code = await supporterWithCode(store);
    await share(store, "ravi", code);
    store.profiles.delete("mum");
    const mine = await listOwnLinks(store, "ravi", NOW);
    expect(mine.ok && mine.value).toEqual([]);
    expect(store.links.size).toBe(0);
  });
});

describe("cleanCircleSnapshot", () => {
  it("refuses something that is not a summary, or is too large", () => {
    expect(cleanCircleSnapshot({ hello: "world" })).toBeNull();
    expect(cleanCircleSnapshot(snapshot({ note: "x".repeat(1000), why: "y" }))).not.toBeNull();
  });
});
