"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ArrowRight, UserRound } from "lucide-react";

import { useAccountKind } from "@/components/account-kind-provider";
import { useT } from "@/components/i18n-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/hooks/use-auth";
import { homeForKind } from "@/lib/account-kind";
import { chooseOwnTracking } from "@/lib/account-type";
import { loginPathFor } from "@/lib/safe-next";

function Skeleton() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="h-7 w-7 animate-pulse rounded-xl bg-surface" />
        <div className="h-5 w-32 animate-pulse rounded-lg bg-surface" />
      </div>
      <div className="h-3 w-48 animate-pulse rounded-lg bg-surface" />
      <div className="mt-2 h-36 animate-pulse rounded-2xl bg-surface" />
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="h-20 animate-pulse rounded-2xl bg-surface" />
        <div className="h-20 animate-pulse rounded-2xl bg-surface" />
        <div className="h-20 animate-pulse rounded-2xl bg-surface" />
      </div>
    </div>
  );
}

/**
 * Signed-in pages. With `memberOnly`, a page for someone tracking their own drinking: a
 * supporter or an organisation (`lib/account-kind.ts`) is shown the way to their own page
 * instead, or sent there straight away with `memberOnly="redirect"` (the dashboard, where the
 * app opens). They can still choose to use the account for their own tracking.
 */
export function ProtectedRoute({ children, memberOnly }: { children: React.ReactNode; memberOnly?: boolean | "redirect" }) {
  const { user, loading } = useAuth();
  const kind = useAccountKind();
  const router = useRouter();
  const elsewhere = Boolean(memberOnly) && kind.ready && kind.type !== "member";
  const home = homeForKind(kind);

  useEffect(() => {
    if (!loading && !user) {
      // The organisation pages come back here after sign-in; any other page goes to the usual place.
      router.replace(loginPathFor(`${window.location.pathname}${window.location.search}`));
    }
  }, [loading, router, user]);

  useEffect(() => {
    if (elsewhere && memberOnly === "redirect") router.replace(home);
  }, [elsewhere, memberOnly, router, home]);

  if (loading || (memberOnly && user && !kind.ready)) return <Skeleton />;
  if (!user) return null;
  if (elsewhere) return memberOnly === "redirect" ? <Skeleton /> : <NotForThisAccount home={home} isOrganisation={kind.type === "organisation"} />;
  return <>{children}</>;
}

function NotForThisAccount({ home, isOrganisation }: { home: string; isOrganisation: boolean }) {
  const t = useT();
  return (
    <Card className="mx-auto max-w-2xl">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <UserRound className="h-5 w-5 text-emerald-600 dark:text-emerald-400" aria-hidden />
          {t("roles.memberOnlyTitle")}
        </CardTitle>
        <CardDescription className="leading-relaxed">{t(isOrganisation ? "roles.memberOnlyOrganisation" : "roles.memberOnlyCircle")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Button asChild className="gap-1.5">
          <Link href={home}>
            {t(isOrganisation ? "roles.goPortal" : "roles.goHome")}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </Button>
        <div className="space-y-2 border-t border-border pt-4">
          <p className="text-sm leading-relaxed text-muted-foreground">{t("roles.useForSelfHint")}</p>
          <Button type="button" variant="outline" size="sm" onClick={chooseOwnTracking}>
            {t("roles.useForSelf")}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
