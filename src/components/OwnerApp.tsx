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
import { ArrowPathRoundedSquareIcon, ChatBubbleLeftRightIcon, HandThumbDownIcon, MapIcon, MegaphoneIcon } from "@heroicons/react/24/outline";
import { StarIcon } from "@heroicons/react/24/solid";
import { can, formatINR, type StaffRole } from "@/domain";
import { postJson, useLive } from "@/lib/live";
import { TodayBoard, type Dashboard } from "./owner/TodayBoard";
import { FloorStrip } from "./service/FloorTiles";
import service from "./service/service.module.css";
import css from "./ui/app.module.css";
import { Ring } from "./ui/Dials";
import { ArrowLink, Bento, Figure, Figures, Panel } from "./ui/Panel";
import { useRun } from "./ui/useRun";

const shortDate = (ms: number) => new Date(ms).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function Returning({ data, role }: { data: Dashboard; role: StaffRole }) {
  const g = data.growth;
  return (
    <Panel
      tone="mint"
      span={3}
      title="Guests coming back"
      icon={ArrowPathRoundedSquareIcon}
      action={can(role, "customers:view") ? <ArrowLink href="/owner/customers" label="Open customers" /> : undefined}
    >
      <HStack gap={5} vAlign="center">
        <Ring share={g.repeatRate ?? 0} value={g.repeatRate === undefined ? "None" : `${Math.round(g.repeatRate * 100)}%`} />
        <Text color="inherit" type="large" weight="medium">
          {g.repeatRate === undefined ? "No repeat rate before the first paid visit." : "of paying guests with a saved number came back."}
        </Text>
      </HStack>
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
    <Panel tone={openAlerts.length > 0 ? "blush" : "white"} span={3} title="Low ratings to follow up" icon={HandThumbDownIcon}>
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
    <Panel span={2} title="Latest reviews" icon={ChatBubbleLeftRightIcon}>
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
    <Panel span={4} title="Campaigns" icon={MegaphoneIcon} action={mayRun ? <Button label="New campaign" size="sm" variant="primary" href="/owner/campaigns" /> : undefined}>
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
            <Skeleton height={640} radius="rounded" />
          </VStack>
          <VStack className={css.span4} gap={4}>
            <Skeleton height={88} radius="rounded" index={1} />
            <Skeleton height={240} radius="rounded" index={2} />
            <Skeleton height={280} radius="rounded" index={3} />
          </VStack>
        </Bento>
      </VStack>
    );
  }

  return (
    <VStack gap={4}>
      {live.error ? <Banner status="warning" title={live.error} /> : null}
      <TodayBoard data={data} role={role} />
      <Bento>
        {data.floor.length > 0 ? (
          <Panel title="Every table right now" icon={MapIcon}>
            <FloorStrip floor={data.floor} />
          </Panel>
        ) : null}
        <Returning data={data} role={role} />
        <Feedback data={data} canResolve={can(role, "feedback:resolve")} busy={busy} onDone={(id) => void run(() => postJson(`/api/owner/alerts/${id}/resolve`), "Marked as followed up.")} />
        <Reviews data={data} />
        <Campaigns data={data} role={role} />
      </Bento>
      {data.restaurant.isDemo ? <DemoNotice canReset={can(role, "demo:reset")} /> : null}
    </VStack>
  );
}
