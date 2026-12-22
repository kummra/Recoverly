/**
 * The colours Recoverly uses beside its green, so pages are not one shade.
 *
 * Every class is written out in full because Tailwind only ships classes it
 * can find as whole strings in the source. Text colours are the 700 shade (800
 * for amber, orange and lime) on a 100 tint in the light theme, and the 300
 * shade on a dark tint in the dark theme: each pair stays above the 4.5:1
 * contrast that normal-size text needs.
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
    card: "border-amber-500/25 bg-gradient-to-br from-amber-100 to-amber-50 dark:from-amber-900/40 dark:to-amber-950/30",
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
  },
  teal: {
    tile: "bg-teal-100 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300",
    card: "border-teal-500/25 bg-gradient-to-br from-teal-100 to-teal-50 dark:from-teal-900/40 dark:to-teal-950/30",
    text: "text-teal-700 dark:text-teal-300",
    bar: "bg-gradient-to-r from-teal-500 to-emerald-300",
    hover: "hover:border-teal-500/50 hover:shadow-teal-500/10",
    dot: "bg-teal-500"
  },
  cyan: {
    tile: "bg-cyan-100 text-cyan-700 dark:bg-cyan-500/15 dark:text-cyan-300",
    card: "border-cyan-500/25 bg-gradient-to-br from-cyan-100 to-cyan-50 dark:from-cyan-900/40 dark:to-cyan-950/30",
    text: "text-cyan-700 dark:text-cyan-300",
    bar: "bg-gradient-to-r from-cyan-500 to-sky-300",
    hover: "hover:border-cyan-500/50 hover:shadow-cyan-500/10",
    dot: "bg-cyan-500"
  },
  fuchsia: {
    tile: "bg-fuchsia-100 text-fuchsia-700 dark:bg-fuchsia-500/15 dark:text-fuchsia-300",
    card: "border-fuchsia-500/25 bg-gradient-to-br from-fuchsia-100 to-fuchsia-50 dark:from-fuchsia-900/40 dark:to-fuchsia-950/30",
    text: "text-fuchsia-700 dark:text-fuchsia-300",
    bar: "bg-gradient-to-r from-fuchsia-500 to-pink-400",
    hover: "hover:border-fuchsia-500/50 hover:shadow-fuchsia-500/10",
    dot: "bg-fuchsia-500"
  },
  orange: {
    tile: "bg-orange-100 text-orange-800 dark:bg-orange-500/15 dark:text-orange-300",
    card: "border-orange-500/25 bg-gradient-to-br from-orange-100 to-orange-50 dark:from-orange-900/40 dark:to-orange-950/30",
    text: "text-orange-800 dark:text-orange-300",
    bar: "bg-gradient-to-r from-orange-400 to-amber-300",
    hover: "hover:border-orange-500/50 hover:shadow-orange-500/10",
    dot: "bg-orange-500"
  },
  lime: {
    tile: "bg-lime-100 text-lime-800 dark:bg-lime-500/15 dark:text-lime-300",
    card: "border-lime-500/25 bg-gradient-to-br from-lime-100 to-lime-50 dark:from-lime-900/40 dark:to-lime-950/30",
    text: "text-lime-800 dark:text-lime-300",
    bar: "bg-gradient-to-r from-lime-400 to-green-400",
    hover: "hover:border-lime-500/50 hover:shadow-lime-500/10",
    dot: "bg-lime-500"
  },
  pink: {
    tile: "bg-pink-100 text-pink-700 dark:bg-pink-500/15 dark:text-pink-300",
    card: "border-pink-500/25 bg-gradient-to-br from-pink-100 to-pink-50 dark:from-pink-900/40 dark:to-pink-950/30",
    text: "text-pink-700 dark:text-pink-300",
    bar: "bg-gradient-to-r from-pink-500 to-rose-300",
    hover: "hover:border-pink-500/50 hover:shadow-pink-500/10",
    dot: "bg-pink-500"
  },
  blue: {
    tile: "bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300",
    card: "border-blue-500/25 bg-gradient-to-br from-blue-100 to-blue-50 dark:from-blue-900/40 dark:to-blue-950/30",
    text: "text-blue-700 dark:text-blue-300",
    bar: "bg-gradient-to-r from-blue-500 to-indigo-400",
    hover: "hover:border-blue-500/50 hover:shadow-blue-500/10",
    dot: "bg-blue-500"
  }
} as const satisfies Record<string, Accent>;

export type AccentName = keyof typeof ACCENTS;

/** The order colours come in when a list cycles through them: neighbours are
 *  always far apart on the colour wheel, so no two cards next to each other match. */
export const ACCENT_ORDER: readonly AccentName[] = [
  "emerald",
  "sky",
  "violet",
  "amber",
  "rose",
  "teal",
  "fuchsia",
  "orange",
  "indigo",
  "lime",
  "pink",
  "cyan",
  "blue"
];

/** The colour for the item at `index` in a list, cycling through ACCENT_ORDER. */
export function accentAt(index: number): Accent {
  return ACCENTS[ACCENT_ORDER[((index % ACCENT_ORDER.length) + ACCENT_ORDER.length) % ACCENT_ORDER.length]];
}
