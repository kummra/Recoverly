# Recoverly — Anti-Alcohol Recovery App

A Next.js 16 (App Router) web app that helps people reduce and quit alcohol. It is one
part of a larger anti-addiction project submitted for the **Pradhan Mantri
Rashtriya Bal Puraskar** (national youth award, India; its 15 August 2026 deadline has
passed). It is now also being presented as a business (Shark Tank India): see
`docs/feature-roadmap.md` for the business model and what each feature is for.

Users may be vulnerable people in recovery, so **correctness and safety come before
features**. When in doubt, choose the safer, gentler behaviour.

Live deployment: https://recoverly.co.in

## Architecture

- **Framework:** Next.js 16 (App Router, Turbopack), React 18, TypeScript.
- **UI:** Tailwind CSS + shadcn-style primitives (Radix), Recharts, lucide-react.
- **Auth:** Firebase Authentication (email/password, Google). Phone/OTP sign-in was
  removed on 2026-10-11 — keep the Phone provider disabled in the Firebase console too,
  or the SMS endpoint stays open to abuse even with no UI for it.
- **Data:** Cloud Firestore, written from the browser via the Firebase client SDK.
  - `users/{uid}` — `goalWeeklyMl`, `goalType` (`reduce`|`quit`), `reminderTime`,
    `motivation`, `displayName`, `updatedAt`. `goalType` matters: `goalWeeklyMl: 0`
    alone is ambiguous between "no weekly limit" and "aiming for zero alcohol".
  - `users/{uid}/drinkRecords/{id}` — `quantity` (ml), `type`, `mood?`, `createdAt`
  - `users/{uid}/aiChats/{chatId}/messages/{id}` — chat history
  - `users/{uid}/feedback/{id}` — answers to the "what would help you" survey. Written only
    by the server (`/api/feedback`); `firestore.rules` gives browsers no access to it.
- **AI coach:** a **Qwen** model on **Groq Cloud** (OpenAI-compatible API) in
  `src/app/api/ai/route.ts`. `GROQ_API_KEY` is server-side only and the model is overridable
  via `GROQ_MODEL`. Every request verifies the caller's Firebase ID token and resolves a `uid`.
  Groq withdraws and renames models without notice and the default is a "preview" model: see
  "The AI coach: limits and failures" below before touching it.
- **Validation:** shared between Zod (`src/lib/schemas.ts`) and `firestore.rules`.
- **The person's own writes go through the server.** Goal and profile, drinks, self-check results, cravings, new coach
  conversations and "delete my conversations" are sent to `POST /api/me` (`lib/own-writes.ts`), which checks them like
  `firestore.rules` does and writes with the Admin SDK under the caller's own uid. Vercel does not deploy
  `firestore.rules`, and when the live rules were older than this file a new account could not save its goal
  ("Could not save right now"). Reads still use the rules, so deploy them too (`firebase deploy --only firestore:rules`).
- **Deploy:** Vercel (primary); Docker + k8s manifests exist for Oracle Cloud.
- **Oracle copy of app data: off since 2026-11-26.** Oracle terminated the production database (notice
  dated 2026-10-26) and the `ORACLE_*` settings were removed from Vercel, so every mirror call in
  `lib/oracle-storage.ts` does nothing and `/api/oci-sync` answers `skipped`. The code is kept. While it
  was on, the coach reply waited for the mirror (`await` in `api/ai/route.ts`), so a dead database could
  delay a reply by the 3-second timeout. Before turning a copy back on, the privacy policy must say it
  exists (it does not mention Oracle), and the coach should write the copy after replying, not before.

### Key files
- `src/components/auth-provider.tsx` — Firebase auth context.
- `src/lib/firestore.ts` — all Firestore reads/writes.
- `src/lib/analytics.ts` — consumption stats (monthly totals, projections, insights).
- `src/app/api/ai/route.ts` — the AI coach endpoint (safety-critical; see rules below).
- `firestore.rules` — per-user isolation (`isOwner`) + field validation.

## ⚠️ Repository layout — read before any git command

This git repo contains **only the clean web app**. The *parent* folder on disk still
holds an older, uncommitted Cursor/Expo build (breathalyser, Firebase DataConnect,
Genkit, Oracle sync). A full backup of that legacy project lives outside the repo at
`../Recoverly-legacy-backup-2026-06-26.zip`, and the features worth porting are catalogued
in `docs/legacy-port-inventory.md`.

- Do **not** run `git add -A` from the parent folder — it would commit the legacy mess.
- **Never** commit `.env*` or `*firebase-adminsdk*.json` (both are gitignored).
- Active work happens on a feature branch / worktree, then merges to `main`. The
  Vercel project is linked to `kummra/Recoverly` (GitHub integration connected
  2026-08-08); pushing to `main` auto-deploys to production — no manual
  `vercel --prod` needed.

## After a slip, and plans for hard moments

Two features built around the moments when someone is most likely to give up.

**After a slip** (`SlipMomentDialog`, `buildSlipMoment` in `analytics.ts`). When someone
whose goal is `quit` logs a drink after at least one whole drink-free day, a dialog says
what survives (the run, the personal best), repeats the two safety facts that matter at
that exact moment, and links the slip guide. Rules that must stay true:
- `quit` goals only. A drink inside a cut-down plan is not a slip; no goal means no judgement.
- It counts WHOLE days between the last drink and today. `buildProgress` counts calendar
  days including today, which is one higher; a dialog that said "1 day alcohol-free" to
  someone who drank yesterday would be false, and would fire daily for a daily drinker.
- Its safety text is the reviewed wording: `slip.body`, `slip.tolerance`, `slip.next`,
  `slip.help` and `slip.guideTitle` are copied word for word from the "after a drinking
  slip" guide in each language, and the withdrawal warning is the standing
  `WithdrawalWarning`. Do not rewrite these in one language; change the guide and copy.
- No shaming, and never a counter reset to zero.

