import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  device: null as null | { uid: string; deviceId: string; kind: string },
  saved: [] as string[]
}));

vi.mock("@/lib/firebase-admin", () => ({ isAdminConfigured: true, adminDb: {}, adminAuth: {} }));
vi.mock("@/lib/device-auth", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/device-auth")>()),
  verifyDevice: async () => state.device
}));
vi.mock("@/lib/band-firestore", () => ({
  recordBandEvent: async (_db: unknown, uid: string, deviceId: string, event: string) => {
    state.saved.push(`${uid}/${deviceId}/${event}`);
    return "event-1";
  }
}));

import { POST } from "@/app/api/device/event/route";

let n = 0;
function send(body: unknown, headers: Record<string, string> = { "x-device-id": `dev-${++n}`, authorization: "Bearer secret" }) {
  return POST(
    new NextRequest("https://recoverly.co.in/api/device/event", {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: JSON.stringify(body)
    })
  );
}

beforeEach(() => {
  state.device = { uid: "uid-1", deviceId: "dev", kind: "saiyam_band" };
  state.saved.length = 0;
});

describe("POST /api/device/event", () => {
  it("saves a known event for the band's owner", async () => {
    const res = await send({ event: "sos" });
    expect(res.status).toBe(200);
    expect(state.saved).toEqual(["uid-1/dev/sos"]);
  });

  it("refuses a request without device credentials", async () => {
    expect((await send({ event: "sos" }, {})).status).toBe(401);
    expect(state.saved).toEqual([]);
  });

  it("refuses an unknown device or a wrong token", async () => {
    state.device = null;
    expect((await send({ event: "sos" })).status).toBe(401);
    expect(state.saved).toEqual([]);
  });

  it("refuses a device that is not a Saiyam band", async () => {
    state.device = { uid: "uid-1", deviceId: "dev", kind: "sobriety_guardian" };
    expect((await send({ event: "sos" })).status).toBe(401);
  });

  it("refuses an unknown event, or one carrying anything else such as a location", async () => {
    expect((await send({ event: "party" })).status).toBe(400);
    expect((await send({ event: "sos", lat: 28.4 })).status).toBe(400);
    expect(state.saved).toEqual([]);
  });
});
