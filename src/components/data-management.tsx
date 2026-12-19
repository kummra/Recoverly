"use client";

import { useState } from "react";
import { AlertCircle, Check, Database, Download, FileText, Trash2 } from "lucide-react";

import Link from "next/link";

import { useT } from "@/components/i18n-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/hooks/use-auth";
import { deleteAllChatSessions, getDrinkRecords } from "@/lib/firestore";
import { localFileDate, recordsCsv } from "@/lib/records-csv";
import { saveFile } from "@/lib/download";

type Status = { type: "success" | "error"; text: string };

/**
 * Export and bulk-delete controls. This is the lighter-weight counterpart to
 * "delete my account": users can take their data with them, or clear one kind
 * of data, without destroying their whole history.
 */
export function DataManagement() {
  const t = useT();
  const { user } = useAuth();
  const [busy, setBusy] = useState<null | "export" | "chats">(null);
  const [confirmChats, setConfirmChats] = useState(false);
  const [status, setStatus] = useState<Status | null>(null);

  const exportCsv = async () => {
    if (!user) return;
    setBusy("export");
    setStatus(null);
    try {
      const records = await getDrinkRecords(user.uid);
      if (records.length === 0) {
        setStatus({ type: "error", text: t("account.noRecordsToExport") });
        return;
      }
      saveFile(recordsCsv(records), `recoverly-records-${localFileDate()}.csv`, "text/csv;charset=utf-8");
      setStatus({ type: "success", text: t("account.exported", { n: records.length }) });
    } catch {
      setStatus({ type: "error", text: `${t("account.exportFailed")} ${t("common.tryAgain")}` });
    } finally {
      setBusy(null);
    }
  };

  const wipeChats = async () => {
    if (!user) return;
    setBusy("chats");
    setStatus(null);
    try {
      const n = await deleteAllChatSessions(user.uid);
      setConfirmChats(false);
      setStatus({ type: "success", text: t("account.chatsDeleted", { n }) });
    } catch {
      setStatus({ type: "error", text: `${t("account.chatsDeleteFailed")} ${t("common.tryAgain")}` });
    } finally {
      setBusy(null);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Database className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          {t("account.yourData")}
        </CardTitle>
        <CardDescription>{t("account.yourDataDesc")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <Button
          type="button"
          variant="outline"
          className="w-full justify-start gap-2"
          onClick={exportCsv}
          disabled={busy !== null}
        >
          <Download className="h-4 w-4" />
          {busy === "export" ? t("account.exporting") : t("account.exportCsv")}
        </Button>

        <Button asChild variant="outline" className="w-full justify-start gap-2">
          <Link href="/report">
            <FileText className="h-4 w-4" />
            {t("audit.summaryForDoctor")}
          </Link>
        </Button>

        {confirmChats ? (
          <div className="space-y-2 rounded-xl border border-red-500/30 bg-red-50 dark:bg-red-950/10 p-3">
            <p className="text-sm text-body">
              {t("account.deleteChatsDesc")}
            </p>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="border-red-500/40 text-red-700 dark:text-red-300 hover:bg-red-500/10"
                onClick={wipeChats}
                disabled={busy !== null}
              >
                {busy === "chats" ? t("account.deleting") : t("account.yesDelete")}
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => setConfirmChats(false)} disabled={busy !== null}>
                {t("common.cancel")}
              </Button>
            </div>
          </div>
        ) : (
          <Button
            type="button"
            variant="outline"
            className="w-full justify-start gap-2"
            onClick={() => { setConfirmChats(true); setStatus(null); }}
            disabled={busy !== null}
          >
            <Trash2 className="h-4 w-4" />
            {t("account.deleteChats")}
          </Button>
        )}

        {status && (
          <div
            className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm ${
              status.type === "success" ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : "bg-red-500/10 text-red-700 dark:text-red-300"
            }`}
          >
            {status.type === "success" ? <Check className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
            {status.text}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