**Plans** (`src/lib/plans.ts`, `PlanEditor` in Settings, `PlanList` on the "looking
ahead" card and the craving screen). "When X happens, I will do Y", up to three. They are
free text about cravings and family, so they live in `localStorage` only: never on the
server, never in the export, never in a prompt. Consequences already handled: deleting the
account clears them from that browser (`clearPlans`); signing out does not (the intro and
the privacy policy say so); every edit goes through `updatePlans`, which re-reads storage
so a second tab cannot overwrite the first. They do not follow someone to a new phone.

Found while building these and fixed in the shared pieces: the dialog scrolls within the
visible screen (a taller-than-screen dialog used to clip its helplines on small phones),
its close button is announced in the reader's language, titles have room for Indic
scripts, and `prefers-reduced-motion` is honoured.

## The Learn guides (`/learn`)

Six long-form guides on stopping safely, AUDIT scores, standard drinks, cravings, slips
and helping a family member (`/learn/<slug>`, `/hi/learn/<slug>`…). They are the site's
main search content and they are **health information for people who may be in danger**,
so they are held to a higher bar than UI copy.

- **Published language by language.** `LEARN_LOCALES` in `src/content/learn/types.ts` lists
  the languages the guides exist in; it is not the app's language list. A translation is
  added (catalog file + entry in `index.ts` + code in `LEARN_LOCALES`, in one change) only
  after an independent reviewer has checked its safety-critical passages against the
  English. Routes, hreflang, the sitemap and the language picker all read that list, and
  `learnPath()` sends readers of an unpublished language to the English guide.

- The text lives in `src/content/learn/<locale>.ts`, **not** in the i18n dictionaries.
  The dictionaries ship to every browser in all nine languages; the guides are imported
  only by server components and reach the browser as HTML. `learn.test.ts` fails if a
  client component imports them.
- `meta.ts` holds what does not change with language: the sources each guide was checked
  against, the date the facts were last checked (shown on the page and in the sitemap),
  and related guides.
- Every factual statement was traced to a page from a public-health body (WHO, NHS, NICE,
  NIH/NIAAA/MedlinePlus, Government of India) by one agent and independently re-checked
  against the live page by another. **No clinician has reviewed them**, and the pages do
  not claim one has: the schema is plain `Article`, never `MedicalWebPage`/`reviewedBy`.
  Do not add a reviewer, an author credential or a statistic that is not in a source.
- Rules the tests enforce: no medicine names or doses, no shaming labels, a `warning`
  callout wherever stopping is discussed, helpline numbers present, every translation
  structurally identical to English with every number preserved in Latin digits.
- To change a guide: edit the English, re-check the fact against its source, bump
  `reviewed` in `meta.ts`, and re-translate that guide in every published language.
  Never edit one language alone.
- Helplines printed in the guides: 112, Tele-MANAS 14416 / 1-800-891-4416, the national
  de-addiction helpline 14446, and (family guide) Women Helpline 181 and NCW 14490. KIRAN
  is deliberately absent (merged into Tele-MANAS in 2024).

## The AI coach: limits and failures

- **It depends on an outside provider whose limits are small.** On this account the model
  is limited to roughly 30 requests a minute, **1,000 requests a day, 8,000 tokens a
  minute and about 200,000 tokens a day** (Groq's page and the `x-ratelimit-*` response
  headers; check `console.groq.com/settings/limits`). A reply is a few hundred tokens, so
  the whole app can serve very roughly a hundred or two coach replies a day. That is the
  ceiling to plan around before any partner pilot: a paid plan or a second provider is a
  cost line, not an option.
- **Languages cost very different amounts.** Measured tokens per character on this model:
  English 0.19, Hindi 0.41, Marathi 0.53, Tamil 0.50, Malayalam 0.58, Telugu 0.61, Kannada
  0.65, Gujarati 0.69, Punjabi 0.81. A Punjabi conversation uses about four times the shared
  allowance of an English one.
- **Long chats are trimmed before they are sent** (`lib/ai-context.ts`, `trimToTokenBudget`).
  The app used to send the last 50 messages; one request over the per-minute limit is
  refused every time, so a long-running chat would simply stop working. The saved history
  is untouched. Do not raise the budget without re-checking the numbers above.
- **Failures say what happened** (`lib/ai-errors.ts`): the route answers `busy` (provider
  429) or `unavailable` (anything else, including a withdrawn model), and the page offers
  Try again, Craving SOS and the helplines, none of which depend on the AI. Never go back to
  a bare "could not get a response". Crisis language still gets the helpline text even when
  the model call fails (see the route).
- **To diagnose:** Vercel keeps runtime logs for one hour on this plan, so ask someone to
  send a message, then read the log (`[POST /api/ai] status=… code=… message=…`). A
  `model_not_found` means the model id is gone: list valid ids with
  `GET https://api.groq.com/openai/v1/models` and set `GROQ_MODEL`.
- `/dashboard?sos=1` opens Craving SOS. The installed app's shortcut and the coach's
  failure message both point at it.

## Reading aloud and sharing

- **Listen** (`ListenButton`, `lib/speech.ts`) uses the device's own voices and appears only
  when the device has a voice for that language: an English voice reading Tamil is worse
  than no button. Desktop browsers often lack Marathi, Punjabi, Malayalam and Gujarati;
  phones usually have more.
- **The coach's replies use local voices only** (`localOnly`): some browsers send text to a
  server to be spoken, which is fine for a public guide and not for a private conversation.
  The voice is chosen by the script of the text, not the app's language, because the coach
  answers in whatever language the person wrote in.
- **Helplines are read digit by digit** (`prepareForSpeech`), or 14416 is heard as "fourteen
  thousand four hundred sixteen" and cannot be written down. Add any new helpline number to
  `DIAL_NUMBERS` in `lib/speech.ts`. Other numbers (a year, 330 ml) are left alone on purpose.
- **Share** (`ShareButton`) passes the page's address and one line of plain text, through the
  phone's share sheet (WhatsApp among its choices) or by copying the link. It says what the
  page is, never who is sending it. It is on every guide and on the support page.

## The privacy lock (`/settings`)

An optional PIN in front of the app on one device, for people who share a phone or do not
want a recovery app opened by whoever picks theirs up (`lib/app-lock.ts`,
`AppLockProvider`, `LockScreen`, `PrivacyLock`). Off by default. Rules that must stay true:
- **It is a screen, not encryption**, and the settings card says so. The PIN is kept only as
  a salted PBKDF2 hash in `localStorage`; a four-digit PIN has ten thousand possibilities
  whatever the hash. Do not describe it as secure storage anywhere.
- **It must never trap anyone.** A damaged or unreadable setting means *no lock*. A browser
  that cannot keep or check a lock gets none. "Forgot your PIN?" signs the person out,
  which removes the lock; their records stay in the account. Signing out always removes it.
- **Help is never behind it.** The lock screen always shows Tele-MANAS and 112 as
  tap-to-call links.
- **Locking removes the app from the page** rather than covering it, so nothing is left to
  read behind the lock screen.
- Wrong guesses are counted in `localStorage`, so reloading the page does not reset the
  delay (30 seconds after five wrong tries, doubling to fifteen minutes). Turning the lock
  off needs the PIN. A new tab or a relaunched installed app starts locked; idle time and
  time away both count (1, 5 or 15 minutes; a shorter choice would lock while someone is
  reading a guide).
- Verified against the Auth emulator: set, wrong PIN, five wrong tries and the wait across a
  reload, unlock, idle lock, fresh-tab lock, turning off, junk setting, and forgot-PIN.

## For organisations (`/partners`) and enquiries

A public, English-only page for clinics, employers, colleges, insurers and NGOs who might run
a pilot, with an enquiry form (`PartnerEnquiryForm`, `lib/partners.ts`,
`app/api/partners/route.ts`). It exists to turn the business model into real conversations.
- **It claims no customers, no revenue and no product that does not exist.** It says what
  is free and live today and what "a pilot would explore". Keep it that way: a judge, an
  investor or a regulator will read it. It also says guides have not been reviewed by a
  clinician, which is true (see the Learn section).
- Enquiries go to the **server-only** Firestore collection `partnerEnquiries` (written with
  the Admin SDK; Firestore's default deny gives browsers no access, so no rules change was
  needed). The route checks origin, rate-limits (5 an hour per address, 200 an hour overall),
  caps the body at 10 KB, answers a honeypot as if it worked, and stores only what was
  typed plus `createdAt`. No address or browser details are kept.
- **Nothing is deleted automatically.** The owner decided against a retention period
  (12 Nov 2026), and the privacy text (`privacy.s8*`) says enquiries are kept until the person
  asks for them to be deleted. Do not add a `deleteAt` field or a TTL policy without changing
  that text first: a policy that contradicts the policy page is worse than none. To honour a
  request, delete the document in the Firebase console.
- **Read the enquiries** in the Firebase console, Firestore, `partnerEnquiries`. There is no
  email notification yet, so someone has to look.
- **An employer, college, insurer, TPA or government body never receives individual-level data, with or
  without consent** (firm rule 4 below): consent given to your own employer, institution or insurer is not
  freely given, so the code refuses it. What exists: the person's own summary link, the optional anonymous
  monthly headcount and progress figures (numbers for groups of 20 or more, never a list), and, **for a clinic
  or community service only**, a team workspace where a person who chooses to can share their own summary by
  name with that team. See "Summary links, the headcount, progress figures and the team workspace" below.
  A list of who joined, a per-person view nobody chose to send, a count below 20 or anything sent in the
  background is **not built and not to be built** without the owner's explicit decision and a rewritten policy.

## The business contact address

One constant, `CONTACT_EMAIL` in `lib/contact.ts`, used on `/partners`, in the privacy
policy's Contact section (`/privacy#contact`, linked from the footer in every language) and in
the Organization markup that search engines read (`components/structured-data.tsx`). The owner
chose to publish it, so expect spam. Change the address in that one file.

The policy says the address is for questions, not emergencies, and points to the support
page. **Keep that sentence**: someone in crisis may write to it, and nobody is watching it
in real time.

## Someone to call, the weekly look-back, and the survey

- **Someone I can call** (`lib/support-person.ts`, `SupportPersonEditor` in Settings, the
  Call and Text buttons in `craving-sos.tsx`): one name and one number, kept in the browser's
  `localStorage` under `recoverly:person:{uid}`. Like the plans and the lock it is
  **device-only**: never sent to the server, never in the data export, never in the coach's
  prompt. Account deletion clears it on the device it is done on; signing out does not (the
  Settings text says so, because of shared phones). The number must be 7 to 15 digits with
  only spaces, `- ( ) .` and a leading `+` besides, and only the digits (and that `+`) are
  stored, so a stored value can only ever become a plain `tel:` or `sms:` link. A write the browser refuses is reported,
  not swallowed. With nobody saved, the craving screen keeps its old generic "text someone".
- **Weekly look-back** (`lib/weekly-review.ts`, `WeeklyReviewCard` on the dashboard): worked
  out from the records and cravings already loaded; stores nothing. It says nothing until
  there are three days of history, and days before the person started are never counted as
  alcohol-free. No score, nothing red: a drink day is an amber ring, the sentence carries the
  meaning (the dots are `aria-hidden` decoration), and after a hard week the headline goes
  neutral and the card offers a plan instead of a lecture.
- **"What would help you" survey** (`lib/feedback.ts`, `app/api/feedback/route.ts`,
  `FeedbackCard` in Settings): four options (counsellor, group, family, courses) and an
  optional note of up to 300 characters. The card says none of these exist yet; keep it so, as
  the organisations page does. The route verifies the caller's ID token, allows 5 answers an
  hour each and caps the body at 4 KB. Answers sit at `users/{uid}/feedback/{id}`, go with the
  account (`recursiveDelete`), are not in the data export and never enter a prompt.
  **To read them:** Firebase console, Firestore, Query builder, scope "Collection group",
  collection `feedback`.
- **Testing the survey locally:** with the blank `FIREBASE_PRIVATE_KEY` the route answers 503
  and the card shows "Could not send just now", which exercises the failure path without
  writing to the real database. The saving path is covered by mocked tests in
  `app/api/feedback/route.test.ts`.

## Organisation tools: programme codes, the toolkit, the help card

Built for the organisations in the business model (employers, colleges, clinics, NGOs). By default nothing
here shows an organisation anything about a person. What it can receive, only if the person chooses: the
anonymous monthly headcount and progress averages (numbers for groups of 20 or more) and, at a clinic or
community service, a team workspace (see "Summary links, the headcount, progress figures and the team workspace").

**Programme codes** (`lib/programme.ts`, `lib/programme-register.ts`, `lib/programme-membership.ts`,
`app/api/programme`, `/join/{code}`, `ProgrammeCard` / `ProgrammePrompt` / `ProgrammeEditor`).
An organisation gets a code; a person types it in Settings or scans a poster's QR code; the
organisation's name, a welcome and up to four support contacts appear on their dashboard. Rules that
must stay true:
- **The organisation is told nothing about who joined or what anyone logs.** That sentence is shown to
  the person in nine languages (`programme.private`, `programme.privateCounted` for a programme that offers
  the headcount, `programme.privateWorkspace` for one with a team workspace; `useProgrammePrivacy` picks) and
  in the privacy policy (`privacy.s12*`), so it must remain true. Joining itself sends nothing about the
  person; the lookup carries no account. What can reach an organisation afterwards is only what the person
  separately ticks (the exceptions below). **Do not add a list, a log of lookups, a per-person figure or a
  dashboard beyond those without the owner's decision on rule 4 and without changing that text and the
  policy first.**
- **The register is server-only** (`programme-register.ts`; `programme.test.ts` fails if any file but
  `lib/org/directory.ts` and `lib/org/service.ts` imports it) and `GET /api/programme?code=` answers one code
  at a time. It is code, not a database: to add an organisation by hand (an owner's pilot, free of charge) edit
  the register (its header says how), and the tests run `validateProgramme` over every entry (code 6 to 16
  letters and digits, https links only, phone digits only, at most four contacts). Real codes are not
  guessable words. **Organisations make their own programmes in the portal** and live in the
  database; every lookup goes through the directory, which asks the register first and then the database
  (see "Organisation plans, the paywall and Stripe" below). **The free plan** (`FREE_PROGRAMMES` in
  `lib/billing/catalogue.ts`): an organisation with no active paid plan may make one programme, and the
  directory serves its oldest programme with approved words only (name, welcome, contacts, ready-made
  plans) and none of the paid features. The owner still approves every programme; a new or changed one
  posts a heads-up to `ENQUIRY_WEBHOOK_URL` when that is set (`reviewNotice`, no organisation text in it).
- **Device-only**, like plans and the saved person: `recoverly:programme:{uid}` and a pending code
  `recoverly:programme-pending` in `localStorage`. Account deletion clears both. Signing out does not
  (the privacy text says so). Everything read back goes through `sanitiseProgramme`, so a hand-edited
  stored link can never be a script.
- The dashboard card **re-reads the programme from the server** each time it appears, so a number that
  changed or was withdrawn does not stay on a screen; a code that no longer exists shows "no longer
  available" and hides its old contacts.
- The organisation's contacts **never replace** Tele-MANAS and 112, which are shown to everyone and are
  not behind a code. The craving screen does not show them.
- A programme's `locale` is offered only to a first-time visitor (nobody with a saved language choice).
- `SAMPLE` is the demonstration programme: it has no organisation behind it and says so.

**The organisation toolkit** (`/partners/toolkit`): `KitGenerator`, `PosterSheet`, `lib/toolkit.ts`,
the printable `/partners/toolkit/poster`, the 45-minute session outline and the manager guide.
- A poster or sheet of pocket cards in any of the nine languages with a QR code. The poster carries the
  crisis line and the sudden-stop message (firm rules 2 and 3) in its language; the cards carry the
  helplines and "not a substitute for medical advice". A poster that invites people to cut down or stop
  must not be the only thing they read before stopping abruptly.
- **A code is checked before it goes on paper** (the form asks the server; the printable page drops a code
  that is not in the register). A QR code to "we do not recognise that code" would hang on a wall for months.
- **The QR encoder is ours** (`lib/qr.ts`, byte mode, level M, versions 1 to 10, no dependency; adding
  packages was not wanted). A printed code that does not scan is worse than none, so after ANY change to
  `lib/qr.ts` or how a code is drawn, run **`node scripts/verify-qr.mjs`**: it encodes a spread of texts
  (every version, every mask, non-English), turns them into pictures and has macOS's own decoder read
  them back. It needs a Mac, `rsvg-convert` and `swift`. `lib/qr.test.ts` covers the arithmetic (a
  published Reed-Solomon example) and the fixed patterns, not scannability.
- The eight non-English poster strings (`poster.*`) and the programme strings were written for this app and
  have **not** had a native-speaker review; the toolkit page says so to organisations.
- The session outline and manager guide add **no health facts of their own**: the one safety message is the
  app's own (`safety.withdrawalBody`, read from the dictionary), the emergency signs are a subset of the
  stopping-safely guide's list, and both link to the guides. Keep it that way: facts belong in the Learn
  guides, where they are sourced.

**The help card and feed** (`/embed/help`, `/api/helplines`, `lib/helplines.ts`, `lib/helplines-embed.ts`):
the national lines as a small iframe card and as JSON, for the "licensing and the safety layer" line of the
model. Only what the app itself treats as national lines (Tele-MANAS, 112 and the 14446 de-addiction line, which stays out of the crisis message and lock screen), built from `lib/safety.ts`
and the reviewed dictionary text, so a change made there reaches every site that embeds it.
- Update `HELPLINES_CHECKED` whenever the numbers are re-checked against official pages.
- **Framing**: the blanket `X-Frame-Options: DENY` in `vercel.json` stays. `/embed/help` alone sends
  `Content-Security-Policy: … frame-ancestors *`, which modern browsers obey in preference to the old
  header, so only that page can be framed. After any change near headers, run the two `curl` checks in
  `docs/deploy-checklist.md` section 5. The card has no script, no form, no cookie and makes no request.
- Never add a number that has not been checked against an official source. (14446 was added on 10 Dec 2026;
  its hours are not confirmed, so do not call it 24-hour.)

**Enquiry alert** (`lib/notify.ts`): with `ENQUIRY_WEBHOOK_URL` set (a Slack or Discord webhook, https), a
saved enquiry sends one line to the team's channel. The line says only the kind of organisation and where to
read it, **never** the name, email, organisation or message, because a chat service must not receive them.
It cannot fail an enquiry (it has already been saved). With no variable set, nothing happens.

**Preparing for an appointment** (`/report`): the clinician summary lets the person type what they want
to tell or ask, and tick "include my plans for hard moments" (off by default). The notes exist only on that
page and in the printout, never saved or sent; the plans stay on the device unless the person puts them on
the sheet they hand over. Below it, the **Share a summary** card can make an encrypted link instead of
paper (next section): the notes and plans reach a link only if the person ticks them there.

## Organisation plans, the paywall and Stripe

Added 19 Nov 2026 at the owner's request ("add all the organisation features, but make them only accessible when paid
for, add a paywall, connect to Stripe"). **Recoverly stays free for individuals, always** (the app, the helplines, the
guides, the safety documents for managers and friends): only the organisation tools are behind a plan. **It has not been
tested against Stripe's real API**: that needs the owner's Stripe account, keys, prices and webhook
(`docs/deploy-checklist.md` section 7); everything else is covered by tests and was checked on the emulators.

**What is for sale.** Three plans, each for certain kinds of organisation (`lib/billing/catalogue.ts`):
`clinic` (clinic and community kinds, about 3 programme codes, includes the team workspace), `workplace` (employer,
fleet, college; about 5 codes; no workspace) and `network` (every kind, about 50 codes, adds the roll-up report). A
plan grants features (report, progress averages, challenge, workspace, toolkit documents, CSV, roll-up); the
catalogue is the one place that says which. **No price is in the code**: each plan's Stripe Price id comes from an
environment variable (`STRIPE_PRICE_CLINIC`, `..._WORKPLACE`, `..._NETWORK`, `..._WORKSHOP`), the pricing page and
the portal read the amount from Stripe (cached ten minutes), and a plan with no price says "ask us". One-off
services (a launch workshop) are `PRODUCTS` bought in payment mode.

**Who has access** (`lib/billing/entitlement.ts`, one function, `hasAccess`): `active` or `trialing` yes;
`past_due` for 7 days past the period end; everything else no; a manual (invoice) activation until its end date;
and, whatever the stored status, no more than 3 days past a period end that was never renewed, so a missed webhook
cannot leave a lapsed account open for ever. A plan that does not fit the organisation's kind grants nothing
(`planFitsKind`). Owner pilots in the in-code register are free and never checked.

**Where it lives.** Server-only Firestore collections written with the Admin SDK (default-deny rules, so no rules
change): `organisations/{ownerUid}` (name, kind, `kindVerified`, subscription, purchases, roll-up key hash),
`orgProgrammes/{CODE}` (live `content`, `draft`, `reviewState`, feature toggles, report key hash, the team's
public key) and `billingEvents/{eventId}` (so a retried webhook changes nothing). Code: `lib/org/*` (model, store and
its Firestore and in-memory versions, `service.ts` for every rule, `directory.ts`, `session.ts`, `owner.ts`,
`client.ts`), `lib/billing/*` (catalogue, entitlement, `stripe.ts`, `service.ts`), routes under `app/api/org`,
`app/api/billing`, `app/api/owner`, and pages `/pricing`, `/portal`, `/owner`, `/partners/terms`,
`/partners/refunds`.

**Rules that must stay true:**
- **Every paid feature is checked on the server on every request**, never only by hiding a button. The directory
  serves a database programme only while its organisation's plan is active, the owner has approved its words,
  and each count or the workspace is switched on and in the plan. When a plan lapses the code simply stops being
  found, the private report, workspace and roll-up addresses say "the plan has ended" (`PlanEndedNotice`), and
  **nothing is deleted**. People who joined keep what is on their own devices and the helplines never depend on
  a plan.
- **Nothing an organisation writes reaches its people until the owner approves it** (`reviewProgramme`). This
  is firm rule 2 in practice: a self-serve organisation could otherwise put a stranger's number in front of
  someone looking for help. An edit is a draft; people keep seeing the last approved version. A retired helpline
  number is refused in the content check (`lib/org/content.ts`, built so no source file carries it whole).
- **The team workspace needs a plan that has it, a clinic or community kind, and the owner's confirmation of
  the kind** (`kindVerified`), on top of everything else. Only the signed-in owner can give a programme its team
  key (never the report link), and a key with a private part is refused. A workplace or a college can never have
  one, on any plan. Do not weaken this to make a sale.
- **Access is never granted from a redirect alone.** The return from Stripe asks Stripe about that exact
  session (`confirm`), and webhooks (`handleEvent`) keep the record current. Events are applied once, an older
  event never overwrites a newer one, a stale event about an old subscription cannot close a newer one, and a stale
  card event cannot wipe a manual activation. A failure after a verified event answers 500 so Stripe retries.
- **The paywall for server-rendered pages is a short signed cookie** (`rc_org`, 30 minutes, `lib/org/session.ts`)
  opened by `POST /api/org/session` after the Firebase sign-in and the plan are checked, and re-checked against the
  store on every page request (`currentMember`, `MembersGate`). Without `SESSION_SECRET` (32 or more characters) the
  gated pages stay closed: it fails closed. Gated: the session outline, manager guide, campaign kit, orientation
  pack and clinic handout, plus programme codes, the report, figures, challenge, CSV, roll-up and workspace. **Kept
  free: the trust, FAQ, compliance, pilot, press and accessibility pages, the pricing page, the examples, the poster
  maker without a code, and the two safety documents (disclosure protocol, help-a-friend).**
- **No card detail ever touches our code**: Stripe's own Checkout and billing portal take it. We keep an
  organisation's name, kind, plan and renewal date.
- **No `stripe` package.** Installing packages is refused in this environment, so `lib/billing/stripe.ts` calls the
  REST API with `fetch` (pinned `Stripe-Version`) and verifies webhooks itself (HMAC-SHA256 of `t.body`, constant
  time, 5-minute tolerance). If a package install becomes possible, swapping is a contained change.
- **Owner pages answer 404 to everyone else.** The owner is whoever's Firebase uid is in `OWNER_UIDS`; unset means
  nobody. The owner switches a plan on by hand after an invoice, bank transfer or UPI payment (`activateManual`,
  up to 400 days, ends by itself), confirms kinds, and approves or rejects words.
- **The two legal pages are drafts** and say so on the page (`/partners/terms`, `/partners/refunds`): they leave the
  operating entity's name, the limit of liability and the governing law to a lawyer, and propose refund periods the
  owner has not yet confirmed. Do not present them as final.
- **Revisit the commercial claims at the first real payment.** The press page and the FAQ say Recoverly has not
  launched commercially and has no paying customers; that is true today and must be changed the day it stops being
  true (never imply customers or revenue that do not exist).

**The monthly question** (`lib/programme-pulse*.ts`, `POST /api/programme/pulse`, `PulsePrompt` on the dashboard card, the report's "The monthly
question" table, policy section 17 in nine languages pinned by `privacy-policy.test.ts`): a plan feature (`pulse`) the organisation switches on per programme
beside the report. **The question is fixed** ("At {name}, I feel I could ask for help with drinking without being judged", 1 to 5): never let an
organisation write its own, because a question about someone's drinking or health asked on an employer's behalf is exactly what rule 4 forbids. It
only asks the person who ticked it, once a month, and "Not this month" sends nothing. The request is the code and the number and nothing else.
Like the headcount, one person on two devices can answer twice; the policy and the report say so for the headcount and the same limit applies here.

**The other plan features, built 19 Nov 2026** (each is in every plan; the catalogue names a feature in a plan only in the change that builds it,
and `billing.test.ts` pins that, so a pricing page can never promise what does not exist):
- **Referrals** (`Programme.referrals`, `cleanReferral`, `ProgrammeReferrals` on the dashboard card): up to eight nearby places or services an
  organisation suggests, each a name plus a place, number or https page, shown under "Help near you, suggested by {name}" (nine-language
  heading, `programme.referrals`). Plain information it chose to list; nothing flows back. Reviewed with the words; **refused, not
  silently dropped, on a plan without it** (`refuseWhatThePlanLacks`); the retired helpline number is refused in them too.
- **Co-branding logo** (`lib/org/logo*.ts`, `GET /api/programme/logo?code=`): a small PNG or JPEG stored in the organisation's record and
  **served from our own address**, never linked from the organisation's site (an image loaded from someone else's server tells them who looked).
  The portal shrinks and re-encodes it in the browser; the server reads the real bytes (signature, true size 16 to 512 px, at most 48 KB,
  SVG refused outright). It is a **draft until the owner approves it** (a logo is the quickest way to pass for another organisation), is
  served with its checked type, `nosniff`, a `default-src 'none'; sandbox` policy and same-origin resource policy, and stops being
  served the moment the plan lapses or the programme is taken down.
- **Monthly report by email** (`lib/org/reports.ts`, `mailer.ts`, `GET /api/cron/monthly-reports`, `vercel.json` cron `0 4 2 * *`): on the 2nd,
  last month's figures for each programme whose report is on, **only what the report page shows** (rounded, 20 or more), **only to the owner's
  confirmed sign-in address** (never a typed one), once a month (claimed in a transaction before sending, given back if sending fails). The
  private link cannot be in the email (only its hash is kept). Needs `CRON_SECRET`, `RESEND_API_KEY`, `REPORTS_FROM_EMAIL`; without them it is off.
  **Never run against Resend itself.**
- **Quiet hours** (`lib/quiet-hours.ts`, Settings): a window, often across midnight, in which the in-app nudge and the scheduled reminder
  do not fire; a reminder inside it waits for it to end. **Device only** (localStorage), like the privacy lock: it is a working pattern, so it is
  never sent anywhere or kept in the account.
- **The daily reminder, honestly** (`lib/notifications.ts`, fixed 18 Dec 2026): a web page cannot wake a closed browser. The reminder used to
  wait in a `setTimeout` inside the service worker, but a browser stops an idle worker after about half a minute, so it never came. Now the
  **page** looks at the wall clock every 30 seconds while the app is open (so a sleeping laptop or a throttled tab cannot make it late; one
  more than 2 hours late is dropped) and shows the notification itself, in the app's language. For a closed browser, Settings offers a
  **daily alarm for the person's own calendar app** (`buildDailyReminderIcs`, a repeating event with an alarm, made on the device; the title is
  the neutral "Your daily check-in"). `public/sw.js` no longer schedules anything; it only opens the app when a notification is tapped. True
  guaranteed delivery would need Web Push with a server holding a subscription per person, which is a different privacy promise.
