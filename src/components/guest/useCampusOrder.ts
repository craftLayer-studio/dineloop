"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { postJson, useLive } from "@/lib/live";
import type { CafeteriaOrderView, CafeteriaQuote } from "@/server/store";
import { useRun } from "../ui/useRun";

const MAX_PER_DISH = 20;
const QUOTE_DELAY_MS = 250;

const storageKey = (token: string) => `dineloop:cafeteria-order:${token}`;

function readStored(token: string): string | undefined {
  try {
    return window.sessionStorage.getItem(storageKey(token)) ?? undefined;
  } catch {
    return undefined;
  }
}

function writeStored(token: string, orderId: string | undefined) {
  try {
    if (orderId) window.sessionStorage.setItem(storageKey(token), orderId);
    else window.sessionStorage.removeItem(storageKey(token));
  } catch {
    // Storage can be blocked; the visit still works until the tab is closed.
  }
}

function subscribeStorage(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  return () => window.removeEventListener("storage", onStoreChange);
}

type CampusCart = { itemId: string; qty: number }[];

const quoteKey = (campusId: string, cart: CampusCart) => JSON.stringify({ campusId: campusId.trim(), cart });

/** The meal benefit for this cart and campus ID, asked again whenever either changes. */
function useQuote(token: string, campusId: string, cart: CampusCart) {
  const [quote, setQuote] = useState<{ key: string; value?: CafeteriaQuote; error?: string }>();
  const [attempt, setAttempt] = useState(0);
  const key = `${attempt}:${quoteKey(campusId, cart)}`;
  const isReady = cart.length > 0 && campusId.trim() !== "";

  useEffect(() => {
    if (!isReady) return;
    let alive = true;
    const timer = window.setTimeout(() => {
      postJson<CafeteriaQuote>(`/api/c/${token}/quote`, { employeeCode: campusId, cart })
        .then((value) => alive && setQuote({ key, value }))
        .catch((err: unknown) => alive && setQuote({ key, error: err instanceof Error ? err.message : "Could not work out the meal benefit" }));
    }, QUOTE_DELAY_MS);
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [cart, campusId, token, key, isReady]);

  const current = isReady && quote?.key === key ? quote : undefined;
  return { value: current?.value, error: current?.error, retry: () => setAttempt((n) => n + 1) };
}

/** The order this phone last placed at the counter, kept over a reload. */
function usePlacedOrder(token: string) {
  const [placedId, setPlacedId] = useState<string>();
  const [tick, setTick] = useState(0);
  const storedId = useSyncExternalStore(
    subscribeStorage,
    () => {
      void tick;
      return readStored(token);
    },
    () => undefined,
  );
  const activeId = storedId ?? placedId;
  const live = useLive<CafeteriaOrderView>(activeId ? `/api/c/${token}/orders/${activeId}` : null);
  const isGone = live.status === 404;

  useEffect(() => {
    if (!isGone || !activeId) return;
    writeStored(token, undefined);
    const timer = window.setTimeout(() => {
      setPlacedId(undefined);
      setTick((n) => n + 1);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [isGone, activeId, token]);

  const remember = (orderId: string) => {
    writeStored(token, orderId);
    setPlacedId(orderId);
    setTick((n) => n + 1);
  };

  return { order: isGone ? undefined : live.data, error: isGone ? undefined : live.error, remember };
}

export function useCampusOrder(token: string, campusId: string) {
  const [qty, setQty] = useState<Record<string, number>>({});
  const cart = useMemo(() => Object.entries(qty).filter(([, n]) => n > 0).map(([itemId, n]) => ({ itemId, qty: n })), [qty]);
  const quote = useQuote(token, campusId, cart);
  const placed = usePlacedOrder(token);
  const { busy, run } = useRun();

  const bump = (itemId: string, delta: number) =>
    setQty((prev) => ({ ...prev, [itemId]: Math.max(0, Math.min(MAX_PER_DISH, (prev[itemId] ?? 0) + delta)) }));

  const place = () =>
    run(async () => {
      const order = await postJson<CafeteriaOrderView>(`/api/c/${token}/orders`, { employeeCode: campusId, cart });
      placed.remember(order.id);
      setQty({});
    }, "Order placed. Collect it with your pickup token.");

  return { qty, count: cart.reduce((n, l) => n + l.qty, 0), bump, quote, placed, place, busy };
}
