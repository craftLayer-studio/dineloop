"use client";

import { useState } from "react";
import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { CAFETERIA_STATUS_LABELS, formatINR, type CafeteriaOrderStatus } from "@/domain";
import { postJson, useLive } from "@/lib/live";
import type { CafeteriaQueueView, CafeteriaSiteView } from "@/server/store";
import { useRun } from "./ui/useRun";
import styles from "./ui/dl.module.css";

const NEXT: Partial<Record<CafeteriaOrderStatus, CafeteriaOrderStatus>> = {
  placed: "accepted",
  accepted: "preparing",
  preparing: "ready",
  ready: "collected",
};

export function CafeteriaQueueApp() {
  const site = useLive<CafeteriaSiteView>("/api/cafeteria");
  const [outletId, setOutletId] = useState<string>();
  const selected = outletId ?? site.data?.outlets[0]?.id;
  const queue = useLive<CafeteriaQueueView>(selected ? `/api/cafeteria/queue/${selected}` : null);
  const { busy, run } = useRun(queue.refresh);

  return (
    <VStack gap={4}>
      {site.error || queue.error ? <Banner status="warning" title={site.error ?? queue.error ?? ""} /> : null}
      <HStack gap={2} wrap="wrap">
        {(site.data?.outlets ?? []).map((outlet) => (
          <Button
            key={outlet.id}
            label={outlet.name}
            variant={outlet.id === selected ? "primary" : "secondary"}
            onClick={() => setOutletId(outlet.id)}
          />
        ))}
      </HStack>
      {(queue.data?.orders ?? []).length === 0 ? (
        <VStack gap={1}>
          <Heading level={2}>No open tokens</Heading>
          <Text color="secondary">New counter orders appear here with a pickup token.</Text>
        </VStack>
      ) : null}
      {(queue.data?.orders ?? []).map((order) => {
        const next = NEXT[order.status];
        return (
          <Card key={order.id} padding={4} className={styles.slip}>
          <VStack gap={2}>
            <HStack gap={2} vAlign="center" wrap="wrap">
              <Text className={styles.pickupToken}>{order.pickupToken}</Text>
              <Badge label={CAFETERIA_STATUS_LABELS[order.status]} />
            </HStack>
            <Text>
              {order.memberName}, {order.memberCode}, {order.groupName}
            </Text>
            <Text>
              {order.lines.map((line) => `${line.qty} × ${line.name}`).join(", ")}. Diner pays{" "}
              {formatINR(order.dinerPayablePaise)}
              {order.dinerPayablePaise === 0
                ? ", fully subsidised"
                : order.counterPaidAt
                  ? ", payment confirmed"
                  : ", awaiting counter payment"}
            </Text>
            <HStack gap={2} wrap="wrap">
              {order.dinerPayablePaise > 0 && !order.counterPaidAt ? (
                <Button
                  label={`Confirm ${formatINR(order.dinerPayablePaise)} received`}
                  variant="secondary"
                  isDisabled={busy}
                  onClick={() =>
                    void run(() => postJson(`/api/cafeteria/orders/${order.id}/pay`, {}), "Counter payment confirmed.")
                  }
                />
              ) : null}
              {next === "collected" && order.dinerPayablePaise > 0 && !order.counterPaidAt ? (
                <Button
                  label={`Confirm ${formatINR(order.dinerPayablePaise)} and collect`}
                  variant="primary"
                  isDisabled={busy}
                  onClick={() =>
                    void run(
                      () =>
                        postJson(`/api/cafeteria/orders/${order.id}/status`, {
                          to: "collected",
                          confirmPayment: true,
                        }),
                      "Payment confirmed and collected.",
                    )
                  }
                />
              ) : next ? (
                <Button
                  label={CAFETERIA_STATUS_LABELS[next]}
                  variant="primary"
                  isDisabled={busy}
                  onClick={() => void run(() => postJson(`/api/cafeteria/orders/${order.id}/status`, { to: next }), "Updated.")}
                />
              ) : null}
              {order.status !== "ready" ? (
                <Button
                  label="Cancel"
                  variant="secondary"
                  isDisabled={busy}
                  onClick={() =>
                    void run(() => postJson(`/api/cafeteria/orders/${order.id}/status`, { to: "cancelled" }), "Cancelled.")
                  }
                />
              ) : null}
            </HStack>
          </VStack>
          </Card>
        );
      })}
    </VStack>
  );
}