- **Shared-phone page** (`/field`, `lib/field-mode.ts`): free and open to everyone, for field workers who help several people on one phone.
  "Next person: clear this phone" signs out and removes every `recoverly:` key from the device (never anyone's account), picks the next person's
  language and reads the sudden-stop warning and the crisis numbers aloud in it. **Every device-only key the app adds must start with
  `recoverly:`**, or that page will leave it behind for the next person.

**Environment** (set by the owner in Vercel; never paste secrets in chat or commit them): `STRIPE_SECRET_KEY`,
`STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_CLINIC`, `STRIPE_PRICE_WORKPLACE`, `STRIPE_PRICE_NETWORK`, optional
`STRIPE_PRICE_WORKSHOP`, `SESSION_SECRET`, `OWNER_UIDS`, optional `SITE_URL` (for a preview), and later `CRON_SECRET` and
`RESEND_API_KEY` for emailed reports.

**Stripe in India, and "payments to a phone number".** As of this writing Stripe India accepts new business accounts
by invitation only, an individual cannot open one, and payouts go only to an Indian bank account in INR that the
account holder sets in Stripe's dashboard: **there is no payout to a phone number, and no code can choose one**. The
owner asked for payments to go to a phone number; that number was deliberately **not** written into the repository, the
site or Stripe calls. Because the founder is a child, a parent or guardian or a legal entity must hold the Stripe account
(or Razorpay or Cashfree, which are open to Indian businesses) and receive the money in their bank account. Until
an account exists, the practical route is manual activation: the organisation pays an invoice by bank transfer or UPI,
and the owner switches its plan on in `/owner`.

## Summary links, the headcount, progress figures and the team workspace: the exceptions to firm rule 4

On 13 Nov 2026 the owner said: where a feature is really worth it and only the privacy statement stands
in the way, amend the statement and build it. Two features cleared that bar (the summary link and the
headcount). The same day, after a review that had declined three more (a clinic dashboard, outcome figures
for funders, live counters), the owner said to add them **but only with consent**; they became the progress
figures and the team workspace. **These four are the only ways a person's data can leave their account**,
and each is the person's own act, visible and reversible. The policy states them (`privacy.s12Body`
headcount, `s13Body` summary link, `s14Body` progress figures, `s15Body` team workspace, with `s1`, `s5`, the
FAQ answer, the login line and `programme.intro` pointing at them) and **`lib/privacy-policy.test.ts` ties the
numbers in the English and translated policy to the constants in code.** Change a number in code and in the
policy together, or it fails.

