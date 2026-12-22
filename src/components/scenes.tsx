/**
 * Scene pictures: people and places drawn as flat inline SVG, one for each
 * thing Recoverly helps with. They sit beside text that already says what they
 * show, so they are decorative and hidden from screen readers.
 *
 * Inline SVG costs no extra request, stays sharp at any size, and follows the
 * light and dark themes through Tailwind fill classes. Skin and hair use fixed
 * colours, so the people look the same in both themes.
 *
 * The pictures show ordinary moments (a walk at sunrise, tea with family, a
 * calm breath), never a real person, a result or a testimonial.
 */
import type { ReactNode } from "react";

import type { AppSlug } from "@/content/apps";
import type { LearnSlug } from "@/content/learn";
import { cn } from "@/lib/utils";

type Props = { className?: string };

const SKIN = ["#f1c27d", "#c68642", "#8d5524", "#e0ac69"] as const;
const HAIR = ["#2b1a12", "#1f2937", "#4a2c1d", "#3b2417"] as const;

/** A light sky in the light theme, a deep one in the dark theme. */
const BACKDROP = "fill-sky-50 dark:fill-slate-900";
const FLOOR = "fill-amber-100 dark:fill-slate-800";

function Frame({ children, className, backdrop = BACKDROP }: { children: ReactNode; className?: string; backdrop?: string }) {
  return (
    <svg viewBox="0 0 320 200" className={cn("h-auto w-full", className)} aria-hidden="true" focusable="false">
      <rect width="320" height="200" rx="20" className={backdrop} />
      {children}
    </svg>
  );
}

type PersonProps = {
  x: number;
  /** The floor line the feet stand on. */
  y: number;
  shirt: string;
  pants: string;
  skin?: string;
  hair?: string;
  /** Long hair falls to the shoulders. */
  long?: boolean;
  /** Raise the right arm, as in a wave or a cheer. */
  wave?: boolean;
  /** Raise the left arm with the palm out, as in "no, thank you". */
  palm?: boolean;
  /** Draw at a smaller size, for a child. */
  scale?: number;
};

function Head({ x, y, skin, hair, long }: { x: number; y: number; skin: string; hair: string; long?: boolean }) {
  return (
    <g>
      {long ? <path d={`M${x - 14} ${y + 2}q-2 16 4 22h20q6-6 4-22z`} fill={hair} /> : null}
      <rect x={x - 4} y={y + 8} width="8" height="9" rx="3" fill={skin} />
      <circle cx={x} cy={y} r="12" fill={skin} />
      <path d={`M${x - 12.5} ${y - 1}a12.5 12.5 0 0 1 25 0q-6-6-13-5q-7 1-12 5z`} fill={hair} />
      <circle cx={x - 4} cy={y + 1} r="1.4" className="fill-slate-800" />
      <circle cx={x + 4} cy={y + 1} r="1.4" className="fill-slate-800" />
      <path d={`M${x - 3.5} ${y + 5.5}q3.5 3 7 0`} fill="none" strokeWidth="1.4" strokeLinecap="round" className="stroke-slate-800" />
    </g>
  );
}

