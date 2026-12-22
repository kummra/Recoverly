import { careEn } from "@/lib/i18n/care/en";
import { toolsEn } from "@/lib/i18n/tools/en";
import { morningEn } from "@/lib/i18n/morning/en";
import { pocketEn } from "@/lib/i18n/pocket/en";
import { winsEn } from "@/lib/i18n/wins/en";
import { challengeEn } from "@/lib/i18n/challenge/en";
import { balanceEn } from "@/lib/i18n/balance/en";
import { doctorQEn } from "@/lib/i18n/doctorq/en";
import { bandEn } from "@/lib/i18n/band/en";
import { circleEn } from "@/lib/i18n/circle/en";
import { rolesEn } from "@/lib/i18n/roles/en";
import type { Dictionary } from "@/lib/i18n/types";

/**
 * English source strings. This file is the canonical key list — every other
 * locale is checked against it in tests, so a missing or stray key fails CI
 * rather than silently shipping an untranslated screen.
 *
 * `{name}` placeholders are interpolated at call time.
 */
export const en: Dictionary = {
  // Navigation & chrome
  "nav.home": "Home",
  "nav.dashboard": "Dashboard",
  "nav.records": "Records",
  "nav.assessment": "Self-check",
  "nav.ai": "Our AI",
  "nav.settings": "Settings",
  "nav.support": "Support & helplines",
  "nav.login": "Log in",
  "nav.logout": "Log out",
  "nav.openMenu": "Open menu",
  "nav.closeMenu": "Close menu",
  "nav.themeToLight": "Switch to light theme",
  "nav.themeToDark": "Switch to dark theme",

  "footer.tagline": "Recoverly — Your compassionate recovery companion.",
  "footer.howItWorks": "How it works",
  "footer.faq": "FAQ",
  "footer.privacy": "Privacy",
  "footer.terms": "Terms",
  "footer.organisations": "For organisations",
  "footer.contact": "Contact",
  "share.button": "Share",
  "share.copied": "Link copied",
  "share.whatsapp": "WhatsApp",
  "share.guideText": "{title}: a free guide from Recoverly",
  "share.supportText": "Helplines in India for alcohol problems and mental health, from Recoverly.",
  "footer.disclaimer": "Not a substitute for professional medical advice.",

  // Dashboard
  "dashboard.title": "Dashboard",
  "dashboard.subtitle": "Pause, breathe, and log intentionally.",
  "dashboard.quickCheckIn": "Quick Check-in",
  "dashboard.quickCheckInBody":
    "Awareness is a skill you are strengthening. Every log is data that empowers your future self.",
  "dashboard.logDrink": "Alcohol consumed.",
  "dashboard.journeyStarts": "Your journey starts here",
  "dashboard.journeyStartsBody":
    "Every step toward awareness counts. Your first check-in begins your progress.",
  "dashboard.choosingAwareness": "choosing awareness",
  "dashboard.daysAlcoholFree": "days alcohol-free",
  "dashboard.dayAlcoholFree": "day alcohol-free",
  "dashboard.identityLine": "You are someone who is choosing awareness — one day at a time.",
  "dashboard.freshPage": "A fresh page today",
  // {days} is substituted as a styled span, so the number can sit wherever the
  // target language puts it rather than being glued to the end of the sentence.
  "dashboard.freshPageBody":
    "Awareness is the win, and it carries forward. Your best run so far is {days}.",
  "dashboard.dayUnit": "day",
  "dashboard.daysUnit": "days",
  "dashboard.milestone": "{streak} in a row without a drink. That is real progress, whatever comes next.",
  "save.title": "Money not spent (an estimate)",
  "save.price": "What do you usually pay for 100 ml of what you drink? (₹)",
  "save.result":
    "Compared with your daily average last month, you have logged {ml} ml less so far this month: about ₹{amount} not spent. This is a rough estimate from your own logs, kept on this device.",
  "risk.title": "Dates I want to be ready for",
  "risk.intro":
    "Add a wedding, a festival or pay day. A few days before, Recoverly shows your own plan. Saved on this device only.",
  "risk.label": "What is it?",
  "risk.date": "Date",
  "risk.add": "Add date",
  "risk.remove": "Remove date",
  "risk.soon": "{label} is coming up on {date}. Your plan for hard moments is below.",
  "dashboard.welcome": "Welcome",
  "dashboard.welcomeBody": "Let's set up your space — it takes a moment.",
  "dashboard.longestStreak": "longest streak",
  "dashboard.alcoholFreeDays": "alcohol-free days",
  "dashboard.mindfulCheckIns": "mindful check-ins",
  "dashboard.monthTotal": "{month} total",
  "dashboard.weeklyVsGoal": "Weekly vs goal",
  "dashboard.noGoal": "no goal",
  "dashboard.thisMonth": "This month",
  "dashboard.toolsTitle": "Your tools",
  "dashboard.toolsBody": "Small tools for any day, and for a hard one. Use what helps and skip what does not.",
  "dashboard.checkIns": "check-ins",
  "dashboard.checkIn": "check-in",
  "dashboard.recentActivity": "Recent activity",
  "dashboard.recentActivityBody": "Your last check-ins at a glance.",
  "dashboard.noRecords": "No records yet. Your first log will appear here.",
  "dashboard.loadFailed":
    "We couldn't load your data just now — your records are safe. Check your connection and refresh to try again.",

  // Craving SOS
  "sos.trigger": "I'm struggling right now",
  "sos.title": "Let's ride this out together",
  "sos.intro":
    "Cravings rise, peak and pass — usually within a few minutes. You don't have to fight it, just outlast it.",
  "sos.howStrong": "How strong is it right now?",
  "sos.scaleHint": "1 = mild · 5 = overwhelming",
  "sos.intensityAria": "Intensity {n} of 5",
  "sos.crisisPrefix": "In crisis?",
  "sos.start": "Start",
  "sos.riding": "Riding the wave",
  "sos.breatheIn": "Breathe in",
  "sos.hold": "Hold",
  "sos.breatheOut": "Breathe out",
  "sos.easeHint": "cravings usually ease within a few minutes",
  "sos.textSomeone": "Text someone you trust",
  // Prefilled SMS body. No recipient is set and nothing is stored — the user
  // picks the person from their own phone, so we never hold a third party's number.
  "sos.textBody":
    "Hi — I'm having a hard moment with drinking right now and could do with someone to talk to. Are you free?",
  "sos.talkItThrough": "Talk it through",
  "sos.getHelpNow": "Get help now",
  "sos.done": "I'm done",
  "sos.outcomeTitle": "How did it go?",
  "sos.outcomeBody": "There's no wrong answer here. Reaching for support is the part that counts.",
  "sos.outcomePassed": "It passed — I didn't drink",
  "sos.outcomeDrank": "I drank",
  "sos.outcomeUnresolved": "Still with me",
  "sos.doneTitle": "That took strength",
  "sos.doneBody":
    "You reached for support instead of doing this alone — that's the skill that carries forward. Every time you ride one out, the next is a little easier.",
  "sos.close": "Close",

  // Safety (highest priority to translate accurately)
  "safety.notMedicalTitle": "Support, not medical advice",
  "safety.notMedicalBody":
    "Recoverly helps you reflect on your habits — it is not medical care. If you drink heavily, stopping suddenly can be dangerous (withdrawal can cause seizures). Please talk to a doctor before making big changes to how much you drink.",
  "safety.crisisTitle": "In crisis or thinking about self-harm? Help is available now",
  "safety.crisisIndia": "India",
  "safety.outsideIndia": "Outside India",
  "safety.findHelpline": "Find a local helpline",
  "safety.emergency": "Emergency services",
  "safety.withdrawalTitle": "Before you stop drinking — please read",
  "safety.withdrawalBody":
    "If you drink heavily or every day, stopping suddenly can be medically dangerous — abrupt withdrawal can cause seizures or delirium tremens, which can be life-threatening. Please talk to a doctor before you quit, and only reduce or stop under medical supervision.",

  // Home
  "home.greetingMorning": "Good morning",
  "home.greetingAfternoon": "Good afternoon",
  "home.greetingEvening": "Good evening",
  // {identity} is rendered as a gradient span, so its position stays flexible.
  "home.heroTitle": "You are building a {identity}.",
  "home.heroIdentity": "healthier identity",
  "home.heroBody":
    "This app helps you notice patterns, create gentle friction before choices, and celebrate every meaningful reduction in alcohol consumption.",
  "home.badgeProgress": "Progress, not perfection",
  "home.badgeCalm": "Calm decisions create long-term freedom",
  "home.logCheckIn": "Log a check-in",
  "home.thisMonth": "This month",
  "home.totalCheckIns": "Total check-ins",
  "home.logged": "logged",
  "home.quickActions": "Quick actions",
  "home.viewRecords": "View records",
  "home.talkToAi": "Talk to AI",
  "home.todaysFocus": "Today's focus",
  "home.quoteFooter": "A new thought surfaces each day to anchor your intention.",
  "home.recoveryMindset": "Recovery mindset",
  "home.ctaTitle": "Start your recovery journey",
  "home.visitorTitle": "A free, private app to cut down or quit alcohol",
  "home.visitorBody": "Recoverly helps you log your drinks, get through cravings and keep going with support from people you trust. It is free, works in your browser and is available in 9 Indian languages.",
  "home.visitorSafety": "Recoverly is a support tool, not medical care. In an emergency, call 112. For mental health support, call Tele-MANAS on 14416.",
  "home.ctaBody":
    "Create a free account to track consumption, view insights, and talk to our AI guide.",
  "home.orgTitle": "Running a clinic, workplace or college?",
  "home.orgBody":
    "Recoverly is free for individuals. We are opening pilot partnerships with organisations that want to support the people they serve.",
  "home.getStarted": "Get started",
  "home.quote1": "Small steps repeated daily become your strongest identity.",
  "home.quote2": "Recovery is not about perfection; it is about direction.",
  "home.quote3": "Each honest check-in is proof that you care about your future.",
  "home.quote4": "The bravest thing you can do today is notice and choose differently.",
  "home.quote5": "Patterns change one intentional pause at a time.",
  "home.quote6": "What you track, you transform.",
  "home.quote7": "Your commitment is visible in every log you make.",

  // Goal intent (reduce vs quit)
  "goal.question": "What are you working towards?",
  "goal.reduce": "Cutting down",
  "goal.quit": "Stopping entirely",
  "goal.reduceHint": "Track against a weekly limit.",
  "goal.quitHint": "Your goal is zero alcohol. We'll track alcohol-free days instead of a limit.",
  "dashboard.goalQuit": "Staying alcohol-free",
  "dashboard.quitThisWeek": "{n} this week",
  "dashboard.quitClean": "No alcohol logged this week",

  // Looking-ahead nudge. Tone rules: name the pattern as *theirs*, never
  // predict that they will drink, and always offer an action rather than a
  // warning. "You always drink on Fridays" would be both untrue and shaming.
  "ahead.title": "{pattern} have been busier for you",
  "ahead.body":
    "That's just your own pattern, not a prediction. Having a plan ready tends to make these stretches easier.",
  "ahead.reviewWhy": "Read your why",
  "ahead.dismiss": "Not today, thanks",

  // Cravings the user has already ridden out — their own evidence that it passes.
  "cravings.title": "Cravings you've ridden out",
  "cravings.body": "Every one of these is a time you felt it and came through.",
  "cravings.riddenOut": "{passed} of {total} passed without a drink",
  "cravings.typicalTime": "Typically eases in about {time}",
  "cravings.minutes": "{n} min",
  "cravings.seconds": "{n} sec",
  "cravings.averageIntensity": "Average intensity {n} of 5",
  "cravings.empty": "When you use the SOS button, what happens will show up here.",
  "week.title": "Your last 7 days",
  "week.freeDays": "{n} of {total} days alcohol-free",
  "week.checkIns": "Check-ins logged: {n}",
  "week.msgAll": "A whole week alcohol-free. That took real effort.",
  "week.msgSome": "Every alcohol-free day is a day you chose awareness.",
  "week.msgNone":
    "Hard weeks happen. Looking at the week honestly is part of recovery. A small plan for the next hard moment can help.",

  // Log a drink
  "log.quantity": "Quantity (ml)",
  "log.quantityPlaceholder": "e.g. 330",
  "log.drinkType": "Drink type",
  "log.selectType": "Select drink type",
  "log.typeBeer": "beer",
  "log.typeWine": "wine",
  "log.typeWhiskey": "whiskey",
  "log.typeVodka": "vodka",
  "log.typeOther": "other",
  "log.otherPlaceholder": "e.g. rum, cider, cocktail",
  "log.mood": "How are you feeling?",
  "log.moodPlaceholder": "Stressed, social pressure, celebration…",
  "log.secondsRemaining": "{n}s remaining",
  "log.readyToSubmit": "Ready to submit",
  "log.invalid": "Please provide a valid quantity and drink type.",
  "log.saveFailed": "Could not save this record. Please try again.",

  // Onboarding
  "onboarding.welcome": "Welcome to Recoverly",
  "onboarding.welcomeBody": "A calm, judgment-free space. Let's set you up in two small steps.",
  "onboarding.whyLabel": "What's bringing you here?",
  "onboarding.whyHint":
    "This becomes your anchor on hard days. Optional — you can add it later in Settings.",
  "onboarding.skip": "Skip for now",
  "onboarding.next": "Next",
  "onboarding.goalTitle": "Set a gentle goal",
  "onboarding.goalBody":
    "Small and realistic beats all-or-nothing. You can change this any time.",
  "onboarding.goalLabel": "Weekly limit (ml)",
  "onboarding.goalPlaceholder": "e.g. 750",
  "onboarding.aimToStop": "I'm aiming to stop entirely (0 ml)",
  "onboarding.back": "Back",
  "onboarding.start": "Start my journey",
  "onboarding.saveFailed": "Could not save right now. Please try again.",

  // Daily nudge
  "nudge.title": "Your daily check-in",
  "nudge.dismiss": "Dismiss reminder",

  // Account & data management
  "account.yourData": "Your data",
  "account.yourDataDesc": "Take a copy with you, or clear what you no longer need.",
  "account.exporting": "Preparing…",
  "account.exportCsv": "Export my records (CSV)",
  "account.noRecordsToExport": "You have no records to export yet.",
  "account.exported": "Drink records exported: {n}.",
  "account.exportFailed": "The export didn't work.",
  "account.chatsDeleted": "Conversations deleted: {n}.",
  "account.chatsDeleteFailed": "The conversations couldn't be deleted.",
  "account.deleteTitle": "Delete your account?",
  "account.deleteBody":
    "This permanently deletes your account and every record tied to it. There is no way to recover it. Type {word} to confirm.",
  "account.deleteConfirmLabel": "Type {word} to confirm",
  "account.deleting": "Deleting…",
  "account.deletePermanently": "Permanently delete",
  "account.deleteFailed": "Could not delete your account. Please try again.",
  "account.pwDesc": "You'll need your current password to confirm it's you.",
  "account.currentPw": "Current password",
  "account.newPw": "New password",
  "account.confirmPw": "Confirm new password",
  "account.updating": "Updating…",
  "account.updatePw": "Update password",
  "account.pwMismatch": "New passwords do not match.",
  "account.pwSameAsOld": "New password must be different from the current one.",
  "account.pwUpdated": "Password updated.",
  "account.pwWrongCurrent": "Current password is incorrect.",
  "account.pwTooWeak": "That password is too weak. Try a longer one.",
  "account.pwTooManyAttempts": "Too many attempts. Please wait a moment and try again.",
  "account.pwUpdateFailed": "Could not update password. Please try again.",

  // Remaining chrome & confirmations
  "nav.primary": "Primary navigation",
  "nav.mobile": "Mobile navigation",
  "ai.pageTitle": "Recovery AI",
  "ai.conversations": "Conversations",
  "ai.newChat": "New chat",
  "ai.loadingConversation": "Loading conversation…",
  "ai.emptyState": "Start a conversation. I'm here to listen without judgment.",
  "ai.sessionHistory": "Chat session history",
  "log.pauseTitle": "Pause before logging",
  "log.pauseBody":
    "This moment of friction helps bring your conscious choice back into the process.",
  "log.whatDidYouHave": "What did you have?",
  "nudge.body":
    "However today went, showing up here is the win. Take a moment to reflect — no judgment either way.",
  "account.deleteChatsDesc":
    "This permanently removes every AI conversation. Your records and goals stay.",
  "account.deleteChats": "Delete all AI conversations",
  "account.yesDelete": "Yes, delete",
  "account.deleteAccountTitle": "Delete account",
  "account.deleteAccountDesc":
    "Permanently remove your account and all of your data — drink records, goals, and AI conversations. This cannot be undone.",
  "account.deleteAccountCta": "Delete my account & data",
  "account.changePassword": "Change password",
  "account.verifyTitle": "Confirm your email",
  "account.verifyBody":
    "Confirming your email keeps your password sign-in safe. Until you do, signing in with Google on this same address can remove your password.",
  "account.verifySend": "Send me a confirmation link",
  "account.verifySent": "Link sent to {email}. Open it to confirm, then sign in again.",
  "audit.beforeYouChange": "Before you change anything, please read",
  "audit.answerAll": "Answer every question for an accurate score.",

  // Records & insights
  "records.title": "Records & Insights",
  "records.subtitle": "Your data tells the story of progress.",
  "records.loadFailedTitle": "Couldn't load your records",
  "records.loadFailedBody":
    "Your data is safe — we just couldn't reach it right now. Check your connection and refresh the page to try again.",
  "records.emptyTitle": "No records yet",
  "records.emptyBody": "Log your first check-in from Dashboard to start seeing insights.",
  "records.currentMonth": "Current month",
  "records.dailyAverage": "Daily average",
  "records.previousMonth": "Previous month",
  "records.improvement": "Improvement",
  "records.projection": "6-mo projection",
  "records.insight": "Insight",
  "records.dailyConsumption": "Daily consumption",
  "records.dailyConsumptionDesc": "Current month day by day",
  "records.monthlyTotals": "Monthly totals",
  "records.monthlyTotalsDesc": "Your trend over time",
  "records.noneYet": "No records yet.",

  // Generated insight copy (keys come from src/lib/analytics.ts)
  "insight.none":
    "You have no logged drinks this month. Keep reinforcing the routines helping you stay steady.",
  "insight.down": "On average you are logging {percent}% less per day than last month. Consistent effort is clearly working.",
  "insight.up":
    "Your current trend is higher than last month. A small pause and support check-in can help reset momentum.",
  "insight.stable":
    "Your monthly pattern is stable. Small daily choices now can create a visible long-term drop.",

  "milestone.day1": "First day",
  "milestone.day3": "Three days",
  "milestone.week1": "One week",
  "milestone.week2": "Two weeks",
  "milestone.month1": "One month",
  "milestone.month2": "Two months",
  "milestone.month3": "Three months",
  "milestone.month6": "Six months",
  "milestone.year1": "One year",
  "milestone.generic": "{days} days",

  "trigger.sundays": "Sundays",
  "trigger.mondays": "Mondays",
  "trigger.tuesdays": "Tuesdays",
  "trigger.wednesdays": "Wednesdays",
  "trigger.thursdays": "Thursdays",
  "trigger.fridays": "Fridays",
  "trigger.saturdays": "Saturdays",
  "trigger.lateNights": "late nights (midnight–6am)",
  "trigger.mornings": "mornings (6am–noon)",
  "trigger.afternoons": "afternoons (noon–6pm)",
  "trigger.evenings": "evenings (6pm–midnight)",
  "trigger.mood": "feeling \u201c{mood}\u201d",

  "progress.gotBack": "What you've got back",
  "progress.gotBackDesc": "This month compared with {month}, your heaviest recent month.",
  "progress.notSpent": "not spent",
  "progress.caloriesAvoided": "calories avoided",
  "progress.estimateNote":
    "Estimates from typical prices and standard calorie values — a guide, not exact figures.",
  "progress.milestones": "Milestones",
  "progress.milestonesProgress": "{reached} reached — {remaining} to {next}",
  "progress.milestonesNext": "{reached} reached — next is {next}",
  "progress.allReached": "Every milestone reached. Remarkable.",
  "progress.dayCount": "{n} day",
  "progress.daysCount": "{n} days",
  "progress.patterns": "Patterns worth knowing",
  "progress.patternsDesc":
    "Noticing when it tends to happen is what makes it easier to plan around — this isn't a judgement.",
  "progress.clusterAround": "Most of your logs cluster around",

  // FAQ
  "faq.title": "Frequently Asked Questions",
  "faq.intro": "Honest answers about how Recoverly works and how we keep you safe.",
  "faq.q1": "Is Recoverly a medical service?",
  "faq.a1":
    "No. Recoverly offers emotional support, motivation, and a simple way to track your drinking. It is not a doctor, and it does not diagnose, treat, or cure addiction. For anything medical, please speak to a qualified professional.",
  "faq.q2": "Can I just stop drinking straight away?",
  "faq.a2":
    "If you drink heavily or every day, stopping suddenly can be medically dangerous — withdrawal can cause seizures or delirium tremens. Please see a doctor before you quit and only reduce or stop under medical supervision. Recoverly will never push you to quit cold turkey.",
  "faq.q3": "Is my data private?",
  "faq.a3":
    "Yes. Your records, goals, and chats are tied to your own account and are not visible to anyone else, unless you choose to share a summary, to be counted in an organisation's anonymous total, or to share with a clinic's team (all are optional and off until you turn them on). Data is encrypted in transit and at rest, and we never sell your personal information. You can permanently delete everything from Settings → Delete account at any time.",
  "faq.q4": "How does the AI coach work?",
  "faq.a4":
    "When you chat, your message is sent through a secure server to an AI model that replies with non-judgmental support. It is designed to avoid medical advice and to point you to real help when needed. It is a companion for motivation and reflection — not a clinician.",
  "faq.q5": "What happens if I mention self-harm or crisis?",
  "faq.a5":
    "Your safety comes first. If the app detects crisis language, it will always show real helpline numbers (such as Tele-MANAS 14416) so you can reach someone who can help right away. You can also visit the Support page at any time.",
  "faq.q6": "Why does Recoverly add a short delay before logging a drink?",
  "faq.a6":
    "That brief pause is intentional — a few seconds to reconsider is a gentle, proven nudge. There's no shame either way: logging honestly is how you see real progress.",
  "faq.q7": "Will Recoverly shame me if I slip?",
  "faq.a7":
    "Never. Recovery isn't a straight line. Recoverly is built on encouragement and identity-based reinforcement — you are someone who is choosing awareness — not guilt or scolding.",
  "faq.q8": "Does Recoverly cost anything?",
  "faq.a8":
    "Recoverly is free to use. It is part of a youth-led anti-addiction project focused on helping people, not profit.",
  "faq.q9": "Can Recoverly replace therapy or a de-addiction programme?",
  "faq.a9":
    "No. Think of it as support between and alongside professional care. If you need treatment, a doctor or de-addiction specialist is the right place to start — see the Support page for how to find help.",
  "faq.stillHaveQuestion":
    "Still have a question? If it's urgent or about your health, please reach out via the",
  "faq.supportPage": "Support page",

  // How it works
  "guide.title": "How Recoverly works",
  "guide.intro": "Six simple steps. Go at your own pace — every step toward awareness counts.",
  "guide.step1Title": "1. Create your account",
  "guide.step1Body":
    "Sign up with email or Google. Your space is private and tied only to you.",
  "guide.step2Title": "2. Set a gentle weekly goal",
  "guide.step2Body":
    "Choose a weekly limit that feels realistic. Small, sustainable change beats an all-or-nothing promise — and you can adjust it any time.",
  "guide.step3Title": "3. Log honestly",
  "guide.step3Body":
    "Record each drink in a few taps. A short pause appears before you confirm — a few seconds to reconsider. There's no shame either way; honesty is what makes your progress real.",
  "guide.step4Title": "4. Watch your progress",
  "guide.step4Body":
    "Your dashboard turns those logs into clear insights and trends — so you can see momentum building, even when the wins feel small.",
  "guide.step5Title": "5. Talk to your AI companion",
  "guide.step5Body":
    "Whenever you need a non-judgmental nudge, motivation, or someone to think things through with, the AI coach is there — emotional support, never medical advice.",
  "guide.step6Title": "6. Get real help when you need it",
  "guide.step6Body":
    "If things get hard, the Support page has crisis helplines and guidance on finding professional care. Quitting heavy drinking should always be done with a doctor.",
  "guide.getStarted": "Get started",
  "guide.needHelpNow": "Need help now?",

  // Privacy & terms
  "legal.lastUpdated": "Last updated: February 2026",
  // Translations of legal text are for understanding; the English governs.
  "legal.englishGoverns":
    "This is a translation provided for your convenience. If anything differs, the English version applies.",
  "privacy.title": "Privacy Policy",
  "privacy.s1Title": "What we collect",
  "privacy.s1Body":
    "We only collect data needed to provide recovery tracking and guidance features: your email, drink records, weekly goals, and AI chat history. If you choose to share a summary, to be counted in an organisation's anonymous total, or to share with a clinic's team, what that involves is described in the sections below.",
  "privacy.s2Title": "Where data is stored",
  "privacy.s2Body":
    "Your account data is stored in Firebase and scoped to your authenticated identity. Records are encrypted in transit and at rest.",
  "privacy.s3Title": "AI conversations",
  "privacy.s3Body":
    "AI requests are sent through secure server routes, where your identity is verified before any reply. API keys are never exposed to clients. Your conversation history is stored in Firestore under your account. To write each reply, the coach sends your message and the recent part of that conversation to Groq, an outside company that runs the AI model. We do not add your name, email address or drink records, but anything you type in the chat is included.",
  "privacy.s4Title": "Data deletion",
  "privacy.s4Body":
    "You can permanently delete your account and all associated data at any time from Settings → Delete account. This removes your drink records, goals, and AI chat history, and cannot be undone.",
  "privacy.s6Title": "Voice input",
  "privacy.s6Body":
    "Speaking to the AI coach is optional and off unless you tap the microphone. The transcription is done by your browser, not by us — depending on your browser and device, the audio may be sent to the browser's provider to be turned into text. We never record, store or receive the audio itself; only the resulting text reaches Recoverly, and only when you choose to speak. Typing is always available and keeps everything on your device.",
  "privacy.s7Title": "Plans on your device",
  "privacy.s7Body":
    "The plans you write for hard moments are saved only in this browser, never on our servers, and are not part of your data export. Deleting your account removes them from the device you delete it on, but not from other browsers you have used. Logging out does not remove them, so remove them in Settings before lending your phone.",
  "feedback.title": "Help us decide what to build",
  "feedback.intro":
    "None of these exist yet. Tell us which would help you, so we build the right things first. What you choose and write is kept with your account and is deleted if you delete your account.",
  "feedback.counsellor": "Talking to a trained counsellor",
  "feedback.group": "A group of people on the same path",
  "feedback.family": "Help for my family or someone close to me",
  "feedback.courses": "Short courses on staying alcohol-free",
  "feedback.messageLabel": "Anything else? (optional)",
  "feedback.send": "Send",
  "feedback.thanks": "Thank you. This helps us decide what to build.",
  "feedback.failed": "Could not send just now. Please try again in a little while.",
  "feedback.pick": "Please choose at least one, or write something.",
  "privacy.s11Title": "Feedback you send",
  "privacy.s11Body":
    "If you tell us in Settings what would help you, we keep what you choose and write, with your account, to decide what to build. It is deleted if you delete your account, and it is not part of your data export. We never use it for advertising.",
  "privacy.s12Title": "Programme codes",
  "privacy.s12Body":
    "If you enter a programme code from an employer, college, clinic or other organisation, our server checks the code and sends back the organisation's name, its welcome message and its support contacts. These are then kept only in this browser, never on our servers, and are not part of your data export. The organisation is not told that you joined, and cannot see anything you log. Some organisations also receive an anonymous monthly total of how many people used Recoverly. This happens only if the programme offers it and you tick the box to be counted, and you can untick it at any time in Settings. If you are counted, then once a month, when you open Recoverly, your device sends the programme's code, signed in only so the count cannot be faked, and we add one to that programme's total for the month without keeping who sent it. We store no name, no account and no list of who was counted, and nothing you log is sent. The organisation sees the total only when at least 20 people are counted, rounded to the nearest 5, and never who they were. Counts already added cannot be taken back, but they identify nobody. Leaving the programme in Settings, or deleting your account on this device, removes the programme from this browser. Logging out does not, so leave the programme before lending your phone.",
  "privacy.s13Title": "Sharing a summary",
  "privacy.s13Body":
    "On the clinician summary page you can choose to make a link to a read-only copy of that summary, for a doctor, counsellor or someone who supports you. Nothing is included unless you tick it, and your email address and account details are never part of it. The summary is scrambled (encrypted) on your device before it is sent to us, and the key to unscramble it is only in the link, which we never receive. We store only the scrambled copy and cannot read it. Anyone who has the whole link can read the summary until it stops working: after the 1, 7 or 30 days you choose, or sooner if you stop sharing on that page, which deletes our copy straight away. Deleting your account deletes the stored copy of every link you made. You can have up to 5 links at a time. Please send a link only to the person you mean. The email or messaging service you use carries the link, and anyone who has already opened, saved or printed the summary keeps what they saw.",
  "privacy.s14Title": "Sharing progress figures",
  "privacy.s14Body":
    "Some organisations that receive the monthly total also offer a second, separate tick: to add two figures about your previous month to averages for the group. The two figures are the share of days with no drink, and whether you drank less than the month before. They are worked out on your device from your own records, which are never sent. This happens only if the programme offers it, you are counted, and you tick that box, and you can untick it at any time in Settings. Once a month your device sends only those two numbers, signed in only so they cannot be faked, and we add them into running totals for that programme and month without keeping who sent them. We store no name, no account and no list. The organisation sees the averages only when at least 20 people have shared, rounded to the nearest 5, and never who they were. Figures already added cannot be taken back, but they identify nobody.",
  "privacy.s15Title": "Sharing with an organisation's team",
  "privacy.s15Body":
    "A clinic or community service that supports people directly may offer a private team workspace. A workplace or a college never can, because it is hard to say no to your own employer or college. If your programme offers it, a card on the clinician summary page lets you share your own progress with that team, by name. It is off unless you turn it on: you read what it means, tick that you understand, and press Start sharing. What is shared is the same kind of summary as a link: only what you tick, never your email or account details, under a name you choose. It is scrambled (encrypted) on your device for the team's key, which exists only in the team's own browser, locked with a passphrase that only the team knows. We store only the scrambled copy and cannot read it, and the team never receives your account or email. A copy stays readable for 30 days after you last sent it, so sharing carries on only while you keep sending it: nothing is sent in the background. You can stop at any time on that card, which deletes our copy straight away. Leaving the programme in Settings, or deleting your account, does the same. Whatever the team has already read, saved or printed cannot be taken back, so share only what you are happy for them to see. You can also tick a box to ask the team to contact you, with a short note about how and when; it is part of what you send, it is not an emergency service, and in an emergency you should call 112 or Tele-MANAS 14416. If the team has set a few short questions, you can answer any of them; only the answers you write are sent, inside the same scrambled summary.",
  "privacy.s16Title": "The dry-month challenge",
  "privacy.s16Body":
    "Some organisations that receive the monthly total also run an optional dry-month challenge. This happens only if the programme offers it, you are counted, and you tick that box, and you can untick it at any time in Settings. Once a month, in the same signed-in request as the monthly total, your device adds one to a count of people taking part, and we keep no name, no account and no list. The organisation sees how many are taking part only when at least 20 are, rounded to the nearest 5, and never who they are or how they are doing. We do not check or reward taking part. Counts already added cannot be taken back, but they identify nobody.",
  "privacy.s17Title": "The monthly question",
  "privacy.s17Body":
    "Some organisations that receive the monthly total also ask one fixed question once a month: whether you feel you could ask for help with drinking without being judged, answered from 1 to 5. We write the question, and an organisation cannot change it or add its own. This happens only if the programme offers it, you are counted, and you tick that box, and you can untick it at any time in Settings. You can also skip any month, and then nothing is sent. When you answer, your device sends only the number and the programme's code, in a signed-in request, and we add one to a count for that answer and that month. We keep no name, no account, no time and no list of who answered. The organisation sees the results only when at least 20 people answered that month, as the number of answers rounded to the nearest 5, the share who answered 4 or 5 rounded to the nearest 5 per cent, and the average to one decimal place, and never who answered or what any one person said. Answers already added cannot be taken back, but they identify nobody.",
  "privacy.lastUpdated": "Last updated: December 2026",
  "privacy.s8Title": "Enquiries from organisations",
  "privacy.s8Body":
    "If an organisation contacts us through the form on the For organisations page, we keep the name, work email, organisation, role and message they type, to reply to them and to keep a record of our conversation. We do not sell these details or use them for advertising. We keep them for as long as we need them for that, and we delete them whenever the person asks.",
  "privacy.s9Title": "Contact",
  "privacy.s9Body":
    "For a privacy question, to ask us to delete or correct something you sent us, or for a business enquiry, write to {email}. This address is for questions, not emergencies. If you need help right now, please see the Support & helplines page.",
  "privacy.s5Title": "Third parties",
  "privacy.s5Body":
    "We do not sell your personal data. Companies that run parts of Recoverly for us handle it to do that job, including Groq for the AI coach. We use Google Analytics to count visits and see which pages are used. It sets cookies in your browser and receives which page you open and basic browser and device details, but never your name, email address, drink records or chats, and we have switched off its advertising features. The only ways information about you reaches anyone else are ones you start yourself: sending a summary link to someone you trust, choosing to be counted in an organisation's anonymous total, or, where a clinic or community service offers it, sharing with its team. All are described below. You can also choose to send updates to people who support you, through their own Recoverly accounts, as described below.",
  "terms.title": "Terms of Use",
  "terms.s1Title": "Purpose",
  "terms.s1Body":
    "This application is designed for habit support and progress reflection. It helps you track alcohol consumption, identify patterns, and receive AI-assisted guidance.",
  "terms.s2Title": "Not medical advice",
  "terms.s2Body":
    "Recoverly is not a substitute for medical diagnosis, treatment, or emergency intervention. Always consult a healthcare professional for medical concerns.",
  "terms.s3Title": "Your responsibility",
  "terms.s3Body":
    "You are responsible for decisions made based on app content and AI responses. The insights and suggestions provided are informational, not prescriptive.",
  "terms.s4Title": "Emergency situations",
  "terms.s4Body":
    "Do not use this service to delay urgent help if you are in immediate danger. If you or someone you know is at risk, contact emergency services immediately.",
  "terms.s5Title": "AI limitations",
  "terms.s5Body":
    "The AI assistant is designed to be compassionate and supportive but may not always provide perfect advice. It cannot replace a licensed counselor or therapist.",

  // Support & helplines page
  "support.title": "Support & Helplines",
  "support.intro":
    "If things feel heavy right now, reaching out is a sign of strength — not weakness. You don't have to do this alone.",
  "support.crisisHeading": "In crisis or thinking of self-harm? Call now (India)",
  "support.teleManasName": "Tele-MANAS",
  "support.teleManasDetail": "24/7 national mental-health support",
  "support.emergencyName": "Emergency services",
  "support.emergencyDetail": "If you or someone else is in immediate danger",
  "support.deaddictionName": "National de-addiction helpline",
  "support.deaddictionDetail": "Government of India. Toll-free counselling and referral, for the person who drinks and for the family.",
  "insight.tooEarly": "There are not enough days yet for a fair comparison with last month.",
  "insight.noBaseline": "You have logged {ml} ml this month and nothing last month, so there is no percentage to compare yet. Noticing it is a useful first step.",
  "support.outsideIndia": "Outside India",
  "support.outsideIndiaBefore": "You can find a free, confidential helpline in your country at",
  "support.outsideIndiaAfter":
    ". If you are in immediate danger, please call your local emergency number.",
  "support.professionalHeading": "Finding professional help",
  "support.professionalBody1":
    "A doctor, psychiatrist, or de-addiction specialist can assess your situation and build a safe, personalised plan. Government de-addiction centres and many NGOs offer this free of cost.",
  "support.professionalBody2":
    "Tele-MANAS (above) can also connect you to qualified mental-health professionals near you.",
  "support.leanOnHeading": "Lean on people you trust",
  "support.leanOnBody":
    "Telling one person you trust — a friend, family member, or colleague — makes a real difference. Recovery is easier when you're not carrying it alone.",
  "support.footerNote":
    "Recoverly offers emotional support and motivation only — not medical advice, diagnosis, or treatment.",

  // AI coach
  "ai.newConversation": "New conversation",
  "ai.newChatTitle": "New guidance chat",
  "ai.assistantDesc": "This assistant focuses on non-judgmental recovery support.",
  "ai.conversationLog": "AI conversation log",
  "ai.inputPlaceholder": "What's on your mind today?",
  "ai.send": "Send message",
  "ai.requestFailed": "Could not get AI response. Please try again.",
  "ai.subtitle": "A compassionate, non-judgmental conversation partner.",
  "ai.errBusy": "The AI is very busy right now. Please wait a minute and try again.",
  "ai.errUnavailable":
    "The AI isn't available right now. Your message is still in the box, so you can try again in a little while.",
  "ai.errMeanwhile": "If you are struggling right now, you don't have to wait for the AI:",
  "ai.tryAgain": "Try again",

  "voice.start": "Speak your message",
  "voice.stop": "Stop recording",
  "listen.start": "Listen",
  "listen.stop": "Stop",
  "listen.title": "Read this aloud",
  "voice.notice":
    "Tap the mic to speak instead of typing. Your browser does the transcribing and may send the audio to its provider, so type instead if you'd rather it never left your device.",

  // AUDIT questionnaire
  "audit.pageTitle": "Alcohol self-check (AUDIT)",
  "audit.pageIntro":
    "Ten questions from the World Health Organization's screening tool. Answering honestly is the only way it tells you anything useful — nobody else sees your answers.",
  "audit.notDiagnosisLead": "This is a screening questionnaire, not a diagnosis.",
  "audit.translationNote":
    "The questions are translated for readability. Scoring follows the WHO's English original, so please go through your result with a doctor.",
  "audit.yourScore": "Your score",
  "audit.findSupport": "Find support",
  "audit.summaryForDoctor": "Summary for my doctor",
  "audit.takeAgain": "Take it again",
  "audit.previousResults": "Your previous results",
  "audit.previousResultsDesc": "Scores can move as your drinking changes.",
  "audit.answeredCount": "{n} of {total} answered",
  "audit.seeResult": "See my result",
  "audit.freqNever": "Never",
  "audit.freqLessMonthly": "Less than monthly",
  "audit.freqMonthly": "Monthly",
  "audit.freqWeekly": "Weekly",
  "audit.freqDaily": "Daily or almost daily",
  "audit.noAnswer": "No",
  "audit.yesNotPastYear": "Yes, but not in the past year",
  "audit.yesPastYear": "Yes, during the past year",
  "audit.q1": "How often do you have a drink containing alcohol?",
  "audit.q1o1": "Never",
  "audit.q1o2": "Monthly or less",
  "audit.q1o3": "2–4 times a month",
  "audit.q1o4": "2–3 times a week",
  "audit.q1o5": "4 or more times a week",
  "audit.q2":
    "How many standard drinks containing alcohol do you have on a typical day when drinking?",
  "audit.q2o1": "1 or 2",
  "audit.q2o2": "3 or 4",
  "audit.q2o3": "5 or 6",
  "audit.q2o4": "7 to 9",
  "audit.q2o5": "10 or more",
  "audit.q3": "How often do you have six or more drinks on one occasion?",
  "audit.q4":
    "During the past year, how often have you found that you were not able to stop drinking once you had started?",
  "audit.q5":
    "During the past year, how often have you failed to do what was normally expected of you because of drinking?",
  "audit.q6":
    "During the past year, how often have you needed a drink in the morning to get yourself going after a heavy drinking session?",
  "audit.q7":
    "During the past year, how often have you had a feeling of guilt or remorse after drinking?",
  "audit.q8":
    "During the past year, have you been unable to remember what happened the night before because you had been drinking?",
  "audit.q9": "Have you or someone else been injured as a result of your drinking?",
  "audit.q10":
    "Has a relative or friend, doctor or other health worker been concerned about your drinking or suggested you cut down?",

  // AUDIT result bands
  "audit.lowLabel": "Lower risk",
  "audit.lowMeaning":
    "Your answers suggest your drinking currently sits in a lower-risk range. That is worth acknowledging.",
  "audit.lowGuidance":
    "Keep doing what is working. If you are using Recoverly to cut down further, your goals and check-ins will help you track it.",
  "audit.hazardousLabel": "Hazardous range",
  "audit.hazardousMeaning":
    "Your answers suggest a pattern that may be putting your health at risk over time. This is common, and noticing it now is a genuinely useful thing to have done.",
  "audit.hazardousGuidance":
    "Setting a weekly goal and logging honestly can make a real difference. Talking it through with a doctor or counsellor is a genuinely useful next step.",
  "audit.harmfulLabel": "Harmful range",
  "audit.harmfulMeaning":
    "Your answers suggest drinking that is likely already affecting your health or daily life. Recognising that takes courage.",
  "audit.harmfulGuidance":
    "Please speak with a doctor or a de-addiction professional. They can assess your situation properly and build a plan with you. Recoverly can support you alongside that, not instead of it.",
  "audit.dependenceLabel": "Possible dependence",
  "audit.dependenceMeaning":
    "Your answers are consistent with a level of drinking where professional support really matters. This is a screening result, not a diagnosis — but it is worth acting on.",
  "audit.dependenceGuidance":
    "Please contact a doctor or a de-addiction service soon. You do not have to sort this out on your own, and getting help early makes it easier.",

  // Clinician report
  "report.preparing": "Preparing your summary…",
  "report.title": "Summary for your clinician",
  "report.subtitle":
    "A one-page overview to bring to an appointment. Use Print, then choose “Save as PDF” if you'd rather send it.",
  "report.print": "Print / Save as PDF",
  "report.docTitle": "Recoverly — self-reported summary",
  "report.generated": "Generated {date}",
  "report.consumption": "Consumption",
  "report.recordsSince": "Records kept since",
  "report.totalLogged": "Total check-ins logged",
  "report.thisMonth": "This month",
  "report.previousMonth": "Previous month",
  "report.dailyAverage": "Daily average (this month)",
  "report.currentStreak": "Current alcohol-free streak",
  "report.longestStreak": "Longest alcohol-free streak",
  "report.freeDaysThisMonth": "Alcohol-free days this month",
  "report.weeklyGoal": "Weekly goal set",
  "report.notSet": "not set",
  "report.ofTotal": "{n} of {total}",
  "report.auditHeading": "AUDIT screening",
  "report.auditLine":
    "Most recent score {score} / {max} ({label}) on {date}.{extra}",
  "report.auditExtra": " {n} assessments recorded.",
  "report.auditNote":
    "Self-administered WHO AUDIT screening questionnaire. Screening only — not a diagnosis.",
  "report.cravingsHeading": "Cravings",
  "report.cravingsLine":
    "Craving episodes logged: {total}. Passed without drinking: {passed}. Average self-rated intensity {avg} of 5.",
  "report.patternsHeading": "Self-reported patterns",
  "report.clusterLine": "Drinking clusters around {pattern} ({percent}% of logs)",
  "report.motivationHeading": "Stated motivation",
  "report.prepTitle": "Get ready for your appointment",
  "report.prepHint": "This is only for this printout. Nothing you type here is saved or sent anywhere.",
  "report.notesLabel": "What I want to tell or ask",
  "report.includePlans": "Include my plans for hard moments",
  "report.apptWhen": "Appointment date and time (to add to your calendar)",
  "report.apptSave": "Save to my calendar",
  "report.apptTitle": "Appointment: bring my Recoverly summary",
  "report.contactHeading": "Asked the team to contact them",
  "report.checkinHeading": "Answers to the team's questions",
  "report.supporterTitle": "A message for someone who supports me",
  "report.supporterIntro":
    "A short update you can edit, copy and send yourself. Nothing is sent by Recoverly.",
  "report.supporterTemplate":
    "Hi, a quick update from me. So far this month I have logged {month} ml; the whole of last month was {previous} ml. I have had {free} alcohol-free days out of {days}, and my current alcohol-free streak is {streak}. Thank you for being there.",
  "report.supporterCopy": "Copy message",
  "report.supporterCopied": "Copied",
  "report.plansHeading": "My plans for hard moments (written by me)",

  // Summary links: the creator on the report page, and the page a recipient sees
  "share.title": "Share a summary",
  "share.intro":
    "Make a link to a read-only copy of this summary, for a doctor, counsellor or someone who supports you. You choose what goes in. It is scrambled (encrypted) on your device before it is stored, so Recoverly cannot read it. Only people who have the whole link can.",
  "share.presetClinician": "For a clinician or counsellor",
  "share.presetSupporter": "For someone who supports me",
  "share.includeLabel": "What to include",
  "share.nameLabel": "Name to show (optional)",
  "share.nameHint": "Whatever you type here. Your email and account details are never included.",
  "share.expiryLabel": "How long the link works",
  "share.expiry1": "1 day",
  "share.expiry7": "7 days",
  "share.expiry30": "30 days",
  "share.create": "Create link",
  "share.pick": "Choose at least one thing to include.",
  "share.ready": "Your link is ready",
  "share.readyBody":
    "Anyone who has this whole link can read this summary until {date}, or until you stop sharing. We cannot show the link again, so copy it now.",
  "share.copy": "Copy link",
  "share.copyFailed": "Could not copy. Select the link and copy it yourself.",
  "share.qrLabel": "QR code for the link",
  "share.qrHint": "Or let them scan this with their phone.",
  "share.wholeLink":
    "Send the whole link, including the part after #. That part is the key. Without it the summary cannot be opened.",
  "share.active": "Your links",
  "share.activeLine": "Made {created}. Stops working {expires}.",
  "share.stop": "Stop sharing",
  "share.stopAll": "Stop all",
  "share.stopped": "Sharing stopped. Nobody can open the link any more.",
  "share.limit": "You already have {max} links. Stop one to make another.",
  "share.failed": "Could not do that just now. Please try again in a little while.",
  "share.noCrypto":
    "This browser cannot scramble (encrypt) the summary, so no link was made. Please use an up-to-date browser.",
  "shareView.title": "A summary shared with you",
  "shareView.by": "Shared by {name}",
  "shareView.byAnon": "Shared by a person using Recoverly",
  "shareView.explain":
    "They chose to share this with you. It shows only what they chose to include, and none of their account details. They can stop sharing at any time.",
  "shareView.loading": "Opening the summary…",
  "shareView.gone": "This link has stopped working, or never did. Please ask the person to send a new one.",
  "shareView.incomplete":
    "This link looks incomplete. Please open the whole link exactly as it was sent, including the part after #.",
  "shareView.cannot":
    "This summary could not be opened. The link may have been changed or cut short, or this browser may be too old.",
  "report.disclaimer":
    "All figures are self-reported by the user through the Recoverly app and are not clinically verified. Recoverly is a self-management and support tool; it does not diagnose, treat or provide medical advice. This summary is intended to support — not replace — clinical assessment.",

  // Settings
  "settings.title": "Settings",
  "settings.subtitle": "Customize your recovery experience.",
  "settings.profileTitle": "Profile & Preferences",
  "settings.profileDesc": "Keep your goals realistic and consistent.",
  "settings.account": "Account",
  "settings.unknown": "Unknown",
  "settings.timezone": "Timezone",
  "settings.yourWhy": "Your why",
  "settings.yourWhyPlaceholder": "My family, my health, the person I want to be…",
  "settings.yourWhyHint": "Your anchor on hard days — shown on your dashboard.",
  "settings.displayName": "Display name",
  "settings.displayNamePlaceholder": "What should we call you?",
  "settings.weeklyGoal": "Weekly goal (ml)",
  "settings.weeklyGoalHint": "Set a weekly consumption limit to track against. 0 means no limit.",
  "settings.reminderTime": "Preferred reminder time",
  "settings.reminderHint":
    "After this time, a gentle check-in prompt appears on your dashboard, once a day.",
  "settings.quietHours": "Quiet hours (optional)",
  "settings.quietHoursHint":
    "For sleep or night shifts. A reminder that would come in these hours waits until they end. Kept on this device only.",
  "settings.quietFrom": "Quiet from",
  "settings.quietTo": "until",
  "settings.quietClear": "Clear quiet hours",
  "settings.loadFailed":
    "Could not load your current preferences. Refresh before saving, so you don't overwrite them.",
  "settings.saved": "Preferences saved successfully.",
  "settings.saveFailed": "Could not save preferences. Try again.",
  "settings.goalInvalid": "The weekly goal must be a whole number from 0 to {max} ml, and the reminder time must be like 08:30.",
  "settings.appSafety": "App & Safety",
  "settings.appSafetyDesc": "Use this app as support, not as medical replacement.",
  "settings.importantNotice": "Important notice",
  "settings.importantNoticeBody":
    "This app is not a substitute for professional medical advice. If you feel in danger or at risk of self-harm, please seek immediate help from a trusted professional or emergency service.",
  "settings.privacyPolicy": "Privacy Policy",
  "settings.termsOfUse": "Terms of Use",
  "settings.languageDesc": "Choose the language for the app. Your choice is remembered on this device.",

  // Reminder notifications
  "notify.calendar": "Add a daily alarm to my calendar",
  "notify.calendarHint":
    "Saves a calendar file with a daily alarm at your reminder time. Your calendar app does the reminding, so it works even when your browser is closed. The file is made on this device and nothing is sent.",
  "notify.on": "Reminders are on.",
  "notify.onWithTime": "You'll get a notification at your chosen time.",
  "notify.onNoTime": "Set a time above to start getting them.",
  "notify.blocked":
    "Notifications are blocked for this site. You can re-enable them in your browser's site settings — the in-app reminder still works either way.",
  "notify.enable": "Enable reminder notifications",
  "notify.enableHint":
    "Sends one gentle notification a day at your chosen time. Works best with Recoverly installed to your home screen; a fully closed browser may not deliver it.",

  // Login
  // {awareness} is rendered as a gradient span.
  // Learn: the UI around the long-form guides. The guides themselves live in
  // src/content/learn so they never ship in the client bundle.
  "learn.navLabel": "Guides",
  "learn.hubTitle": "Guides on alcohol and recovery",
  "learn.hubIntro":
    "Plain-language guides on cutting down, stopping safely and supporting someone you care about. Each one is written from public health sources, which are listed at the end.",
  "learn.readGuide": "Read the guide",
  "learn.allGuides": "All guides",
  "learn.inShort": "In short",
  "learn.reviewed": "Facts last checked: {date}",
  "learn.translatedNote": "This guide is translated from English. If anything is unclear, the English version is the reference.",
  "learn.sources": "Sources",
  "learn.sourcesNote": "This guide was written from the public health pages below. They are in English.",
  "learn.related": "Related guides",
  "learn.appTitle": "Keep track privately",
  "learn.appBody":
    "Recoverly is a free, private tool for logging your drinks, setting a weekly goal and getting through cravings.",
  "login.heroTitle": "Every step toward {awareness} is a step worth taking.",
  "login.heroAwareness": "awareness",
  "login.heroBody":
    "You are making a meaningful choice by being here. This platform tracks your journey, provides honest insights, and supports you with compassionate AI guidance.",
  "login.privateTitle": "Private & secure",
  "login.privateBody": "Your data is encrypted and only visible to you, unless you choose to share it.",
  "login.noJudgmentTitle": "No judgment, ever",
  "login.noJudgmentBody": "Built on identity-reinforcement, not shame.",
  "login.createAccount": "Create account",
  "login.welcomeBack": "Welcome back",
  "login.createDesc": "Set up your recovery companion in seconds.",
  "login.welcomeDesc": "Your journey continues. Sign in to pick up where you left off.",
  "login.tabEmail": "Email",
  "login.password": "Password",
  "login.pleaseWait": "Please wait…",
  "login.signIn": "Sign in",
  "login.orContinue": "or continue with",
  "login.googleSignIn": "Sign in with Google",
  "login.authFailed": "We couldn't sign you in just now. Please try again in a moment.",
  "login.signUpFailed": "We couldn't create your account just now. Please try again in a moment.",
  // Firebase gives one answer for a mistyped password, an address with no
  // account and an account that only has Google sign-in, so this one message
  // has to show the way out of all three.
  "login.errInvalidCredentials":
    "We couldn't sign you in with that email and password. If you joined with Google, use the Google button below. Otherwise choose “Forgot password?” to set a new one, or create an account if you are new here.",
  // Worded as "if you already have one" rather than "this email is registered":
  // someone typing a relative's address should not get a flat confirmation
  // that the relative uses a recovery app.
  "login.errEmailInUse":
    "We couldn't create an account with that email. If you already have one, sign in instead. If you joined with Google, use the Google button below, or choose “Forgot password?” to add a password.",
  "login.errWeakPassword": "Please use at least {min} characters for your password.",
  "login.errInvalidEmail": "That email address does not look complete. Please check it.",
  "login.errTooMany":
    "Too many attempts, so sign-in is paused for a short while. Please wait a few minutes, or choose “Forgot password?” to set a new password now.",
  "login.errNetwork": "We couldn't reach the server. Please check your internet connection and try again.",
  "login.errDisabled": "This account has been turned off and can't be used to sign in.",
  "login.errUnavailable": "Sign-in isn't available right now. Please try again later.",
  "login.errStorage":
    "Your browser is blocking the storage that sign-in needs. Please leave private browsing or allow cookies for this site, then try again.",
  "login.errPopupBlocked": "Your browser blocked the Google window. Please allow pop-ups for this site and try again.",
  "login.passwordHint": "At least {min} characters.",
  "login.showPassword": "Show password",
  "login.hidePassword": "Hide password",
  "login.forgotPassword": "Forgot password?",
  "login.resetTitle": "Set a new password",
  "login.resetDesc":
    "Enter your email and we'll send you a link to set a new password. This also works if you joined with Google and would like a password as well.",
  "login.resetSend": "Email me a link",
  "login.resetSent":
    "If there is an account for {email}, a link is on its way. It can take a few minutes. Please check your spam folder too.",
  "login.resetBack": "Back to sign in",
  "login.resetFailed": "We couldn't send the link just now. Please try again in a moment.",
  "login.googleFailed": "Google sign-in failed. Please try again.",

  // Offline / error
  "offline.title": "You're offline",
  "offline.body":
    "Recoverly needs a connection to load your records. Everything you've logged is safe — it'll be here when you reconnect.",
  "offline.needHelp": "Need help right now?",
  "offline.worksOffline": "These work without internet.",
  "error.title": "Something went wrong",
  "error.body": "Please retry. If this keeps happening, check your connection and try again shortly.",
  "error.retry": "Try again",

  // Common actions
  "common.emergency": "Emergency",
  // The moment after a drink is logged by someone aiming to stop. The five
  // strings marked (guide) are copied word for word from the "after a drinking
  // slip" guide, in every language, so they carry text that was fact-checked and
  // independently reviewed instead of a second, unreviewed version.
  "slip.title": "Thank you for logging honestly",
  "slip.body": "A slip is common. It does not cancel the progress you have made.", // (guide)
  "slip.tolerance": "Do not go back to the amount you used to drink. After a break, alcohol may affect you more strongly.", // (guide)
  "slip.next": "Tell one person you trust today, and note what led to the slip.", // (guide)
  "slip.help": "Emergency: call 112. To talk to a counsellor at any hour: Tele-MANAS 14416.", // (guide)
  "slip.guideTitle": "I drank after trying to stop. What should I do now?", // (guide)
  // Plans for hard moments (if this happens, I will do that). Kept on the
  // device only; see src/lib/plans.ts.
  "plan.title": "Your plans for hard moments",
  "plan.intro": "Decide now what you will do, so you do not have to decide in the moment. Plans stay on this device only. Logging out does not remove them, so remove them here before you lend your phone.",
  "plan.whenLabel": "When this happens…",
  "plan.whenPlaceholder": "I feel stressed after work",
  "plan.thenLabel": "…I will do this",
  "plan.thenPlaceholder": "I walk for ten minutes and call my sister",
  "plan.starters": "Need an idea? Start from one:",
  "plan.starterHome.label": "Getting home safely",
  "plan.starterHome.when": "I am going out where there will be drinks",
  "plan.starterHome.then": "I decide how I get home before I go, and I never drive after drinking",
  "plan.starterFestival.label": "A celebration or wedding",
  "plan.starterFestival.when": "Someone offers me a drink at a celebration",
  "plan.starterFestival.then": "I say 'no thanks', hold a soft drink, and step outside if I need a break",
  "plan.add": "Save plan",
  "plan.remove": "Remove plan",
  "plan.limit": "You have {max} plans, which is the most you can keep. Remove one to make a new one.",
  "plan.yourPlan": "Your plan",
  "plan.saveFailed": "Could not save the plan. Your browser may be blocking storage for this site.",
  "plan.safety": "Choose a small step that is safe for you. If you drink heavily every day, do not make suddenly stopping your plan: speak to a doctor first.",
  "plan.saved": "Plan saved.",
  "plan.removed": "Plan removed.",
  "plan.makeOne": "Make a plan",
  "person.title": "Someone I can call",
  "person.intro":
    "Save one person you trust. In a hard moment, when you tap “{sos}”, you will be offered a call or a text to them. The number stays on this device only: we never see it, and it is not part of your data export. Logging out does not remove it, so remove it here before you lend your phone.",
  "person.nameLabel": "Their name",
  "person.phoneLabel": "Their phone number",
  "person.remove": "Remove",
  "person.saved": "Saved.",
  "person.removed": "Removed.",
  "person.errName": "Please enter a name.",
  "person.errPhone": "Please enter a phone number with 7 to 15 digits.",
  "person.errStore": "Could not save. Your browser may be blocking storage for this site.",
  "person.call": "Call {name}",
  "person.text": "Text {name}",

  // Programme codes and the poster
  "programme.title": "Programme code",
  "programme.intro":
    "If your employer, college, clinic or another organisation gave you a programme code, enter it here. It adds their name and support contacts to your dashboard, on this device. They are not told that you joined, and they cannot see anything you log unless you choose to share it.",
  "programme.join": "Join",
  "programme.notFound": "We do not recognise that code. Please check it and try again.",
  "programme.checkFailed": "Could not check the code just now. Please try again in a little while.",
  "programme.yours": "Your programme",
  "programme.private":
    "{name} cannot see that you joined, what you log, or anything else about you. Joining only shows their name and support contacts on this device.",
  "programme.contacts": "Support from {name}",
  "programme.referrals": "Help near you, suggested by {name}",
  "programme.leave": "Leave programme",
  "programme.left": "You have left the programme. Nobody was told.",
  "programme.sample":
    "This is a sample programme, so you can see how an organisation's programme looks. No organisation is behind it.",
  "programme.invited": "{name} has invited you to Recoverly",
  "programme.invitedBody":
    "Recoverly is a free, private companion for people who want to cut down or stop drinking. It works in nine languages.",
  "programme.joinPrompt": "Join the {name} programme?",
  "programme.notNow": "Not now",
  "programme.errStore": "Could not save on this device. Your browser may be blocking storage for this site.",
  "programme.already": "You are already part of this programme.",
  "programme.joinedOk": "You have joined. The support contacts from {name} are now on your dashboard.",
  "programme.toDashboard": "Go to your dashboard",
  "programme.accountNote":
    "You need a free account to join. Your code will be waiting for you after you sign in.",
  "programme.gone": "This programme is no longer available. You can remove it in Settings.",
  "programme.privateCounted":
    "{name} cannot see who joined, what anyone logs, or anything else about you. If you choose to be counted, they only ever see totals and averages for groups of at least 20 people.",
  "programme.countLabel": "Count me in {name}'s monthly total",
  "programme.countHelp":
    "Once a month, when you open Recoverly, your device adds one to a number for {name}. Nothing else is sent: no name, no account, nothing you log. {name} sees the total only when at least 20 people are counted, rounded to the nearest 5. You can turn this off any time in Settings.",
  "programme.countSample": "This is only a sample, so nothing is counted.",
  "programme.privateWorkspace":
    "{name} cannot see who joined, what anyone logs, or anything else about you. Totals and averages are shown only for groups of at least 20 people. If you choose to share with their team, only that team can read what you share, under the name you give.",
  "programme.figuresLabel": "Also add two figures about my previous month to the group's averages",
  "programme.figuresHelp":
    "Once a month, when you are counted, your device also works out two numbers from your own records: the share of last month's days with no drink, and whether you drank less than the month before. Only those two numbers are sent, with no name or account, and they are added into averages for {name}. {name} sees the averages only when at least 20 people have shared, rounded to the nearest 5. Your records themselves are never sent. You can turn this off any time in Settings.",
  "programme.challengeLabel": "Also count me in the dry-month challenge",
  "programme.challengeHelp":
    "Once a month, along with being counted, your device adds one to a number of people taking part in {name}'s dry-month challenge. No name, account or list is kept, and {name} sees how many are taking part only when at least 20 are, rounded to the nearest 5. Taking part is not checked or rewarded, and you can turn this off any time in Settings.",
  "programme.pulseLabel": "Also ask me one question each month, without my name",
  "programme.pulseHelp":
    "Once a month the app can ask you one question about {name}, answered from 1 to 5. Only the number is sent, added into a total: no name, no account, nothing else. {name} sees the results only when at least 20 people have answered, as rounded figures, and never who answered. You can skip any month and turn this off in Settings.",
  "programme.pulseQuestion": "At {name}, I feel I could ask for help with drinking without being judged.",
  "programme.pulseLow": "Strongly disagree",
  "programme.pulseHigh": "Strongly agree",
  "programme.pulseSkip": "Not this month",
  "programme.pulseThanks": "Thank you. Your answer was added, with no name.",
  "programme.pulseFailed": "That could not be sent just now. You can try again.",
  "programme.plansLabel": "Add {name}'s suggested plans to my plans",
  "programme.plansHelp":
    "Ready-made plans for hard moments, written by {name}. They are saved in your own plans, on this device only, and you can change or remove them at any time. {name} is not told whether you add them.",
  "workspace.title": "Share with {name}'s team",
  "workspace.intro":
    "If you want to, you can share your own progress with the team at {name}, under a name you choose. Only that team can read it: it is scrambled on this device for their key, so Recoverly cannot read it either. It is off unless you turn it on, and you can stop whenever you like.",
  "workspace.understand":
    "I understand that {name}'s team will be able to read what I choose to share, under the name I give, until I stop or it ends. I am choosing this myself.",
  "workspace.nameHint":
    "The team sees this name, so use the name you want them to know you by. Your email and account details are never included.",
  "workspace.keyId":
    "The team's key ID is {id}. To be sure it really is their key, ask them to read it back to you.",
  "workspace.start": "Start sharing",
  "workspace.update": "Send an update",
  "workspace.stop": "Stop sharing",
  "workspace.active": "You are sharing with {name}'s team.",
  "workspace.activeLine":
    "Last sent {updated}. They can read it until {expires}. After that it is deleted, unless you send an update.",
  "workspace.sent": "Sent. {name}'s team can read it until {expires}.",
  "workspace.stopped": "Stopped. The copy you shared has been deleted.",
  "workspace.keyChanged":
    "The team's key has changed since you last sent, so they can no longer read your earlier copy. Please check the new key ID with the team, then send again if you still want to.",
  "workspace.practice": "This is a practice organisation. Nothing you send here is stored or reaches anyone.",
  "workspace.noCrypto":
    "This browser cannot scramble (encrypt) what you share, so nothing was sent. Please use an up-to-date browser.",
  "workspace.leaveFailed":
    "Could not stop sharing with the team just now, so you have not left yet. Please try again in a little while.",
  "workspace.contactLabel": "Ask the team to contact me",
  "workspace.contactNoteLabel": "How and when to reach me (optional)",
  "workspace.contactNotEmergency":
    "This is not an emergency service and the team may not see it straight away. If you are in danger or need help now, call 112 or Tele-MANAS 14416.",
  "workspace.checkinHelp":
    "{name}'s team has set a few short questions. Answer any you like. Only what you write is sent, inside the same scrambled summary.",
  "poster.headline": "Thinking about drinking less, or stopping?",
  "poster.sub": "Recoverly is free, private and available in your language.",
  "poster.scan": "Scan to start",
  "poster.orgLine": "Shared by {org}",
  "privacy.s10Title": "Someone I can call",
  "privacy.s10Body":
    "The name and number you save under “Someone I can call” are kept only in this browser, never on our servers, and are not part of your data export. Deleting your account removes them from the device you delete it on, but not from other browsers you have used. Logging out does not remove them, so remove them in Settings before lending your phone.",
  "lock.title": "Privacy lock",
  "lock.intro":
    "Ask for a PIN before Recoverly opens on this device, so someone who picks up your phone cannot look through it. This keeps casual onlookers out. It does not encrypt anything, and it protects this device only.",
  "lock.signOutNote": "Signing out removes the lock. Helplines stay one tap away on the lock screen.",
  "lock.pinLabel": "PIN (4 to 6 digits)",
  "lock.confirmLabel": "Type the PIN again",
  "lock.autoLabel": "Lock after (minutes)",
  "lock.turnOn": "Turn on lock",
  "lock.turnOff": "Turn off lock",
  "lock.lockNow": "Lock now",
  "lock.statusOn": "The lock is on.",
  "lock.savedOn": "Lock turned on.",
  "lock.savedOff": "Lock turned off.",
  "lock.errShort": "The PIN must be 4 to 6 digits.",
  "lock.errMismatch": "The two PINs do not match.",
  "lock.errEasy": "Please choose a PIN that is harder to guess, not a run like 1234 or one digit repeated.",
  "lock.errWrong": "That PIN is not right.",
  "lock.errWait": "Too many wrong tries. Please wait {n} seconds.",
  "lock.errUnsupported": "This browser cannot keep a lock on this device.",
  "lock.errSave": "The lock could not be saved. Your browser may be blocking storage for this site.",
  "lock.enterTitle": "Enter your PIN",
  "lock.unlock": "Unlock",
  "lock.forgot": "Forgot your PIN?",
  "lock.forgotBody":
    "Signing out removes the lock. Your records stay safe in your account, and you can sign in again.",
  "lock.forgotConfirm": "Sign out and remove the lock",
  "lock.pinNeeded": "Enter your PIN to turn the lock off.",
  "log.submit": "Submit",
  "common.save": "Save",
  "common.saving": "Saving…",
  "common.cancel": "Cancel",
  "common.close": "Close",
  "common.loading": "Loading…",
  "common.tryAgain": "Please try again.",
  "common.optional": "(optional)",
  "common.language": "Language",
  ...circleEn,
  ...careEn,
  ...toolsEn,
  ...morningEn,
  ...pocketEn,
  ...winsEn,
  ...challengeEn,
  ...balanceEn,
  ...doctorQEn,
  ...bandEn,
  ...rolesEn
};
