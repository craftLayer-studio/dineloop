"use client";

import { useCallback, useState } from "react";
import { useToast } from "@astryxdesign/core/Toast";

/** Run an action with a busy flag; success and errors show as toasts. Returns whether it worked. */
export function useRun(after?: () => void) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const run = useCallback(
    async (fn: () => Promise<unknown>, ok?: string): Promise<boolean> => {
      setBusy(true);
      try {
        await fn();
        if (ok) toast({ body: ok, uniqueID: "dl-run", autoHideDuration: 3500 });
        after?.();
        return true;
      } catch (err) {
        toast({ body: err instanceof Error ? err.message : "Something went wrong", type: "error", uniqueID: "dl-run" });
        return false;
      } finally {
        setBusy(false);
      }
    },
    [toast, after],
  );
  return { busy, run };
}