/** A person standing, facing the viewer. */
function Standing({ x, y, shirt, pants, skin = SKIN[0], hair = HAIR[0], long, wave, palm, scale = 1 }: PersonProps) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale}) translate(${-x} ${-y})`}>
      <rect x={x - 11} y={y - 42} width="9.5" height="40" rx="4.5" className={pants} />
      <rect x={x + 1.5} y={y - 42} width="9.5" height="40" rx="4.5" className={pants} />
      <ellipse cx={x - 7} cy={y - 1} rx="7" ry="3.2" className="fill-slate-700 dark:fill-slate-500" />
      <ellipse cx={x + 7} cy={y - 1} rx="7" ry="3.2" className="fill-slate-700 dark:fill-slate-500" />
      {/* Arms first, so the body covers the shoulders */}
      {palm ? (
        <g>
          <rect x={x - 25} y={y - 108} width="8" height="32" rx="4" transform={`rotate(-28 ${x - 21} ${y - 78})`} className={shirt} />
          <circle cx={x - 36} cy={y - 108} r="5" fill={skin} />
        </g>
      ) : (
        <g>
          <rect x={x - 25} y={y - 78} width="8" height="34" rx="4" transform={`rotate(8 ${x - 21} ${y - 78})`} className={shirt} />
          <circle cx={x - 25} cy={y - 44} r="4.5" fill={skin} />
        </g>
      )}
      {wave ? (
        <g>
          <rect x={x + 17} y={y - 108} width="8" height="32" rx="4" transform={`rotate(28 ${x + 21} ${y - 78})`} className={shirt} />
          <circle cx={x + 36} cy={y - 108} r="5" fill={skin} />
        </g>
      ) : (
        <g>
          <rect x={x + 17} y={y - 78} width="8" height="34" rx="4" transform={`rotate(-8 ${x + 21} ${y - 78})`} className={shirt} />
          <circle cx={x + 25} cy={y - 44} r="4.5" fill={skin} />
        </g>
      )}
      <path d={`M${x - 17} ${y - 40}L${x - 16} ${y - 76}Q${x} ${y - 86} ${x + 16} ${y - 76}L${x + 17} ${y - 40}z`} className={shirt} />
      <Head x={x} y={y - 98} skin={skin} hair={hair} long={long} />
    </g>
  );
}

/** A person sitting on a seat at height `seat`, facing the viewer. */
function Seated({ x, y, seat, shirt, pants, skin = SKIN[0], hair = HAIR[0], long }: PersonProps & { seat: number }) {
  return (
    <g>
      <rect x={x - 11} y={seat - 6} width="9.5" height={y - seat + 4} rx="4.5" className={pants} />
      <rect x={x + 1.5} y={seat - 6} width="9.5" height={y - seat + 4} rx="4.5" className={pants} />
      <rect x={x - 17} y={seat - 10} width="34" height="12" rx="6" className={pants} />
      <ellipse cx={x - 7} cy={y - 1} rx="7" ry="3.2" className="fill-slate-700 dark:fill-slate-500" />
      <ellipse cx={x + 7} cy={y - 1} rx="7" ry="3.2" className="fill-slate-700 dark:fill-slate-500" />
      <rect x={x - 25} y={seat - 44} width="8" height="32" rx="4" transform={`rotate(14 ${x - 21} ${seat - 44})`} className={shirt} />
      <rect x={x + 17} y={seat - 44} width="8" height="32" rx="4" transform={`rotate(-14 ${x + 21} ${seat - 44})`} className={shirt} />
      <circle cx={x - 13} cy={seat - 12} r="4.5" fill={skin} />
      <circle cx={x + 13} cy={seat - 12} r="4.5" fill={skin} />
      <path d={`M${x - 17} ${seat - 8}L${x - 16} ${seat - 42}Q${x} ${seat - 52} ${x + 16} ${seat - 42}L${x + 17} ${seat - 8}z`} className={shirt} />
      <Head x={x} y={seat - 64} skin={skin} hair={hair} long={long} />
    </g>
  );
}

function Plant({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <path d={`M${x} ${y - 18}c-14-6-18-22-10-30c6 8 10 18 10 30z`} className="fill-emerald-400" />
      <path d={`M${x} ${y - 18}c12-8 14-24 6-30c-6 8-8 18-6 30z`} className="fill-lime-400" />
      <path d={`M${x} ${y - 16}c-4-14 0-30 0-36c4 8 4 24 0 36z`} className="fill-teal-500" />
      <path d={`M${x - 10} ${y - 18}h20l-3 18h-14z`} className="fill-orange-400" />
    </g>
  );
}

function Heart({ x, y, size = 1, className = "fill-rose-500" }: { x: number; y: number; size?: number; className?: string }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${size})`}
      d="M0 8c-7-5-12-9-12-14a6 6 0 0 1 12-2a6 6 0 0 1 12 2c0 5-5 9-12 14z"
      className={className}
    />
  );
}

/** Two people with tea on a sofa, one with an arm round the other: support from family. */
export function FamilyScene({ className }: Props) {
  return (
    <Frame className={className} backdrop="fill-rose-50 dark:fill-slate-900">
      <path d="M0 160h320v20a20 20 0 0 1-20 20H20A20 20 0 0 1 0 180z" className={FLOOR} />
      {/* Window with a warm sun */}
      <rect x="206" y="24" width="84" height="66" rx="10" className="fill-sky-200 dark:fill-indigo-900" />
      <circle cx="262" cy="52" r="14" className="fill-amber-300 dark:fill-amber-200" />
      <path d="M248 24v66M206 57h84" strokeWidth="4" className="stroke-white dark:stroke-slate-700" />
      {/* Sofa */}
      <rect x="48" y="92" width="168" height="54" rx="18" className="fill-rose-300 dark:fill-rose-800" />
      <Seated x={104} y={172} seat={140} shirt="fill-violet-500" pants="fill-indigo-700" skin={SKIN[1]} hair={HAIR[0]} long />
      <Seated x={160} y={172} seat={140} shirt="fill-teal-500" pants="fill-slate-600" skin={SKIN[3]} hair={HAIR[1]} />
      <rect x="40" y="128" width="184" height="26" rx="12" className="fill-rose-400 dark:fill-rose-700" />
      {/* Table with two cups of chai */}
      <rect x="236" y="138" width="60" height="8" rx="4" className="fill-amber-700 dark:fill-amber-600" />
      <rect x="244" y="146" width="6" height="26" rx="3" className="fill-amber-700 dark:fill-amber-600" />
      <rect x="282" y="146" width="6" height="26" rx="3" className="fill-amber-700 dark:fill-amber-600" />
      <path d="M246 124h14l-2 14h-10z" className="fill-sky-400" />
      <path d="M270 124h14l-2 14h-10z" className="fill-fuchsia-400" />
      <path d="M252 118q-3-5 0-9M276 118q-3-5 0-9" fill="none" strokeWidth="2" strokeLinecap="round" className="stroke-slate-400" />
      <Heart x={132} y={40} size={1.3} />
      <Heart x={112} y={26} size={0.7} className="fill-pink-400" />
      <Plant x={28} y={172} />
    </Frame>
  );
}

