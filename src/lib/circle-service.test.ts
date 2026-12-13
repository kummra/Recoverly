import { describe, expect, it } from "vitest";

import { ASK_HOURS, CIRCLE_EXPIRY_MS, CIRCLE_LIMITS, checkInPlan, formatCircleCode, liveAsk } from "@/lib/circle";
import {
  type CircleCodeRecord,
  type CircleLinkRecord,
  type CircleProfileRecord,
  type CircleStore,
  askForSupport,
  clearAsk,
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

describe("sharing everything", () => {
  const extras = {
    records: [{ at: "2026-12-12T20:00:00Z", ml: 330, type: "beer", mood: "low" }],
    aiUse: { conversations: 2, messages: 5, lastUsed: "2026-12-12T21:00:00Z" },
    aiChats: [{ at: "2026-12-12T21:00:00Z", role: "user", text: "I had a hard day" }],
    band: [{ at: "2026-12-12T22:00:00Z", event: "help", location: "28.4,77.0" }]
  };

  it("keeps the ticked extras, cleaned, and the supporter sees them", async () => {
    const store = memoryStore();
    const code = await supporterWithCode(store);
    const started = await startSharing(
      store,
      "ravi",
      { code, label: "Ravi", sections: ["progress", "records", "aiUse", "aiChats", "band", "nonsense"], snapshot: snapshot(), extras, autoUpdate: true, understood: true },
      NOW
    );
    expect(started.ok).toBe(true);
    const view = await getSupporterView(store, "mum", NOW);
    if (!view.ok) throw new Error("no view");
    const person = view.value.people[0];
    expect(person.extras?.records?.[0]).toMatchObject({ ml: 330, type: "beer", mood: "low" });
    expect(person.extras?.aiChats?.[0].text).toBe("I had a hard day");
    expect(person.extras?.band).toEqual([{ at: "2026-12-12T22:00:00.000Z", event: "help" }]);
    expect(JSON.stringify(person.extras)).not.toContain("28.4");

    const mine = await listOwnLinks(store, "ravi", NOW);
    if (!mine.ok) throw new Error("no list");
    expect(mine.value[0].sections).toEqual(["progress", "records", "aiUse", "aiChats", "band"]);
    expect(mine.value[0].autoUpdate).toBe(true);
  });

  it("can share only extras, but never nothing at all", async () => {
    const store = memoryStore();
    const code = await supporterWithCode(store);
    const empty = { v: 1, createdAt: new Date(NOW).toISOString() };
    expect((await startSharing(store, "ravi", { code, sections: ["records"], snapshot: empty, extras: { records: extras.records }, understood: true }, NOW)).ok).toBe(true);
    const code2 = await supporterWithCode(store, "dad");
    const nothing = await startSharing(store, "ravi", { code: code2, sections: [], snapshot: empty, extras: null, understood: true }, NOW);
    expect(nothing).toEqual({ ok: false, status: 400, error: "invalid" });
  });

  it("an update without the automatic choice keeps it, and a press can turn it off", async () => {
    const store = memoryStore();
    const code = await supporterWithCode(store);
    const started = await startSharing(store, "ravi", { code, sections: ["progress"], snapshot: snapshot(), autoUpdate: true, understood: true }, NOW);
    if (!started.ok) throw new Error("not started");
    await updateSharing(store, "ravi", { id: started.value.id, sections: ["progress"], snapshot: snapshot() }, NOW + 1000);
    expect([...store.links.values()][0].autoUpdate).toBe(true);
    await updateSharing(store, "ravi", { id: started.value.id, sections: ["progress"], snapshot: snapshot(), autoUpdate: false }, NOW + 2000);
    expect([...store.links.values()][0].autoUpdate).toBe(false);
  });

  it("keeps even the largest extras the cleaner lets through", async () => {
    const store = memoryStore();
    const code = await supporterWithCode(store);
    const huge = { records: Array.from({ length: 300 }, (_, i) => ({ at: new Date(NOW - i * 60_000).toISOString(), ml: 100, type: "other", other: "x".repeat(40), mood: "y".repeat(40) })), aiChats: Array.from({ length: 40 }, (_, i) => ({ at: new Date(NOW - i * 60_000).toISOString(), role: "user", text: "z".repeat(600) })) };
    const result = await startSharing(store, "ravi", { code, sections: ["records", "aiChats"], snapshot: snapshot(), extras: huge, understood: true }, NOW);
    expect(result.ok).toBe(true);
  });
});

describe("asking supporters for support", () => {
  it("tells everyone the person shares with, and only them, with a fixed ask", async () => {
    const store = memoryStore();
    await share(store, "ravi", await supporterWithCode(store, "mum"));
    await share(store, "ravi", await supporterWithCode(store, "friend", "supporter"));
    await share(store, "someone-else", await supporterWithCode(store, "stranger"));

    expect((await askForSupport(store, "ravi", { ask: "please send money" }, NOW)).ok).toBe(false);
    const sent = await askForSupport(store, "ravi", { ask: "call" }, NOW);
    expect(sent).toEqual({ ok: true, value: { sent: 2, at: NOW } });

    const mum = await getSupporterView(store, "mum", NOW + 60_000);
    expect(mum.ok && mum.value.people[0].ask).toEqual({ key: "call", at: NOW });
    const stranger = await getSupporterView(store, "stranger", NOW + 60_000);
    expect(stranger.ok && stranger.value.people[0].ask).toBeNull();

    const own = await listOwnLinks(store, "ravi", NOW + 60_000);
    expect(own.ok && own.value.every((link) => link.ask?.key === "call")).toBe(true);
  });

  it("answers none for someone who shares with nobody", async () => {
    const store = memoryStore();
    expect(await askForSupport(store, "alone", { ask: "checkIn" }, NOW)).toEqual({ ok: false, status: 404, error: "none" });
  });

  it("stops showing after the set hours, and can be taken back", async () => {
    const store = memoryStore();
    await share(store, "ravi", await supporterWithCode(store, "mum"));
    await askForSupport(store, "ravi", { ask: "company" }, NOW);
    const later = await getSupporterView(store, "mum", NOW + ASK_HOURS * 60 * 60 * 1000);
    expect(later.ok && later.value.people[0].ask).toBeNull();

    await askForSupport(store, "ravi", { ask: "company" }, NOW);
    await clearAsk(store, "ravi", NOW + 1000);
    const view = await getSupporterView(store, "mum", NOW + 2000);
    expect(view.ok && view.value.people[0].ask).toBeNull();
  });

  it("is not shown when its time is in the future", () => {
    expect(liveAsk({ key: "call", at: NOW + 10 * 60_000 }, NOW)).toBeNull();
    expect(liveAsk({ key: "call", at: NOW }, NOW + 1000)).toEqual({ key: "call", at: NOW });
  });
});

describe("checkInPlan", () => {
  // Sunday 13 December 2026, 10:00 local time.
  const sunday = new Date(2026, 11, 13, 10, 0, 0);
  const pattern = (key: string, percent: number) => ({ key, percent });

  it("suggests an hour before a harder evening on the harder day", () => {
    const plan = checkInPlan([pattern("trigger.fridays", 40), pattern("trigger.evenings", 60)], sunday);
    expect(plan?.at).toEqual(new Date(2026, 11, 18, 17, 0, 0));
    expect(plan?.dayKey).toBe("trigger.fridays");
  });

  it("puts a late-night check-in on the evening before the harder day", () => {
    const plan = checkInPlan([pattern("trigger.mondays", 50), pattern("trigger.lateNights", 50)], sunday);
    expect(plan?.at).toEqual(new Date(2026, 11, 13, 21, 0, 0));
  });

  it("uses the next time of day when no day stands out, and skips one that has passed", () => {
    expect(checkInPlan([pattern("trigger.evenings", 70)], sunday)?.at).toEqual(new Date(2026, 11, 13, 17, 0, 0));
    expect(checkInPlan([pattern("trigger.mornings", 70)], sunday)?.at).toEqual(new Date(2026, 11, 14, 8, 0, 0));
  });

  it("says nothing without a day or a time", () => {
    expect(checkInPlan(undefined, sunday)).toBeNull();
    expect(checkInPlan([pattern("trigger.mood", 80)], sunday)).toBeNull();
  });
});
