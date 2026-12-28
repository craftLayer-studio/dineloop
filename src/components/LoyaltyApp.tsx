"use client";

import { Banner } from "@astryxdesign/core/Banner";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { GiftIcon, ReceiptPercentIcon, StarIcon } from "@heroicons/react/24/outline";
import { useLive } from "@/lib/live";
import type { LoyaltySummary } from "@/server/store";
import { PlanNotice } from "./service/PlanNotice";
import service from "./service/service.module.css";
import css from "./ui/app.module.css";
import { Bento, Figure, Panel, ShareBar, TileSkeleton } from "./ui/Panel";

const SOURCE_LABEL = { game: "Spin wheel", loyalty: "Stamp card", campaign: "Campaigns" } as const;
const SOURCES = Object.keys(SOURCE_LABEL) as (keyof typeof SOURCE_LABEL)[];

function Stamps({ earned, of }: { earned: number; of: number }) {
  return (
    <HStack className={service.stamps} role="img" aria-label={`${earned} of ${of} stamps`}>
      {Array.from({ length: of }, (_, i) => (
        <span key={i} className={`${service.stamp} ${i < earned ? service.stampOn : ""}`} />
      ))}
    </HStack>
  );
}

function Coupons({ data }: { data: LoyaltySummary }) {
  return (
    <Panel title="Coupons by source" icon={ReceiptPercentIcon}>
      <VStack className={service.scrollX}>
        <Table density="balanced" aria-label="Coupons by source">
          <TableHeader>
            <TableRow>
              <TableHeaderCell>Source</TableHeaderCell>
              <TableHeaderCell>Issued</TableHeaderCell>
              <TableHeaderCell>Used</TableHeaderCell>
              <TableHeaderCell>Still open</TableHeaderCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {SOURCES.map((k) => (
              <TableRow key={k}>
                <TableCell>
                  <Text weight="semibold">{SOURCE_LABEL[k]}</Text>
                </TableCell>
                {(["issued", "redeemed", "open"] as const).map((column) => (
                  <TableCell key={column}>
                    <Text className={css.num}>{data.bySource[k][column]}</Text>
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </VStack>
      <Text type="supporting" color="inherit">
        Still open: not used and not expired. A coupon lasts a limited number of days after it is issued.
      </Text>
    </Panel>
  );
}

/** Owner view of the stamp card and the wheel: what was issued, what came back, who is close to a reward. */
export function LoyaltyApp({ isPaused, canChangePlan }: { isPaused: boolean; canChangePlan: boolean }) {
  const live = useLive<LoyaltySummary>("/api/owner/loyalty", 15_000);
  const d = live.data;
  if (!d) {
    return (
      <VStack gap={4}>
        {live.error ? <Banner status="warning" title={live.error} /> : null}
        <TileSkeleton height={320} />
      </VStack>
    );
  }
  const issued = SOURCES.reduce((n, k) => n + d.bySource[k].issued, 0);
  const redeemed = SOURCES.reduce((n, k) => n + d.bySource[k].redeemed, 0);
  const likeliest = Math.max(...d.wheel.map((w) => w.percent), 1);

  return (
    <VStack gap={4}>
      {live.error ? <Banner status="warning" title={live.error} /> : null}
      {isPaused ? (
        <PlanNotice
          title="Stamps and the wheel are paused"
          description="Your current plan does not include them, so guests do not see them. Stamps already earned are kept. Growth and Pro include both."
          canChangePlan={canChangePlan}
        />
      ) : null}
      <Bento>
        <Panel tone="ink" span={2}>
          <Figure big value={`${redeemed} of ${issued}`} label="coupons used on a later visit" />
        </Panel>
        <Panel tone="butter" span={2}>
          <Figure big value={String(d.stampsEarned)} label="stamps earned" note={`${d.rewardsIssued} card${d.rewardsIssued === 1 ? "" : "s"} completed`} />
        </Panel>
        <Panel span={2}>
          <Figure big value={String(d.spins)} label={d.spins === 1 ? "spin" : "spins"} note={`${d.spinsToday} today`} />
        </Panel>

        <Panel span={3} title="The wheel" icon={GiftIcon}>
          <Text color="inherit" className={css.measure}>
            One spin per paid visit. Every slice is a coupon for the next one. Bars show the chance of each prize.
          </Text>
          <VStack gap={4}>
            {d.wheel.map((w) => (
              <ShareBar key={w.id} label={w.label} value={`${w.percent}%, won ${w.won}`} share={w.percent / likeliest} />
            ))}
          </VStack>
        </Panel>

        <Panel span={3} title="Closest to a reward" icon={StarIcon}>
          <Text color="inherit" className={css.measure}>
            One stamp per paid visit for guests who save their number. Every {d.stampsPerCard} stamps: {d.stampReward}.
          </Text>
          {d.topHolders.length === 0 ? (
            <Text color="inherit">No stamps yet.</Text>
          ) : (
            <VStack as="ul" className={css.rows}>
              {d.topHolders.map((h) => (
                <HStack as="li" key={h.phoneMasked + h.name} className={css.row}>
                  <VStack gap={0}>
                    <Text color="inherit" weight="medium">
                      {h.name}
                    </Text>
                    <Text type="supporting" color="inherit">
                      {h.phoneMasked}, {h.visits} stamped visit{h.visits === 1 ? "" : "s"}
                    </Text>
                  </VStack>
                  <Stamps earned={h.stamps} of={d.stampsPerCard} />
                </HStack>
              ))}
            </VStack>
          )}
        </Panel>
        <Coupons data={d} />
      </Bento>
    </VStack>
  );
}
