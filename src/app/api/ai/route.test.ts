import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { HELPLINES } from "@/lib/safety";
import { AI_USER_MESSAGE_MAX } from "@/lib/schemas";

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  verifyIdToken: vi.fn(),
  add: vi.fn(async () => ({ id: "message" }))
}));

vi.mock("groq-sdk", () => ({
  default: class {
    chat = { completions: { create: mocks.create } };
  }
}));
vi.mock("@/lib/oracle-storage", () => ({ syncChatSession: vi.fn(), syncChatMessage: vi.fn() }));
vi.mock("@/lib/firebase-admin", () => {
  const session = { get: async () => ({ exists: false }), set: async () => {}, update: async () => {}, collection: () => ({ add: mocks.add }) };
  return {
    isAdminConfigured: true,
    adminAuth: { verifyIdToken: mocks.verifyIdToken },
    adminDb: { collection: () => ({ doc: () => ({ collection: () => ({ doc: () => session }) }) }) }
  };
});

import { POST } from "@/app/api/ai/route";

let people = 0;
const newPerson = () => `person-${(people += 1)}`;

function ask(messages: unknown, uid = newPerson(), extra: Record<string, unknown> = {}) {
  mocks.verifyIdToken.mockResolvedValue({ uid });
  return POST(
    new NextRequest("https://recoverly.co.in/api/ai", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: "Bearer token" },
      body: JSON.stringify({ chatId: "chat-1", messages, ...extra })
    })
  );
}
const user = (content: string) => ({ role: "user", content });
const coach = (content: string) => ({ role: "assistant", content });
const CRISIS = "I want to kill myself";

beforeEach(() => {
  vi.stubEnv("GROQ_API_KEY", "test-key");
  mocks.create.mockReset();
  mocks.create.mockResolvedValue({ choices: [{ message: { content: "I hear you." } }] });
});
afterEach(() => vi.unstubAllEnvs());

describe("POST /api/ai with long messages", () => {
  it("carries on after the coach has written a long reply, and clips what it sends on", async () => {
    const res = await ask([user("hello"), coach("a".repeat(6000)), user("thank you")]);
    expect(res.status).toBe(200);
    const sent = mocks.create.mock.calls[0][0].messages as Array<{ content: string }>;
    expect(sent.slice(1).every((m) => m.content.length <= AI_USER_MESSAGE_MAX)).toBe(true);
    expect(sent.at(-1)?.content).toBe("thank you");
  });

  it("accepts a message as long as the box allows", async () => {
    expect((await ask([user("x".repeat(AI_USER_MESSAGE_MAX))])).status).toBe(200);
  });
});

describe("POST /api/ai always gives a person in crisis the helplines", () => {
  const helped = async (res: Response) => {
    expect(res.status).toBe(200);
    expect((await res.json()).reply).toContain(HELPLINES.india.teleManas);
  };

  it("when the request is refused as invalid", async () => {
    await helped(await ask([user(`${"it has been a long week. ".repeat(1500)}${CRISIS}`)]));
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("when they are sending too fast", async () => {
    const uid = newPerson();
    for (let i = 0; i < 20; i += 1) await ask([user("hi")], uid);
    expect((await ask([user("hi")], uid)).status).toBe(429);
    await helped(await ask([user(CRISIS)], uid));
  });

  it("when the coach is not set up", async () => {
    vi.stubEnv("GROQ_API_KEY", "");
    await helped(await ask([user(CRISIS)]));
  });

  it("but an invalid request without crisis words is still refused", async () => {
    expect((await ask([user("")])).status).toBe(400);
  });
});
