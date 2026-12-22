/**
 * The colours Recoverly uses beside its green, so pages are not one shade.
 *
 * Every class is written out in full because Tailwind only ships classes it
 * can find as whole strings in the source. Text colours are the 700 shade on a
 * 50 tint (light) and the 300 shade on a dark tint (dark): each pair stays
 * above the 4.5:1 contrast that normal-size text needs.
 */
export type Accent = {
  /** A small square behind an icon. */
  tile: string;
  /** A card or panel tinted with this colour. */
  card: string;
  /** Text or an icon in this colour. */
  text: string;
  /** A thin strip of colour, e.g. the top edge of a card. */
  bar: string;
  /** The border a card takes on hover. */
  hover: string;
  /** A bullet dot. */
  dot: string;
};

export const ACCENTS = {
  emerald: {
    tile: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
    card: "border-emerald-500/25 bg-gradient-to-br from-emerald-100 to-emerald-50 dark:from-emerald-900/40 dark:to-emerald-950/30",
    text: "text-emerald-700 dark:text-emerald-300",
    bar: "bg-gradient-to-r from-emerald-500 to-teal-400",
    hover: "hover:border-emerald-500/50 hover:shadow-emerald-500/10",
    dot: "bg-emerald-500"
  },
  sky: {
    tile: "bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
    card: "border-sky-500/25 bg-gradient-to-br from-sky-100 to-sky-50 dark:from-sky-900/40 dark:to-sky-950/30",
    text: "text-sky-700 dark:text-sky-300",
    bar: "bg-gradient-to-r from-sky-500 to-cyan-400",
    hover: "hover:border-sky-500/50 hover:shadow-sky-500/10",
    dot: "bg-sky-500"
  },
  violet: {
    tile: "bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300",
    card: "border-violet-500/25 bg-gradient-to-br from-violet-100 to-violet-50 dark:from-violet-900/40 dark:to-violet-950/30",
    text: "text-violet-700 dark:text-violet-300",
    bar: "bg-gradient-to-r from-violet-500 to-fuchsia-400",
    hover: "hover:border-violet-500/50 hover:shadow-violet-500/10",
    dot: "bg-violet-500"
  },
  amber: {
    tile: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
    card: "border-amber-500/30 bg-gradient-to-br from-amber-100 to-amber-50 dark:from-amber-900/40 dark:to-amber-950/30",
    text: "text-amber-800 dark:text-amber-300",
    bar: "bg-gradient-to-r from-amber-400 to-orange-400",
    hover: "hover:border-amber-500/50 hover:shadow-amber-500/10",
    dot: "bg-amber-500"
  },
  rose: {
    tile: "bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
    card: "border-rose-500/25 bg-gradient-to-br from-rose-100 to-rose-50 dark:from-rose-900/40 dark:to-rose-950/30",
    text: "text-rose-700 dark:text-rose-300",
    bar: "bg-gradient-to-r from-rose-500 to-pink-400",
    hover: "hover:border-rose-500/50 hover:shadow-rose-500/10",
    dot: "bg-rose-500"
  },
  indigo: {
    tile: "bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300",
    card: "border-indigo-500/25 bg-gradient-to-br from-indigo-100 to-indigo-50 dark:from-indigo-900/40 dark:to-indigo-950/30",
    text: "text-indigo-700 dark:text-indigo-300",
    bar: "bg-gradient-to-r from-indigo-500 to-blue-400",
    hover: "hover:border-indigo-500/50 hover:shadow-indigo-500/10",
    dot: "bg-indigo-500"
  }
} as const satisfies Record<string, Accent>;

export type AccentName = keyof typeof ACCENTS;

/** The order colours come in when a list cycles through them. */
export const ACCENT_ORDER: readonly AccentName[] = ["emerald", "sky", "violet", "amber", "rose", "indigo"];

/** The colour for the item at `index` in a list, cycling through ACCENT_ORDER. */
export function accentAt(index: number): Accent {
  return ACCENTS[ACCENT_ORDER[((index % ACCENT_ORDER.length) + ACCENT_ORDER.length) % ACCENT_ORDER.length]];
}
