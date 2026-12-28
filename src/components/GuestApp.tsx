"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { BottomSheet } from "@astryxdesign/core/BottomSheet";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Center } from "@astryxdesign/core/Center";
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { Divider } from "@astryxdesign/core/Divider";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Link } from "@astryxdesign/core/Link";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { RadioList, RadioListItem } from "@astryxdesign/core/RadioList";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Spinner } from "@astryxdesign/core/Spinner";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Switch } from "@astryxdesign/core/Switch";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import { Table, TableBody, TableCell, TableFooter, TableRow } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { ToggleButton, ToggleButtonGroup } from "@astryxdesign/core/ToggleButton";
import { BellAlertIcon, FireIcon, MinusIcon, PlusIcon, ReceiptPercentIcon, ShoppingBagIcon } from "@heroicons/react/24/outline";
import {
  addToCart,
  ALLERGEN_LABELS,
  amountDue,
  buildUpiUri,
  canRevise,
  cartCount,
  cartTotal,
  estimatedReadyAt,
  findItem,
  findVariant,
  formatElapsed,
  formatINR,
  groupByCategory,
  isFullyPaid,
  isValidVpa,
  MAX_SPLIT,
  minutesRemaining,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  setLineQty,
  SPICE_LABELS,
  TIP_PRESETS,
  unitPrice,
  type Allergen,
  type Bill,
  type Cart,
  type MenuItem,
  type Order,
  type OrderStatus,
  type PaymentMethod,
} from "@/domain";
import { postJson, shortId, useLive, useNow } from "@/lib/live";
import type { GuestView } from "@/server/store";
import { CouponCard, PaidSection, PhoneCapture } from "./GuestGrowth";
import { NonVegSquare, VegSquare } from "./ui/marks";
import { OrderSlip } from "./ui/OrderSlip";
import { useRun } from "./ui/useRun";
import styles from "./ui/dl.module.css";

type Tab = "menu" | "orders" | "bill";
export type Run = (fn: () => Promise<unknown>, ok?: string) => Promise<boolean>;

/** API base for this table, e.g. "/api/t/<token>". */
const ApiBase = createContext("");

const storageKey = (tableId: string) => `dineloop:session:${tableId}`;

function readStored(tableId: string): string | undefined {
  try {
    return window.sessionStorage.getItem(storageKey(tableId)) ?? undefined;
  } catch {
    return undefined;
  }
}

function writeStored(tableId: string, sessionId: string | undefined) {
  try {
    if (sessionId) window.sessionStorage.setItem(storageKey(tableId), sessionId);
    else window.sessionStorage.removeItem(storageKey(tableId));
  } catch {
    // Storage can be blocked; the visit still works until the tab is closed.
  }
}