/** Someone walking a path towards the sunrise: a fresh start. */
export function SunriseScene({ className }: Props) {
  return (
    <Frame className={className} backdrop="fill-amber-50 dark:fill-indigo-950">
      <circle cx="210" cy="100" r="46" className="fill-amber-300 dark:fill-amber-400/80" />
      <circle cx="210" cy="100" r="64" className="fill-amber-200/50 dark:fill-amber-400/15" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <path
          key={i}
          d="M210 30v-14"
          strokeWidth="4"
          strokeLinecap="round"
          transform={`rotate(${-90 + i * 30} 210 100) rotate(90 210 100)`}
          className="stroke-orange-300 dark:stroke-orange-400/60"
        />
      ))}
      <path d="M0 120q60-40 130-10t190-20v90a20 20 0 0 1-20 20H20A20 20 0 0 1 0 180z" className="fill-teal-300 dark:fill-teal-800" />
      <path d="M0 146q90-34 170-8t150-6v48a20 20 0 0 1-20 20H20A20 20 0 0 1 0 180z" className="fill-emerald-400 dark:fill-emerald-700" />
      <path d="M0 172q80-16 160-6t160 0v14a20 20 0 0 1-20 20H20A20 20 0 0 1 0 180z" className="fill-lime-300 dark:fill-lime-800" />
      {/* The path */}
      <path d="M150 200q-10-30 40-46t40-24" fill="none" strokeWidth="14" strokeLinecap="round" className="stroke-amber-100 dark:stroke-amber-200/40" />
      <Standing x={96} y={182} shirt="fill-orange-500" pants="fill-indigo-700" skin={SKIN[2]} hair={HAIR[0]} wave />
      {/* Birds */}
      <path d="M58 40q6-6 12 0q6-6 12 0M100 28q5-5 10 0q5-5 10 0M262 30q5-5 10 0q5-5 10 0" fill="none" strokeWidth="2.5" strokeLinecap="round" className="stroke-slate-600 dark:stroke-slate-300" />
    </Frame>
  );
}

/** A phone with drinks going down week by week, a calendar of ticks and a glass of water. */
export function TrackerScene({ className }: Props) {
  const bars = [62, 52, 40, 30, 20];
  const bar = ["fill-rose-400", "fill-orange-400", "fill-amber-400", "fill-lime-500", "fill-emerald-500"];
  return (
    <Frame className={className} backdrop="fill-cyan-50 dark:fill-slate-900">
      <circle cx="60" cy="60" r="40" className="fill-cyan-200/70 dark:fill-cyan-500/15" />
      <circle cx="270" cy="150" r="44" className="fill-violet-200/70 dark:fill-violet-500/15" />
      {/* Phone */}
      <rect x="112" y="20" width="96" height="168" rx="18" strokeWidth="3" className="fill-white stroke-slate-300 dark:fill-slate-800 dark:stroke-slate-600" />
      <rect x="146" y="28" width="28" height="5" rx="2.5" className="fill-slate-200 dark:fill-slate-600" />
      <path d="M124 140h72" strokeWidth="2" className="stroke-slate-200 dark:stroke-slate-600" />
      {bars.map((h, i) => (
        <rect key={i} x={126 + i * 14} y={138 - h} width="10" height={h} rx="3" className={bar[i]} />
      ))}
      <path d="M128 64l14 8 14 10 14 10 14 12" fill="none" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="1 5" className="stroke-sky-500" />
      <rect x="124" y="152" width="72" height="16" rx="8" className="fill-emerald-500" />
      {/* Calendar */}
      <rect x="22" y="96" width="76" height="78" rx="10" className="fill-white dark:fill-slate-800" />
      <rect x="22" y="96" width="76" height="18" rx="9" className="fill-violet-500" />
      {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
        <g key={i}>
          <circle cx={36 + (i % 3) * 24} cy={126 + Math.floor(i / 3) * 16} r="6" className={i === 8 ? "fill-slate-200 dark:fill-slate-600" : ["fill-emerald-400", "fill-sky-400", "fill-fuchsia-400"][i % 3]} />
          {i === 8 ? null : (
            <path d={`M${33 + (i % 3) * 24} ${126 + Math.floor(i / 3) * 16}l2 2 4-4`} fill="none" strokeWidth="1.6" strokeLinecap="round" className="stroke-white" />
          )}
        </g>
      ))}
      {/* A glass of water with lemon */}
      <path d="M232 70h44l-6 70h-32z" className="fill-sky-100/80 stroke-sky-300 dark:fill-sky-400/20 dark:stroke-sky-500" strokeWidth="2" />
      <path d="M236 96h36l-4 44h-28z" className="fill-sky-300 dark:fill-sky-500/60" />
      <circle cx="272" cy="72" r="11" className="fill-yellow-300" />
      <circle cx="272" cy="72" r="7" className="fill-yellow-100" />
      <path d="M254 62v-24" strokeWidth="3" strokeLinecap="round" className="stroke-pink-400" />
    </Frame>
  );
}