**Summary link** (the `ShareSummary` card on `/report`; `lib/share*.ts`; `app/api/share`; viewer at `/share/{id}#{key}`):
- **Encrypted in the browser** (AES-256-GCM through Web Crypto, a new key and nonce every time:
  `lib/share-crypto.ts`). The server stores only the nonce, the ciphertext, the maker's uid and two times, in the
  server-only Firestore collection `shares` (`lib/share-firestore.ts`, Admin SDK; default-deny rules, so no rules
  change). The **key is the part after `#`**, which browsers never send to a server, so Recoverly, link previews,
  mail scanners and proxies cannot read it. **Never put the key in a path, query, request body, log, cookie or
  storage.** Nothing about a link is kept on the device: it is shown once and cannot be shown again.
- **Only what the person ticks** goes in (`buildSnapshot`); the account is not an input, so email and display name
  cannot leak. The two starting points never include their own words, notes or plans. The viewer re-cleans everything
  it opens (`sanitiseSnapshot`) and renders plain text, so a link made by someone else can add nothing to the page.
- 1, 7 or 30 days; at most 5 at once; ciphertext capped at 24,000 characters; stop one or all from the card. Expired
  copies are removed when asked for, when their maker lists links, and 20 at a time whenever any link is made, and **all
  of a person's links go with their account** (`/api/account` calls `stopAllShares`). A link that never existed, ended
  or was stopped answers the same 404, so an address reveals nothing about itself.
