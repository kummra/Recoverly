"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Home, LayoutDashboard, BarChart3, Bot, Settings, Menu, X, LogOut, LogIn, LifeBuoy, ClipboardCheck, Lock, Users, BookOpen } from "lucide-react";

import { useAppLock } from "@/components/app-lock-context";
import { Logo } from "@/components/logo";
import { useAccountType } from "@/hooks/use-account-type";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { useT } from "@/components/i18n-provider";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/", labelKey: "nav.home", icon: Home },
  { href: "/dashboard", labelKey: "nav.dashboard", icon: LayoutDashboard },
  { href: "/records", labelKey: "nav.records", icon: BarChart3 },
  { href: "/assessment", labelKey: "nav.assessment", icon: ClipboardCheck },
  { href: "/ai", labelKey: "nav.ai", icon: Bot },
  { href: "/settings", labelKey: "nav.settings", icon: Settings }
];

/**
 * For someone who supports a person (`lib/account-type.ts`): their own page, the guides and the
 * helplines. The tracking pages are for the person in recovery, so they are not offered here,
 * though nothing stops a supporter who is also cutting down from opening them.
 */
const circleNavItems = [
  { href: "/", labelKey: "nav.home", icon: Home },
  { href: "/circle", labelKey: "nav.circle", icon: Users },
  { href: "/learn", labelKey: "nav.learn", icon: BookOpen },
  { href: "/support", labelKey: "nav.support", icon: LifeBuoy }
];

export function TopNav() {
  const t = useT();
  const pathname = usePathname();
  const { user, signOutUser } = useAuth();
  const lock = useAppLock();
  const [mobileOpen, setMobileOpen] = useState(false);
  const accountType = useAccountType();
  const items = user && accountType === "circle" ? circleNavItems : navItems;

  return (
    <header className="mb-6 rounded-2xl border border-border bg-surface-muted px-4 py-3 backdrop-blur-md">
      <div className="flex items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <Logo className="h-8 w-8 shrink-0" />
          <span className="text-lg font-semibold tracking-tight">Recoverly</span>
        </Link>

        {/* Desktop nav */}
        <nav aria-label={t("nav.primary")} className="hidden gap-1 text-sm text-body md:flex">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={pathname === item.href || (item.href === "/circle" && pathname.startsWith("/circle/")) ? "page" : undefined}
                className={cn(
                  "flex items-center gap-1.5 rounded-xl px-3 py-2 transition-all hover:bg-surface hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  pathname === item.href && "bg-surface text-foreground shadow-sm"
                )}
              >
                <Icon className="h-4 w-4" />
                {t(item.labelKey)}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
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
              <span className="hidden max-w-[140px] truncate text-xs text-muted-foreground lg:block">{user.email}</span>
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
          {items.filter((item) => item.href !== "/support").map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm transition-all hover:bg-surface",
                  pathname === item.href && "bg-surface text-foreground"
                )}
              >
                <Icon className="h-4 w-4" />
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