export function GuestApp({ token }: { token: string }) {
  const tableId = token;
  const api = `/api/t/${token}`;
  const [sessionId, setSessionId] = useState<string>();
  const [joinError, setJoinError] = useState<string>();
  const [joinAttempt, setJoinAttempt] = useState(0);

  // Join the table's open visit, reusing the one this tab already joined.
  useEffect(() => {
    let alive = true;
    const join = async () => {
      const stored = readStored(tableId);
      if (stored) {
        const res = await fetch(`${api}?session=${encodeURIComponent(stored)}`, { cache: "no-store" });
        if (res.ok) {
          if (alive) setSessionId(stored);
          return;
        }
        writeStored(tableId, undefined);
      }
      try {
        const { sessionId: fresh } = await postJson<{ sessionId: string }>(`${api}/join`);
        writeStored(tableId, fresh);
        if (alive) setSessionId(fresh);
      } catch (err) {
        if (alive) setJoinError(err instanceof Error ? err.message : "Could not open this table");
      }
    };
    void join();
    return () => {
      alive = false;
    };
  }, [tableId, api, joinAttempt]);

  const live = useLive<GuestView>(sessionId ? `${api}?session=${encodeURIComponent(sessionId)}` : null);

  const startNewVisit = () => {
    writeStored(tableId, undefined);
    setSessionId(undefined);
    setJoinAttempt((n) => n + 1);
  };

  if (joinError) {
    return (
      <Center role="main" id="main" axis="both" padding={4} minHeight="100dvh">
        <EmptyState
          title="This table could not be opened"
          description={joinError}
          actions={<Button label="Try again" variant="primary" onClick={() => { setJoinError(undefined); setJoinAttempt((n) => n + 1); }} />}
        />
      </Center>
    );
  }
  if (!live.data) {
    return (
      <Center role="main" id="main" axis="both" padding={4} minHeight="100dvh">
        {live.status === 404 ? (
          <EmptyState
            title="This visit has ended"
            description="The bill was settled or staff closed the table."
            actions={<Button label="Start a new visit" variant="primary" onClick={startNewVisit} />}
          />
        ) : (
          <Spinner size="xl" label="Opening the menu…" />
        )}
      </Center>
    );
  }
  return (
    <ApiBase.Provider value={api}>
      <GuestScreen view={live.data} clockOffset={live.clockOffset} error={live.error} refresh={live.refresh} onNewVisit={startNewVisit} />
    </ApiBase.Provider>
  );
}