/** Someone sitting cross-legged with breathing circles: riding out a craving. */
export function CalmScene({ className }: Props) {
  return (
    <Frame className={className} backdrop="fill-violet-50 dark:fill-slate-900">
      <circle cx="160" cy="92" r="78" className="fill-violet-200/60 dark:fill-violet-500/10" />
      <circle cx="160" cy="92" r="58" className="fill-fuchsia-200/60 dark:fill-fuchsia-500/15" />
      <circle cx="160" cy="92" r="38" className="fill-pink-200/70 dark:fill-pink-500/20" />
      <rect x="86" y="170" width="148" height="12" rx="6" className="fill-teal-400 dark:fill-teal-700" />
      {/* Crossed legs */}
      <path d="M124 170q36-22 72 0z" className="fill-indigo-600" />
      <path d="M134 168q26-12 52 0" fill="none" strokeWidth="9" strokeLinecap="round" className="stroke-indigo-700" />
      {/* Arms resting on the knees */}
      <path d="M140 118q-22 22-10 46" fill="none" strokeWidth="8" strokeLinecap="round" className="stroke-violet-500" />
      <path d="M180 118q22 22 10 46" fill="none" strokeWidth="8" strokeLinecap="round" className="stroke-violet-500" />
      <circle cx="130" cy="164" r="4.5" fill={SKIN[0]} />
      <circle cx="190" cy="164" r="4.5" fill={SKIN[0]} />
      <path d="M143 166L144 116Q160 106 176 116L177 166z" className="fill-violet-500" />
      {/* Head with closed eyes */}
      <g>
        <path d="M146 86q-2 16 4 22h20q6-6 4-22z" fill={HAIR[0]} />
        <rect x="156" y="98" width="8" height="9" rx="3" fill={SKIN[0]} />
        <circle cx="160" cy="90" r="12" fill={SKIN[0]} />
        <path d="M147.5 89a12.5 12.5 0 0 1 25 0q-6-6-13-5q-7 1-12 5z" fill={HAIR[0]} />
        <path d="M154 92q2 2 4 0M162 92q2 2 4 0" fill="none" strokeWidth="1.4" strokeLinecap="round" className="stroke-slate-800" />
        <path d="M157 96q3 2 6 0" fill="none" strokeWidth="1.4" strokeLinecap="round" className="stroke-slate-800" />
      </g>
      {/* Breath, in and out */}
      <path d="M40 70q10-10 20 0t20 0M240 70q10-10 20 0t20 0M44 120q10-10 20 0M256 120q10-10 20 0" fill="none" strokeWidth="3" strokeLinecap="round" className="stroke-cyan-400" />
      {["fill-emerald-400", "fill-sky-400", "fill-violet-400", "fill-amber-400", "fill-rose-400"].map((fill, i) => (
        <circle key={fill} cx={120 + i * 20} cy="20" r={7 - i} className={fill} />
      ))}
    </Frame>
  );
}

