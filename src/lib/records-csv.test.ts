import { describe, expect, it } from "vitest";

import { localFileDate, recordsCsv } from "@/lib/records-csv";

describe("recordsCsv", () => {
  it("writes each drink at the local date and time it was logged, not in UTC", () => {
    // 1:15 am on 19 December in the machine's own zone: a UTC date would be a day earlier in India.
    const lateNight = new Date(2026, 11, 19, 1, 15, 0);
    const csv = recordsCsv([{ createdAt: lateNight, type: "beer", quantity: 330, mood: "tired" }]);
    expect(csv).toContain("2026-12-19 01:15");
    expect(csv).not.toMatch(/\d{4}-\d{2}-\d{2}T/);
    expect(csv.split("\r\n")[1]).toBe("2026-12-19 01:15,beer,,330,tired");
  });

  it("starts with a byte-order mark and a header, and ends each row with CRLF", () => {
    const csv = recordsCsv([]);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv.slice(1)).toBe("Date and time (local),Type,Details,Quantity (ml),Mood\r\n");
  });

  it("keeps the person's own words intact, including other scripts, and quotes what needs it", () => {
    const csv = recordsCsv([{ createdAt: new Date(2026, 11, 18, 21, 0), type: "other", otherType: "ताड़ी, घर की", quantity: 200, mood: 'said "no"' }]);
    expect(csv).toContain('"ताड़ी, घर की"');
    expect(csv).toContain('"said ""no"""');
  });

  it("defuses a cell that a spreadsheet would read as a formula", () => {
    const csv = recordsCsv([{ createdAt: new Date(2026, 11, 18, 21, 0), type: "other", otherType: "=1+1", quantity: 100 }]);
    expect(csv).toContain("'=1+1");
  });
});

describe("localFileDate", () => {
  it("names the file with the local day, even just after midnight", () => {
    expect(localFileDate(new Date(2026, 11, 19, 0, 5))).toBe("2026-12-19");
  });
});