- Optional belt-and-braces: a Firestore TTL policy on `shares.expiresAt` (a real Timestamp). Not required.
- If the snapshot's shape changes, bump `v` and keep the viewer reading old versions: links already sent must open.
- **Verified end to end on the Firestore emulator with the repo's real rules** (Java 21 is at `/opt/homebrew/opt/openjdk@21`;
  setup in `docs/testing-sign-in.md`): create through the real route and the real Report page, the stored document
  has exactly `uid, iv, ct, createdAt, expiresAt` and no plaintext, a recipient opens it with no sign-in, stop and
  "stop all" delete the documents, a stopped link says so, deleting an account removes its links and leaves other
  people's, and as a signed-in user the browser is refused (403) on `shares`, `programmeCounts`, `partnerEnquiries`
  and other people's documents. On production only the read path was exercised (a missing address answers 404 from a
  real Firestore read, and every write route answers 401 without a sign-in). A live create is a good final check
  (`docs/deploy-checklist.md` section 6) but no longer the first time this code has met a real database.

**Anonymous monthly headcount** (`lib/programme-count*.ts`, `app/api/programme/count`, `headcount-choice.tsx`,
`/partners/report/{key}`):
- Offered only for a programme whose register entry has `report: { keyHash }` (and the sample, which stores nothing).
  The person sees an **unticked** box with its meaning written out, when joining and in Settings. If ticked, once a
  month when the dashboard opens, the device sends the programme code, signed in only so a script cannot fake
  counts; the server adds one to `programmeCounts/{code}.active.{yyyy-mm}` (month in IST, chosen by the server).
  **No uid, no timestamp and no list is ever stored or logged with it.** The store has two methods,
  `increment(code, month)` and `read(code)`, and `programme-count-service.test.ts` fails if that changes.
- The organisation reads a private page (`/partners/report/{key}`; the register keeps only the key's SHA-256;
  `node scripts/make-report-key.mjs` makes the pair). It shows six months: a figure only when at least `MIN_GROUP`
  (20) people are counted, rounded to the nearest `ROUND_TO` (5), otherwise "fewer than 20". Monthly, never live.
  `/partners/report/example` is the same page with invented figures and a notice that says so.
- Double counting (one person who joined on two devices) and undercounting (people who do not tick) are accepted and
  said so on the report. Simulated: the figure is too high by about the share of people on two devices (1% of people
  on two devices is about 1% too high). Removing it would need a per-person record, which the promise forbids, so it
  stays. Also accepted: an organisation that made many accounts could pad a small total past 20; the threshold
  protects people from casual identification, not from a determined insider. A person who unticks, leaves, or whose organisation stops offering it sends nothing further; counts
  already added cannot be taken back and identify nobody.

**Anonymous progress figures** (`lib/progress-figures.ts`, `lib/programme-outcomes.ts`, the second box in
`headcount-choice.tsx`, the table on `/partners/report/{key}`):
- Offered only where the register entry has `figures: true` and `report`, and only to someone who is counted and
  ticks a second box (off by default; unticking the count unticks it). Once a month, in the same signed-in tick as
  the count, the device works out two numbers from the person's own records for the previous calendar month
  (`buildProgressFigures`: the percentage of days with no drink, and whether they drank less than the month before,
  left out when there is nothing to compare), and only if the records cover at least 7 days of that month. The server
  takes them only if they are exactly last month's and well-formed (`cleanFigures`) and adds them into running sums
  `programmeOutcomes/{code}.months.{yyyy-mm}` = `{ n, freePctSum, lessOf, lessN }` (`CountStore.addFigures`).
  **No uid, no timestamp and no per-person row is stored.** The person's records are never sent.
- Shown only when at least `MIN_GROUP` (20) people have shared, rounded to the nearest 5, capped at 100, each figure
  hidden separately (`displayOutcomes`). Self-reported, and the report says so. These are the "outcome statistics
  for funders". The nearest safe thing to a live counter is the current month's headcount row, which moves as people
  tick but is thresholded and rounded, plus the workspace's live count of who is sharing.

**Team workspace** (`lib/workspace*.ts`, `app/api/workspace/*`, `components/workspace-share.tsx` on `/report`,
`components/workspace-team.tsx` at `/partners/workspace/{key}`, `/partners/workspace/example`):
- **Who may have one: a clinic or community service only** (`WORKSPACE_KINDS`). For a workplace or a college
  `workspaceKeyFor` and `workspaceTeamFor` return nothing, the team page 404s (`proxy.ts`) and nobody is offered it,
  whatever the register says; `programme-register.test.ts` and `proxy.test.ts` pin that. Insurers and TPAs are not a
  kind at all. A register entry needs `report` and `workspace: {}`; people are offered it only once the team's
  public key is in the entry (`workspace: { publicKey }`).
- **Keys.** The team makes an RSA-OAEP-2048 pair **in its own browser** on its workspace page and locks the private
  half with a passphrase it chooses (PBKDF2-SHA-256, 600,000 rounds). Only the locked key is kept (browser storage
  and a key file the team saves). The **public** key is emailed to the owner, who pastes it into the register: that is
  the trust anchor, so someone who got hold of the team's report link can list scrambled copies but cannot swap in a
  key of their own. The test refuses a key with any private part. **Recoverly never has the private key or the
  passphrase and cannot recover either**; the page says so. A lost key means registering a new one and people share again.
- **What the person sends**: the same kind of snapshot as a summary link (`buildSnapshot`), only what they tick and a
  name they type, hybrid-encrypted on their device (a fresh AES-256-GCM key wrapped with the team's RSA public key).
  They tick "I understand" and press Start sharing; the card shows the team's key fingerprint (`keyIdOf`, the same text
  the server makes in `workspaceKeyId`, pinned by a test). One stored copy per person per team in the server-only
  collection `workspaceCopies` (`uid, code, keyId, iv, ct, wk, createdAt, updatedAt, expiresAt`), replaced in place by
  "Send an update". **Nothing is sent in the background**; a copy ends 30 days after the last send; "Stop sharing"
  deletes it; **leaving the programme stops it first and refuses to leave if it could not**; **deleting the account
  deletes it** (`/api/account`); a changed team key leaves old copies unreadable and the person is told. What they last
  chose (name, sections) is kept on their device only, so an update does not blank their name, and is forgotten on
  stop, leave and account deletion (`lib/workspace-prefs.ts`).
