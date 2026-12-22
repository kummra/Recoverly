/**
 * Pictures for the home page and the app pages, drawn as inline SVG so they
 * cost no request, stay sharp at any size and follow the light and dark
 * themes through Tailwind fill and stroke classes.
 *
 * All of them are decorative: the text beside each one already says what it
 * shows, so screen readers skip them (aria-hidden).
 */
import { cn } from "@/lib/utils";

type Props = { className?: string };

const PANEL = "fill-white dark:fill-slate-800";
const PANEL_LINE = "stroke-slate-200 dark:stroke-slate-600";
const TRACK = "fill-slate-100 dark:fill-slate-700";

/** A phone showing a sober-days ring and a calendar, with chips for family, languages, care and the 112 helpline. */
export function HeroIllustration({ className }: Props) {
  // The ring is 72% full: an example streak, not anyone's real figure.
  const r = 44;
  const circumference = 2 * Math.PI * r;
  const days = [
    "fill-emerald-400", "fill-emerald-400", "fill-sky-400", "fill-emerald-400", "fill-violet-400", "fill-emerald-400", "fill-emerald-400",
    "fill-amber-400", "fill-emerald-400", "fill-emerald-400", "fill-sky-400", "fill-emerald-400", "fill-rose-400", TRACK
  ];
  return (
    <svg viewBox="0 0 420 340" className={cn("h-auto w-full", className)} aria-hidden="true" focusable="false">
      {/* Soft colour behind the phone */}
      <circle cx="120" cy="120" r="92" className="fill-sky-200/70 dark:fill-sky-500/15" />
      <circle cx="318" cy="236" r="84" className="fill-violet-200/70 dark:fill-violet-500/15" />
      <circle cx="334" cy="64" r="42" className="fill-amber-200/80 dark:fill-amber-400/20" />
      <circle cx="80" cy="286" r="30" className="fill-rose-200/70 dark:fill-rose-500/15" />

      {/* The phone */}
      <rect x="140" y="26" width="150" height="290" rx="28" strokeWidth="3" className={cn(PANEL, PANEL_LINE)} />
      <rect x="190" y="38" width="50" height="8" rx="4" className={TRACK} />

      {/* Sober-days ring with a rising sun in the middle */}
      <circle cx="215" cy="118" r={r} fill="none" strokeWidth="12" className="stroke-emerald-100 dark:stroke-emerald-900/60" />
      <circle
        cx="215"
        cy="118"
        r={r}
        fill="none"
        strokeWidth="12"
        strokeLinecap="round"
        strokeDasharray={`${circumference * 0.72} ${circumference}`}
        transform="rotate(-90 215 118)"
        className="stroke-emerald-500"
      />
      <circle cx="215" cy="122" r="13" className="fill-amber-400" />
      <path d="M195 134h40" strokeWidth="4" strokeLinecap="round" className="stroke-sky-400" />

      {/* Two weeks of check-ins, each a colour */}
      {days.map((fill, i) => (
        <rect key={i} x={163 + (i % 7) * 15} y={186 + Math.floor(i / 7) * 15} width="11" height="11" rx="3" className={fill} />
      ))}

      {/* Weekly goal bars */}
      <rect x="163" y="230" width="104" height="9" rx="4.5" className={TRACK} />
      <rect x="163" y="230" width="72" height="9" rx="4.5" className="fill-sky-400" />
      <rect x="163" y="247" width="104" height="9" rx="4.5" className={TRACK} />
      <rect x="163" y="247" width="48" height="9" rx="4.5" className="fill-violet-400" />

      {/* The main button */}
      <rect x="165" y="274" width="100" height="20" rx="10" className="fill-emerald-500" />

      {/* Chip: family and friends */}
      <g>
        <rect x="34" y="78" width="84" height="48" rx="16" strokeWidth="2" className={cn(PANEL, "stroke-sky-200 dark:stroke-sky-500/40")} />
        <circle cx="62" cy="96" r="7" className="fill-sky-400" />
        <path d="M50 116a12 10 0 0 1 24 0z" className="fill-sky-400" />
        <circle cx="88" cy="96" r="7" className="fill-violet-400" />
        <path d="M76 116a12 10 0 0 1 24 0z" className="fill-violet-400" />
      </g>

      {/* Chip: care */}
      <g>
        <rect x="46" y="190" width="72" height="48" rx="16" strokeWidth="2" className={cn(PANEL, "stroke-rose-200 dark:stroke-rose-500/40")} />
        <path
          d="M82 226c-9-6-16-11-16-18a7 7 0 0 1 16-3 7 7 0 0 1 16 3c0 7-7 12-16 18z"
          className="fill-rose-500"
        />
      </g>

      {/* Chip: nine languages */}
      <g>
        <rect x="300" y="104" width="96" height="48" rx="16" strokeWidth="2" className={cn(PANEL, "stroke-violet-200 dark:stroke-violet-500/40")} />
        <text x="314" y="136" fontSize="20" fontWeight="700" className="fill-violet-600 dark:fill-violet-300">
          अ
        </text>
        <text x="340" y="136" fontSize="20" fontWeight="700" className="fill-indigo-600 dark:fill-indigo-300">
          A
        </text>
        <text x="362" y="136" fontSize="18" fontWeight="700" className="fill-sky-600 dark:fill-sky-300">
          த
        </text>
      </g>

      {/* Chip: help is one tap away */}
      <g>
        <rect x="302" y="190" width="90" height="48" rx="16" strokeWidth="2" className={cn(PANEL, "stroke-amber-200 dark:stroke-amber-500/40")} />
        <path d="M326 200l12 5v9c0 8-5 13-12 16-7-3-12-8-12-16v-9z" className="fill-amber-400" />
        <text x="346" y="220" fontSize="14" fontWeight="700" className="fill-slate-700 dark:fill-slate-100">
          112
        </text>
      </g>
    </svg>
  );
}

