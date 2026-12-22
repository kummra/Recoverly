"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Home, LayoutDashboard, BarChart3, Bot, Settings, Menu, X, LogOut, LogIn, LifeBuoy, ClipboardCheck, Lock, Users, BookOpen, Stethoscope, Building2, Wrench, HeartHandshake, ClipboardList, type LucideIcon } from "lucide-react";

import { useAppLock } from "@/components/app-lock-context";
import { Logo } from "@/components/logo";
import { useAccountKind } from "@/components/account-kind-provider";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { useT } from "@/components/i18n-provider";
import { type AccountKind, homeForKind } from "@/lib/account-kind";
import { chooseOwnTracking } from "@/lib/account-type";
import type { CircleRole } from "@/lib/circle";
import { accentAt } from "@/lib/accents";
import { cn } from "@/lib/utils";

type NavItem = {
  href: string;
  labelKey: string;
  icon: LucideIcon;
  /** Also current on the pages under it. */
  section?: boolean;
  /** Opens the person's own tracking: pressing it makes "member" the browser's choice first (`chooseOwnTracking`). */
  own?: boolean;
};

/** For someone cutting down or stopping: their own tracking. */
const navItems: NavItem[] = [
  { href: "/", labelKey: "nav.home", icon: Home },
  { href: "/dashboard", labelKey: "nav.dashboard", icon: LayoutDashboard },
  { href: "/records", labelKey: "nav.records", icon: BarChart3 },
  { href: "/assessment", labelKey: "nav.assessment", icon: ClipboardCheck },
  { href: "/ai", labelKey: "nav.ai", icon: Bot },
  { href: "/settings", labelKey: "nav.settings", icon: Settings }
];

const ROLE_PAGE: Record<CircleRole, { labelKey: string; icon: LucideIcon }> = {
  family: { labelKey: "nav.familyPage", icon: Users },
  supporter: { labelKey: "nav.friendPage", icon: Users },
  doctor: { labelKey: "nav.doctorPage", icon: Stethoscope }
};

/** A supporter's own tools, beside their role page: "My space" for family and friends, "Clinic tools" for a doctor. */
const ROLE_TOOLS: Record<CircleRole, { href: string; labelKey: string; icon: LucideIcon }> = {
  family: { href: "/circle/me", labelKey: "nav.mySpace", icon: HeartHandshake },
  supporter: { href: "/circle/me", labelKey: "nav.mySpace", icon: HeartHandshake },
  doctor: { href: "/circle/clinic", labelKey: "nav.clinicTools", icon: ClipboardList }
};
const CIRCLE_TOOL_PATHS = ["/circle/me", "/circle/clinic"];

/** The way back to someone's own tracking, kept in a supporter's or an organisation's menu for an account that has logged anything of its own. */
const OWN_TRACKING: NavItem = { href: "/dashboard", labelKey: "nav.myDashboard", icon: LayoutDashboard, own: true };

/**
 * Each kind of account gets its own menu (`lib/account-kind.ts`). A supporter (family or a
 * guardian, a friend, a doctor or counsellor) gets the page for their role, the guides, the
 * helplines and their settings; an organisation (an employer, a college, a clinic) gets the
 * portal, the toolkit, the guides and their settings. The tracking pages are for the person in
 * recovery, so they are not offered to either, unless the account has logged something of its
 * own: then "My dashboard" is there too, because a choice left in this browser by someone else
 * (a shared phone) must never shut a person out of their own tracking.
 */
export function itemsFor(kind: AccountKind): NavItem[] {
  const own = kind.tracksOwnDrinking ? [OWN_TRACKING] : [];
  if (kind.type === "circle") {
    const page = kind.circleRole ? ROLE_PAGE[kind.circleRole] : { labelKey: "nav.circle", icon: Users };
    const tools = kind.circleRole ? ROLE_TOOLS[kind.circleRole] : null;
    return [
      { href: homeForKind(kind), labelKey: page.labelKey, icon: page.icon, section: true },
      ...(tools ? [{ href: tools.href, labelKey: tools.labelKey, icon: tools.icon }] : []),
      ...own,
      { href: "/learn", labelKey: "nav.learn", icon: BookOpen, section: true },
      { href: "/support", labelKey: "nav.support", icon: LifeBuoy },
      { href: "/settings", labelKey: "nav.settings", icon: Settings }
    ];
  }
  if (kind.type === "organisation") {
    return [
      { href: "/portal", labelKey: "nav.portal", icon: Building2 },
      { href: "/partners/toolkit", labelKey: "nav.toolkit", icon: Wrench, section: true },
      ...own,
      { href: "/learn", labelKey: "nav.learn", icon: BookOpen, section: true },
      { href: "/support", labelKey: "nav.support", icon: LifeBuoy },
      { href: "/settings", labelKey: "nav.settings", icon: Settings }
    ];
  }
  return navItems;
}

