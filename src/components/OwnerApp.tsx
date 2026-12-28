"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { StarIcon } from "@heroicons/react/24/solid";
import { can, formatINR, type StaffRole } from "@/domain";
import { postJson, useLive } from "@/lib/live";
import type { DayTakings, GrowthSummary, OwnerView } from "@/server/store";
import { demoDishPhoto } from "./service/dishes";
import { FloorStrip } from "./service/FloorTiles";
import service from "./service/service.module.css";
import css from "./ui/app.module.css";
import { Bento, Figure, Figures, Panel } from "./ui/Panel";
import { useRun } from "./ui/useRun";
import { WeekBars } from "./ui/WeekBars";

type Dashboard = OwnerView & { growth: GrowthSummary; week: DayTakings[] };

const shortDate = (ms: number) => new Date(ms).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function Takings({ data }: { data: Dashboard }) {
  const s = data.summary;
  const yesterday = data.week.at(-2)?.collected ?? 0;
  return (
    <Panel tone="ink" span={2} title="Collected today">
      <VStack gap={2}>
        <p className={css.figure}>{formatINR(s.collected)}</p>
        <Text className={css.soft}>Yesterday, whole day: {formatINR(yesterday)}</Text>
      </VStack>
      <Figures compact>
        <Figure value={String(s.orders)} label={s.orders === 1 ? "order" : "orders"} />
        <Figure value={String(s.paidBills)} label={s.paidBills === 1 ? "paid bill" : "paid bills"} />
        <Figure value={formatINR(s.tips)} label="tips" />
      </Figures>
      {s.cancelledOrders > 0 ? <Text className={css.soft}>{count(s.cancelledOrders, "cancelled order")}, not counted.</Text> : null}
    </Panel>
  );
}

function TopDishes({ data }: { data: Dashboard }) {
  const { topItems } = data.summary;
  return (
    <Panel span={3} title="Top dishes today">
      {topItems.length === 0 ? (
        <Text color="inherit">No orders yet today.</Text>
      ) : (
        <VStack as="ol" className={css.rows}>
          {topItems.map((t) => {
            const photo = data.restaurant.isDemo ? demoDishPhoto(t.name) : undefined;
            return (
              <HStack as="li" key={t.name} className={css.row}>
                <HStack gap={3} vAlign="center">
                  {photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={photo} alt="" className={css.dish} loading="lazy" />
                  ) : null}
                  <Text color="inherit" weight="medium">
                    {t.name}
                  </Text>
                </HStack>
                <Text color="inherit" weight="semibold" className={css.num}>
                  {t.qty} sold
                </Text>
              </HStack>
            );
          })}
        </VStack>
      )}
    </Panel>
  );
}

function Returning({ data, role }: { data: Dashboard; role: StaffRole }) {
  const g = data.growth;
  return (
    <Panel
      tone="mint"
      span={3}
      title="Guests coming back"
      action={can(role, "customers:view") ? <Button label="Customers" size="sm" variant="secondary" href="/owner/customers" /> : undefined}
    >
      <Figure
        big
        value={g.repeatRate === undefined ? "Not yet" : `${Math.round(g.repeatRate * 100)}%`}
        label={g.repeatRate === undefined ? "No repeat rate before the first paid visit" : "of paying guests with a saved number came back"}
      />
      <Figures compact>
        <Figure value={String(g.customers)} label="saved guests" note={g.capturedToday > 0 ? `${g.capturedToday} new today` : undefined} />
        <Figure value={String(g.marketingOptIns)} label="said yes to offers" />
        <Figure value={String(g.bySegment.lapsed)} label="not seen in 30 days" />
      </Figures>
    </Panel>
  );
}

function Feedback({ data, canResolve, busy, onDone }: { data: Dashboard; canResolve: boolean; busy: boolean; onDone: (alertId: string) => void }) {
  const { openAlerts } = data.growth;
  return (
    <Panel tone={openAlerts.length > 0 ? "blush" : "white"} span={3} title="Low ratings to follow up">
      {openAlerts.length === 0 ? (
        <Text color="inherit" className={css.measure}>
          Nothing to follow up. A rating of 1 to 3 stars alerts you here, so you can call the guest. Every guest also gets your Google link.
        </Text>
      ) : (
        <VStack as="ul" className={css.rows} aria-live="polite">
          {openAlerts.map((a) => (
            <HStack as="li" key={a.id} className={css.row}>
              <VStack gap={0}>
                <Text color="inherit" weight="medium">
                  {a.message}
                </Text>
                <Text type="supporting" color="inherit">
                  {shortDate(a.at)}
                </Text>
              </VStack>
              {canResolve ? <Button label="Done" variant="secondary" className={service.touch} isDisabled={busy} onClick={() => onDone(a.id)} /> : null}
            </HStack>
          ))}
        </VStack>
      )}
    </Panel>
  );
}