- **What the team gets** (`GET /api/workspace/inbox`, the report key in an `Authorization` header, never the address):
  scrambled copies with opaque ids and times, **no uid, account or email**. It opens them with its unlocked key in the
  page, re-cleaned (`sanitiseSnapshot`) and shown as plain text. The board shows live counts of who is sharing, who
  updated in the last 7 days and whose copy ends within 7. The sample programme is a practice workspace: the same flow
  with a key made on the spot, and the server stores nothing.
- **Verified end to end on the emulators with the repo's real rules**: the key made in a real browser, registered, a
  person ticking and sharing, the stored document has exactly nine fields and no plaintext, the team's wrong passphrase
  is refused, the right one opens it and shows exactly the ticked sections, an update replaces the same document,
  Stop and Leave delete it (Leave refuses when the delete fails), a practice send stores nothing, no sign-in gets 401, a
  wrong team link gets 404, and every browser read, list, write and delete of `workspaceCopies` is 403.
- **The remaining risk is the organisation, not the code.** A clinic's staff can read what people chose to send them,
  print it or pass it on, and nothing can take that back; the screen and the policy say so. If a clinic's patients
  could be pressured to share (a court-ordered programme, a clinic that makes it a condition of treatment), the consent
  is not free: say so when setting an organisation up, and decline it.

**Round 6 additions (17-18 Nov 2026), all inside the rules above:**
- Device-only helpers, no data flow: report CSV (`lib/report-csv.ts`, built from the rounded, thresholded rows only), calendar file for
  an appointment (`lib/ics.ts`), plan starters, gentle milestones (`lib/milestones.ts`, never a countdown), a savings estimate
  (`lib/savings.ts`, only when less was logged than last month), risk dates (`lib/risk-dates.ts`, shows the person's own plan 3 days
  before) and a supporter message the person copies and sends themselves. Account deletion clears the prices and dates. The craving
  screen already had a breathing timer.
- A programme may carry up to three ready-made `plans` (aftercare) a person may copy into their own plans: unticked, device-only, the
  organisation is not told (`lib/programme-plans.ts`). It may also carry up to three `questions`; typed answers travel only inside the
  encrypted workspace summary (`ShareSnapshot.checkin`). A "please contact me" request travels the same way (`ShareSnapshot.contact`) and
  the board pins those people first (`lib/workspace-board.ts`).
- `group` plus `GROUPS` in the register give a private roll-up page (`/partners/group/{key}`) that sums only districts reaching 20 alone.
- Content pages: `/trust`, `/press`, `/accessibility`, `/partners/faq`, `/partners/pilot`, `/partners/compliance`, `/partners/regional`, and
  the toolkit's campaigns, disclosure protocol, help-a-friend, orientation and clinic handout (all in the footer's "All pages" block).
- Not built: shift-aware quiet hours (reminders are server-side profile data), a self-serve organisation portal, an owner dashboard,
  scheduled report emails, an anonymous pulse survey, offline/voice mode, co-branding logos, a referral directory, a pricing page.
- Verified by unit tests; the round-6 screens were not clicked through on the emulator (the workspace itself was, in round 5).

**Never, whatever the consent:** a list of who was counted or who joined; a count or average shown below 20; any
individual-level data to an **employer, college, insurer, TPA or government body** (consent given to your own
employer, institution or insurer is not freely given; the workspace is refused for those kinds in code and a test pins
it); a view a team has that the person did not send; anything sent to a team in the background; a team being able to
tell who is behind a name beyond what the person typed; the team's private key or passphrase, or the key of a summary
link, stored anywhere on a server. Each would need the owner's explicit decision and a rewritten policy first.

## People who support someone (`/circle`) and the kinds of account

Added 13 Dec 2026 at the owner's request ("add logging in and making accounts as a guardian or family member or supporter or
doctor or organisation owner; currently we only have features for alcohol users"). It is **exception (e) to firm rule 4**, and
`privacy.s18*` states it in nine languages (`privacy-policy.test.ts` ties its numbers to `CIRCLE_LIMITS`).

- **Kinds of account.** The sign-in page asks who the account is for: the person cutting down or stopping (the default, always
  first), family or a guardian or a friend, a doctor or counsellor, or an organisation. The choice only decides where the app opens
  and which menu shows (`lib/account-type.ts`, `recoverly:account-type` in localStorage, nothing kept for the default). It is never
  a permission. Organisations go to the existing portal; supporters go to `/circle`, where they choose a role
  (`family`, `supporter`, `doctor`) and a name, kept server-side in `circleProfiles/{uid}`. **The sign-in screen starts on "me"** (a
  link can say `?as=family`), never on a choice left in the browser by someone else: on a shared phone a person with their own goal and
  drinks was sent to the supporter setup page with no way back (found 18 Dec 2026). Signing in as "me" clears the saved choice, and a
  supporter or organisation who does so still opens on their own page, because with no choice kept the account decides.
- **Moments, new marks, slip help and a doctor's notes** (13 Dec 2026, "add more features"). A supporter's page celebrates
  an alcohol-free run of 7, 14, 30, 60, 90, 180 or 365 days (`milestoneFor`, the same day count the summary shows, only when
  progress was shared and something was logged) and points to the kind messages; marks who sent something new since the
  supporter last looked (`newSinceLastVisit`, only each copy's update time is kept on the device, nobody is marked on a first
  visit); family and friend pages link the slip guide; a doctor or counsellor can keep notes for the next appointment, on
  their own device only and printed with the summary. All three device keys (`recoverly:circle-steps|seen|notes:<uid>`) are
  cleared with the account (`clearCircleSteps`) and by the shared-phone page. Nothing new reaches the person or our servers.
