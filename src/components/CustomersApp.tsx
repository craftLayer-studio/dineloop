"use client";

import { useState } from "react";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { UsersIcon } from "@heroicons/react/24/outline";
import { formatINR, formatIndianMobile, SEGMENT_LABELS, type Segment } from "@/domain";
import { postJson, useLive } from "@/lib/live";
import type { CustomerRow } from "@/server/store";
import service from "./service/service.module.css";
import css from "./ui/app.module.css";
import { Bento, Figure, Panel } from "./ui/Panel";
import { useRun } from "./ui/useRun";

type Row = Omit<CustomerRow, "optOutToken">;

const SEGMENT_BADGE: Record<Segment, "blue" | "green" | "yellow"> = { new: "blue", regular: "green", lapsed: "yellow" };

const date = (ms?: number) =>
  ms === undefined ? "Not yet" : new Date(ms).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

/** CRM: guests who shared their number at the table, with visits, spend, stamps and consent. */
export function CustomersApp({ canSend }: { canSend: boolean }) {
  const live = useLive<{ customers: Row[]; now: number }>("/api/owner/customers", 15_000);
  const [segment, setSegment] = useState<Segment | "all">("all");
  const [stopFor, setStopFor] = useState<Row>();
  const { busy, run } = useRun(live.refresh);
  const all = live.data?.customers ?? [];
  const shown = all.filter((c) => segment === "all" || c.segment === segment);
  const countOf = (s: Segment | "all") => (s === "all" ? all.length : all.filter((c) => c.segment === s).length);

  const optedIn = all.filter((c) => c.consent.marketing).length;

  return (
    <VStack gap={4}>
      {live.error ? <Banner status="warning" title={live.error} /> : null}
      {live.data ? (
        <Bento>
          <Panel tone="ink" span={2}>
            <Figure big value={String(all.length)} label={all.length === 1 ? "saved guest" : "saved guests"} />
          </Panel>
          <Panel tone="mint" span={2}>
            <Figure big value={String(optedIn)} label="said yes to offers" />
          </Panel>
          <Panel tone="butter" span={2}>
            <Figure big value={String(countOf("lapsed"))} label="not seen in 30 days" />
          </Panel>
        </Bento>
      ) : null}

      <Panel title="Guest list" icon={UsersIcon} action={canSend ? <Button label="Send an offer" variant="primary" href="/owner/campaigns" /> : undefined}>
        <VStack className={service.scrollX}>
          <SegmentedControl label="Segment" value={segment} onChange={(v) => setSegment(v as Segment | "all")}>
            {(["all", "new", "regular", "lapsed"] as const).map((s) => (
              <SegmentedControlItem key={s} value={s} label={`${s === "all" ? "All" : SEGMENT_LABELS[s]}${live.data ? ` ${countOf(s)}` : ""}`} />
            ))}
          </SegmentedControl>
        </VStack>

      {!live.data ? (
        <Skeleton height={240} />
      ) : shown.length === 0 ? (
        <EmptyState
          title="No customers in this segment yet"
          description="Guests appear here when they save their number at the table."
        />
      ) : (
        <VStack className={service.scrollX}>
          <Table density="balanced" hasHover aria-label="Customers">
            <TableHeader>
              <TableRow>
                <TableHeaderCell>Customer</TableHeaderCell>
                <TableHeaderCell>Segment</TableHeaderCell>
                <TableHeaderCell>Visits</TableHeaderCell>
                <TableHeaderCell>Spend</TableHeaderCell>
                <TableHeaderCell>Last visit</TableHeaderCell>
                <TableHeaderCell>Stamps</TableHeaderCell>
                <TableHeaderCell>Consent</TableHeaderCell>
                <TableHeaderCell>
                  <Text type="label">Action</Text>
                </TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shown.map((c) => (
                <TableRow key={c.id}>
                  <TableCell>
                    <VStack gap={0}>
                      <Text weight="semibold">{c.name ?? "Guest"}</Text>
                      <Text type="supporting" className={css.num}>
                        {formatIndianMobile(c.phone)}
                      </Text>
                    </VStack>
                  </TableCell>
                  <TableCell>
                    <Badge label={SEGMENT_LABELS[c.segment]} variant={SEGMENT_BADGE[c.segment]} />
                  </TableCell>
                  <TableCell>
                    <Text className={css.num}>{c.stats.visits}</Text>
                  </TableCell>
                  <TableCell>
                    <Text className={css.num}>{formatINR(c.stats.spend)}</Text>
                  </TableCell>
                  <TableCell>
                    <Text className={css.num}>{date(c.stats.lastVisitAt)}</Text>
                  </TableCell>
                  <TableCell>
                    <Text className={css.num}>{c.stamps}/5</Text>
                  </TableCell>
                  <TableCell>
                    <HStack gap={1} wrap="wrap">
                      {c.consent.service ? <Badge label="Bill updates" variant="neutral" /> : null}
                      {c.consent.marketing ? <Badge label="Offers" variant="green" /> : null}
                      {!c.consent.service && !c.consent.marketing ? <Text type="supporting">None</Text> : null}
                    </HStack>
                  </TableCell>
                  <TableCell>
                    {c.consent.marketing ? (
                      <Button label="Record STOP" variant="ghost" className={service.touch} isDisabled={busy} onClick={() => setStopFor(c)} />
                    ) : null}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </VStack>
      )}
        <Text type="supporting" color="inherit" className={css.measure}>
          New: fewer than 2 paid visits. Regular: 2 or more. Lapsed: no paid visit in 30 days. Spend is each visit&apos;s total
          shared between the guests who gave a number. Guests tick offers and bill updates separately at the table, and
          every change is kept.
        </Text>
      </Panel>

      <AlertDialog
        isOpen={stopFor !== undefined}
        onOpenChange={(open) => !open && setStopFor(undefined)}
        title="Record a STOP?"
        description={`${stopFor?.name ?? "This customer"} will stop receiving offers. Bill updates they asked for are not affected. The change goes into the consent ledger.`}
        actionLabel="Stop offers"
        isActionLoading={busy}
        onAction={async () => {
          const c = stopFor;
          if (!c) return;
          const ok = await run(
            () => postJson(`/api/owner/customers/${c.id}/withdraw`, { purpose: "marketing" }),
            "Marketing consent withdrawn. They will not receive campaigns.",
          );
          if (ok) setStopFor(undefined);
        }}
      />
    </VStack>
  );
}
