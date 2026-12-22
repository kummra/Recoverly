"use client";

import { ArrowRight, BookOpen, HeartHandshake, MessageCircleQuestion, ShieldCheck, Smartphone, Sparkles, type LucideIcon } from "lucide-react";
import Link from "next/link";

import { useI18n } from "@/components/i18n-provider";
import { APP_LOOK } from "@/components/app-icons";
import { FEATURE_SPOTS } from "@/components/illustrations";
import { APP_PHOTOS, Photo } from "@/components/photos";
import { APP_SCENES, TalkScene } from "@/components/scenes";
import { useAuth } from "@/hooks/use-auth";
import { ACCENTS, accentAt } from "@/lib/accents";
import { HOME_APPS, HOME_FAQ, HOME_FEATURES, HOME_GUIDES } from "@/lib/seo/home-content";
import { cn } from "@/lib/utils";

const LINK =
  "rounded underline underline-offset-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/**
 * Plain text about what Recoverly is, below the signed-out home page.
 *
 * Before this, the home page said only "You are building a healthier identity":
 * kind, but it never named alcohol, India, the languages or the guides, so a
 * search engine had almost nothing to match against what people type. This is
 * the same promise, written the way a person would ask for it.
 *
 * Shown only to someone who is signed out and reading in English. It is
 * rendered on the server too, so a crawler sees it, and what a crawler sees is
 * exactly what an English-reading visitor sees (no hidden text). The words
 * come from `lib/seo/home-content.ts`, which the structured data also reads.
 * Other languages have their own pages (the guides, support, FAQ and the
 * policy are all translated); this block is not translated yet.
 */
const FAQ_BORDERS = [
  "border-emerald-400",
  "border-sky-400",
  "border-violet-400",
  "border-amber-400",
  "border-rose-400",
  "border-teal-400",
  "border-fuchsia-400",
  "border-orange-400",
  "border-indigo-400",
  "border-lime-400",
  "border-pink-400",
  "border-cyan-400"
];

function SectionIcon({ Icon, tile }: { Icon: LucideIcon; tile: string }) {
  return (
    <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", tile)} aria-hidden>
      <Icon className="h-5 w-5" />
    </span>
  );
}

