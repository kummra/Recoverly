"use client";

import { useAccountKind } from "@/components/account-kind-provider";
import type { AccountType } from "@/lib/account-type";

/** The signed-in account's kind (`lib/account-kind.ts`), kept current when it changes. */
export function useAccountType(): AccountType {
  return useAccountKind().type;
}