/** Two people talking at a table, with a phone for a helpline: talking to someone who can help. */
export function TalkScene({ className }: Props) {
  return (
    <Frame className={className} backdrop="fill-teal-50 dark:fill-slate-900">
      <path d="M0 172h320v8a20 20 0 0 1-20 20H20A20 20 0 0 1 0 180z" className={FLOOR} />
      {/* Chairs */}
      <rect x="44" y="96" width="12" height="76" rx="6" className="fill-sky-600 dark:fill-sky-700" />
      <rect x="264" y="96" width="12" height="76" rx="6" className="fill-amber-600 dark:fill-amber-700" />
      <Seated x={84} y={172} seat={140} shirt="fill-sky-500" pants="fill-slate-700" skin={SKIN[1]} hair={HAIR[2]} />
      <Seated x={236} y={172} seat={140} shirt="fill-amber-500" pants="fill-teal-800" skin={SKIN[0]} hair={HAIR[1]} long />
      {/* Table */}
      <rect x="120" y="128" width="80" height="9" rx="4.5" className="fill-teal-600 dark:fill-teal-500" />
      <rect x="156" y="137" width="8" height="35" rx="4" className="fill-teal-600 dark:fill-teal-500" />
      <rect x="146" y="112" width="20" height="16" rx="4" className="fill-indigo-500" />
      <path d="M176 118h14v10h-14z" className="fill-pink-400" />
      {/* Speech */}
      <path d="M30 10h66a12 12 0 0 1 12 12v12a12 12 0 0 1-12 12H58l-10 10V46H30a12 12 0 0 1-12-12V22a12 12 0 0 1 12-12z" className="fill-white dark:fill-slate-700" />
      {[78, 95, 112].map((cx, i) => (
        <circle key={cx} cx={cx - 32} cy="28" r="5" className={["fill-sky-400", "fill-violet-400", "fill-emerald-400"][i]} />
      ))}
      <path d="M226 10h66a12 12 0 0 1 12 12v12a12 12 0 0 1-12 12h-20v10l-10-10h-36a12 12 0 0 1-12-12V22a12 12 0 0 1 12-12z" className="fill-white dark:fill-slate-700" />
      <Heart x={259} y={30} size={1.1} />
    </Frame>
  );
}

/** A calendar full of ticks, a medal and confetti: a streak worth marking. */
export function StreakScene({ className }: Props) {
  const confetti = [
    [40, 30, "fill-rose-400"],
    [72, 52, "fill-sky-400"],
    [262, 26, "fill-amber-400"],
    [290, 60, "fill-violet-400"],
    [230, 18, "fill-emerald-400"],
    [24, 76, "fill-fuchsia-400"],
    [300, 104, "fill-lime-400"],
    [116, 22, "fill-orange-400"]
  ] as const;
  return (
    <Frame className={className} backdrop="fill-emerald-50 dark:fill-slate-900">
      <path d="M0 176h320v4a20 20 0 0 1-20 20H20A20 20 0 0 1 0 180z" className="fill-emerald-200 dark:fill-emerald-900" />
      {confetti.map(([x, y, fill], i) => (
        <rect key={i} x={x} y={y} width="8" height="8" rx="2" transform={`rotate(${i * 23} ${x + 4} ${y + 4})`} className={fill} />
      ))}
      {/* Calendar */}
      <rect x="128" y="40" width="150" height="124" rx="14" className="fill-white dark:fill-slate-800" />
      <rect x="128" y="40" width="150" height="26" rx="13" className="fill-emerald-500" />
      <circle cx="152" cy="40" r="5" className="fill-emerald-700" />
      <circle cx="254" cy="40" r="5" className="fill-emerald-700" />
      {Array.from({ length: 15 }, (_, i) => {
        const cx = 148 + (i % 5) * 27;
        const cy = 86 + Math.floor(i / 5) * 26;
        const done = i < 12;
        const fill = done ? ["fill-emerald-400", "fill-teal-400", "fill-sky-400", "fill-violet-400", "fill-pink-400"][i % 5] : "fill-slate-200 dark:fill-slate-600";
        return (
          <g key={i}>
            <circle cx={cx} cy={cy} r="9" className={fill} />
            {done ? <path d={`M${cx - 4} ${cy}l3 3 5-6`} fill="none" strokeWidth="2" strokeLinecap="round" className="stroke-white" /> : null}
          </g>
        );
      })}
      <Standing x={72} y={178} shirt="fill-fuchsia-500" pants="fill-indigo-700" skin={SKIN[3]} hair={HAIR[3]} long wave />
      {/* Medal */}
      <path d="M262 132l-10 26 12-6 6 12 6-28z" className="fill-sky-500" />
      <path d="M286 132l10 26-12-6-6 12-6-28z" className="fill-rose-500" />
      <circle cx="274" cy="128" r="16" className="fill-amber-400" />
      <circle cx="274" cy="128" r="10" className="fill-amber-200" />
    </Frame>
  );
}

