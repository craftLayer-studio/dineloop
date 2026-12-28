"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { postJson } from "@/lib/live";

export type Run = (fn: () => Promise<unknown>, ok?: string) => Promise<boolean>;

/** API base for this table, e.g. "/api/t/<token>". */
export const ApiBase = createContext("");
export const useApiBase = () => useContext(ApiBase);

const storageKey = (token: string) => `dineloop:session:${token}`;

function readStored(token: string): string | undefined {
  try {
    return window.sessionStorage.getItem(storageKey(token)) ?? undefined;
  } catch {
    return undefined;
  }
}

function writeStored(token: string, sessionId: string | undefined) {
  try {
    if (sessionId) window.sessionStorage.setItem(storageKey(token), sessionId);
    else window.sessionStorage.removeItem(storageKey(token));
  } catch {
    // Storage can be blocked; the visit still works until the tab is closed.
  }
}

/** Join the table's open visit, reusing the one this tab already joined. */
export function useVisit(token: string) {
  const api = `/api/t/${token}`;
  const [sessionId, setSessionId] = useState<string>();
  const [error, setError] = useState<string>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    const join = async () => {
      try {
        const stored = readStored(token);
        if (stored) {
          const res = await fetch(`${api}?session=${encodeURIComponent(stored)}`, { cache: "no-store" });
          if (res.ok) {
            if (alive) setSessionId(stored);
            return;
          }
          writeStored(token, undefined);
        }
        const { sessionId: fresh } = await postJson<{ sessionId: string }>(`${api}/join`);
        writeStored(token, fresh);
        if (alive) setSessionId(fresh);
      } catch (err) {
        if (alive) setError(err instanceof Error ? err.message : "Could not open this table");
      }
    };
    void join();
    return () => {
      alive = false;
    };
  }, [token, api, attempt]);

  const restart = () => {
    writeStored(token, undefined);
    setSessionId(undefined);
    setError(undefined);
    setAttempt((n) => n + 1);
  };

  return { api, sessionId, error, restart };
}
