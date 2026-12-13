"use client";

import { CircleHub } from "@/components/circle-content";
import { ProtectedRoute } from "@/components/protected-route";

/** Where a supporter starts: set up a supporter page, then go to the page for their kind of supporter (`lib/circle.ts`). */
export default function CirclePage() {
  return (
    <ProtectedRoute>
      <CircleHub />
    </ProtectedRoute>
  );
}
