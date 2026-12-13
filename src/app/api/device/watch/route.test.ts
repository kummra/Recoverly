import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

/** A small in-memory stand-in for the Firestore calls the route makes. */
const state = vi.hoisted(() => {
  type Doc = Record<string, unknown>;
  const data = new Map<string, Doc>();
  let auto = 0;
  const ts = (v: unknown) => (v && typeof v === "object" && "__ts" in (v as object) ? (v as { __ts: number }).__ts : v instanceof Date ? v.getTime() : Date.now());
  function docRef(path: string): any {
    return {
      id: path.split("/").pop(),
      collection: (name: string) => colRef(`${path}/${name}`),
      async set(value: Doc) { data.set(path, { ...value }); },
      async update(value: Doc) { data.set(path, { ...(data.get(path) ?? {}), ...value }); },
      async get() { const v = data.get(path); return { exists: Boolean(v), id: path.split("/").pop(), data: () => v }; }
    };
  }
  function colRef(path: string, filters: Array<(d: Doc) => boolean> = [], order: "asc" | "desc" = "asc", max = Infinity): any {
    return {
      doc: (id: string) => docRef(`${path}/${id}`),
      async add(value: Doc) { const id = `auto${++auto}`; data.set(`${path}/${id}`, { ...value, createdAt: new Date(Date.now() + auto) }); return { id }; },
      where: (_f: string, _op: string, v: { __ts: number }) => colRef(path, [...filters, (d) => ts(d.createdAt) >= v.__ts], order, max),
      orderBy: (_f: string, dir: "asc" | "desc" = "asc") => colRef(path, filters, dir, max),
      limit: (n: number) => colRef(path, filters, order, n),
      async get() {
        const rows = [...data.entries()]
          .filter(([k]) => k.startsWith(`${path}/`) && !k.slice(path.length + 1).includes("/"))
          .map(([k, v]) => ({ id: k.split("/").pop(), data: () => v, v }))
          .filter((r) => filters.every((f) => f(r.v)))
          .sort((a, b) => (ts(a.v.createdAt) as number) - (ts(b.v.createdAt) as number));
        if (order === "desc") rows.reverse();
        return { docs: rows.slice(0, max) };
      }
    };
  }
  return {
    data,
    db: { collection: (name: string) => colRef(name) },
    device: null as null | { uid: string; deviceId: string; kind: string },
    links: [] as Array<{ name: string; role: string; cheer: { key: string; at: number } | null; ask: { key: string; at: number } | null }>,
    asked: [] as string[],
    reply: "One hour at a time. You've got this.",
    groqCalls: 0
  };
});

vi.mock("firebase-admin/firestore", () => {
  class Timestamp {
    constructor(public __ts: number) {}
    static fromMillis(ms: number) { return new Timestamp(ms); }
    toMillis() { return this.__ts; }
  }
  return { Timestamp, FieldValue: { serverTimestamp: () => new Date() } };
});
vi.mock("@/lib/firebase-admin", () => ({ isAdminConfigured: true, get adminDb() { return state.db; }, adminAuth: {} }));
vi.mock("@/lib/device-auth", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/device-auth")>()),
  verifyDevice: async () => state.device
}));
vi.mock("@/lib/oracle-storage", () => ({
  syncDrinkRecord: async () => undefined,
  syncCravingEvent: async () => undefined,
  syncAuditResult: async () => undefined,
  syncChatSession: async () => undefined,
  syncChatMessage: async () => undefined
}));
vi.mock("@/lib/circle-firestore", () => ({ firestoreCircleStore: () => ({}) }));
vi.mock("@/lib/circle-service", () => ({
  listOwnLinks: async () => ({ ok: true, value: state.links }),
  askForSupport: async (_s: unknown, _uid: string, input: { ask: string }, now: number) => {
    state.asked.push(input.ask);
    return state.links.length ? { ok: true, value: { sent: state.links.length, at: now } } : { ok: false, status: 404, error: "none" };
  },
  clearAsk: async () => { state.asked.push("none"); return { ok: true, value: true }; }
}));
vi.mock("@/lib/org/server", () => ({
  directory: {
    findProgramme: async (code: string) =>
      code === "ACME2026" ? { name: "Acme Wellbeing", welcome: { en: "We’re here for you." }, contacts: [{ label: "Helpline", phone: "1800123456" }] } : null
  }
}));
vi.mock("groq-sdk", () => ({
  default: class {
    chat = { completions: { create: async () => { state.groqCalls++; return { choices: [{ message: { content: `<think>x</think>${state.reply}` } }] }; } } };
  }
}));

import { POST } from "@/app/api/device/watch/route";

let n = 0;
function send(body: unknown, headers: Record<string, string> = { "x-device-id": `dev-${++n}`, authorization: "Bearer secret" }) {
  return POST(
    new NextRequest("https://recoverly.co.in/api/device/watch", {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: JSON.stringify(body)
    })
  );
}
const lines = async (res: Response) => (await res.text()).trim().split("\n");
const at = Math.floor(Date.now() / 1000) - 3600;

