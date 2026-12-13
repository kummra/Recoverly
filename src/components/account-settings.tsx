"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Building2, User, Users } from "lucide-react";

import { useAccountKind } from "@/components/account-kind-provider";
import { DeleteAccount } from "@/components/delete-account";
import { EmailVerification } from "@/components/email-verification";
import { useT } from "@/components/i18n-provider";
import { LanguageSettings } from "@/components/language-settings";
import { PasswordChange } from "@/components/password-change";
import { PrivacyLock } from "@/components/privacy-lock";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/use-auth";
import { homeForKind } from "@/lib/account-kind";
import { chooseOwnTracking, saveAccountType } from "@/lib/account-type";

/**
 * Settings for a supporter or an organisation (`lib/account-kind.ts`): their account, language,
 * the privacy lock, sign-in and deleting the account. Goals, reminders, plans, the band and the
 * rest are for someone tracking their own drinking, so they are not here.
 */
export function AccountSettings() {
  const t = useT();
  const { user } = useAuth();
  const kind = useAccountKind();
  const isOrganisation = kind.type === "organisation";
  const Icon = isOrganisation ? Building2 : Users;

  return (
    <div className="stagger-children space-y-6">
      <div>
        <h1 className="text-xl font-bold">{t("settings.title")}</h1>
        <p className="text-sm text-muted-foreground">{t(isOrganisation ? "roles.settingsSubtitleOrganisation" : "roles.settingsSubtitleCircle")}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Icon className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden />
              {t("roles.settingsTitle")}
            </CardTitle>
            <CardDescription className="leading-relaxed">{t(isOrganisation ? "roles.settingsOrganisation" : "roles.settingsCircle")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs text-subtle">{t("settings.account")}</Label>
              <Input value={user?.email ?? t("settings.unknown")} readOnly className="bg-surface-muted text-muted-foreground" />
            </div>
            <Button asChild className="gap-1.5">
              <Link href={homeForKind(kind)}>
                {t(isOrganisation ? "roles.goPortal" : "roles.goHome")}
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </Button>
            {!isOrganisation && <p className="text-xs leading-relaxed text-subtle">{t("roles.editOnPage")}</p>}
            <div className="space-y-2 border-t border-border pt-4">
              <p className="text-sm leading-relaxed text-muted-foreground">{t("roles.useForSelfHint")}</p>
              <Button type="button" variant="outline" size="sm" onClick={chooseOwnTracking}>
                {t("roles.useForSelf")}
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <LanguageSettings />
          <PrivacyLock />
          <EmailVerification />
          <PasswordChange />
          <DeleteAccount />
        </div>
      </div>
    </div>
  );
}

/**
 * On the settings of someone tracking their own drinking, when the same account also has a
 * supporter page or runs an organisation: one tap to switch to that, so each has its own pages.
 */
export function OtherPagesCard() {
  const t = useT();
  const router = useRouter();
  const kind = useAccountKind();
  if (!kind.ready || (!kind.hasSupporterPage && !kind.runsOrganisation)) return null;

  const switchTo = (type: "circle" | "organisation") => {
    saveAccountType(type);
    router.push(homeForKind({ type, circleRole: kind.circleRole }));
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <User className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden />
          {t("roles.settingsTitle")}
        </CardTitle>
        <CardDescription className="leading-relaxed">{t("roles.settingsMember")}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-2">
        {kind.hasSupporterPage && (
          <Button type="button" variant="outline" size="sm" onClick={() => switchTo("circle")}>
            {t("roles.switchToCircle")}
          </Button>
        )}
        {kind.runsOrganisation && (
          <Button type="button" variant="outline" size="sm" onClick={() => switchTo("organisation")}>
            {t("roles.switchToOrganisation")}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
