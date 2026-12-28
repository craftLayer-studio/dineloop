"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { CAFETERIA_STATUS_LABELS, formatINR } from "@/domain";
import { postJson, useLive } from "@/lib/live";
import type { CafeteriaOrderView, CafeteriaOutletView, CafeteriaQuote } from "@/server/store";
import { Brand } from "./ui/Brand";
import { NonVegSquare, VegSquare } from "./ui/marks";
import { useRun } from "./ui/useRun";
import styles from "./ui/dl.module.css";

const orderStorageKey = (token: string) => `dineloop:cafeteria-order:${token}`;

function readStoredOrder(token: string): string | undefined {
  try {
    return window.sessionStorage.getItem(orderStorageKey(token)) ?? undefined;
  } catch {
    return undefined;
  }
}

function writeStoredOrder(token: string, orderId: string | undefined) {
  try {
    if (orderId) window.sessionStorage.setItem(orderStorageKey(token), orderId);
    else window.sessionStorage.removeItem(orderStorageKey(token));
  } catch {
    // Storage can be blocked; the visit still works until the tab is closed.
  }
}

function remainingCapLabel(remainingCapPaise: number | null): string {
  return remainingCapPaise === null ? "No daily cap" : `${formatINR(remainingCapPaise)} remaining today`;
}

function subscribeStorage(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  return () => window.removeEventListener("storage", onStoreChange);
}

function quoteRequestKey(employeeCode: string, cart: { itemId: string; qty: number }[]): string {
  return JSON.stringify({ employeeCode: employeeCode.trim(), cart });
}

function quoteErrorMessage(err: unknown): string {
  return err instanceof Error ? err.message : "Could not quote this meal benefit";
}

