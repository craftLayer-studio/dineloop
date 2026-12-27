"use client";

import { useState } from "react";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { formatINR, formatIndianMobile, SEGMENT_LABELS, type Segment } from "@/domain";
import { postJson, useLive } from "@/lib/live";
import type { CustomerRow } from "@/server/store";
import { useRun } from "./ui/useRun";
import styles from "./ui/dl.module.css";

type Row = Omit<CustomerRow, "optOutToken">;

const SEGMENT_BADGE: Record<Segment, "info" | "success" | "warning"> = { new: "info", regular: "success", lapsed: "warning" };

const date = (ms?: number) =>
  ms === undefined ? "–" : new Date(ms).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

/** CRM: guests who shared their number at the table, with visits, spend, stamps and consent. */
export function CustomersApp() {
  const live = useLive<{ customers: Row[]; now: number }>("/api/owner/customers", 15_000);
  const [segment, setSegment] = useState<Segment | "all">("all");
  const [stopFor, setStopFor] = useState<Row>();
  const { busy, run } = useRun(live.refresh);
  const all = live.data?.customers ?? [];
  const shown = all.filter((c) => segment === "all" || c.segment === segment);
  const countOf = (s: Segment | "all") => (s === "all" ? all.length : all.filter((c) => c.segment === s).length);

  return (
    <VStack gap={4}>
      <HStack gap={3} hAlign="between" vAlign="center" wrap="wrap">
        <SegmentedControl label="Segment" value={segment} onChange={(v) => setSegment(v as Segment | "all")}>
          {(["all", "new", "regular", "lapsed"] as const).map((s) => (
            <SegmentedControlItem key={s} value={s} label={`${s === "all" ? "All" : SEGMENT_LABELS[s]}${live.data ? ` ${countOf(s)}` : ""}`} />
          ))}
        </SegmentedControl>
        <Button label="Send an offer" variant="primary" href="/owner/campaigns" />
      </HStack>

      {!live.data ? (
        <Skeleton height={240} />
      ) : shown.length === 0 ? (
        <EmptyState
          title="No customers in this segment yet"
          description="Guests appear here when they save their number at the table after ordering."
        />
      ) : (
        <VStack className={styles.scrollX}>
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
                      <Text type="supporting" className={styles.num}>
                        {formatIndianMobile(c.phone)}
                      </Text>
                    </VStack>
                  </TableCell>
                  <TableCell>
                    <Badge label={SEGMENT_LABELS[c.segment]} variant={SEGMENT_BADGE[c.segment]} />
                  </TableCell>
                  <TableCell>
                    <Text className={styles.num}>{c.stats.visits}</Text>
                  </TableCell>
                  <TableCell>
                    <Text className={styles.num}>{formatINR(c.stats.spend)}</Text>
                  </TableCell>
                  <TableCell>
                    <Text className={styles.num}>{date(c.stats.lastVisitAt)}</Text>
                  </TableCell>
                  <TableCell>
                    <Text className={styles.num}>{c.stamps}/5</Text>
                  </TableCell>
                  <TableCell>
                    <HStack gap={1} wrap="wrap">
                      {c.consent.service ? <Badge label="Bill updates" variant="neutral" /> : null}
                      {c.consent.marketing ? <Badge label="Offers" variant="success" /> : null}
                      {!c.consent.service && !c.consent.marketing ? <Text type="supporting">None</Text> : null}
                    </HStack>
                  </TableCell>
                  <TableCell>
                    {c.consent.marketing ? (
                      <Button label="Record STOP" size="sm" variant="ghost" isDisabled={busy} onClick={() => setStopFor(c)} />
                    ) : null}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </VStack>
      )}
      <Text type="supporting" className={styles.measure}>
        Segments: new (fewer than 2 paid visits), regular (2 or more), lapsed (no paid visit in 30 days). Spend is each
        visit&apos;s total shared between the guests who gave a number. Consent comes from separate opt-ins at the table;
        every change is kept in an append-only consent ledger.
      </Text>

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
