"use client";

import { useState } from "react";
import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import { Text } from "@astryxdesign/core/Text";
import { BellAlertIcon, ReceiptPercentIcon } from "@heroicons/react/24/outline";
import { cartCount, cartTotal, formatINR, type Cart, type ServiceRequestKind } from "@/domain";
import { postJson } from "@/lib/live";
import type { GuestView } from "@/server/store";
import { useRun } from "../ui/useRun";
import { BillSection } from "./BillSection";
import { CartSheet } from "./CartSheet";
import css from "./guest.module.css";
import { refusedShares, rememberClaims, type SeenClaims } from "./logic";
import { CategoryNav } from "./CategoryNav";
import { MenuSection } from "./MenuSection";
import { Dock, DockAction, DockSummary } from "./OrderBar";
import { OrdersSection } from "./OrdersSection";
import { useApiBase } from "./visit";

type TabId = "menu" | "orders" | "bill";

/** The visit: restaurant and table, three tabs, and the order bar. */
export function GuestScreen({
  view,
  clockOffset,
  error,
  refresh,
  onNewVisit,
}: {
  view: GuestView;
  clockOffset: number;
  error?: string;
  refresh: () => void;
  onNewVisit: () => void;
}) {
  const [tab, setTab] = useState<TabId>("menu");
  const [cart, setCart] = useState<Cart>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [seen, setSeen] = useState<SeenClaims>();
  const { busy, run } = useRun(refresh);
  const base = useApiBase();
  const closed = view.session.closedAt !== undefined;

  // Kept here, not in the bill tab, so switching tabs does not forget a payment staff are checking.
  const latest = rememberClaims(seen, view.bill);
  if (latest !== seen) setSeen(latest);

  const count = cartCount(cart);
  const activeOrders = view.orders.filter((o) => o.status !== "served" && o.status !== "cancelled").length;
  const asked = (kind: ServiceRequestKind) => view.openRequests.some((r) => r.kind === kind);
  const ask = (kind: ServiceRequestKind, ok: string) => run(() => postJson(`${base}/requests`, { sessionId: view.session.id, kind }), ok);
  const callWaiter = () => ask("waiter", "A waiter is on the way.");

  const placeOrder = async () => {
    const ok = await run(() => postJson(`${base}/orders`, { sessionId: view.session.id, cart }), "Order sent. A waiter will confirm it shortly.");
    if (!ok) return;
    setCart([]);
    setCartOpen(false);
    setTab("orders");
  };

  return (
    <VStack gap={0} className={css.guest}>
      <VStack as="header" className={css.header}>
        <HStack gap={4} hAlign="between" vAlign="start" className={css.column}>
          <VStack gap={2}>
            <Text type="supporting" color="secondary">
              {view.restaurant.isDemo ? "Demo restaurant, " : ""}
              {view.restaurant.city}
            </Text>
            <h1 className={css.name}>{view.restaurant.name}</h1>
          </VStack>
          <VStack className={css.stand} gap={0}>
            <Text type="supporting" className={css.soft}>
              Table
            </Text>
            <Text className={css.standLabel} color="inherit">
              {view.table.label}
            </Text>
          </VStack>
        </HStack>
      </VStack>

      <VStack className={css.top}>
        <VStack className={css.column}>
          <TabList value={tab} onChange={(v) => setTab(v as TabId)} layout="fill" size="lg" aria-label="Menu, orders and bill">
            <Tab value="menu" label="Menu" />
            <Tab value="orders" label="Orders" endContent={activeOrders > 0 ? <Badge label={String(activeOrders)} variant="warning" /> : undefined} />
            <Tab value="bill" label="Bill" />
          </TabList>
        </VStack>
        {tab === "menu" && !closed ? <CategoryNav menu={view.menu} /> : null}
      </VStack>

      <VStack as="main" id="main" gap={5} className={`${css.column} ${css.main}`}>
        {error ? <Banner status="warning" title={error} /> : null}
        {tab === "menu" ? <MenuSection view={view} cart={cart} setCart={setCart} isClosed={closed} onBill={() => setTab("bill")} /> : null}
        {tab === "orders" ? <OrdersSection orders={view.orders} clockOffset={clockOffset} onMenu={() => setTab("menu")} /> : null}
        {tab === "bill" ? (
          <BillSection view={view} refused={refusedShares(latest, view.bill)} busy={busy} run={run} onNewVisit={onNewVisit} onMenu={() => setTab("menu")} />
        ) : null}
      </VStack>

      {closed ? null : (
        <Dock>
          {count > 0 ? (
            <>
              <IconButton
                label={asked("waiter") ? "Waiter on the way" : "Call waiter"}
                variant="ghost"
                size="lg"
                className={css.onInk}
                icon={<Icon icon={BellAlertIcon} color="inherit" />}
                isDisabled={busy || asked("waiter")}
                onClick={callWaiter}
              />
              <DockSummary note={`${count} ${count === 1 ? "item" : "items"}`} figure={formatINR(cartTotal(view.menu, cart))} />
              <DockAction label="View order" onClick={() => setCartOpen(true)} />
            </>
          ) : (
            <>
              <Button
                label={asked("waiter") ? "Waiter on the way" : "Call waiter"}
                variant="ghost"
                size="lg"
                className={`${css.onInk} ${css.grow}`}
                icon={<Icon icon={BellAlertIcon} color="inherit" />}
                isDisabled={busy || asked("waiter")}
                onClick={callWaiter}
              />
              <Button
                label={asked("bill") ? "Bill requested" : "Ask for the bill"}
                variant="ghost"
                size="lg"
                className={`${css.onInk} ${css.grow}`}
                icon={<Icon icon={ReceiptPercentIcon} color="inherit" />}
                isDisabled={busy || asked("bill")}
                onClick={() => ask("bill", "Staff know you are ready for the bill.")}
              />
            </>
          )}
        </Dock>
      )}

      <CartSheet view={view} cart={cart} setCart={setCart} isOpen={cartOpen} onOpenChange={setCartOpen} busy={busy} onPlace={placeOrder} />
    </VStack>
  );
}
