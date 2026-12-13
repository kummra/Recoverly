"use client";

import { ClinicTools } from "@/components/clinic-tools";
import { ProtectedRoute } from "@/components/protected-route";

/** "Clinic tools": for a doctor or counsellor (`components/clinic-tools.tsx`). */
export default function CircleClinicPage() {
  return (
    <ProtectedRoute>
      <ClinicTools />
    </ProtectedRoute>
  );
}
