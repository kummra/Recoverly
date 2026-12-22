/**
 * What the home page says about Recoverly in plain words, for the people who
 * land on it and for the search engines that read it.
 *
 * One list feeds both the visible section (`components/home-about.tsx`) and the
 * structured data (`components/structured-data.tsx`). Markup that names a
 * feature the page does not show is a reason for Google to distrust it, so the
 * two are never written separately. English only, like the organisation pages:
 * the home page has one address, and that address is English.
 */

/** Every item is a thing the app really does today. */
export const HOME_FEATURES = [
  "Private drink and goal tracking",
  "A self-check based on the WHO AUDIT",
  "A craving screen with a breathing exercise and one-tap helplines",
  "Guides with their sources listed",
  "A supportive AI companion that never gives medical advice",
  "Read-aloud and voice input in nine languages"
] as const;

/**
 * The guides, by address and title. A test checks each title against the
 * real guide, so this cannot drift. It is a short list here, not an import of
 * the guides themselves, so the home page does not carry their full text.
 */
export const HOME_GUIDES = [
  { slug: "stopping-alcohol-safely", title: "Is it safe to stop drinking alcohol suddenly?" },
  { slug: "understanding-audit-score", title: "What does my AUDIT score mean? Score ranges explained" },
  { slug: "standard-drink-india", title: "How many ml is 1 peg, and how much alcohol is in a beer?" },
  { slug: "coping-with-alcohol-cravings", title: "What to do when you feel a strong urge to drink alcohol" },
  { slug: "after-a-drinking-slip", title: "I drank after trying to stop. What should I do now?" },
  { slug: "helping-someone-who-drinks", title: "How to help a husband or family member who drinks too much" },
  { slug: "how-to-cut-down-on-drinking", title: "How to cut down on drinking: practical tips that help" },
  { slug: "alcohol-and-sleep", title: "Does alcohol help you sleep? What drinking does to sleep" },
  { slug: "tele-manas-14416", title: "Tele-MANAS 14416: India's free mental-health helpline" },
  { slug: "how-to-say-no-to-a-drink", title: "How to say no to a drink at parties, weddings and work" },
  { slug: "alcohol-anxiety-and-low-mood", title: "Does alcohol help with stress and anxiety? Drinking and mood" },
  { slug: "what-happens-when-you-stop-drinking", title: "What happens when you stop drinking: a simple timeline" },
  { slug: "alcohol-and-your-liver", title: "Alcohol and your liver: signs of damage and what helps" },
  { slug: "alcohol-and-blood-pressure", title: "Alcohol and blood pressure: what cutting down can do" },
  { slug: "alcohol-bottle-sizes-india", title: "Quarter, half, full: how many pegs are in a bottle in India?" },
  { slug: "alcohol-percentage-in-drinks", title: "How much alcohol is in beer, wine, whisky and desi daru?" }
] as const;

/** The "what Recoverly is for" pages, by address and heading. A test checks
 *  each heading against the real page (`content/apps`), so this cannot drift,
 *  and the home page does not carry the pages' text in all nine languages. */
export const HOME_APPS = [
  { slug: "sobriety-app", heading: "A free sobriety app that counts your alcohol-free days" },
  { slug: "quit-drinking-app", heading: "A free app to help you quit drinking" },
  { slug: "drink-tracker-app", heading: "A free drink tracker to help you cut down" },
  { slug: "de-addiction-app", heading: "Alcohol de-addiction support in your own language" },
  { slug: "family-support-app", heading: "Support for families and friends of someone who drinks" },
  { slug: "craving-help-app", heading: "Help to get through a craving, right when it hits" }
] as const;

/** Questions people actually type into a search box, answered plainly. */
export const HOME_FAQ = [
  {
    question: "Is Recoverly really free?",
    answer:
      "Yes. It is free for individuals, always, with no adverts and no selling of data. Organisations such as clinics, employers and colleges can pay for tools that help them offer it to their people."
  },
  {
    question: "Is my information private?",
    answer:
      "Your records belong to your account and nobody else can see them. An organisation that offers Recoverly cannot see who uses it or what anyone logs. If you want to share something, such as a summary for your doctor, you choose what goes in it and you can stop sharing at any time."
  },
  {
    question: "Is Recoverly medical advice?",
    answer:
      "No. It is a support tool, not medical care, and the AI companion is not a counsellor. If you are in crisis, call Tele-MANAS on 14416 or the emergency number 112."
  },
  {
    question: "Is it safe to stop drinking suddenly?",
    answer:
      "Not always. If you drink heavily or every day, stopping suddenly can be dangerous and can cause seizures, so talk to a doctor first."
  },
  {
    question: "Do I need an account, and which languages does it work in?",
    answer:
      "You can read the guides and the helplines page without an account. To track your drinking and set goals you create a free account. Recoverly works in English, Hindi, Marathi, Punjabi, Tamil, Telugu, Kannada, Malayalam and Gujarati."
  }
] as const;
