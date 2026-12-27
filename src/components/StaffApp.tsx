"use client";

import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { List, ListItem } from "@astryxdesign/core/List";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { BellAlertIcon, ReceiptPercentIcon } from "@heroicons/react/24/outline";
import { formatElapsed, formatINR, SERVICE_REQUEST_LABELS, TABLE_STATE_LABELS, type Order, type OrderStatus } from "@/domain";
import { postJson, shortId, useLive, useNow } from "@/lib/live";
import type { StaffView } from "@/server/store";
import { OrderSlip } from "./ui/OrderSlip";
import { TABLE_BADGE } from "./ui/status";
import { useRun } from "./ui/useRun";
import styles from "./ui/dl.module.css";

/** Waiter's floor: tables at a glance, who is waiting, and every open order with its next action. */
export function StaffApp() {
  const live = useLive<StaffView>("/api/staff");
  const now = useNow(live.clockOffset);
  const { busy, run } = useRun(live.refresh);
  const move = (order: Order, to: OrderStatus, ok: string) => run(() => postJson(`/api/orders/${order.id}/status`, { to }), ok);

  const data = live.data;
  const labelOf = (tableId: string) => data?.floor.find((f) => f.table.id === tableId)?.table.label ?? tableId;

  if (!data) {
    return (
      <Grid columns={{ minWidth: 260 }} gap={4}>
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} index={i} height={180} />
        ))}
      </Grid>
    );
  }

  const placed = data.activeOrders.filter((o) => o.status === "placed").length;

  return (
    <VStack gap={6}>
      {live.error ? <Banner status="warning" title={live.error} /> : null}

      <Grid columns={{ minWidth: 300, max: 3 }} gap={6}>
        <VStack as="section" gap={3} aria-labelledby="req-h">
          <HStack gap={2} vAlign="center">
            <Heading level={2} id="req-h">
              Waiting for you
            </Heading>
            {data.openRequests.length > 0 ? <Badge label={String(data.openRequests.length)} variant="error" /> : null}
          </HStack>
          {data.openRequests.length === 0 ? (
            <Text color="secondary">No one is waiting. Calls from tables appear here within seconds.</Text>
          ) : (
            <List hasDividers edge="flush" aria-live="polite">
              {data.openRequests.map((r) => (
                <ListItem
                  key={r.id}
                  startContent={<Icon icon={r.kind === "bill" ? ReceiptPercentIcon : BellAlertIcon} color="error" />}
                  label={`Table ${labelOf(r.tableId)}: ${SERVICE_REQUEST_LABELS[r.kind]}`}
                  description={`${formatElapsed(r.createdAt, now)} ago`}
                  endContent={
                    <Button label="Done" size="sm" variant="primary" isDisabled={busy} onClick={() => run(() => postJson(`/api/requests/${r.id}/resolve`))} />
                  }
                />
              ))}
            </List>
          )}
        </VStack>

        <VStack as="section" gap={3} aria-labelledby="floor-h">
          <Heading level={2} id="floor-h">
            Floor
          </Heading>
          <Grid columns={{ minWidth: 120 }} gap={2}>
            {data.floor.map((f) => (
              <Card key={f.table.id} padding={3} variant={f.state === "free" ? "muted" : "default"}>
                <VStack gap={1}>
                  <HStack gap={2} hAlign="between" vAlign="center">
                    <Text type="large" weight="bold" size="xl">
                      {f.table.label}
                    </Text>
                    <Text type="supporting">{f.table.seats} seats</Text>
                  </HStack>
                  <HStack>
                    <Badge label={TABLE_STATE_LABELS[f.state]} variant={TABLE_BADGE[f.state]} />
                  </HStack>
                  <Text type="supporting" className={styles.num}>
                    {[
                      f.openedAt ? `${formatElapsed(f.openedAt, now)} seated` : "",
                      f.activeOrders > 0 ? `${f.activeOrders} open` : "",
                      f.billDue ? `${formatINR(f.billDue)} due` : "",
                    ]
                      .filter(Boolean)
                      .join(" · ") || "Ready for guests"}
                  </Text>
                  {f.billDue && f.sessionId && f.unpaidShares && f.unpaidShares.length > 0 ? (
                    <VStack gap={1}>
                      {f.unpaidShares.map((share) => (
                        <Button
                          key={share.index}
                          size="sm"
                          variant="primary"
                          isDisabled={busy}
                          label={
                            f.unpaidShares!.length === 1
                              ? `Collect cash · ${formatINR(share.amount)}`
                              : `Share ${share.index + 1} cash · ${formatINR(share.amount)}`
                          }
                          onClick={() =>
                            run(
                              () =>
                                postJson(`/api/staff/tables/${f.table.id}/cash`, {
                                  sessionId: f.sessionId,
                                  partIndex: share.index,
                                }),
                              `Table ${f.table.label}: cash collected.`,
                            )
                          }
                        />
                      ))}
                    </VStack>
                  ) : null}
                </VStack>
              </Card>
            ))}
          </Grid>
        </VStack>
      </Grid>

      <VStack as="section" gap={3} aria-labelledby="orders-h">
        <HStack gap={2} vAlign="center">
          <Heading level={2} id="orders-h">
            Open orders
          </Heading>
          {placed > 0 ? <Badge label={`${placed} to confirm`} variant="warning" /> : null}
        </HStack>
        {data.activeOrders.length === 0 ? (
          <EmptyState isCompact title="No open orders" description="New orders from table QR codes appear here. Confirm them to send them to the kitchen." />
        ) : (
          <Grid columns={{ minWidth: 280 }} gap={4}>
            {data.activeOrders.map((o) => (
              <OrderSlip
                key={o.id}
                title={`${labelOf(o.tableId)} · #${shortId(o.id)}`}
                status={o.status}
                meta={`Placed ${formatElapsed(o.createdAt, now)} ago`}
                lines={o.items}
                footer={
                  o.status === "placed" ? (
                    <>
                      <Button label="Send to kitchen" variant="primary" isDisabled={busy} onClick={() => move(o, "confirmed", `Order #${shortId(o.id)} sent to the kitchen.`)} />
                      <Button label="Cancel" variant="destructive" isDisabled={busy} onClick={() => move(o, "cancelled", `Order #${shortId(o.id)} cancelled.`)} />
                    </>
                  ) : o.status === "ready" ? (
                    <Button label="Mark served" variant="primary" isDisabled={busy} onClick={() => move(o, "served", `Order #${shortId(o.id)} served.`)} />
                  ) : (
                    <Text type="supporting">In the kitchen. You will see “Ready to serve” here.</Text>
                  )
                }
              />
            ))}
          </Grid>
        )}
      </VStack>
    </VStack>
  );
}