function Reviews({ data }: { data: Dashboard }) {
  const s = data.summary;
  return (
    <Panel span={2} title="Latest reviews">
      {data.recentReviews.length === 0 ? (
        <Text color="inherit">No reviews yet.</Text>
      ) : (
        <>
          {s.averageRating !== undefined ? <Figure value={`${s.averageRating} of 5`} label={`from ${count(s.reviews, "review")} today`} /> : null}
          <VStack as="ul" className={css.rows}>
            {data.recentReviews.map((r) => (
              <HStack as="li" key={r.id} className={css.row}>
                <Text color="inherit">{r.comment ?? "No comment"}</Text>
                <HStack gap={0} role="img" aria-label={`${r.rating} out of 5 stars`}>
                  {Array.from({ length: r.rating }, (_, i) => (
                    <Icon key={i} icon={StarIcon} size="sm" color="accent" />
                  ))}
                </HStack>
              </HStack>
            ))}
          </VStack>
        </>
      )}
    </Panel>
  );
}

function Campaigns({ data, role }: { data: Dashboard; role: StaffRole }) {
  const g = data.growth;
  const mayRun = can(role, "campaigns:send");
  return (
    <Panel span={4} title="Campaigns" action={mayRun ? <Button label="New campaign" size="sm" variant="primary" href="/owner/campaigns" /> : undefined}>
      {g.campaigns.length === 0 ? (
        <Text color="inherit">No campaigns yet. A win-back offer to guests you have not seen in 30 days is a good first one.</Text>
      ) : (
        <>
          <Figures>
            <Figure value={formatINR(g.campaignRevenue)} label="from bills with a campaign coupon" />
            <Figure value={String(g.campaignRedemptions)} label="coupons used" />
          </Figures>
          <VStack className={service.scrollX}>
            <Table density="balanced" aria-label="Recent campaigns">
              <TableHeader>
                <TableRow>
                  <TableHeaderCell>Campaign</TableHeaderCell>
                  <TableHeaderCell>Sent</TableHeaderCell>
                  <TableHeaderCell>Used</TableHeaderCell>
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
                      <Text className={css.num}>{c.recipients}</Text>
                    </TableCell>
                    <TableCell>
                      <Text className={css.num}>{c.redeemed}</Text>
                    </TableCell>
                    <TableCell>
                      <Text className={css.num}>{formatINR(c.revenue)}</Text>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </VStack>
        </>
      )}
    </Panel>
  );
}

function DemoNotice({ canReset }: { canReset: boolean }) {
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [resetting, setResetting] = useState(false);
  const { run } = useRun();
  return (
    <>
      <Banner
        status="info"
        title="Demo figures"
        description="Seeded meals and customers plus whatever visitors do in this demo. Every name and number is made up."
        collapsible={false}
        endContent={canReset ? <Button label="Reset demo" size="sm" variant="secondary" onClick={() => setAsking(true)} /> : undefined}
      />
      <AlertDialog
        isOpen={asking}
        onOpenChange={setAsking}
        title="Reset the demo?"
        description="This wipes every order, customer and campaign of the demo restaurant and seeds it again. You will be signed out."
        actionLabel="Reset demo"
        isActionLoading={resetting}
        onAction={async () => {
          setResetting(true);
          const ok = await run(() => postJson("/api/demo/reset"));
          setResetting(false);
          if (!ok) return;
          router.push("/login");
          router.refresh();
        }}
      />
    </>
  );
}

/** Owner's day: takings since midnight IST, the floor, what sold, and whether guests are coming back. */
export function OwnerApp({ role }: { role: StaffRole }) {
  const live = useLive<Dashboard>("/api/owner", 5000);
  const { busy, run } = useRun(live.refresh);
  const data = live.data;

  if (!data) {
    return (
      <VStack gap={4}>
        {live.error ? <Banner status="warning" title={live.error} /> : null}
        <Bento>
          <VStack className={css.span2}>
            <Skeleton height={300} radius="rounded" />
          </VStack>
          <VStack className={css.span4}>
            <Skeleton height={300} radius="rounded" index={1} />
          </VStack>
          <VStack className={css.span6}>
            <Skeleton height={160} radius="rounded" index={2} />
          </VStack>
        </Bento>
      </VStack>
    );
  }

  return (
    <VStack gap={4}>
      {live.error ? <Banner status="warning" title={live.error} /> : null}
      <Bento>
        <Takings data={data} />
        <Panel span={4} title="Last seven days" action={<Button label="All reports" size="sm" variant="secondary" href="/owner/reports" />}>
          <WeekBars days={data.week} caption="Money received per day, last seven days" height={208} />
        </Panel>
        <Panel
          title={`${data.tablesInUse} of ${count(data.tableCount, "table")} in use`}
          action={can(role, "floor:view") ? <Button label="Open the floor" size="sm" variant="secondary" href="/staff" /> : undefined}
        >
          {data.floor.length > 0 ? <FloorStrip floor={data.floor} /> : <Text color="inherit">No tables yet. Add them under Tables and codes.</Text>}
        </Panel>
        <TopDishes data={data} />
        <VStack className={`${css.span3} ${css.stack}`}>
          <Returning data={data} role={role} />
          <Feedback data={data} canResolve={can(role, "feedback:resolve")} busy={busy} onDone={(id) => void run(() => postJson(`/api/owner/alerts/${id}/resolve`), "Marked as followed up.")} />
        </VStack>
        <Reviews data={data} />
        <Campaigns data={data} role={role} />
      </Bento>
      {data.restaurant.isDemo ? <DemoNotice canReset={can(role, "demo:reset")} /> : null}
    </VStack>
  );
}