/** Someone reading in an armchair by a lamp, with a shelf of books: the guides. */
export function ReadingScene({ className }: Props) {
  const books = ["fill-rose-400", "fill-sky-400", "fill-amber-400", "fill-violet-400", "fill-emerald-400", "fill-orange-400", "fill-cyan-400", "fill-pink-400"];
  return (
    <Frame className={className} backdrop="fill-amber-50 dark:fill-slate-900">
      <path d="M0 172h320v8a20 20 0 0 1-20 20H20A20 20 0 0 1 0 180z" className="fill-orange-100 dark:fill-slate-800" />
      {/* Shelf */}
      <rect x="208" y="34" width="92" height="6" rx="3" className="fill-amber-700 dark:fill-amber-600" />
      <rect x="208" y="84" width="92" height="6" rx="3" className="fill-amber-700 dark:fill-amber-600" />
      {books.map((fill, i) => (
        <rect key={fill} x={212 + (i % 4) * 22} y={i < 4 ? 8 : 58} width="16" height="26" rx="3" transform={i === 3 ? `rotate(12 ${212 + 3 * 22 + 8} 34)` : undefined} className={fill} />
      ))}
      {/* Lamp */}
      <rect x="40" y="52" width="4" height="120" rx="2" className="fill-slate-500" />
      <path d="M22 54l10-28h24l10 28z" className="fill-yellow-300" />
      <path d="M30 56l-18 60h64l-18-60z" className="fill-yellow-200/50 dark:fill-yellow-300/15" />
      <ellipse cx="42" cy="172" rx="16" ry="4" className="fill-slate-500" />
      {/* Armchair */}
      <rect x="92" y="78" width="104" height="82" rx="22" className="fill-indigo-400 dark:fill-indigo-700" />
      <Seated x={144} y={176} seat={146} shirt="fill-emerald-500" pants="fill-slate-700" skin={SKIN[2]} hair={HAIR[1]} />
      <rect x="84" y="120" width="26" height="52" rx="12" className="fill-indigo-500 dark:fill-indigo-600" />
      <rect x="178" y="120" width="26" height="52" rx="12" className="fill-indigo-500 dark:fill-indigo-600" />
      {/* Open book */}
      <path d="M144 116c-8-5-20-6-28-3v22c8-3 20-2 28 3z" className="fill-white dark:fill-slate-200" />
      <path d="M144 116c8-5 20-6 28-3v22c-8-3-20-2-28 3z" className="fill-rose-100 dark:fill-rose-200" />
      <path d="M144 116v22" strokeWidth="1.5" className="stroke-rose-400" />
      <Plant x={270} y={172} />
    </Frame>
  );
}

/** A bed under the moon and stars: sleep. */
export function NightScene({ className }: Props) {
  const stars = [
    [40, 30],
    [80, 54],
    [130, 22],
    [230, 34],
    [290, 70],
    [196, 60]
  ] as const;
  return (
    <Frame className={className} backdrop="fill-indigo-100 dark:fill-indigo-950">
      <circle cx="262" cy="42" r="22" className="fill-yellow-200" />
      <circle cx="274" cy="34" r="20" className="fill-indigo-100 dark:fill-indigo-950" />
      {stars.map(([x, y]) => (
        <path key={`${x}-${y}`} d={`M${x} ${y - 6}l1.8 4.2 4.2 1.8-4.2 1.8-1.8 4.2-1.8-4.2-4.2-1.8 4.2-1.8z`} className="fill-amber-300" />
      ))}
      <path d="M0 176h320v4a20 20 0 0 1-20 20H20A20 20 0 0 1 0 180z" className="fill-violet-200 dark:fill-violet-900" />
      {/* Bed */}
      <rect x="40" y="96" width="14" height="80" rx="6" className="fill-amber-700 dark:fill-amber-600" />
      <rect x="266" y="120" width="12" height="56" rx="6" className="fill-amber-700 dark:fill-amber-600" />
      <rect x="50" y="134" width="222" height="24" rx="8" className="fill-sky-200 dark:fill-sky-800" />
      <rect x="58" y="112" width="44" height="24" rx="12" className="fill-white dark:fill-slate-300" />
      <circle cx="82" cy="112" r="12" fill={SKIN[1]} />
      <path d="M70 110a12 12 0 0 1 24 0q-6-5-12-4q-7 1-12 4z" fill={HAIR[0]} />
      <path d="M76 114q2 2 4 0M84 114q2 2 4 0" fill="none" strokeWidth="1.4" strokeLinecap="round" className="stroke-slate-800" />
      <path d="M92 118q60-18 174 2v20H92z" className="fill-violet-400 dark:fill-violet-600" />
      <path d="M110 124q30-6 60-2M180 124q30-2 70 4" fill="none" strokeWidth="3" strokeLinecap="round" className="stroke-fuchsia-300 dark:stroke-fuchsia-400" />
      <text x="114" y="86" fontSize="16" fontWeight="700" className="fill-indigo-500 dark:fill-indigo-300">
        z
      </text>
      <text x="128" y="70" fontSize="20" fontWeight="700" className="fill-indigo-500 dark:fill-indigo-300">
        z
      </text>
    </Frame>
  );
}

