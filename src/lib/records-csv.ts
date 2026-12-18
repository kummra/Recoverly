import { format } from "date-fns";

import { csvCell } from "@/lib/report-csv";

type Row = { createdAt: Date; type: string; otherType?: string; quantity: number; mood?: string };

/**
 * The person's own drink log as a CSV, to take with them. Dates are in their own local time, the way they saw
 * them in the app: they used to be UTC, so a drink logged at 1 am in India showed up on the day before in a
 * spreadsheet. A byte-order mark leads the file so a spreadsheet reads Hindi, Tamil and other scripts in a
 * drink name or a mood correctly, and a cell that starts like a formula is defused (`csvCell`).
 */
export function recordsCsv(records: readonly Row[]): string {
  const lines = [["Date and time (local)", "Type", "Details", "Quantity (ml)", "Mood"].map(csvCell).join(",")];
  for (const record of records) {
    lines.push(
      [csvCell(format(record.createdAt, "yyyy-MM-dd HH:mm")), csvCell(record.type), csvCell(record.otherType ?? ""), record.quantity, csvCell(record.mood ?? "")].join(",")
    );
  }
  return `﻿${lines.join("\r\n")}\r\n`;
}

/** Today's date as the person sees it (`2026-12-18`), for a file name. UTC would name a file after midnight with yesterday's date. */
export function localFileDate(now: Date = new Date()): string {
  return format(now, "yyyy-MM-dd");
}