beforeEach(() => {
  state.data.clear();
  state.device = { uid: "uid-1", deviceId: "dev-abc", kind: "saiyam_band" };
  state.links = [];
  state.asked.length = 0;
  state.groqCalls = 0;
  process.env.GROQ_API_KEY = "test";
});

describe("POST /api/device/watch", () => {
  it("refuses a request without device credentials, a wrong token, or a device that is not a band", async () => {
    expect((await send({ action: "sync" }, {})).status).toBe(401);
    state.device = null;
    expect((await send({ action: "sync" })).status).toBe(401);
    state.device = { uid: "uid-1", deviceId: "dev", kind: "sobriety_guardian" };
    expect((await send({ action: "sync" })).status).toBe(401);
  });

  it("refuses anything outside the fixed shapes", async () => {
    expect((await send({ action: "sync", lat: 28.4 })).status).toBe(400);
    expect((await send({ action: "delete" })).status).toBe(400);
  });

  it("saves what the band logged under the band's own ids and sends back the watch's view", async () => {
    state.data.set("users/uid-1", { goalType: "quit", goalWeeklyMl: 0, displayName: "Sam", motivation: "For my kids" });
    state.data.set("users/uid-1/drinkRecords/phone1", { quantity: 60, type: "whiskey", mood: "stressed", createdAt: new Date((at - 86_400) * 1000) });
    const body = {
      action: "sync",
      drinks: [{ id: "d1", at, ml: 330, type: "beer", mood: "social pressure" }],
      cravings: [{ id: "c1", at, intensity: 4, outcome: "passed", secs: 240 }],
      audits: [{ id: "a1", at, answers: [4, 4, 4, 4, 4, 4, 4, 4, 2, 2] }]
    };
    const res = await send(body);
    expect(res.status).toBe(200);
    const out = await lines(res);
    expect(out[0]).toBe("OK");
    expect(out[out.length - 1]).toBe("END");
    expect(out).toContain("P\tquit\t0\tSam\tFor my kids");
    // Both drinks, oldest first: the one from the phone and the one from the band.
    const drinks = out.filter((l) => l.startsWith("D\t"));
    expect(drinks).toEqual([`D\t${at - 86_400}\t60\t2\tstressed`, `D\t${at}\t330\t0\tsocial pressure`]);
    expect(out).toContain(`C\t${at}\t4\t0\t240`);
    // The server scores the self-check itself: 8 x 4, plus 4 and 4 for the last two = 40, possible dependence.
    expect(out).toContain(`A\t${at}\t40\t3`);
    expect(state.data.get("users/uid-1/auditResults/watch-devabc-a1")).toMatchObject({ score: 40, zone: "possible-dependence" });

    // Sending the same records again (the band never got the answer) makes no copies.
    await send(body);
    const saved = [...state.data.keys()].filter((k) => k.startsWith("users/uid-1/drinkRecords/"));
    expect(saved.sort()).toEqual(["users/uid-1/drinkRecords/phone1", "users/uid-1/drinkRecords/watch-devabc-d1"]);
  });

  it("sends supporters' names, roles and fixed messages, and the person's ask", async () => {
    state.links = [
      { name: "Priya", role: "family", cheer: { key: "proud", at: at * 1000 }, ask: { key: "call", at: at * 1000 } },
      { name: "Dr Mehta", role: "doctor", cheer: null, ask: null }
    ];
    const out = await lines(await send({ action: "sync" }));
    expect(out).toContain(`S\tPriya\t0\t0\t${at}`);
    expect(out).toContain("S\tDr Mehta\t2\t-1\t0");
    expect(out).toContain(`K\t0\t${at}\t1\t2`);
  });

  it("sends a programme's card in letters the band can draw", async () => {
    const out = await lines(await send({ action: "sync", programme: "acme2026" }));
    expect(out).toContain("G\tAcme Wellbeing\tWe're here for you.");
    expect(out).toContain("H\tHelpline\t1800123456");
  });

  it("asks everyone for support, or takes it back", async () => {
    expect((await send({ action: "ask", ask: "call" })).status).toBe(404);
    state.links = [{ name: "Priya", role: "family", cheer: null, ask: null }];
    const out = await lines(await send({ action: "ask", ask: "company" }));
    expect(out[1]).toMatch(/^K\t1\t\d+\t1\t1$/);
    await send({ action: "ask", ask: "none" });
    expect(state.asked).toEqual(["call", "company", "none"]);
  });

  it("gets a short coach reply without the model's private thinking, and saves the chat", async () => {
    const out = await lines(await send({ action: "coach", text: "I'm craving a drink" }));
    expect(out[1]).toMatch(/^R\t[0-9a-f-]{36}\tOne hour at a time\. You've got this\.$/);
    const messages = [...state.data.keys()].filter((k) => k.includes("/aiChats/") && k.includes("/messages/"));
    expect(messages).toHaveLength(2);
  });

  it("always leads with real help for someone in crisis, even when the coach is down", async () => {
    delete process.env.GROQ_API_KEY;
    const res = await send({ action: "coach", text: "I want to kill myself" });
    expect(res.status).toBe(200);
    const out = await lines(res);
    expect(out[1]).toContain("Tele-MANAS");
    expect((await send({ action: "coach", text: "hello" })).status).toBe(503);
  });
});
