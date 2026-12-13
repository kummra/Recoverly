"use client";

import { CircleRolePage } from "@/components/circle-content";
import { ProtectedRoute } from "@/components/protected-route";

/** The supporter page for a doctor (`components/circle-content.tsx`). */
export default function CircleDoctorPage() {
  return (
    <ProtectedRoute>
      <CircleRolePage page="doctor" />
    </ProtectedRoute>
  );
}
