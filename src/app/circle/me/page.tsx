"use client";

import { CareSpace } from "@/components/care-space";
import { ProtectedRoute } from "@/components/protected-route";

/** "My space": a family member's, guardian's or friend's own page (`components/care-space.tsx`). */
export default function CircleMePage() {
  return (
    <ProtectedRoute>
      <CareSpace />
    </ProtectedRoute>
  );
}
