"use client";

import { Download } from "lucide-react";

import { Button } from "@/components/ui/button";
import { saveFile } from "@/lib/download";

/** Saves a CSV the page already built from its own displayed figures. Nothing is sent anywhere. */
export function ReportCsvButton({ csv, filename = "recoverly-monthly-report.csv" }: { csv: string; filename?: string }) {
  const save = () => {
    saveFile(csv, filename, "text/csv;charset=utf-8");
  };
  return (
    <Button type="button" variant="outline" size="sm" onClick={save} className="gap-1.5 print:hidden">
      <Download className="h-3.5 w-3.5" aria-hidden /> Download CSV
    </Button>
  );
}
