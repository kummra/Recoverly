/**
 * Words for giving each kind of account its own pages (`lib/account-kind.ts`): the menus for a
 * supporter and an organisation, the note on the tracking pages, and their own settings. Kept
 * in their own file per language and spread into each dictionary. The translations were written
 * for this app and have not yet had a native-speaker review.
 */
export const rolesEn: Record<string, string> = {
  "nav.familyPage": "Family page",
  "nav.friendPage": "Supporter page",
  "nav.doctorPage": "My patients",
  "nav.supporterPage": "My page",
  "nav.portal": "Organisation portal",
  "nav.toolkit": "Toolkit",
  "nav.myDashboard": "My dashboard",

  "roles.memberOnlyTitle": "This page is for tracking your own drinking",
  "roles.memberOnlyCircle":
    "This account is set up for someone who supports a person in recovery. Your own page shows what they choose to share with you.",
  "roles.memberOnlyOrganisation":
    "This account is set up for an organisation, such as an employer, a college or a clinic. Your organisation's tools are in the portal.",
  "roles.goHome": "Go to my page",
  "roles.goPortal": "Open the organisation portal",
  "roles.useForSelf": "Use this account to track my own drinking",
  "roles.useForSelfHint": "Only if you also want to drink less or stop yourself. You can switch back from Settings at any time.",

  "roles.homeCircleTitle": "Your supporter page",
  "roles.homeCircle": "See how the people you support are doing, as far as they choose to share, and send them a kind message.",
  "roles.homeOrganisationTitle": "Your organisation",
  "roles.homeOrganisation": "Your programmes, codes and anonymous reports are in the organisation portal.",

  "roles.settingsTitle": "This account",
  "roles.settingsSubtitleCircle": "Your account as a supporter.",
  "roles.settingsSubtitleOrganisation": "Your account for your organisation.",
  "roles.settingsCircle": "This account is for supporting someone who is cutting down or stopping.",
  "roles.settingsOrganisation": "This account is for running an organisation on Recoverly.",
  "roles.settingsMember": "This account also has a supporter page or an organisation. Each has its own pages and menu.",
  "roles.switchToCircle": "Switch to my supporter page",
  "roles.switchToOrganisation": "Switch to the organisation portal",
  "roles.editOnPage": "To change your name or role, use the link on your own page."
};
