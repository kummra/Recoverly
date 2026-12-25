import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  device: null as null | { uid: string; deviceId: string; kind: string },
  saved: [] as string[],
  uid: "uid-1" as string | null
}));

vi.mock("@/lib/firebase-admin", () => ({
  isAdminConfigured: true,
  adminDb: {},
  adminAuth: {
    verifyIdToken: async () => {
      if (!state.uid) throw new Error("bad token");
      return { uid: state.uid };
    }
  }
}));
vi.mock("@/lib/device-auth", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/device-auth")>()),
  verifyDevice: async () => state.device
}));
vi.mock("@/lib/band-firestore", () => ({
  recordBandLive: async (_db: unknown, uid: string, deviceId: string, live: { bpm: number | null; alcohol: string }) => {
    state.saved.push(`${uid}/${deviceId}/${live.bpm}/${live.alcohol}`);
    return { alert: live.alcohol === "high" };
  },
  readBandLive: async (_db: unknown, uid: string) => [
    { deviceId: "dev", label: `band of ${uid}`, bpm: 80, alcohol: "clear", at: "2026-12-26T10:00:00.000Z" }
  ]
}));

import { GET, POST } from "@/app/api/device/live/route";

let n = 0;
function send(body: unknown, headers: Record<string, string> = { "x-device-id": `dev-${++n}`, authorization: "Bearer secret" }) {
  return POST(
    new NextRequest("https://recoverly.co.in/api/device/live", {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: JSON.stringify(body)
    })
  );
}

beforeEach(() => {
  state.device = { uid: "uid-1", deviceId: "dev", kind: "saiyam_band" };
  state.saved.length = 0;
  state.uid = "uid-1";
});

describe("POST /api/device/live", () => {
  it("saves a reading for the band's owner and says when alcohol is detected", async () => {
    const res = await send({ bpm: 76, alcohol: "high" });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, alert: true });
    expect(state.saved).toEqual(["uid-1/dev/76/high"]);
  });

  it("refuses missing credentials, a wrong token and a device that is not a band", async () => {
    expect((await send({ bpm: 70, alcohol: "clear" }, {})).status).toBe(401);
    state.device = null;
    expect((await send({ bpm: 70, alcohol: "clear" })).status).toBe(401);
    state.device = { uid: "uid-1", deviceId: "dev", kind: "sobriety_guardian" };
    expect((await send({ bpm: 70, alcohol: "clear" })).status).toBe(401);
    expect(state.saved).toEqual([]);
  });

  it("refuses a raw sensor number or anything else", async () => {
    expect((await send({ bpm: 70, alcohol: "clear", mq3: 1800 })).status).toBe(400);
    expect((await send({ bpm: 70 })).status).toBe(400);
    expect(state.saved).toEqual([]);
  });
});

describe("GET /api/device/live", () => {
  const get = (auth?: string) =>
    GET(new NextRequest("https://recoverly.co.in/api/device/live", { headers: auth ? { authorization: auth } : {} }));

  it("gives the signed-in person their bands' latest readings", async () => {
    const res = await get("Bearer good");
    expect(res.status).toBe(200);
    const body = (await res.json()) as { bands: Array<{ label: string; bpm: number }>; now: string };
    expect(body.bands[0]).toMatchObject({ label: "band of uid-1", bpm: 80 });
    expect(Date.parse(body.now)).not.toBeNaN();
  });

  it("refuses anyone not signed in", async () => {
    expect((await get()).status).toBe(401);
    state.uid = null;
    expect((await get("Bearer bad")).status).toBe(401);
  });
});
