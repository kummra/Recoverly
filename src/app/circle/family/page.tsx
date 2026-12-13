"use client";

import { CircleRolePage } from "@/components/circle-content";
import { ProtectedRoute } from "@/components/protected-route";

/** The supporter page for a family (`components/circle-content.tsx`). */
export default function CircleFamilyPage() {
  return (
    <ProtectedRoute>
      <CircleRolePage page="family" />
    </ProtectedRoute>
  );
}
