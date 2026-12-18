import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { askSupporters, listMySupporters } from "@/lib/circle-client";

const link = { id: "a".repeat(22), name: "Asha", role: "family", sections: ["progress"], label: "", updatedAt: 1, expiresAt: 2, cheer: null, autoUpdate: false, ask: null };
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 18, 12, 0, 0));
  fetchMock = vi.fn(async () => reply({ links: [link] }));
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("listMySupporters", () => {
  it("shares one request between the parts of a page that ask at the same moment", async () => {
    const [a, b, c] = await Promise.all([listMySupporters("t1"), listMySupporters("t1"), listMySupporters("t1")]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    for (const answer of [a, b, c]) expect(answer).toEqual({ ok: true, value: [link] });
  });

  it("asks again after a few seconds, and for a different person", async () => {
    await listMySupporters("t2");
    await listMySupporters("t2");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    vi.setSystemTime(new Date(2026, 11, 18, 12, 0, 10));
    await listMySupporters("t2");
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await listMySupporters("someone-else");
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("never reads stale after the person changes something", async () => {
    await listMySupporters("t3");
    await askSupporters("t3", "call");
    await listMySupporters("t3");
    // the list, the ask, the list again
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock.mock.calls[1][0]).toBe("/api/circle/share");
    expect((fetchMock.mock.calls[1][1] as RequestInit).method).toBe("POST");
  });

  it("does not let a list asked for while a change was going through outlive it", async () => {
    let finish: () => void = () => undefined;
    fetchMock.mockImplementation(async (_url: string, init?: RequestInit) => {
      if (init?.method === "POST") await new Promise<void>((resolve) => (finish = resolve));
      return reply({ links: [link] });
    });
    const change = askSupporters("t6", "call");
    await listMySupporters("t6"); // asked for mid-change, so it may be out of date
    finish();
    await change;
    await listMySupporters("t6"); // must go to the server again
    const gets = fetchMock.mock.calls.filter((call) => (call[1] as RequestInit).method === "GET");
    expect(gets).toHaveLength(2);
  });

  it("does not keep a failure: the next ask tries again", async () => {
    fetchMock.mockImplementationOnce(async () => reply({ error: "x" }, 500));
    const first = await listMySupporters("t4");
    expect(first.ok).toBe(false);
    const second = await listMySupporters("t4");
    expect(second.ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("gives a caller that brings its own fetch its own request", async () => {
    const own = vi.fn(async () => reply({ links: [] }));
    await listMySupporters("t5", own as unknown as typeof fetch);
    await listMySupporters("t5", own as unknown as typeof fetch);
    expect(own).toHaveBeenCalledTimes(2);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
