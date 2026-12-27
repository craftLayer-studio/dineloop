"use client";

import { useMemo, useState } from "react";
import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { List, ListItem } from "@astryxdesign/core/List";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { CAFETERIA_STATUS_LABELS, formatINR } from "@/domain";
import { postJson, useLive } from "@/lib/live";
import type { CafeteriaOrderView, CafeteriaOutletView, CafeteriaQuote } from "@/server/store";
import { Brand } from "./ui/Brand";
import { useRun } from "./ui/useRun";

export function CafeteriaGuestApp({ token }: { token: string }) {
  const live = useLive<CafeteriaOutletView>(`/api/c/${token}`);
  const [code, setCode] = useState("EMP001");
  const [qty, setQty] = useState<Record<string, number>>({});
  const [quote, setQuote] = useState<CafeteriaQuote>();
  const [order, setOrder] = useState<CafeteriaOrderView>();
  const { busy, run } = useRun();
  const cart = useMemo(
    () => Object.entries(qty).filter(([, n]) => n > 0).map(([itemId, n]) => ({ itemId, qty: n })),
    [qty],
  );

  const bump = (itemId: string, delta: number) => {
    setQuote(undefined);
    setQty((prev) => ({ ...prev, [itemId]: Math.max(0, Math.min(20, (prev[itemId] ?? 0) + delta)) }));
  };

  return (
    <VStack gap={5} padding={4} maxWidth={720}>
      <HStack gap={2} vAlign="center">
        <Brand />
        <Badge label="Demo counter" variant="neutral" />
      </HStack>
      {live.error ? <Banner status="warning" title={live.error} /> : null}
      <VStack gap={1}>
        <Heading level={1}>{live.data?.outlet.name ?? "Counter"}</Heading>
        <Text color="secondary">
          {live.data ? `${live.data.site.name} · ${live.data.outlet.vendorName}` : "Loading menu"}
        </Text>
      </VStack>
      <List>
        {(live.data?.menu ?? []).map((item) => (
          <ListItem
            key={item.id}
            label={item.name}
            description={`${formatINR(item.pricePaise)}${item.veg ? " · veg" : " · non-veg"}${item.available ? "" : " · sold out"}`}
            endContent={
              <HStack gap={1} vAlign="center">
                <Button label="Remove one" variant="ghost" size="sm" isDisabled={!qty[item.id]} onClick={() => bump(item.id, -1)} />
                <Text className="num">{qty[item.id] ?? 0}</Text>
                <Button
                  label="Add one"
                  variant="secondary"
                  size="sm"
                  isDisabled={!item.available}
                  onClick={() => bump(item.id, 1)}
                />
              </HStack>
            }
          />
        ))}
      </List>
      <TextInput
        label="Campus ID"
        description="Demo IDs: EMP001 staff, STU014 student, VIS001 visitor."
        value={code}
        onChange={setCode}
      />
      <HStack gap={2} wrap="wrap">
        <Button
          label="Show meal benefit"
          variant="secondary"
          isDisabled={cart.length === 0 || busy}
          onClick={() =>
            void run(async () => {
              setQuote(await postJson<CafeteriaQuote>(`/api/c/${token}/quote`, { employeeCode: code, cart }));
            })
          }
        />
        <Button
          label="Place order"
          variant="primary"
          isDisabled={cart.length === 0 || busy}
          onClick={() =>
            void run(async () => {
              const placed = await postJson<CafeteriaOrderView>(`/api/c/${token}/orders`, { employeeCode: code, cart });
              setOrder(placed);
              setQuote(undefined);
              setQty({});
            }, "Order placed. Collect with the pickup token.")
          }
        />
      </HStack>
      {quote ? (
        <VStack gap={1}>
          <Heading level={2}>Meal benefit</Heading>
          <Text>
            {quote.member.name} · {quote.member.group}
          </Text>
          <Text>Bill {formatINR(quote.grossPaise)}</Text>
          <Text>Institution pays {formatINR(quote.subsidyPaise)}</Text>
          <Text>You pay at the counter {formatINR(quote.dinerPayablePaise)}</Text>
        </VStack>
      ) : null}
      {order ? (
        <VStack gap={1}>
          <Heading level={2}>Pickup {order.pickupToken}</Heading>
          <Text>{CAFETERIA_STATUS_LABELS[order.status]}</Text>
          <Text>
            Institution {formatINR(order.subsidyPaise)} · counter {formatINR(order.dinerPayablePaise)}
          </Text>
          <Button
            label="Refresh status"
            variant="secondary"
            onClick={() =>
              void run(async () => {
                const res = await fetch(`/api/c/${token}/orders/${order.id}`, { cache: "no-store" });
                const json = await res.json();
                if (!res.ok) throw new Error(typeof json.error === "string" ? json.error : "Could not refresh");
                setOrder(json as CafeteriaOrderView);
              })
            }
          />
        </VStack>
      ) : null}
      <Button label="All counters" variant="ghost" href="/cafeteria" />
    </VStack>
  );
}