- **Ask for support and when to check in** (13 Dec 2026, "add more features that are actually good"). The person's
  dashboard and craving screen offer "Ask for support" to anyone who shares with at least one supporter (`AskForSupport`,
  `askForSupport`/`clearAsk` in `circle-service.ts`, `{ action: "ask" | "ask-clear" }` on `/api/circle/share`). Supporters
  see it at the top of their page (the doctor's board, on each row) for 24 hours. A supporter's page also suggests a good time
  to check in, an hour or so before the harder day and time of day the person shared (`checkInPlan`), with a calendar file.
- **Each kind of account has its own pages** (13 Dec 2026, the owner: "separate pages and separate dashboards and separate
  everything for each user"). `lib/account-kind.ts` works out the kind: the browser's choice wins; with none, an account with an
  organisation or a supporter page, and **nothing logged of its own** (`hasOwnTrackingData`: one drink, a goal or a reason), opens
  as that kind. Logged data always keeps the tracking pages, because hiding someone's own tracking is the worse mistake: a supporter's or
  an organisation's menu also shows **"My dashboard"** whenever the account has logged anything of its own
  (`AccountKind.tracksOwnDrinking`; pressing it makes "member" the choice and opens `/dashboard`), so a leftover choice can never shut
  someone out of their own tracking. The
  facts are read once per visit in memory only (`AccountKindProvider`), never written to the browser. Each kind gets its own menu
  (`top-nav.tsx`: a supporter gets the page for their role, Guides, Support, Settings; an organisation the portal, Toolkit,
  Guides, Support, Settings), home card, footer links and settings (`AccountSettings`: account, language, lock, sign-in,
  delete; no goals, reminders, plans or band). The tracking pages (`MEMBER_ONLY_PATHS`) use `<ProtectedRoute memberOnly>`,
  which shows a supporter or an organisation the way to their own page and a "Use this account to track my own drinking"
  button (`chooseOwnTracking`, the one time "member" is kept in the browser); `/dashboard` sends them straight there. Visiting
  a supporter page or the portal sets the choice back. It is still never a permission: every route checks the account.
- **A person who gave no name** is "this person" on a supporter's page (`circle.anon`, `lib/circle-name.ts`), a noun in every language, never a
  pronoun: "They's band sent an alert" and "Check in with They" were what the pronoun gave. `translate()` capitalises a `{name}` that opens a
  sentence. **A supporter's chart counts only tracked days**: days before the first thing the person logged are not "days with nothing logged".
  That needs `progress.since`, so when the person did not share their progress the chart still draws 30 days but makes no free-days claim.
  The summary's own figures use the same rule (`analytics.ts`, `trackingStart`: the first drink or craving).
- **Only the person starts sharing** (`lib/circle-service.ts`, `startSharing`). A supporter makes a code (8 characters from an
  alphabet with no look-alikes, `circleCodes`, 48 hours, one at a time); the code opens nothing. The person types it on `/report`
  (`CircleShare`), sees the supporter's name and **self-declared** role (the screen says we do not check it), ticks what to share
  (nothing of their own words pre-ticked), ticks "I understand" and presses Start sharing. Typing codes is limited to 10 an hour.
- **What is kept:** one copy per person and supporter in `circleLinks` (`personUid, supporterUid, label, sections, snapshot,
  extras, autoUpdate, cheer, createdAt, updatedAt, expiresAt`), built with the same `buildSnapshot` and cleaned with the same `sanitiseSnapshot` as a
  summary link, minus the workspace-only `contact` and `checkin`. **It is not end-to-end encrypted**, unlike a summary link or the
  workspace: it sits on the server like the rest of the account so a supporter can read it on any device. The policy says so.
- **Sharing everything** (`lib/circle-extras.ts`, added 13 Dec 2026 at the owner's request). Beyond the summary, the person
  can tick four extras: `records` (each drink in the last 30 days: time, ml, type, mood), `aiUse` (counts only), `aiChats` (the
  last 40 coach messages, both sides, 600 characters each) and `band` (Saiyam band events in the last 30 days, kind and time only).
  "Share everything" ticks all of them; each stays a separate tick the person can undo. They are built on the person's device
  (`lib/circle-gather.ts` reads their own chats and `/api/device`) and kept beside the snapshot as `extras`, rebuilt by
  `sanitiseCircleExtras` on the way in and out (fixed shapes only, so no location, sensor number or account can ride along).
  The coach page shows who can read the person's chats (`CircleChatsNotice`), so nobody confides in the coach without knowing.
  Supporter pages show band alerts from the last 3 days first (`CircleAlerts`, with 112 and Tele-MANAS and a line that it is not
  an emergency service), a 30-day chart, the record list, coach use, the chats (with a note not to use them to make the person
  feel watched) and band events. Family and friend pages also have a general first-aid card for alcohol poisoning (112 first).
- **Updating by itself** is a per-supporter choice the person makes (`autoUpdate`, off by default, also switchable on the
  card). `CircleAutoUpdate` on the dashboard sends the same sections from the person's own device when they open the app, if
  the copy is over 6 hours old; the report page's notes are never part of it. A supporter cannot turn it on.
- **Limits that must stay true:** readable 30 days after the last send, nothing sent from the server or while the app is
  closed (a copy goes on a press, or by the person's own device when they open the app if they turned on updating by itself), at most 5 supporters per person and 30 people per supporter, either side can end it (the copy is deleted), account
  deletion removes both sides, codes and the profile (`deleteAllCircleData` in `/api/account`).
- **Nothing a supporter types reaches the person.** They can send one of six fixed messages (`CHEERS`, translated by us), shown
  on the dashboard (`CircleCheerNotice`) until closed. Do not add free text: it would make the feature a channel for pressure.
- **Coercion is the remaining risk.** The card says not to share because an employer, college or insurer asks, and that someone
  being pressured does not have to (with Tele-MANAS). A self-declared "doctor" could be anyone; the person sees that.
- **A page for each kind of supporter.** `/circle` sets up the profile and sends each supporter to their own page:
  `/circle/family` (family and guardians: weekly steps ticked on the device only, words to try and to avoid, a check-in
  reminder as a calendar file, help for themselves), `/circle/friend` (ideas for time together without alcohol, the same
  steps and reminder) and `/circle/doctor` (a board of who shares, sent in the last 7 days and ending within 7 days, one
  summary open at a time so printing prints only that one, an appointment as a calendar file, and a note never to make
  sharing a condition of care). `monthChange` gives one gentle line per person (never a score, never red). None of these
  pages can ask for, pull or see anything the person did not send, and none adds a health fact of its own beyond the
  app's standing sudden-stop message.
- **Tools of their own** (13 Dec 2026, the owner: "very few features for non-alcohol-users, make it properly dedicated
  for those people too"). Family, guardians and friends get **My space** (`/circle/me`, `components/care-space.tsx`): a
  one-tap "how am I doing" check-in for the supporter themselves (14 days kept; three low days in a week bring up
  Tele-MANAS), their own limits, a planner for a hard conversation (tips per situation and a "When… I feel… I would
  like…" sentence) and a printable emergency plan. Doctors and counsellors get **Clinic tools** (`/circle/clinic`,
  `components/clinic-tools.tsx`): AUDIT-C scored in the room (the first three AUDIT items and their points from
  `lib/audit.ts`; 4+ men, 3+ women, always "a screen, not a diagnosis"), a FRAMES brief-advice card and a printable
  patient handout that says sharing is never a condition of care. Everything in My space is kept on the supporter's
  device only (`careKeys` in `lib/care.ts`, cleared by `clearCircleSteps` and the shared-phone wipe); Clinic tools keep
  nothing at all. Both have their own menu item next to the role page (`ROLE_TOOLS` in `top-nav.tsx`). Organisations get
  **Your next steps** on the portal (`components/portal/next-steps.tsx`, `lib/org/next-steps.ts`): plan, programme,
  approved words and the monthly report are worked out from the portal; posters, a session and reading the report are
  ticked on the device. Words in `lib/i18n/care/*` (the organisation portal stays English, like the rest of it).
- Every page carries the sudden-stop warning (firm rule 3), the crisis lines and the family guide.
- Server-only collections (Admin SDK, default-deny rules): no `firestore.rules` change. Verified by unit tests with an in-memory
  store and, on 13 Dec 2026, end to end through the real routes on the Auth and Firestore emulators with the repo's real
  rules (22 checks: codes, lookup, start, update, cheers, stop from both sides, account deletion, 401 without sign-in, and
  403 for a browser reading `circleLinks`). Not yet exercised against production Firestore.
- The eight translations of the new strings were written for this app and have not had a native-speaker review.

## The logo and icons

The mark is a white "R" with a small amber dot on a diagonal green-to-blue gradient. The master
is `public/icon.svg`; everything else is made from it by **`python3 scripts/build-icons.py`**
(needs `rsvg-convert`; it rewrites `favicon.ico`, `icon-192.png`, `icon-512.png`,
`apple-icon.png` and `icon-maskable-512.png`, and its header says what differs between them).
Elsewhere in the code the mark is drawn inline: `components/logo.tsx` for the header, and
inside `app/opengraph-image.tsx` for the share card, whose renderer cannot load a file.
Those two are copies of the master's paths; change all three together.

- After changing the mark, **bump `VERSION` in `public/sw.js`**: installed copies cache the
  old icons until it changes. Then look at the 16 px favicon, where a mark stops being
  readable first.
- Where the icons are declared: `icons` in `app/layout.tsx`, `app/manifest.ts`, and `logo`
  in `components/structured-data.tsx`.

## Sign-in: the behaviour that looks like a bug

Firebase treats an email/password account whose address was never confirmed as
*untrusted*, and Google sign-in as *trusted*. With "one account per email" (the
default), the first time such a person uses **Sign in with Google** on the same
address, Google's sign-in **replaces** the password: same uid, same data, but email
sign-in now fails with `auth/invalid-credential` and sign-up fails with
`auth/email-already-in-use`. Email-enumeration protection is on, so Firebase gives
that same code for a wrong password and for an unknown address — the app cannot tell
which, and must not pretend to.

What the app does about it (do not remove any of these):
- `src/lib/auth-errors.ts` maps each Firebase code to a translated message that names
  the ways out (Google button, "Forgot password?", create an account).
- **Forgot password?** on `/login` (`sendPasswordResetEmail`). Completing a reset puts a
  password back *and* confirms the address, after which Google links instead of
  replacing. The confirmation text is deliberately conditional ("if there is an
  account…") — never confirm that an address is registered.
- **Confirm your email** in Settings (`EmailVerification`). Opt-in, not automatic at
  sign-up: an email from a recovery app landing in a shared inbox is the user's choice.
- New passwords need 8+ characters; the sign-in form has **no** minimum, or existing
  shorter passwords would be locked out.

To check a real account, look at the Providers column in Firebase console →
Authentication → Users. Do **not** "test" by signing in with Google — that is the
action that removes the password. `docs/testing-sign-in.md` shows how to exercise all
of this against the Auth emulator.

## Fonts are self-hosted (no Google Fonts at build time)

`src/app/layout.tsx` loads Inter and seven Noto Sans Indic families with
`next/font/local`, from the woff2 files in `src/app/fonts/`. They used to come from
`next/font/google`, which fetches from Google at build time. That broke production
builds twice: first stale `fonts.gstatic.com` URLs in Vercel's build cache, then (Dec
2026) Google serving some families from `fonts.gstatic.com/l/font?kit=...&skey=...`
URLs, which both Turbopack's and webpack's Google font loaders fail to parse.

The files are the variable (400 to 700, Inter 100 to 900) Google Fonts files for each
script's own subset, under the SIL Open Font License. Each `localFont` call carries
that script's `unicode-range`, so browsers only download what a page shows; the Indic
ones are not preloaded. To update a font, download the new woff2 for that subset and
replace the file. Do not go back to `next/font/google`.

## Development

```bash
npm install            # uses legacy-peer-deps (already set in .npmrc)
npm run dev            # local dev
npm run build          # production build (must stay green)
npm start              # run the production build
npm run lint           # eslint.config.mjs (flat); the old .eslintrc.json crashed on a fresh clone
```

Lint uses `eslint.config.mjs` (`eslint-config-next/core-web-vitals`). Two newer React Compiler rules are off on purpose
(`react-hooks/set-state-in-effect`, `react-hooks/refs`): the app reads browser storage after the first render so the server's markup and the
browser's first render match. Dependencies were brought up with `npm audit fix` on 18 Dec 2026 (Next 16.5.3, zod 4.6.7); the nine advisories
left need major upgrades (firebase 13, eslint 10), so check them before forcing anything.

Requires `.env.local` (copy from `.env.example`):
`NEXT_PUBLIC_FIREBASE_*`, `GROQ_API_KEY`, and server admin creds
`FIREBASE_PROJECT_ID` / `FIREBASE_CLIENT_EMAIL` / `FIREBASE_PRIVATE_KEY`.
The app builds and renders without these, but auth and the AI coach are inert until set.

## FIRM PROJECT RULES (safety — non-negotiable)

1. **No medical advice.** The AI coach must never give medical advice or claim to
   diagnose, treat, or cure addiction. It points users to qualified professionals.
2. **Crisis = real help, not the bot.** On any mention of self-harm, suicide, or being
   in crisis, respond with care and surface a **real helpline** — never try to handle it
   alone. India defaults: **Tele-MANAS 14416** (or 1-800-891-4416) and emergency **112**.
   (Localise if the user is elsewhere.) **KIRAN (1800-599-0019) must not be printed**: it
   merged into Tele-MANAS in 2024 and the number is retired. `lib/safety.test.ts` fails if
   it returns to any source file. A retired number on a crisis screen is a safety bug: the
   person may not get through at the one moment it matters.
3. **Sudden-stop warning.** Warn that quitting alcohol suddenly can be medically
   dangerous for heavy drinkers (withdrawal seizures / delirium tremens) and advise
   seeing a doctor before stopping. Never cheer someone into cold-turkey quitting.
4. **Privacy first.** One user's personal data must never be visible to anyone else, **except what that
   person chooses to share, in exactly five ways, each of which they can see and undo** (owner's decisions,
   13 Nov 2026, and (e) on 13 Dec 2026): (a) a **summary link** they make for their own clinician, counsellor or someone they
   trust: encrypted on their own device so Recoverly cannot read it, only what they tick, never their email
   or account, 1, 7 or 30 days, stoppable at any time, deleted with their account; (b) an **anonymous
   monthly headcount** for their programme, only if the organisation offers it and the person ticks a box
   that is off by default: a number, never a list, shown to the organisation only when at least 20 people
   are counted, rounded to the nearest 5; (c) two **anonymous progress figures** (the share of last
   month's days with no drink, and whether they drank less than the month before), added into group
   averages the same way, only if the person is counted and ticks a second box that is off by default,
   shown only for groups of 20 or more, rounded to the nearest 5; and (d) a **team workspace at a clinic or
   community service only**, where the person shares their own summary by name with that team, encrypted on
   their device so only the team's own private key opens it, only what they tick (plus, if they choose, a
   request to be contacted, which is not an emergency channel, and answers to up to three short questions
   the clinic set), never their email or account, only after they tick "I understand" and press Start
   sharing, readable for 30 days after they last sent it (nothing is sent in the background), stoppable at
   any time, and deleted when they leave the programme or delete their account; and (e) **people who support them**
   (a family member, guardian, friend, doctor or counsellor with a supporter account): only after the person types that
   supporter's code, ticks what to share and "I understand" and presses Start sharing, only what they tick, never their
   email or account, readable 30 days after they last sent it, at most 5 supporters, stoppable by either side, deleted
   with either account (see "People who support someone"). Since 13 Dec 2026 (owner's decision: "the supporter gets to know
   everything") the person may also tick, one by one or with "Share everything", the drinks they logged in the last 30 days,
   how they use the AI coach, their last 40 coach messages and replies word for word, and their Saiyam band's events (never a
   location), and may turn on "update by itself", which sends a fresh copy **from their own device when they open the app**, at most
   every 6 hours; nothing is ever sent from the server or while the app is closed. None of this can be on by default or
   switched on by the supporter. The person may also **ask for support** (`ASKS`: call me, company, check in), one tap that
   marks each copy with one of our fixed messages for 24 hours (`ASK_HOURS`), never their own words, at most 6 an hour,
   takeable back at any time. It is not a phone alert and the card says so, with 112 and Tele-MANAS. The optional **dry-month
   challenge** (`privacy.s16*`) is a variant of (b): a second anonymous count under the same rules (ticked,
   20 or more, rounded to 5, no list), kept beside the headcount as `{CODE}:DRY`. The **monthly question**
   (`privacy.s17*`, built 19 Nov 2026 at the owner's request) is a variant of (b) and (c) too: one fixed question written by us (an
   organisation cannot change it or add its own), answered 1 to 5, only if the person is counted and ticks a further box that is off by default,
   skippable any month; the device sends the number and the code only, the server adds one to a per-month, per-answer count (`programmePulse`, no
   uid, no timestamp, no list), and the organisation sees a month only at 20 or more answers (answers rounded to 5, share who agree rounded to 5%,
   average to a tenth). **No employer, college, insurer, TPA or government body ever
   receives individual-level data, with or without consent**: consent given to your own employer,
   institution or insurer is not freely given, so the workspace cannot be switched on for a workplace or a
   college (`workspaceAllowedFor`, pinned by tests) whatever the register says, and for an organisation
   that signed up itself in the portal only after the owner has confirmed its kind (`kindVerified`),
   because a kind typed into a form is not proof. Nothing else may make a
   person's data visible to anyone, and any change to these needs the owner's decision and the
   privacy policy (`privacy.s12*` to `s15*`) changed first. See "Summary links, the headcount, progress
   figures and the team workspace" above.
   Enforce via Firebase Auth + Firestore `isOwner` rules; keep the OpenAI key server-side;
   apply the same per-user isolation to any ported breathalyser / Realtime-DB data.

## The Saiyam band (`lib/band.ts`, Settings → Saiyam band)

The wrist band that is Recoverly's hardware part (the Codeavour 8.0 Track 1 entry). Its main ESP32
runs PictoBlox and has no internet; it pulses one wire 1 to 6 times, and a second ESP32 (the link
board, `firmware/saiyam_link`) turns the count into an event and sends it to `/api/device/event`
with the band's device token. Rules that must stay true:

- **Only a fixed event kind is stored** (`sos`, `help`, `breath_clear`, `breath_high`, `tamper`, `safe`),
  under `users/{uid}/bandEvents`. The schema is `.strict()`, so a band cannot send a location, a
  sensor number or free text. The breath check is an MQ-3 estimate and is shown as "clear" or
  "high (an estimate)", never as a BAC.
- **Location never reaches Recoverly.** The link board can message a trusted person on Telegram,
  with a map link only if `SHARE_LOCATION` is set on the board; that goes straight to Telegram.
  `privacy.s19*` says so; change both together.
- **SOS is not an emergency service.** The card says to call 112, and so does the Telegram text.
- Pulse codes live in `BAND_PULSE_CODES` and in the firmware's `eventForPulses`; `band.test.ts`
  fails if they differ. A band is linked with `/api/device/register` (`kind: "saiyam_band"`, at most
  `BAND_MAX_PER_ACCOUNT`), listed and unlinked with `/api/device`. Unlinking deletes the registry
  entry so the token stops at once; past events stay until the account is deleted, and account
  deletion now also removes every `devices` entry the account owns.
- The band's strings are in `src/lib/i18n/band/<locale>.ts`. The translations were written for this
  app and have not had a native speaker's review.

## Behavioural design (from the original product brief)

No shaming language; encourage improvement; identity-based reinforcement; add friction
before logging a drink (the 5-second reconsideration delay); show progress even when small.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Search visibility (SEO)

Read `docs/seo.md`. In short: the site was almost invisible to search engines (nothing indexed in Bing on 22 Nov 2026), and
the code-side fixes are in. Keep these true:

- `recoverly-app.vercel.app` redirects to `recoverly.co.in` (`next.config.mjs`); `/api` is deliberately excluded.
- The Google verification file and the IndexNow key file live in `public/`, not in `src/app` (a file in `src/app` is never served).
- The home page's plain text and the structured data's `featureList` come from `lib/seo/home-content.ts`; the competition result
  comes from `lib/recognition.ts` and appears on `/press` and in the Organization markup. Change them there, not in two places.
- No ratings, reviews or `reviewedBy` in markup: the guides have had no clinical review. `lib/seo/seo.test.ts` enforces this.
- A page listed in the sitemap must not be blocked in `robots.ts`; `noindex` organisation pages stay out of the sitemap.
- The owner's off-site steps (Search Console, Bing Webmaster Tools, links to the real address) are in `docs/seo.md`.