/** A friend offering a drink and someone holding juice, palm out: saying no. */
export function SayNoScene({ className }: Props) {
  return (
    <Frame className={className} backdrop="fill-pink-50 dark:fill-slate-900">
      {/* Bunting */}
      <path d="M0 22q160 34 320 0" fill="none" strokeWidth="2" className="stroke-slate-300 dark:stroke-slate-600" />
      {["fill-rose-400", "fill-amber-400", "fill-sky-400", "fill-violet-400", "fill-emerald-400", "fill-orange-400", "fill-pink-400", "fill-cyan-400"].map((fill, i) => {
        const x = 20 + i * 38;
        const y = 22 + Math.sin((i / 7) * Math.PI) * 15;
        return <path key={fill} d={`M${x - 9} ${y}h18l-9 16z`} className={fill} />;
      })}
      <path d="M0 176h320v4a20 20 0 0 1-20 20H20A20 20 0 0 1 0 180z" className="fill-pink-200 dark:fill-pink-950" />
      <Standing x={98} y={180} shirt="fill-sky-500" pants="fill-slate-700" skin={SKIN[0]} hair={HAIR[0]} palm long />
      <Standing x={222} y={180} shirt="fill-orange-500" pants="fill-indigo-800" skin={SKIN[2]} hair={HAIR[1]} />
      {/* Juice in the first person's other hand, a drink offered by the second */}
      <path d="M118 124h12l-2 18h-8z" className="fill-orange-300" />
      <path d="M190 120h12l-2 18h-8z" className="fill-amber-500" />
      {/* "No, thank you" */}
      <path d="M126 50h56a12 12 0 0 1 12 12v12a12 12 0 0 1-12 12h-36l-12 10V86h-8a12 12 0 0 1-12-12V62a12 12 0 0 1 12-12z" className="fill-white dark:fill-slate-700" />
      <circle cx="154" cy="68" r="10" strokeWidth="3" fill="none" className="stroke-rose-500" />
      <path d="M147 75l14-14" strokeWidth="3" strokeLinecap="round" className="stroke-rose-500" />
      <path d="M170 64l4 4 8-8" fill="none" strokeWidth="3" strokeLinecap="round" className="stroke-emerald-500" />
    </Frame>
  );
}

/** A clipboard with a heartbeat, a stethoscope and a pressure gauge: a check-up. */
export function CheckupScene({ className }: Props) {
  return (
    <Frame className={className} backdrop="fill-sky-50 dark:fill-slate-900">
      <circle cx="252" cy="58" r="40" className="fill-rose-200/70 dark:fill-rose-500/15" />
      <circle cx="70" cy="160" r="46" className="fill-teal-200/70 dark:fill-teal-500/15" />
      {/* Clipboard */}
      <rect x="92" y="28" width="110" height="148" rx="14" className="fill-amber-600 dark:fill-amber-700" />
      <rect x="102" y="44" width="90" height="122" rx="8" className="fill-white dark:fill-slate-800" />
      <rect x="128" y="20" width="38" height="18" rx="6" className="fill-slate-400" />
      <path d="M110 92h18l8-20 12 40 10-28 6 8h20" fill="none" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" className="stroke-rose-500" />
      {[124, 138, 152].map((y, i) => (
        <rect key={y} x="112" y={y} width={[70, 52, 60][i]} height="6" rx="3" className={["fill-sky-200 dark:fill-sky-800", "fill-violet-200 dark:fill-violet-800", "fill-emerald-200 dark:fill-emerald-800"][i]} />
      ))}
      {/* Stethoscope */}
      <path d="M226 96v30a26 26 0 0 0 52 0V96" fill="none" strokeWidth="5" strokeLinecap="round" className="stroke-teal-600 dark:stroke-teal-400" />
      <path d="M252 152v10" strokeWidth="5" strokeLinecap="round" className="stroke-teal-600 dark:stroke-teal-400" />
      <circle cx="252" cy="168" r="10" className="fill-slate-400" />
      <circle cx="252" cy="168" r="5" className="fill-slate-200" />
      <Heart x={252} y={62} size={1.4} />
      {/* Gauge */}
      <circle cx="46" cy="60" r="24" className="fill-white dark:fill-slate-800" />
      <circle cx="46" cy="60" r="24" fill="none" strokeWidth="4" className="stroke-indigo-400" />
      <path d="M46 60l12-10" strokeWidth="3" strokeLinecap="round" className="stroke-rose-500" />
      <circle cx="46" cy="60" r="3" className="fill-slate-700 dark:fill-slate-200" />
    </Frame>
  );
}

