"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { List, ListItem } from "@astryxdesign/core/List";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { StarIcon } from "@heroicons/react/24/solid";
import { formatINR, TABLE_STATE_LABELS } from "@/domain";
import { postJson, useLive } from "@/lib/live";
import type { GrowthSummary, OwnerView } from "@/server/store";
import { TABLE_BADGE } from "./ui/status";
import { useRun } from "./ui/useRun";
import styles from "./ui/dl.module.css";

type Dashboard = OwnerView & { growth: GrowthSummary };

export function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <VStack gap={1} className={styles.quietStat}>
      <Text type="supporting">{label}</Text>
      <Text type="large" size="xl" weight="bold" className={styles.num}>
        {value}
      </Text>
      {note ? <Text type="supporting">{note}</Text> : null}
    </VStack>
  );
}

const shortDate = (ms: number) => new Date(ms).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });

/** Owner's day: service numbers since midnight IST, then whether guests are coming back. */
export function OwnerApp({ canReset }: { canReset: boolean }) {
  const live = useLive<Dashboard>("/api/owner", 5000);
  const router = useRouter();
  const { busy, run } = useRun(live.refresh);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);
  const data = live.data;
  const s = data?.summary;

  if (!data || !s) {
    return (
      <Grid columns={{ minWidth: 160 }} gap={3}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <Skeleton key={i} index={i} height={96} />
        ))}
      </Grid>
    );
  }
  const g = data.growth;
  const rate = g.repeatRate === undefined ? "–" : `${Math.round(g.repeatRate * 100)}%`;

  return (
    <VStack gap={6}>
      {live.error ? <Banner status="warning" title={live.error} /> : null}
      {data.restaurant.isDemo ? (
        <Banner
          status="info"
          title="Demo figures"
          description="Seeded meals and customers plus whatever you do in this demo. Every name and number is made up."
          collapsible={false}
          endContent={canReset ? <Button label="Reset demo" size="sm" variant="secondary" onClick={() => setConfirmReset(true)} /> : undefined}
        />
      ) : null}

      <VStack as="section" gap={3} aria-labelledby="today-h">
        <Heading level={2} id="today-h">
          Service today
        </Heading>
        <Grid columns={{ minWidth: 220, max: 2 }} gap={4}>
          <VStack gap={1} className={styles.leadStat}>
            <Text type="supporting">Collected</Text>
            <Text className={styles.leadValue}>{formatINR(s.collected)}</Text>
            <Text type="supporting">
              {s.orders} order{s.orders === 1 ? "" : "s"}
              {s.cancelledOrders > 0 ? `, ${s.cancelledOrders} cancelled and not counted` : ""}
            </Text>
          </VStack>
          <VStack gap={1} className={styles.leadStat}>
            <Text type="supporting">Tables in use</Text>
            <Text className={styles.leadValue}>
              {data.tablesInUse}/{data.tableCount}
            </Text>
            <Text type="supporting">
              {s.itemsSold} items sold, tips {formatINR(s.tips)}
              {s.averageRating !== undefined ? `, rating ${s.averageRating}` : ""}
            </Text>
          </VStack>
        </Grid>
        <Grid columns={{ minWidth: 140 }} gap={3}>
          <Stat label="Orders" value={String(s.orders)} />
          <Stat label="Items sold" value={String(s.itemsSold)} />
          <Stat label="Tips" value={formatINR(s.tips)} />
          <Stat
            label="Rating"
            value={s.averageRating !== undefined ? `${s.averageRating} / 5` : "–"}
            note={`${s.reviews} review${s.reviews === 1 ? "" : "s"}`}
          />
        </Grid>
      </VStack>

      <Grid columns={{ minWidth: 340, max: 2 }} gap={6}>
        <VStack as="section" gap={3} aria-labelledby="growth-h">
          <HStack gap={2} hAlign="between" vAlign="center" wrap="wrap">
            <Heading level={2} id="growth-h">
              Guests coming back
            </Heading>
            <HStack gap={2}>
              <Button label="Customers" size="sm" variant="secondary" href="/owner/customers" />
              <Button label="New campaign" size="sm" variant="primary" href="/owner/campaigns" />
            </HStack>
          </HStack>
          <Grid columns={{ minWidth: 130 }} gap={3}>
            <Stat label="Repeat rate" value={rate} />
            <Stat label="Customers" value={String(g.customers)} note={g.capturedToday > 0 ? `${g.capturedToday} new today` : undefined} />
            <Stat label="Offers opt-in" value={String(g.marketingOptIns)} />
            <Stat label="Campaign revenue" value={formatINR(g.campaignRevenue)} note={`${g.campaignRedemptions} redeemed`} />
          </Grid>
          <Text type="supporting">
            Repeat rate: customers with a paid visit who came back at least once. Segments: {g.bySegment.new} new,{" "}
            {g.bySegment.regular} regular, {g.bySegment.lapsed} lapsed (no visit in 30 days).
          </Text>
          {g.campaigns.length > 0 ? (
            <Table density="compact" aria-label="Recent campaigns">
              <TableHeader>
                <TableRow>
                  <TableHeaderCell>Campaign</TableHeaderCell>
                  <TableHeaderCell>Sent</TableHeaderCell>
                  <TableHeaderCell>Redeemed</TableHeaderCell>
                  <TableHeaderCell>Revenue</TableHeaderCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {g.campaigns.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell>
                      <VStack gap={0}>
                        <Text weight="semibold">{c.name}</Text>
                        <Text type="supporting">{shortDate(c.createdAt)}</Text>
                      </VStack>
                    </TableCell>
                    <TableCell>
                      <Text className={styles.num}>{c.recipients}</Text>
                    </TableCell>
                    <TableCell>
                      <Text className={styles.num}>{c.redeemed}</Text>
                    </TableCell>
                    <TableCell>
                      <Text className={styles.num}>{formatINR(c.revenue)}</Text>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <Text color="secondary">No campaigns yet. Send a win-back offer to lapsed regulars from Campaigns.</Text>
          )}
          <Heading level={3}>Private feedback to follow up</Heading>
          {g.openAlerts.length === 0 ? (
            <Text color="secondary">Nothing to follow up. Reviews of 1 to 3 stars land here instead of on Google.</Text>
          ) : (
            <List hasDividers edge="flush" aria-live="polite">
              {g.openAlerts.map((a) => (
                <ListItem
                  key={a.id}
                  label={a.message}
                  description={shortDate(a.at)}
                  endContent={
                    <Button label="Done" size="sm" variant="secondary" isDisabled={busy} onClick={() => run(() => postJson(`/api/owner/alerts/${a.id}/resolve`), "Marked as followed up.")} />
                  }
                />
              ))}
            </List>
          )}
        </VStack>

        <VStack gap={6}>
          <VStack as="section" gap={2} aria-labelledby="top-h">
            <Heading level={2} id="top-h">
              Top dishes today
            </Heading>
            {s.topItems.length === 0 ? (
              <Text color="secondary">No orders yet today.</Text>
            ) : (
              <List hasDividers listStyle="decimal" edge="flush">
                {s.topItems.map((t) => (
                  <ListItem key={t.name} label={t.name} endContent={<Text weight="semibold" className={styles.num}>{t.qty}</Text>} />
                ))}
              </List>
            )}
          </VStack>
          <VStack as="section" gap={2} aria-labelledby="tables-h">
            <HStack gap={2} hAlign="between" vAlign="center">
              <Heading level={2} id="tables-h">
                Tables now
              </Heading>
              <Button label="Floor" size="sm" variant="ghost" href="/staff" />
            </HStack>
            <Grid columns={{ minWidth: 150 }} gap={2}>
              {data.floor.map((f) => (
                <HStack key={f.table.id} gap={2} vAlign="center">
                  <Text weight="bold">{f.table.label}</Text>
                  <Badge label={TABLE_STATE_LABELS[f.state]} variant={TABLE_BADGE[f.state]} />
                </HStack>
              ))}
            </Grid>
          </VStack>
          <VStack as="section" gap={2} aria-labelledby="rev-h">
            <Heading level={2} id="rev-h">
              Latest reviews
            </Heading>
            {data.recentReviews.length === 0 ? (
              <Text color="secondary">No reviews yet today.</Text>
            ) : (
              <List hasDividers edge="flush">
                {data.recentReviews.map((r) => (
                  <ListItem
                    key={r.id}
                    startContent={
                      <HStack gap={0} role="img" aria-label={`${r.rating} out of 5`}>
                        {Array.from({ length: r.rating }, (_, i) => (
                          <Icon key={i} icon={StarIcon} size="sm" color="accent" />
                        ))}
                      </HStack>
                    }
                    label={r.comment ?? "No comment"}
                  />
                ))}
              </List>
            )}
          </VStack>
        </VStack>
      </Grid>

      <AlertDialog
        isOpen={confirmReset}
        onOpenChange={setConfirmReset}
        title="Reset the demo?"
        description="This wipes every order, customer and campaign and seeds the demo restaurant again. You will be signed out."
        actionLabel="Reset demo"
        isActionLoading={resetting}
        onAction={async () => {
          setResetting(true);
          await postJson("/api/demo/reset").catch(() => undefined);
          router.push("/login");
          router.refresh();
        }}
      />
    </VStack>
  );
}