function isCurrent(item: NavItem, pathname: string): boolean {
  if (pathname === item.href) return true;
  if (!item.section) return false;
  // A supporter's role page lives under /circle, so the whole of /circle is theirs.
  // The supporter's own tools have their own menu item, so they do not light up the role page too.
  if (item.href.startsWith("/circle") && CIRCLE_TOOL_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`))) return false;
  const base = item.href.startsWith("/circle") ? "/circle" : item.href;
  return pathname === base || pathname.startsWith(`${base}/`);
}

export function TopNav() {
  const t = useT();
  const pathname = usePathname();
  const { user, signOutUser } = useAuth();
  const lock = useAppLock();
  const [mobileOpen, setMobileOpen] = useState(false);
  const kind = useAccountKind();
  // Until the account is known, the plain menu without the tracking pages, so a supporter is never shown them first.
  const items = !user ? navItems : kind.ready ? itemsFor(kind) : navItems.filter((item) => item.href === "/" || item.href === "/settings");

  return (
    <header className="relative mb-6 overflow-hidden rounded-2xl border border-border bg-surface-muted px-4 py-3 backdrop-blur-md">
      <div className="rainbow-bar absolute inset-x-0 top-0 h-1" aria-hidden />
      {/* On a phone the header wraps instead of overflowing: a long "Log in" in Tamil or Malayalam pushed the menu
          button off a 360px screen. From the width where the full menu shows, it stays on one row. */}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 md:flex-nowrap">
        <Link href="/" className="flex items-center gap-2 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <Logo className="h-8 w-8 shrink-0" />
          <span className="text-lg font-semibold tracking-tight">Recoverly</span>
        </Link>

        {/* Desktop nav */}
        <nav aria-label={t("nav.primary")} className="hidden gap-1 text-sm text-body md:flex">
          {items.map((item, index) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={item.own ? chooseOwnTracking : undefined}
                aria-current={isCurrent(item, pathname) ? "page" : undefined}
                className={cn(
                  "flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 transition-all hover:bg-surface hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  isCurrent(item, pathname) &&
                    "bg-gradient-to-r from-emerald-100 via-sky-100 to-violet-100 text-foreground shadow-sm dark:from-emerald-500/20 dark:via-sky-500/20 dark:to-violet-500/20"
                )}
              >
                <Icon className={cn("h-4 w-4", accentAt(index).text)} />
                {t(item.labelKey)}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-2 md:ml-0">
          <ThemeToggle />
          {/* Only for someone who has turned the lock on: one tap to cover the
              app when a phone is about to be handed over. */}
          {user && lock.enabled && (
            <Button type="button" variant="ghost" size="icon" className="h-10 w-10" onClick={lock.lockNow}>
              <Lock className="h-4 w-4" />
              <span className="sr-only">{t("lock.lockNow")}</span>
            </Button>
          )}
          {user ? (
            <>
              <span className="hidden max-w-[140px] truncate text-xs text-muted-foreground xl:block">{user.email}</span>
              <Button type="button" variant="ghost" size="icon" className="h-10 w-10" onClick={() => signOutUser()}>
                <LogOut className="h-4 w-4" />
                <span className="sr-only">{t("nav.logout")}</span>
              </Button>
            </>
          ) : (
            <Button asChild size="sm" className="gap-1.5">
              <Link href="/login">
                <LogIn className="h-4 w-4" />
                {t("nav.login")}
              </Link>
            </Button>
          )}

          {/* Mobile toggle */}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-10 w-10 md:hidden"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? t("nav.closeMenu") : t("nav.openMenu")}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      {/* Mobile nav drawer */}
      {mobileOpen && (
        <nav className="mt-3 flex flex-col gap-1 border-t border-border pt-3 md:hidden" aria-label={t("nav.mobile")}>
          {items.filter((item) => item.href !== "/support").map((item, index) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => {
                  if (item.own) chooseOwnTracking();
                  setMobileOpen(false);
                }}
                aria-current={isCurrent(item, pathname) ? "page" : undefined}
                className={cn(
                  "flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm transition-all hover:bg-surface",
                  isCurrent(item, pathname) &&
                    "bg-gradient-to-r from-emerald-100 via-sky-100 to-violet-100 text-foreground dark:from-emerald-500/20 dark:via-sky-500/20 dark:to-violet-500/20"
                )}
              >
                <Icon className={cn("h-4 w-4", accentAt(index).text)} />
                {t(item.labelKey)}
              </Link>
            );
          })}

          {/* Crisis support must always be one tap away on mobile, where the
              footer links are a long scroll below the fold. */}
          <Link
            href="/support"
            onClick={() => setMobileOpen(false)}
            className={cn(
              "mt-1 flex items-center gap-2 rounded-xl border-t border-border px-3 pb-2.5 pt-3.5 text-sm text-sky-700 dark:text-sky-300 transition-all hover:bg-surface",
              pathname === "/support" && "bg-surface text-sky-800 dark:text-sky-200"
            )}
          >
            <LifeBuoy className="h-4 w-4" />
            {t("nav.support")}
          </Link>
        </nav>
      )}
    </header>
  );
}