export function CafeteriaGuestApp({ token }: { token: string }) {
  const live = useLive<CafeteriaOutletView>(`/api/c/${token}`);
  const [code, setCode] = useState("EMP001");
  const [qty, setQty] = useState<Record<string, number>>({});
  const [quote, setQuote] = useState<CafeteriaQuote>();
  const [quotedFor, setQuotedFor] = useState<string>();
  const [quoteError, setQuoteError] = useState<string>();
  const [placedOrderId, setPlacedOrderId] = useState<string>();
  const [storageTick, setStorageTick] = useState(0);
  const { busy, run } = useRun();
  const cart = useMemo(
    () => Object.entries(qty).filter(([, n]) => n > 0).map(([itemId, n]) => ({ itemId, qty: n })),
    [qty],
  );
  const currentQuoteKey = quoteRequestKey(code, cart);
  const storedOrderId = useSyncExternalStore(
    subscribeStorage,
    () => {
      void storageTick;
      return readStoredOrder(token);
    },
    () => undefined,
  );
  const activeOrderId = storedOrderId ?? placedOrderId;
  const orderLive = useLive<CafeteriaOrderView>(
    activeOrderId ? `/api/c/${token}/orders/${activeOrderId}` : null,
  );
  const order = orderLive.status === 404 ? undefined : orderLive.data;
  const quoteReady = Boolean(quote && quotedFor === currentQuoteKey && cart.length > 0 && code.trim());
  const shownQuote = quoteReady ? quote : undefined;

  useEffect(() => {
    if (orderLive.status !== 404 || !activeOrderId) return;
    writeStoredOrder(token, undefined);
    const timer = window.setTimeout(() => {
      setPlacedOrderId(undefined);
      setStorageTick((n) => n + 1);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [orderLive.status, activeOrderId, token]);

  useEffect(() => {
    if (cart.length === 0 || !code.trim()) return;
    let alive = true;
    const requestKey = currentQuoteKey;
    const timer = window.setTimeout(() => {
      void postJson<CafeteriaQuote>(`/api/c/${token}/quote`, { employeeCode: code, cart })
        .then((next) => {
          if (!alive) return;
          setQuote(next);
          setQuotedFor(requestKey);
          setQuoteError(undefined);
        })
        .catch((err: unknown) => {
          if (!alive) return;
          setQuote(undefined);
          setQuotedFor(undefined);
          setQuoteError(quoteErrorMessage(err));
        });
    }, 250);
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [cart, code, token, currentQuoteKey]);

  const bump = (itemId: string, delta: number) => {
    setQty((prev) => ({ ...prev, [itemId]: Math.max(0, Math.min(20, (prev[itemId] ?? 0) + delta)) }));
  };

  const rememberOrder = (orderId: string | undefined) => {
    writeStoredOrder(token, orderId);
    setPlacedOrderId(orderId);
    setStorageTick((n) => n + 1);
  };

  const requestQuote = async () => {
    const requestKey = currentQuoteKey;
    try {
      const next = await postJson<CafeteriaQuote>(`/api/c/${token}/quote`, { employeeCode: code, cart });
      setQuote(next);
      setQuotedFor(requestKey);
      setQuoteError(undefined);
    } catch (err) {
      setQuote(undefined);
      setQuotedFor(undefined);
      setQuoteError(quoteErrorMessage(err));
      throw err;
    }
  };

  return (
    <VStack gap={0} minHeight="100dvh">
      <VStack as="header" className={styles.field} paddingInline={4} paddingBlock={3}>
        <HStack gap={3} hAlign="between" vAlign="center" className={styles.column}>
          <HStack gap={2} vAlign="center">
            <Brand />
            <Badge label="Demo counter" variant="neutral" />
          </HStack>
          <Button label="All counters" variant="ghost" size="sm" href="/cafeteria" className={styles.fieldBtn} />
        </HStack>
      </VStack>
    <VStack as="main" id="main" gap={5} padding={4} className={styles.column}>
      {live.error ? <Banner status="warning" title={live.error} /> : null}
      {orderLive.error && orderLive.status !== 404 ? <Banner status="warning" title={orderLive.error} /> : null}
      {quoteError && cart.length > 0 && code.trim() ? <Banner status="warning" title={quoteError} /> : null}
      <VStack gap={1}>
        <Heading level={1}>{live.data?.outlet.name ?? "Counter"}</Heading>
        <Text color="secondary">
          {live.data ? `${live.data.site.name}, ${live.data.outlet.vendorName}` : "Loading menu"}
        </Text>
      </VStack>
      <VStack as="ul" gap={0}>
        {(live.data?.menu ?? []).map((item) => (
          <HStack as="li" key={item.id} gap={3} hAlign="between" vAlign="center" paddingBlock={3}>
            <VStack gap={1}>
              <HStack gap={2} vAlign="center">
                <Icon icon={item.veg ? VegSquare : NonVegSquare} color={item.veg ? "success" : "error"} size="sm" label={item.veg ? "Vegetarian" : "Non-vegetarian"} />
                <Text weight="semibold">{item.name}</Text>
              </HStack>
              <Text type="supporting">
                {formatINR(item.pricePaise)}
                {item.available ? "" : ", sold out"}
              </Text>
            </VStack>
            <HStack gap={1} vAlign="center">
              <Button
                label="Remove one"
                aria-label={`Remove one ${item.name}`}
                variant="ghost"
                size="sm"
                isDisabled={!qty[item.id]}
                onClick={() => bump(item.id, -1)}
              />
              <Text className={styles.num} aria-live="polite">
                {qty[item.id] ?? 0}
              </Text>
              <Button
                label="Add one"
                aria-label={`Add one ${item.name}`}
                variant="secondary"
                size="sm"
                isDisabled={!item.available}
                onClick={() => bump(item.id, 1)}
              />
            </HStack>
          </HStack>
        ))}
      </VStack>
      <TextInput
        label="Campus ID"
        description="Demo IDs: EMP001 staff, STU014 student, VIS001 visitor."
        value={code}
        onChange={setCode}
      />
      {shownQuote ? (
        <Card padding={4} aria-label="Meal benefit">
          <VStack gap={1}>
            <Heading level={2}>Meal benefit</Heading>
            <Text>
              {shownQuote.member.name}, {shownQuote.member.group}
            </Text>
            <Text>Bill {formatINR(shownQuote.grossPaise)}</Text>
            <Text>Institution pays {formatINR(shownQuote.subsidyPaise)}</Text>
            <Text>You pay at the counter {formatINR(shownQuote.dinerPayablePaise)}</Text>
            <Text>{remainingCapLabel(shownQuote.remainingCapPaise)}</Text>
          </VStack>
        </Card>
      ) : cart.length > 0 ? (
        <Text color="secondary">The meal benefit and remaining cap appear here once this campus ID can be quoted.</Text>
      ) : null}
      <HStack gap={2} wrap="wrap">
        <Button
          label="Show meal benefit"
          variant="secondary"
          isDisabled={cart.length === 0 || busy}
          onClick={() =>
            void run(async () => {
              await requestQuote();
            })
          }
        />
        <Button
          label={shownQuote ? `Place order, you pay ${formatINR(shownQuote.dinerPayablePaise)}` : "Place order"}
          variant="primary"
          isDisabled={cart.length === 0 || busy || !quoteReady}
          onClick={() =>
            void run(async () => {
              if (!quoteReady) throw new Error("Get a meal-benefit quote for this cart and campus ID before placing the order.");
              const placed = await postJson<CafeteriaOrderView>(`/api/c/${token}/orders`, { employeeCode: code, cart });
              rememberOrder(placed.id);
              setQuote(undefined);
              setQuotedFor(undefined);
              setQty({});
            }, "Order placed. Collect with the pickup token.")
          }
        />
      </HStack>
      {order ? (
        <Card padding={4} aria-label={`Pickup ${order.pickupToken}`}>
          <VStack gap={1}>
            <Text className={styles.pickupToken}>{order.pickupToken}</Text>
            <Heading level={2}>Pickup token</Heading>
            <Text>{CAFETERIA_STATUS_LABELS[order.status]}</Text>
            <Text>
              Institution {formatINR(order.subsidyPaise)}, counter {formatINR(order.dinerPayablePaise)}
              {order.dinerPayablePaise === 0
                ? ""
                : order.counterPaidAt
                  ? ", payment confirmed"
                  : ", pay at the counter"}
            </Text>
            <Text>
              Nothing is charged in this demo.
              {order.dinerPayablePaise > 0
                ? ` Pay ${formatINR(order.dinerPayablePaise)} at the counter when collecting.`
                : null}
            </Text>
            <Text type="supporting">Status refreshes on its own while this order is open.</Text>
          </VStack>
        </Card>
      ) : null}
    </VStack>
    </VStack>
  );
}
