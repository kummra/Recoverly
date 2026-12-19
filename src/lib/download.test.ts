import { afterEach, describe, expect, it, vi } from "vitest";

import { RELEASE_AFTER_MS, saveFile } from "@/lib/download";
// @ts-expect-error next.config.mjs is plain JavaScript with no type declarations
import nextConfigRaw from "../../next.config.mjs";

type Rule = { headers: { key: string; value: string }[] };
const nextConfig = nextConfigRaw as { headers: () => Promise<Rule[]> };

describe("saving a file the page made", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("clicks a download link and releases the address only a minute later", () => {
    vi.useFakeTimers();
    const revoke = vi.fn();
    const link = { href: "", download: "", rel: "", click: vi.fn(), remove: vi.fn() };
    vi.stubGlobal("URL", { createObjectURL: () => "blob:x", revokeObjectURL: revoke });
    vi.stubGlobal("document", { createElement: () => link, body: { appendChild: vi.fn() } });

    saveFile("a,b\n1,2\n", "drinks.csv", "text/csv");

    expect(link.download).toBe("drinks.csv");
    expect(link.click).toHaveBeenCalledOnce();
    expect(revoke).not.toHaveBeenCalled();
    vi.advanceTimersByTime(RELEASE_AFTER_MS);
    expect(revoke).toHaveBeenCalledWith("blob:x");
  });
});

describe("the site's permissions policy", () => {
  it("lets this site use the microphone for voice input, and nothing else gets it", async () => {
    const rules = await nextConfig.headers();
    const policy = rules.flatMap((r) => r.headers).find((h) => h.key === "Permissions-Policy")!.value;
    expect(policy).toContain("microphone=(self)");
    expect(policy).toContain("camera=()");
    expect(policy).toContain("geolocation=()");
  });
});
