/**
 * Photo-style pictures, made with Canva's AI image tool for Recoverly. None of
 * them shows a real person, a user or a result: they are ordinary moments that
 * sit beside text that already says what they show, so each is decorative
 * (empty alt text) and screen readers skip it.
 *
 * Served through next/image, which sends each browser a resized WebP or AVIF
 * copy instead of the 1600 px JPEG in /public/photos.
 */
import Image from "next/image";

import type { AppSlug } from "@/content/apps";
import { cn } from "@/lib/utils";

export type PhotoName = "calendar-tick" | "sunrise-walk" | "drink-chart" | "counsellor-talk";

/** Every photo is 1600 × 904. */
const WIDTH = 1600;
const HEIGHT = 904;

export function Photo({
  name,
  className,
  sizes = "(min-width: 768px) 42rem, 100vw",
  priority = false
}: {
  name: PhotoName;
  className?: string;
  sizes?: string;
  priority?: boolean;
}) {
  return (
    <Image
      src={`/photos/${name}.jpg`}
      alt=""
      width={WIDTH}
      height={HEIGHT}
      sizes={sizes}
      priority={priority}
      className={cn("aspect-[16/9] h-auto w-full object-cover", className)}
    />
  );
}

/** The photo for each "what Recoverly is for" page that has one; the others keep their drawn scene. */
export const APP_PHOTOS: Partial<Record<AppSlug, PhotoName>> = {
  "sobriety-app": "calendar-tick",
  "quit-drinking-app": "sunrise-walk",
  "drink-tracker-app": "drink-chart",
  "de-addiction-app": "counsellor-talk"
};
