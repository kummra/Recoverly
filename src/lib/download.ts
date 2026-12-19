/**
 * Saves a file the page has just made (a CSV, a calendar file, a key) to this device. Nothing is sent anywhere.
 *
 * The temporary address is released a minute later, not straight after the click: some browsers (Firefox, and Safari
 * on iPhone in particular) start reading the file only after the click handler returns, and releasing it at once
 * can make the download fail or save an empty file. Found 19 Dec 2026.
 */
export const RELEASE_AFTER_MS = 60_000;

export function saveFile(content: string | Blob, filename: string, type = "application/octet-stream"): void {
  const blob = typeof content === "string" ? new Blob([content], { type }) : content;
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), RELEASE_AFTER_MS);
}
