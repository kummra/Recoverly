"use client";

import { useState } from "react";
import { NotebookPen, Trophy, X } from "lucide-react";

import { useI18n } from "@/components/i18n-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { NOTE_MAX_LENGTH, WIN_MAX_LENGTH, addWin, loadNote, loadWins, removeWin, saveNote, saveWins, winsThisWeek } from "@/lib/wins";

const SHOWN = 5;

/**
 * Small wins: the person writes down things that went well, however small. Reading them back on a hard day is a
 * reminder that progress is real. Kept on this device only. The dashboard renders it only once someone is signed in,
 * so reading the device on first render has no server copy to disagree with.
 */
export function WinsCard({ userId }: { userId: string }) {
  const { t } = useI18n();
  const [wins, setWins] = useState(() => loadWins(userId));
  const [text, setText] = useState("");
  const [showAll, setShowAll] = useState(false);
  const week = winsThisWeek(wins, new Date());

  const update = (next: typeof wins) => {
    setWins(next);
    saveWins(userId, next);
  };
  const add = () => {
    if (!text.trim()) return;
    update(addWin(wins, text, new Date()));
    setText("");
  };
  const shown = showAll ? wins : wins.slice(0, SHOWN);

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <Trophy className="h-4 w-4 text-amber-600 dark:text-amber-400" aria-hidden />
          {t("wins.title")}
        </CardTitle>
        <CardDescription>{t("wins.intro")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            add();
          }}
        >
          <Input value={text} maxLength={WIN_MAX_LENGTH} onChange={(e) => setText(e.target.value)} placeholder={t("wins.placeholder")} aria-label={t("wins.placeholder")} />
          <Button type="submit" size="sm" disabled={!text.trim()}>
            {t("wins.add")}
          </Button>
        </form>
        {wins.length === 0 ? (
          <p className="text-muted-foreground">{t("wins.empty")}</p>
        ) : (
          <>
            <p className="font-medium">{t("wins.count", { total: wins.length, week })}</p>
            <ul className="space-y-2">
              {shown.map((w, i) => (
                <li key={`${w.day}-${i}`} className="flex items-start justify-between gap-3 rounded-xl bg-amber-500/10 px-3 py-2">
                  <span>{w.text}</span>
                  <button type="button" className="shrink-0 text-muted-foreground hover:text-foreground" aria-label={t("wins.remove")} onClick={() => update(removeWin(wins, i))}>
                    <X className="h-4 w-4" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
            {wins.length > SHOWN && (
              <Button type="button" size="sm" variant="ghost" onClick={() => setShowAll((v) => !v)}>
                {showAll ? t("wins.showFewer") : t("wins.showAll")}
              </Button>
            )}
          </>
        )}
        <p className="text-xs text-subtle">{t("wins.private")}</p>
      </CardContent>
    </Card>
  );
}

/**
 * A note for a hard moment: a few lines the person writes on a good day, to read when an urge comes. Shown on the
 * dashboard and on the pocket card. Kept on this device only.
 */
export function HardMomentNote({ userId }: { userId: string }) {
  const { t } = useI18n();
  const [saved, setSaved] = useState(() => loadNote(userId));
  const [draft, setDraft] = useState(saved);
  const [editing, setEditing] = useState(!saved);
  const [justSaved, setJustSaved] = useState(false);

  const save = () => {
    const ok = saveNote(userId, draft);
    if (!ok) return;
    const next = draft.trim() ? draft : "";
    setSaved(next);
    setEditing(!next);
    setJustSaved(Boolean(next));
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <NotebookPen className="h-4 w-4 text-violet-600 dark:text-violet-400" aria-hidden />
          {t("note.title")}
        </CardTitle>
        <CardDescription>{t("note.intro")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {editing ? (
          <>
            <Textarea
              value={draft}
              maxLength={NOTE_MAX_LENGTH}
              rows={4}
              onChange={(e) => {
                setDraft(e.target.value);
                setJustSaved(false);
              }}
              placeholder={t("note.placeholder")}
              aria-label={t("note.title")}
            />
            <div className="flex flex-wrap gap-2">
              <Button type="button" size="sm" onClick={save} disabled={!draft.trim()}>
                {t("note.save")}
              </Button>
              {saved && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setDraft(saved);
                    setEditing(false);
                  }}
                >
                  {t("note.cancel")}
                </Button>
              )}
            </div>
          </>
        ) : (
          <>
            <blockquote className="whitespace-pre-wrap rounded-xl bg-violet-500/10 px-3 py-2.5 italic">{saved}</blockquote>
            {justSaved && <p className="text-xs text-muted-foreground" role="status">{t("note.saved")}</p>}
            <div className="flex flex-wrap gap-2">
              <Button type="button" size="sm" variant="outline" onClick={() => setEditing(true)}>
                {t("note.edit")}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  saveNote(userId, "");
                  setSaved("");
                  setDraft("");
                  setEditing(true);
                  setJustSaved(false);
                }}
              >
                {t("note.delete")}
              </Button>
            </div>
          </>
        )}
        <p className="text-xs text-subtle">{t("note.private")}</p>
      </CardContent>
    </Card>
  );
}
