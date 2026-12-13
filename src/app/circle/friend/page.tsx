"use client";

import { CircleRolePage } from "@/components/circle-content";
import { ProtectedRoute } from "@/components/protected-route";

/** The supporter page for a friend (`components/circle-content.tsx`). */
export default function CircleFriendPage() {
  return (
    <ProtectedRoute>
      <CircleRolePage page="friend" />
    </ProtectedRoute>
  );
}
