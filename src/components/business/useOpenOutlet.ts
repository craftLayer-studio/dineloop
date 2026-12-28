"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useRun } from "../ui/useRun";
import { send } from "./send";

/** Switch to another outlet of this account and go to its first screen. `opening` is the outlet being opened. */
export function useOpenOutlet() {
  const router = useRouter();
  const { run } = useRun();
  const [opening, setOpening] = useState<string>();
  const open = async (outletId: string, to?: string) => {
    setOpening(outletId);
    const ok = await run(async () => {
      const { home } = await send<{ home: string }>("POST", "/api/app/workspace", { outletId });
      router.push(to ?? home);
      router.refresh();
    });
    if (!ok) setOpening(undefined);
  };
  return { opening, open };
}