/** Bottles of different sizes beside a measuring peg: sizes and strengths. */
export function BottlesScene({ className }: Props) {
  const bottles = [
    { x: 56, h: 120, body: "fill-emerald-500", label: "fill-amber-200" },
    { x: 116, h: 92, body: "fill-amber-500", label: "fill-white" },
    { x: 168, h: 70, body: "fill-sky-500", label: "fill-pink-200" }
  ];
  return (
    <Frame className={className} backdrop="fill-orange-50 dark:fill-slate-900">
      <path d="M0 168h320v12a20 20 0 0 1-20 20H20A20 20 0 0 1 0 180z" className="fill-amber-200 dark:fill-amber-900" />
      {bottles.map(({ x, h, body, label }) => {
        const top = 168 - h;
        return (
          <g key={x}>
            <rect x={x - 6} y={top - 4} width="12" height="10" rx="3" className="fill-slate-500" />
            <path d={`M${x - 7} ${top + 6}h14v${h * 0.18}q14 6 14 22V${168}h-42V${top + 6 + h * 0.18 + 22}q0-16 14-22z`} className={body} />
            <rect x={x - 16} y={top + h * 0.5} width="32" height={h * 0.26} rx="4" className={label} />
          </g>
        );
      })}
      {/* Peg measure with a scale */}
      <path d="M226 106h40l-6 62h-28z" className="fill-white/80 stroke-violet-400 dark:fill-slate-700" strokeWidth="2" />
      <path d="M229 136h34l-3 32h-28z" className="fill-violet-400" />
      {[120, 136, 152].map((y) => (
        <path key={y} d={`M268 ${y}h12`} strokeWidth="2.5" strokeLinecap="round" className="stroke-violet-500" />
      ))}
      <text x="240" y="96" fontSize="16" fontWeight="700" className="fill-rose-500">
        %
      </text>
      <circle cx="286" cy="48" r="14" className="fill-yellow-300" />
      <circle cx="40" cy="36" r="10" className="fill-cyan-300" />
      <circle cx="210" cy="40" r="6" className="fill-fuchsia-300" />
    </Frame>
  );
}

/** An open door with a welcome mat, light and a plant: starting out. */
export function WelcomeScene({ className }: Props) {
  return (
    <Frame className={className} backdrop="fill-emerald-50 dark:fill-slate-900">
      <path d="M0 172h320v8a20 20 0 0 1-20 20H20A20 20 0 0 1 0 180z" className="fill-teal-100 dark:fill-slate-800" />
      {/* Door frame and light */}
      <rect x="114" y="26" width="92" height="146" rx="8" className="fill-amber-200 dark:fill-amber-300/30" />
      <path d="M114 172l-30 22h152l-30-22z" className="fill-amber-100 dark:fill-amber-300/15" />
      <path d="M206 26l40 16v146l-40-16z" className="fill-sky-500 dark:fill-sky-700" />
      <circle cx="236" cy="104" r="4" className="fill-amber-300" />
      <rect x="128" y="174" width="64" height="10" rx="5" className="fill-rose-400" />
      <Standing x={160} y={172} shirt="fill-violet-500" pants="fill-slate-700" skin={SKIN[1]} hair={HAIR[0]} wave />
      <Plant x={54} y={172} />
      <Plant x={286} y={172} />
      {["fill-rose-300", "fill-sky-300", "fill-amber-300", "fill-violet-300"].map((fill, i) => (
        <circle key={fill} cx={40 + i * 26} cy={40 + (i % 2) * 14} r={6 + (i % 2) * 3} className={fill} />
      ))}
    </Frame>
  );
}

export type SceneComponent = (props: Props) => ReactNode;

/** The picture for each "what Recoverly is for" page. */
export const APP_SCENES: Record<AppSlug, SceneComponent> = {
  "sobriety-app": StreakScene,
  "quit-drinking-app": SunriseScene,
  "drink-tracker-app": TrackerScene,
  "de-addiction-app": TalkScene,
  "family-support-app": FamilyScene,
  "craving-help-app": CalmScene
};

/** The picture for each guide. */
export const GUIDE_SCENES: Record<LearnSlug, SceneComponent> = {
  "stopping-alcohol-safely": TalkScene,
  "understanding-audit-score": TrackerScene,
  "standard-drink-india": BottlesScene,
  "coping-with-alcohol-cravings": CalmScene,
  "after-a-drinking-slip": SunriseScene,
  "helping-someone-who-drinks": FamilyScene,
  "how-to-cut-down-on-drinking": TrackerScene,
  "alcohol-and-sleep": NightScene,
  "tele-manas-14416": TalkScene,
  "how-to-say-no-to-a-drink": SayNoScene,
  "alcohol-anxiety-and-low-mood": CalmScene,
  "what-happens-when-you-stop-drinking": SunriseScene,
  "alcohol-and-your-liver": CheckupScene,
  "alcohol-and-blood-pressure": CheckupScene,
  "alcohol-bottle-sizes-india": BottlesScene,
  "alcohol-percentage-in-drinks": BottlesScene
};