function Spot({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <svg viewBox="0 0 120 72" className={cn("h-16 w-auto", className)} aria-hidden="true" focusable="false">
      {children}
    </svg>
  );
}

/** Drinks going down week by week. */
export function TrackSpot({ className }: Props) {
  const bars = [52, 44, 36, 27, 18];
  return (
    <Spot className={className}>
      <path d="M14 64h92" strokeWidth="3" strokeLinecap="round" className="stroke-emerald-200 dark:stroke-emerald-800" />
      {bars.map((h, i) => (
        <rect key={i} x={18 + i * 18} y={62 - h} width="12" height={h} rx="4" className={i < 2 ? "fill-emerald-300" : "fill-emerald-500"} />
      ))}
      <path d="M20 14l30 10 26 10 26 12" fill="none" strokeWidth="3" strokeLinecap="round" strokeDasharray="2 6" className="stroke-teal-500" />
    </Spot>
  );
}

/** A short self-check with ticked answers. */
export function CheckSpot({ className }: Props) {
  return (
    <Spot className={className}>
      <rect x="32" y="6" width="56" height="62" rx="8" strokeWidth="2" className="fill-sky-50 stroke-sky-300 dark:fill-sky-950/50 dark:stroke-sky-600" />
      <rect x="48" y="2" width="24" height="10" rx="4" className="fill-sky-400" />
      {[22, 38, 54].map((y) => (
        <g key={y}>
          <circle cx="44" cy={y} r="5" className="fill-sky-500" />
          <path d={`M41.5 ${y}l2 2 3.5-4`} fill="none" strokeWidth="1.8" strokeLinecap="round" className="stroke-white" />
          <rect x="54" y={y - 3} width="26" height="6" rx="3" className="fill-sky-200 dark:fill-sky-800" />
        </g>
      ))}
    </Spot>
  );
}

/** Breathing circles for riding out a craving. */
export function BreathSpot({ className }: Props) {
  return (
    <Spot className={className}>
      <circle cx="60" cy="36" r="32" className="fill-violet-100 dark:fill-violet-500/15" />
      <circle cx="60" cy="36" r="23" className="fill-violet-200 dark:fill-violet-500/30" />
      <circle cx="60" cy="36" r="14" className="fill-violet-500" />
      <path d="M8 36c6-8 12-8 18 0M94 36c6-8 12-8 18 0" fill="none" strokeWidth="3" strokeLinecap="round" className="stroke-fuchsia-400" />
    </Spot>
  );
}

/** An open guide book. */
export function BookSpot({ className }: Props) {
  return (
    <Spot className={className}>
      <path d="M60 18c-12-8-30-10-44-6v48c14-4 32-2 44 6z" className="fill-amber-100 dark:fill-amber-500/20" />
      <path d="M60 18c12-8 30-10 44-6v48c-14-4-32-2-44 6z" className="fill-amber-200 dark:fill-amber-500/35" />
      <path d="M60 18v48" strokeWidth="2" className="stroke-amber-500" />
      {[28, 38, 48].map((y) => (
        <g key={y}>
          <path d={`M24 ${y}c8-2 18-2 28 1`} fill="none" strokeWidth="2.5" strokeLinecap="round" className="stroke-amber-500/70" />
          <path d={`M68 ${y + 1}c10-3 20-3 28-1`} fill="none" strokeWidth="2.5" strokeLinecap="round" className="stroke-orange-500/70" />
        </g>
      ))}
    </Spot>
  );
}

/** A calm conversation with the companion. */
export function ChatSpot({ className }: Props) {
  return (
    <Spot className={className}>
      <path d="M14 10h56a10 10 0 0 1 10 10v16a10 10 0 0 1-10 10H34l-12 10v-10h-8A10 10 0 0 1 4 36V20a10 10 0 0 1 10-10z" className="fill-rose-200 dark:fill-rose-500/30" />
      {[26, 42, 58].map((x) => (
        <circle key={x} cx={x} cy="28" r="4" className="fill-rose-500" />
      ))}
      <path d="M58 34h46a10 10 0 0 1 10 10v10a10 10 0 0 1-10 10h-4v8l-10-8H58a10 10 0 0 1-10-10V44a10 10 0 0 1 10-10z" className="fill-pink-400" />
      <path d="M62 49h36" strokeWidth="3" strokeLinecap="round" className="stroke-white/90" />
    </Spot>
  );
}

/** Speech in several scripts, read aloud. */
export function LanguageSpot({ className }: Props) {
  return (
    <Spot className={className}>
      <rect x="8" y="10" width="62" height="44" rx="12" className="fill-indigo-200 dark:fill-indigo-500/30" />
      <text x="20" y="41" fontSize="22" fontWeight="700" className="fill-indigo-700 dark:fill-indigo-200">
        अ A
      </text>
      <rect x="52" y="30" width="60" height="36" rx="12" className="fill-indigo-500" />
      <text x="62" y="55" fontSize="16" fontWeight="700" className="fill-white">
        ਪ த
      </text>
      <path d="M100 12c4 3 4 9 0 12M106 8c7 6 7 14 0 20" fill="none" strokeWidth="2.5" strokeLinecap="round" className="stroke-blue-400" />
    </Spot>
  );
}

/** The six spots, in the order of the home page's feature list. */
export const FEATURE_SPOTS = [TrackSpot, CheckSpot, BreathSpot, BookSpot, ChatSpot, LanguageSpot] as const;
