import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { LiveBandCard } from "@/components/live-band";

const now = Date.parse("2026-12-26T10:00:10Z");
const band = (over: Partial<Parameters<typeof LiveBandCard>[0]["band"]> = {}) => ({
  deviceId: "dev",
  label: "My band",
  bpm: 78,
  alcohol: "clear" as const,
  at: "2026-12-26T10:00:05Z",
  ...over
});

describe("the live band panel", () => {
  it("shows the pulse and that no alcohol is detected while the band is live", () => {
    const html = renderToStaticMarkup(<LiveBandCard band={band()} now={now} />);
    for (const text of ["My band", "Live", "78", "bpm", "No alcohol detected", "Updated 5 s ago", "not medical measurements", "112"]) {
      expect(html).toContain(text);
    }
  });

  it("shows alcohol detected with a way to Craving SOS", () => {
    const html = renderToStaticMarkup(<LiveBandCard band={band({ alcohol: "high" })} now={now} />);
    for (const text of ["Alcohol detected", "you&#x27;re not alone", "Open Craving SOS", "/dashboard"]) {
      expect(html).toContain(text);
    }
  });

  it("says when no pulse is found and when the sensor is warming up", () => {
    const html = renderToStaticMarkup(<LiveBandCard band={band({ bpm: null, alcohol: "warming" })} now={now} />);
    expect(html).toContain("No steady pulse found");
    expect(html).toContain("Alcohol sensor warming up");
  });

  it("calls an old reading offline and shows neither pulse nor alcohol from it", () => {
    const html = renderToStaticMarkup(<LiveBandCard band={band({ alcohol: "high", at: "2026-12-26T09:50:00Z" })} now={now} />);
    expect(html).toContain("Offline");
    expect(html).toContain("Last reading 10 min ago");
    expect(html).not.toContain("Alcohol detected");
    expect(html).not.toContain(">78<");
  });
});