export function HomeAbout() {
  const { locale } = useI18n();
  const { user } = useAuth();
  if (locale !== "en" || user) return null;

  return (
    <section aria-labelledby="home-about-title" className="relative space-y-8 overflow-hidden rounded-2xl border border-border bg-card p-6 sm:p-8">
      <div className="rainbow-bar absolute inset-x-0 top-0 h-1.5" aria-hidden />
      <div className="space-y-3">
        <h2 id="home-about-title" className="flex items-center gap-3 text-xl font-semibold">
          <SectionIcon Icon={HeartHandshake} tile={ACCENTS.rose.tile} />
          What Recoverly is: a free sobriety app for India
        </h2>
        <p className="text-sm leading-relaxed text-body sm:text-base">
          Recoverly is a free web app for people in India who want to drink less or stop. It is private by design, works in any
          browser, can be installed on a phone like an app, and is available in English, Hindi, Marathi, Punjabi, Tamil, Telugu,
          Kannada, Malayalam and Gujarati. It is a support tool, not medical care. If you drink heavily every day, see a doctor
          before you stop, because stopping suddenly can be dangerous.{" "}
          <Link href="/guide" className={LINK}>
            See how it works
          </Link>
          .
        </p>
      </div>

      <div className="space-y-3">
        <h2 className="flex items-center gap-3 text-xl font-semibold">
          <SectionIcon Icon={Sparkles} tile={ACCENTS.violet.tile} />
          What you can do in Recoverly
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {HOME_FEATURES.map((feature, index) => {
            const accent = accentAt(index);
            const Spot = FEATURE_SPOTS[index % FEATURE_SPOTS.length];
            return (
              <li
                key={feature}
                className={cn("relative overflow-hidden rounded-2xl border p-4 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg", accent.card, accent.hover)}
              >
                <div className={cn("absolute inset-x-0 top-0 h-1", accent.bar)} aria-hidden />
                <Spot className="mb-2" />
                <p className="text-sm font-medium leading-snug text-foreground sm:text-base">{feature}</p>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="space-y-3">
        <h2 className="flex items-center gap-3 text-xl font-semibold">
          <SectionIcon Icon={Smartphone} tile={ACCENTS.sky.tile} />
          What people use Recoverly for
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {HOME_APPS.map((app) => {
            const { Icon, accent } = APP_LOOK[app.slug];
            const Scene = APP_SCENES[app.slug];
            const photo = APP_PHOTOS[app.slug];
            return (
              <li key={app.slug}>
                <Link
                  href={`/apps/${app.slug}`}
                  className={cn(
                    "group flex h-full flex-col gap-3 rounded-xl border p-3 text-sm font-medium leading-snug transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-base",
                    accent.card,
                    accent.hover
                  )}
                >
                  {photo ? (
                    <Photo name={photo} sizes="(min-width: 640px) 30rem, 100vw" className="rounded-lg" />
                  ) : (
                    <Scene className="rounded-lg" />
                  )}
                  <span className="flex items-center gap-3">
                    <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", accent.tile)}>
                      <Icon className="h-5 w-5" aria-hidden />
                    </span>
                    <span className="flex-1 group-hover:underline">{app.heading}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        <p className="text-sm text-body sm:text-base">
          <Link href="/apps" className={cn(LINK, "inline-flex items-center gap-1 font-medium", ACCENTS.violet.text)}>
            Everything the free alcohol app does
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </p>
      </div>

      <div className="space-y-3">
        <h2 className="flex items-center gap-3 text-xl font-semibold">
          <SectionIcon Icon={BookOpen} tile={ACCENTS.amber.tile} />
          Guides to read first
        </h2>
        <p className="text-sm leading-relaxed text-body sm:text-base">
          Plain-language guides, each with the public-health sources it was checked against. You do not need an account to read them.
        </p>
        <ul className="grid gap-x-6 gap-y-2 text-sm leading-relaxed text-body sm:grid-cols-2 sm:text-base">
          {HOME_GUIDES.map((guide, index) => (
            <li key={guide.slug} className="flex gap-2.5">
              <span className={cn("mt-2 h-2 w-2 shrink-0 rounded-full", accentAt(index).dot)} aria-hidden />
              <Link href={`/learn/${guide.slug}`} className={LINK}>
                {guide.title}
              </Link>
            </li>
          ))}
        </ul>
        <p className="text-sm text-body sm:text-base">
          <Link href="/learn" className={LINK}>
            All the guides
          </Link>
        </p>
      </div>

      <div className={cn("grid items-center gap-4 rounded-2xl border p-5 md:grid-cols-[1fr_15rem]", ACCENTS.amber.card)}>
        <div className="space-y-3">
        <h2 className="flex items-center gap-3 text-xl font-semibold">
          <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", ACCENTS.amber.tile)}>
            <ShieldCheck className="h-5 w-5" aria-hidden />
          </span>
          Safe, private and never medical advice
        </h2>
        <p className="text-sm leading-relaxed text-body sm:text-base">
          Help is always one tap away: Tele-MANAS (14416) and the emergency number 112 are on the{" "}
          <Link href="/support" className={LINK}>
            Support and helplines
          </Link>{" "}
          page. Recoverly has no advertising and does not sell data, and an organisation that offers it cannot see who uses it. Read
          the{" "}
          <Link href="/privacy" className={LINK}>
            privacy policy
          </Link>{" "}
          or how{" "}
          <Link href="/trust" className={LINK}>
            people are protected
          </Link>
          .
        </p>
        </div>
        <TalkScene className="rounded-xl" />
      </div>

      <div className="space-y-3">
        <h2 className="flex items-center gap-3 text-xl font-semibold">
          <SectionIcon Icon={MessageCircleQuestion} tile={ACCENTS.indigo.tile} />
          Questions people ask
        </h2>
        <dl className="space-y-4">
          {HOME_FAQ.map((item, index) => (
            <div key={item.question} className={cn("border-l-4 pl-4", FAQ_BORDERS[index % FAQ_BORDERS.length])}>
              <dt className="text-sm font-semibold sm:text-base">{item.question}</dt>
              <dd className="mt-1 text-sm leading-relaxed text-body sm:text-base">{item.answer}</dd>
            </div>
          ))}
        </dl>
        <p className="text-sm text-body sm:text-base">
          More answers are on the{" "}
          <Link href="/faq" className={LINK}>
            FAQ page
          </Link>
          .
        </p>
      </div>
    </section>
  );
}
