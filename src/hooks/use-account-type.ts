"use client";

import { useEffect, useState } from "react";

import { type AccountType, loadAccountType } from "@/lib/account-type";

/** This browser's account type (`lib/account-type.ts`), kept current when it changes in this tab or another. */
export function useAccountType(): AccountType {
  // The default first, so the server's markup and the first render in the browser are the same.
  const [type, setType] = useState<AccountType>("member");
  useEffect(() => {
    const read = () => setType(loadAccountType());
    read();
    window.addEventListener("recoverly:account-type", read);
    window.addEventListener("storage", read);
    return () => {
      window.removeEventListener("recoverly:account-type", read);
      window.removeEventListener("storage", read);
    };
  }, []);
  return type;
}
