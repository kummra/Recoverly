import { BarChart3, CalendarCheck, Languages, Sunrise, Users, Wind, type LucideIcon } from "lucide-react";

import type { AppSlug } from "@/content/apps";
import { ACCENTS, type Accent } from "@/lib/accents";

/** An icon and a colour for each "what Recoverly is for" page, used wherever the pages are listed. */
export const APP_LOOK: Record<AppSlug, { Icon: LucideIcon; accent: Accent }> = {
  "sobriety-app": { Icon: CalendarCheck, accent: ACCENTS.emerald },
  "quit-drinking-app": { Icon: Sunrise, accent: ACCENTS.amber },
  "drink-tracker-app": { Icon: BarChart3, accent: ACCENTS.sky },
  "de-addiction-app": { Icon: Languages, accent: ACCENTS.indigo },
  "family-support-app": { Icon: Users, accent: ACCENTS.rose },
  "craving-help-app": { Icon: Wind, accent: ACCENTS.violet }
};