function GuestScreen({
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
  const [tab, setTab] = useState<Tab>("menu");
  const [cart, setCart] = useState<Cart>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const { busy, run } = useRun(refresh);
  const closed = view.session.closedAt !== undefined;
  const base = useContext(ApiBase);

  const placeOrder = async () => {
    const ok = await run(
      () => postJson(`${base}/orders`, { sessionId: view.session.id, cart }),
      "Order sent. A waiter will confirm it shortly.",
    );
    if (ok) {
      setCart([]);
      setCartOpen(false);
      setTab("orders");
    }
  };

  const waiterCalled = view.openRequests.some((r) => r.kind === "waiter");
  const billRequested = view.openRequests.some((r) => r.kind === "bill");
  const activeOrders = view.orders.filter((o) => o.status !== "served" && o.status !== "cancelled").length;
  const count = cartCount(cart);

  return (
    <VStack gap={0} minHeight="100dvh">
      <VStack as="header" className={styles.field} paddingInline={4} paddingBlock={3}>
        <HStack gap={3} hAlign="between" vAlign="center" className={styles.column}>
          <VStack gap={0}>
            <Text type="supporting" color="inherit">
              {view.restaurant.isDemo ? "Demo restaurant" : "Welcome to"}, {view.restaurant.city}
            </Text>
            <Heading level={1}>{view.restaurant.name}</Heading>
          </VStack>
          <VStack gap={0} hAlign="end">
            <Text type="supporting" color="inherit">
              Table
            </Text>
            <Text className={styles.tableChip} aria-label={`Table ${view.table.label}`}>
              {view.table.label}
            </Text>
          </VStack>
        </HStack>
      </VStack>

      <VStack className={styles.stickyTop} paddingInline={2}>
        <VStack className={styles.column}>
          <TabList value={tab} onChange={(v) => setTab(v as Tab)} layout="fill" hasDivider>
            <Tab value="menu" label="Menu" />
            <Tab value="orders" label="Orders" endContent={activeOrders > 0 ? <Badge label={String(activeOrders)} variant="warning" /> : undefined} />
            <Tab value="bill" label="Bill" />
          </TabList>
        </VStack>
      </VStack>

      <VStack as="main" id="main" gap={4} paddingInline={4} paddingBlock={4} className={styles.column}>
        {error ? <Banner status="warning" title={error} /> : null}
        {tab === "menu" ? <MenuSection view={view} cart={cart} setCart={setCart} disabled={closed} onBill={() => setTab("bill")} /> : null}
        {tab === "orders" ? <OrdersSection orders={view.orders} clockOffset={clockOffset} onMenu={() => setTab("menu")} /> : null}
        {tab === "bill" ? <BillSection view={view} busy={busy} run={run} onNewVisit={onNewVisit} onMenu={() => setTab("menu")} /> : null}
      </VStack>

      {!closed ? (
        <VStack className={styles.actionBar} paddingInline={4} paddingBlockStart={3}>
          <VStack gap={2} className={styles.column}>
            {count > 0 ? (
              <Button
                label={`View order, ${count} ${count === 1 ? "item" : "items"}, ${formatINR(cartTotal(view.menu, cart))}`}
                variant="primary"
                size="lg"
                width="100%"
                icon={<Icon icon={ShoppingBagIcon} />}
                onClick={() => setCartOpen(true)}
              />
            ) : null}
            <HStack gap={2} vAlign="center" wrap="wrap">
              <Button
                label={waiterCalled ? "Waiter on the way" : "Call waiter"}
                variant="secondary"
                size="lg"
                icon={<Icon icon={BellAlertIcon} />}
                isDisabled={busy || waiterCalled}
                onClick={() => run(() => postJson(`${base}/requests`, { sessionId: view.session.id, kind: "waiter" }), "A waiter is on the way.")}
              />
              <Button
                label={billRequested ? "Bill requested" : "Ask for the bill"}
                variant="secondary"
                size="lg"
                icon={<Icon icon={ReceiptPercentIcon} />}
                isDisabled={busy || billRequested}
                onClick={() =>
                  run(() => postJson(`${base}/requests`, { sessionId: view.session.id, kind: "bill" }), "Staff know you are ready for the bill.")
                }
              />
            </HStack>
          </VStack>
        </VStack>
      ) : null}

      <BottomSheet isOpen={cartOpen} onOpenChange={setCartOpen} label="Your order" purpose="form">
        <CartContents view={view} cart={cart} setCart={setCart} busy={busy} onPlace={placeOrder} />
      </BottomSheet>
    </VStack>
  );
}

function FoodMark({ veg }: { veg: boolean }) {
  return <Icon icon={veg ? VegSquare : NonVegSquare} color={veg ? "success" : "error"} size="sm" label={veg ? "Vegetarian" : "Non-vegetarian"} />;
}

function Spice({ level }: { level: 0 | 1 | 2 | 3 }) {
  if (level === 0) return <Text type="supporting">{SPICE_LABELS[0]}</Text>;
  return (
    <HStack gap={0} vAlign="center" aria-label={`Spice: ${SPICE_LABELS[level]}`} role="img">
      {Array.from({ length: level }, (_, i) => (
        <Icon key={i} icon={FireIcon} size="xsm" color="accent" />
      ))}
      <Text type="supporting">&nbsp;{SPICE_LABELS[level]}</Text>
    </HStack>
  );
}

const FILTER_ALLERGENS: Allergen[] = ["dairy", "gluten", "nuts", "peanuts", "egg", "fish"];

function MenuSection({
  view,
  cart,
  setCart,
  disabled,
  onBill,
}: {
  view: GuestView;
  cart: Cart;
  setCart: (c: Cart) => void;
  disabled: boolean;
  onBill: () => void;
}) {
  const [vegOnly, setVegOnly] = useState(false);
  const [avoid, setAvoid] = useState<string[]>([]);
  const groups = useMemo(() => groupByCategory(view.menu), [view.menu]);

  if (disabled) {
    return (
      <EmptyState
        title="This visit is closed"
        description="Open the bill to leave a review, or start a new visit at this table."
        actions={<Button label="Open the bill" variant="primary" onClick={onBill} />}
      />
    );
  }

  const visible = (item: MenuItem) => (!vegOnly || item.veg) && !item.allergens.some((a) => avoid.includes(a));

  return (
    <VStack gap={5}>
      <VStack gap={3}>
        <HStack as="nav" aria-label="Menu categories" gap={1} className={styles.scrollX} paddingBlockEnd={1}>
          {groups.map(({ category }) => (
            <Button key={category.id} label={category.name} variant="secondary" size="md" href={`#cat-${category.id}`} />
          ))}
        </HStack>
        <HStack gap={3} vAlign="center" wrap="wrap">
          <Switch label="Veg only" value={vegOnly} onChange={setVegOnly} />
        </HStack>
        <Collapsible trigger={avoid.length > 0 ? `Leave out dishes with (${avoid.length})` : "Leave out dishes with"} defaultIsOpen={false}>
          <HStack className={styles.scrollX} paddingBlockEnd={1}>
            <ToggleButtonGroup label="Leave out dishes with" type="multiple" value={avoid} onChange={(v) => setAvoid((v as string[]) ?? [])}>
              {FILTER_ALLERGENS.map((a) => (
                <ToggleButton key={a} value={a} label={ALLERGEN_LABELS[a]} />
              ))}
            </ToggleButtonGroup>
          </HStack>
        </Collapsible>
      </VStack>

      {groups.map(({ category, items }) => {
        const shown = items.filter(visible);
        return (
          <VStack as="section" key={category.id} id={`cat-${category.id}`} gap={2} className={styles.anchor} aria-labelledby={`h-${category.id}`}>
            <Heading level={2} id={`h-${category.id}`}>
              {category.name}
            </Heading>
            {shown.length === 0 ? <Text type="supporting">Nothing here matches your filters.</Text> : null}
            <VStack as="ul" gap={0}>
              {shown.map((item, i) => (
                <VStack as="li" key={item.id} gap={0}>
                  {i > 0 ? <Divider /> : null}
                  <DishRow item={item} onAdd={(variantId) => setCart(addToCart(cart, { itemId: item.id, variantId, qty: 1 }))} />
                </VStack>
              ))}
            </VStack>
          </VStack>
        );
      })}
    </VStack>
  );
}

function DishRow({ item, onAdd }: { item: MenuItem; onAdd: (variantId: string) => void }) {
  const [variantId, setVariantId] = useState(item.variants[0].id);
  const [added, setAdded] = useState(false);
  const variant = findVariant(item, variantId) ?? item.variants[0];
  const price = unitPrice(item, variant);

  useEffect(() => {
    if (!added) return;
    const t = setTimeout(() => setAdded(false), 1200);
    return () => clearTimeout(t);
  }, [added]);

  return (
    <VStack as="article" gap={2} paddingBlock={3} aria-labelledby={`dish-${item.id}`}>
      <HStack gap={2} vAlign="start" hAlign="between">
        <HStack gap={2} vAlign="center">
          <FoodMark veg={item.veg} />
          <Text type="large" weight="semibold" id={`dish-${item.id}`} color={item.available ? "primary" : "secondary"}>
            {item.name}
          </Text>
        </HStack>
        <VStack gap={0} hAlign="end">
          <Text type="large" weight="semibold" className={styles.num}>
            {formatINR(price)}
          </Text>
          {item.deal ? (
            <Text type="supporting" hasStrikethrough className={styles.num}>
              {formatINR(variant.price)}
            </Text>
          ) : null}
        </VStack>
      </HStack>
      <Text color="secondary">{item.description}</Text>
      <HStack gap={3} vAlign="center" wrap="wrap">
        <Spice level={item.spice} />
        <Text type="supporting">
          {item.allergens.length > 0 ? `Contains ${item.allergens.map((a) => ALLERGEN_LABELS[a].toLowerCase()).join(", ")}` : "No listed allergens"}
        </Text>
      </HStack>
      {item.deal ? (
        <HStack>
          <Badge label={item.deal.label} variant="orange" />
        </HStack>
      ) : null}
      <HStack gap={2} vAlign="center" hAlign="between" wrap="wrap">
        {item.variants.length > 1 ? (
          <SegmentedControl label={`Size for ${item.name}`} value={variantId} onChange={setVariantId}>
            {item.variants.map((v) => (
              <SegmentedControlItem key={v.id} value={v.id} label={`${v.name} ${formatINR(unitPrice(item, v))}`} />
            ))}
          </SegmentedControl>
        ) : (
          <Text type="supporting">{variant.name === "Regular" ? "" : variant.name}</Text>
        )}
        {item.available ? (
          <Button
            label={added ? "Added" : "Add"}
            aria-label={`Add ${item.name}${item.variants.length > 1 ? ` ${variant.name}` : ""} to order`}
            variant={added ? "secondary" : "primary"}
            icon={<Icon icon={PlusIcon} />}
            onClick={() => {
              onAdd(variant.id);
              setAdded(true);
            }}
          />
        ) : (
          <Badge label="Sold out" variant="neutral" />
        )}
      </HStack>
    </VStack>
  );
}

function QtyStepper({ label, value, onLess, onMore, unit }: { label: string; value: number; onLess: () => void; onMore: () => void; unit?: string }) {
  return (
    <HStack gap={2} vAlign="center" role="group" aria-label={label}>
      <IconButton label={`One less: ${label}`} icon={<Icon icon={MinusIcon} />} size="md" onClick={onLess} />
      <Text weight="semibold" className={styles.qty} aria-live="polite">
        {value}
        {unit ? ` ${unit}` : ""}
      </Text>
      <IconButton label={`One more: ${label}`} icon={<Icon icon={PlusIcon} />} size="md" onClick={onMore} />
    </HStack>
  );
}

function CartContents({
  view,
  cart,
  setCart,
  busy,
  onPlace,
}: {
  view: GuestView;
  cart: Cart;
  setCart: (c: Cart) => void;
  busy: boolean;
  onPlace: () => void;
}) {
  const total = cartTotal(view.menu, cart);
  return (
    <VStack gap={4}>
      <Heading level={2}>Your order</Heading>
      {cart.length === 0 ? <Text color="secondary">Your order is empty.</Text> : null}
      <VStack as="ul" gap={4}>
        {cart.map((line, index) => {
          const item = findItem(view.menu, line.itemId);
          const variant = item && findVariant(item, line.variantId);
          if (!item || !variant) return null;
          return (
            <VStack as="li" key={`${line.itemId}-${line.variantId}-${index}`} gap={2}>
              <HStack gap={2} hAlign="between" vAlign="center">
                <HStack gap={2} vAlign="center">
                  <FoodMark veg={item.veg} />
                  <Text weight="semibold">
                    {item.name}
                    {item.variants.length > 1 ? ` (${variant.name})` : ""}
                  </Text>
                </HStack>
                <Text weight="semibold" className={styles.num}>
                  {formatINR(unitPrice(item, variant) * line.qty)}
                </Text>
              </HStack>
              <HStack gap={3} vAlign="end" wrap="wrap">
                <QtyStepper
                  label={item.name}
                  value={line.qty}
                  onLess={() => setCart(setLineQty(cart, index, line.qty - 1))}
                  onMore={() => setCart(setLineQty(cart, index, line.qty + 1))}
                />
                <TextInput
                  label="Note for the kitchen"
                  isOptional
                  size="sm"
                  placeholder="Less oil, no onion…"
                  value={line.note ?? ""}
                  onChange={(v) => setCart(cart.map((l, i) => (i === index ? { ...l, note: v } : l)))}
                />
              </HStack>
            </VStack>
          );
        })}
      </VStack>
      <Divider />
      <HStack gap={3} hAlign="between" vAlign="center">
        <VStack gap={0}>
          <Text type="large" weight="bold" className={styles.num}>
            {formatINR(total)}
          </Text>
          <Text type="supporting">plus {view.restaurant.taxPercent}% GST on the bill</Text>
        </VStack>
        <Button label="Place order" variant="primary" size="lg" isLoading={busy} isDisabled={cart.length === 0} onClick={onPlace} />
      </HStack>
    </VStack>
  );
}

const STATUS_STEPS: OrderStatus[] = ["placed", "confirmed", "cooking", "ready", "served"];

function OrdersSection({ orders, clockOffset, onMenu }: { orders: Order[]; clockOffset: number; onMenu: () => void }) {
  const now = useNow(clockOffset);
  if (orders.length === 0) {
    return (
      <EmptyState
        title="No orders yet"
        description="Add dishes from the menu and place your order. You can follow it here while it cooks."
        actions={<Button label="Browse the menu" variant="primary" onClick={onMenu} />}
      />
    );
  }
  return (
    <VStack as="section" aria-label="Your orders" gap={4}>
      {[...orders].reverse().map((order) => {
        const readyAt = estimatedReadyAt(order);
        const step = STATUS_STEPS.indexOf(order.status);
        const eta =
          order.status === "placed"
            ? "Waiting for a waiter to confirm"
            : readyAt !== undefined
              ? `Ready in about ${minutesRemaining(readyAt, now)} min`
              : order.status === "ready"
                ? "Ready, coming to your table"
                : order.status === "served"
                  ? "Served. Enjoy your meal"
                  : "This order was cancelled";
        return (
          <VStack key={order.id} gap={2}>
            <OrderSlip
              title={`Order #${shortId(order.id)}`}
              status={order.status}
              meta={`${eta}. Ordered ${formatElapsed(order.createdAt, now)} ago.`}
              lines={order.items}
            />
            {order.status !== "cancelled" ? (
              <ProgressBar
                label={`Order #${shortId(order.id)}: ${ORDER_STATUS_LABELS[order.status]}`}
                isLabelHidden
                value={step + 1}
                max={STATUS_STEPS.length}
                variant={order.status === "ready" || order.status === "served" ? "success" : "accent"}
              />
            ) : null}
          </VStack>
        );
      })}
    </VStack>
  );
}

function BillSection({
  view,
  busy,
  run,
  onNewVisit,
  onMenu,
}: {
  view: GuestView;
  busy: boolean;
  run: Run;
  onNewVisit: () => void;
  onMenu: () => void;
}) {
  const bill = view.bill;
  const [tipPercent, setTipPercent] = useState(bill?.summary.tipPercent ?? 0);
  const [splitCount, setSplitCount] = useState(bill?.parts.length ?? 1);
  const base = useContext(ApiBase);
  const billable = view.orders.filter((o) => o.status !== "cancelled");
  const waitingConfirm = view.orders.some((o) => o.status === "placed");

  if (bill && isFullyPaid(bill)) {
    return <PaidSection view={view} bill={bill} base={base} busy={busy} run={run} onNewVisit={onNewVisit} />;
  }
  if (billable.length === 0) {
    return (
      <EmptyState
        title="Nothing to pay yet"
        description="Your bill appears here once you have ordered."
        actions={<Button label="Browse the menu" variant="primary" onClick={onMenu} />}
      />
    );
  }

  const revisable = !bill || canRevise(bill);
  const changed = !bill || bill.summary.tipPercent !== tipPercent || bill.parts.length !== splitCount;

  return (
    <VStack as="section" aria-label="Bill" gap={4}>
      {revisable ? (
        <Card padding={4}>
          <VStack gap={4}>
            <Heading level={2}>Tip and split</Heading>
            <VStack gap={1}>
              <Text type="label">Tip for the staff</Text>
              <ToggleButtonGroup
                label="Tip for the staff"
                value={String(tipPercent)}
                onChange={(v) => v !== null && setTipPercent(Number(v))}
              >
                {TIP_PRESETS.map((p) => (
                  <ToggleButton key={p} value={String(p)} label={p === 0 ? "No tip" : `${p}%`} />
                ))}
              </ToggleButtonGroup>
            </VStack>
            <HStack gap={3} hAlign="between" vAlign="center" wrap="wrap">
              <Text type="label">Split between</Text>
              <QtyStepper
                label="People sharing the bill"
                value={splitCount}
                unit={splitCount === 1 ? "person" : "people"}
                onLess={() => setSplitCount(Math.max(1, splitCount - 1))}
                onMore={() => setSplitCount(Math.min(MAX_SPLIT, splitCount + 1))}
              />
            </HStack>
            {waitingConfirm ? (
              <Banner
                status="info"
                title="A waiter still has to confirm your order"
                description="You can get the bill once it is confirmed."
                collapsible={false}
              >
                {view.restaurant.isDemo ? (
                  <Text type="supporting">
                    Demo: confirm it yourself on the{" "}
                    <Link href="/login?as=waiter&next=/staff" target="_blank">
                      waiter&apos;s floor screen
                    </Link>
                    .
                  </Text>
                ) : null}
              </Banner>
            ) : null}
            <Button
              label={bill ? "Update bill" : "Get the bill"}
              variant="primary"
              size="lg"
              width="100%"
              isLoading={busy}
              isDisabled={waitingConfirm || !changed}
              onClick={() => run(() => postJson(`${base}/bill`, { sessionId: view.session.id, tipPercent, splitCount }), bill ? "Bill updated." : "Here is your bill.")}
            />
          </VStack>
        </Card>
      ) : null}

      {revisable ? (
        <CouponCard
          view={view}
          base={base}
          busy={busy}
          run={run}
          onApplied={() =>
            bill ? postJson(`${base}/bill`, { sessionId: view.session.id, tipPercent: bill.summary.tipPercent, splitCount: bill.parts.length }) : Promise.resolve()
          }
        />
      ) : null}
      {bill ? <BillCard bill={bill} /> : null}
      <PhoneCapture view={view} base={base} busy={busy} run={run} />
      {bill ? <PayCard view={view} bill={bill} busy={busy} run={run} /> : null}
    </VStack>
  );
}

function BillCard({ bill }: { bill: Bill }) {
  const s = bill.summary;
  const row = (label: string, amount: string, strong = false) => (
    <TableRow>
      <TableCell>
        <Text weight={strong ? "bold" : "normal"}>{label}</Text>
      </TableCell>
      <TableCell>
        <HStack hAlign="end">
          <Text weight={strong ? "bold" : "normal"} className={styles.num}>
            {amount}
          </Text>
        </HStack>
      </TableCell>
    </TableRow>
  );
  return (
    <Card padding={4} className={styles.slip}>
      <VStack gap={2}>
        <Heading level={2}>Bill</Heading>
        <hr className={styles.tear} />
        <Table density="compact" dividers="none" aria-label="Bill">
          <TableBody>
            {s.lines.map((l, i) => (
              <TableRow key={i}>
                <TableCell>
                  <Text>
                    {l.qty} × {l.name}
                    {l.variantName !== "Regular" ? ` (${l.variantName})` : ""}
                  </Text>
                </TableCell>
                <TableCell>
                  <HStack hAlign="end">
                    <Text className={styles.num}>{formatINR(l.total)}</Text>
                  </HStack>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
          <TableFooter>
            {row("Subtotal", formatINR(s.subtotal))}
            {s.discount ? row(s.discountLabel ?? "Discount", `−${formatINR(s.discount)}`) : null}
            {row(`GST ${s.taxPercent}%`, formatINR(s.tax))}
            {row(`Tip ${s.tipPercent}%`, formatINR(s.tip))}
            {row("Total", formatINR(s.total), true)}
          </TableFooter>
        </Table>
      </VStack>
    </Card>
  );
}

const METHODS: PaymentMethod[] = ["upi", "card", "cash", "bank_transfer"];

function PayCard({ view, bill, busy, run }: { view: GuestView; bill: Bill; busy: boolean; run: Run }) {
  const base = useContext(ApiBase);
  const [method, setMethod] = useState<PaymentMethod>("upi");
  const [email, setEmail] = useState("");
  const firstUnpaid = bill.parts.find((p) => !p.payment)?.index ?? 0;
  const [selected, setSelected] = useState(firstUnpaid);
  const part = bill.parts[selected]?.payment ? bill.parts[firstUnpaid] : bill.parts[selected];
  const upiUri =
    part && isValidVpa(view.restaurant.upiVpa) && part.amount > 0
      ? buildUpiUri({
          vpa: view.restaurant.upiVpa,
          payeeName: view.restaurant.name,
          amount: part.amount,
          note: `Table ${view.table.label} share ${part.index + 1}`,
          reference: `${bill.id}-${part.index + 1}`,
        })
      : undefined;

  return (
    <Card padding={4}>
      <VStack gap={4}>
        <VStack gap={1}>
          <Heading level={2}>Pay at the table</Heading>
          <Text color="secondary">
            {formatINR(amountDue(bill))} still to pay{bill.parts.length > 1 ? `, in ${bill.parts.length} shares` : ""}.
          </Text>
        </VStack>
        {bill.parts.length > 1 ? (
          <RadioList label="Which share are you paying?" value={String(part?.index ?? 0)} onChange={(v) => setSelected(Number(v))}>
            {bill.parts.map((p) => (
              <RadioListItem
                key={p.index}
                value={String(p.index)}
                isDisabled={!!p.payment}
                label={`Share ${p.index + 1}: ${formatINR(p.amount)}`}
                description={p.payment ? `Paid by ${PAYMENT_METHOD_LABELS[p.payment.method]}` : undefined}
              />
            ))}
          </RadioList>
        ) : null}
        <VStack gap={1}>
          <Text type="label">Payment method</Text>
          <SegmentedControl label="Payment method" value={method} onChange={(v) => setMethod(v as PaymentMethod)} layout="fill">
            {METHODS.map((m) => (
              <SegmentedControlItem key={m} value={m} label={m === "bank_transfer" ? "Bank" : PAYMENT_METHOD_LABELS[m]} />
            ))}
          </SegmentedControl>
        </VStack>
        {method === "upi" ? (
          <VStack gap={2} hAlign="start">
            <Text color="secondary">Opens your UPI app (GPay, PhonePe, Paytm, BHIM) with the amount filled in.</Text>
            {view.restaurant.isDemo ? (
              <Banner status="warning" title="Demo UPI ID" description="Do not complete a real payment. Use “Mark paid” below to simulate it." />
            ) : null}
            {upiUri ? <Button label="Open UPI app" variant="secondary" href={upiUri} /> : null}
          </VStack>
        ) : null}
        {method === "card" ? <Text color="secondary">Card checkout arrives with the payment gateway. Here it is simulated.</Text> : null}
        {method === "cash" ? (
          <Text color="secondary">
            {view.restaurant.isDemo
              ? "Hand the cash to your waiter, then tap I paid cash. This demo records the payment when you tap."
              : "Hand the cash to your waiter. They will mark it collected on the floor."}
          </Text>
        ) : null}
        {method === "bank_transfer" ? <Text color="secondary">Bank details appear here in production. The demo has no real account.</Text> : null}
        <TextInput
          label="Email for the receipt"
          isOptional
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          description="Stored with the bill. The demo does not send email."
          value={email}
          onChange={setEmail}
        />
        {part && (method !== "cash" || view.restaurant.isDemo) ? (
          <Button
            label={`${method === "cash" ? "I paid cash" : "Mark paid"}, ${formatINR(part.amount)}`}
            variant="primary"
            size="lg"
            width="100%"
            isLoading={busy}
            onClick={() =>
              run(
                () =>
                  postJson(`${base}/bill/pay`, {
                    sessionId: view.session.id,
                    partIndex: part.index,
                    method,
                    receiptEmail: email.trim() || undefined,
                  }),
                `Share ${part.index + 1} paid (simulated).`,
              )
            }
          />
        ) : null}
      </VStack>
    </Card>
  );
}
