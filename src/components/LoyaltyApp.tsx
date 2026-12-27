"use client";

import { Card } from "@astryxdesign/core/Card";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { List, ListItem } from "@astryxdesign/core/List";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { StarIcon as StarOutline } from "@heroicons/react/24/outline";
import { StarIcon as StarSolid } from "@heroicons/react/24/solid";
import { useLive } from "@/lib/live";
import type { LoyaltySummary } from "@/server/store";
import { Stat } from "./OwnerApp";
import styles from "./ui/dl.module.css";

const SOURCE_LABEL = { game: "Spin wheel", loyalty: "Stamp card", campaign: "WhatsApp offers" } as const;

/** Owner view of the stamp card and the wheel: what was issued, what came back, who is close to a reward. */
export function LoyaltyApp() {
  const live = useLive<LoyaltySummary>("/api/owner/loyalty", 15_000);
  const d = live.data;
  if (!d) return <Skeleton height={320} />;
  const issued = Object.values(d.bySource).reduce((n, b) => n + b.issued, 0);
  const redeemed = Object.values(d.bySource).reduce((n, b) => n + b.redeemed, 0);

  return (
    <VStack gap={6}>
      <Grid columns={{ minWidth: 150 }} gap={3}>
        <Stat label="Spins" value={String(d.spins)} note={`${d.spinsToday} today`} />
        <Stat label="Stamps earned" value={String(d.stampsEarned)} />
        <Stat label="Cards completed" value={String(d.rewardsIssued)} />
        <Stat label="Coupons redeemed" value={`${redeemed}/${issued}`} />
      </Grid>

      <Grid columns={{ minWidth: 340, max: 2 }} gap={6}>
        <VStack as="section" gap={3} aria-labelledby="wheel-h">
          <Heading level={2} id="wheel-h">
            Spin the wheel
          </Heading>
          <Text color="secondary">
            One spin per paid visit. Every slice is a coupon for the next visit, so each spin is a reason to come back.
          </Text>
          <Card padding={4}>
            <VStack gap={3}>
              {d.wheel.map((w) => (
                <VStack key={w.id} gap={1}>
                  <HStack gap={2} hAlign="between">
                    <Text weight="semibold">{w.label}</Text>
                    <Text type="supporting" className={styles.num}>
                      {w.percent}% chance · won {w.won}
                    </Text>
                  </HStack>
                  <ProgressBar label={`${w.label} chance`} isLabelHidden value={w.percent} max={100} />
                </VStack>
              ))}
            </VStack>
          </Card>
        </VStack>

        <VStack as="section" gap={3} aria-labelledby="stamp-h">
          <Heading level={2} id="stamp-h">
            Stamp card
          </Heading>
          <Text color="secondary">
            One stamp per paid visit for guests who save their number. Every {d.stampsPerCard} stamps: {d.stampReward}.
          </Text>
          {d.topHolders.length === 0 ? (
            <Text color="secondary">No stamps yet.</Text>
          ) : (
            <Card padding={0}>
              <List hasDividers aria-label="Closest to a reward">
                {d.topHolders.map((h) => (
                  <ListItem
                    key={h.phoneMasked + h.name}
                    label={h.name}
                    description={`${h.phoneMasked} · ${h.visits} stamped visit${h.visits === 1 ? "" : "s"}`}
                    endContent={
                      <HStack gap={0} role="img" aria-label={`${h.stamps} of ${d.stampsPerCard} stamps`}>
                        {Array.from({ length: d.stampsPerCard }, (_, i) => (
                          <Icon key={i} icon={i < h.stamps ? StarSolid : StarOutline} size="sm" color={i < h.stamps ? "accent" : "secondary"} />
                        ))}
                      </HStack>
                    }
                  />
                ))}
              </List>
            </Card>
          )}
        </VStack>
      </Grid>

      <VStack as="section" gap={3} aria-labelledby="src-h">
        <Heading level={2} id="src-h">
          Coupons by source
        </Heading>
        <VStack className={styles.scrollX}>
          <Table density="balanced" aria-label="Coupons by source">
            <TableHeader>
              <TableRow>
                <TableHeaderCell>Source</TableHeaderCell>
                <TableHeaderCell>Issued</TableHeaderCell>
                <TableHeaderCell>Redeemed</TableHeaderCell>
                <TableHeaderCell>Still open</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(Object.keys(SOURCE_LABEL) as (keyof typeof SOURCE_LABEL)[]).map((k) => (
                <TableRow key={k}>
                  <TableCell>
                    <Text weight="semibold">{SOURCE_LABEL[k]}</Text>
                  </TableCell>
                  <TableCell>
                    <Text className={styles.num}>{d.bySource[k].issued}</Text>
                  </TableCell>
                  <TableCell>
                    <Text className={styles.num}>{d.bySource[k].redeemed}</Text>
                  </TableCell>
                  <TableCell>
                    <Text className={styles.num}>{d.bySource[k].open}</Text>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </VStack>
        <Text type="supporting">Still open: not redeemed and not expired. Coupons last a limited number of days after they are issued.</Text>
      </VStack>
    </VStack>
  );
}
