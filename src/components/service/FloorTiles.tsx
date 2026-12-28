"use client";

import type { ReactNode } from "react";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { formatElapsed, formatINR, TABLE_STATE_LABELS } from "@/domain";
import type { FloorTable } from "@/server/store";
import css from "./service.module.css";

function detail(t: FloorTable, now: number): string {
  const facts = [
    t.openedAt ? `Seated ${formatElapsed(t.openedAt, now)}` : "",
    t.activeOrders > 0 ? `${t.activeOrders} open order${t.activeOrders === 1 ? "" : "s"}` : "",
    t.billDue ? `${formatINR(t.billDue)} due` : "",
  ].filter(Boolean);
  return facts.join(", ") || "Ready for guests";
}

/** Every table in its usual place, coloured by state and with the state in words. */
export function FloorTiles({ floor, now, actions }: { floor: FloorTable[]; now: number; actions?: (table: FloorTable) => ReactNode }) {
  return (
    <VStack as="ul" className={css.floor}>
      {floor.map((t) => (
        <VStack as="li" key={t.table.id} className={`${css.table} ${css[t.state]}`}>
          <HStack hAlign="between" vAlign="start" gap={2}>
            <span className={css.label}>{t.table.label}</span>
            <Text type="supporting" color="inherit">
              {t.table.seats} seats
            </Text>
          </HStack>
          <VStack gap={0}>
            <Text color="inherit" weight="semibold">
              {TABLE_STATE_LABELS[t.state]}
            </Text>
            <Text type="supporting" color="inherit" hasTabularNumbers>
              {detail(t, now)}
            </Text>
          </VStack>
          {actions?.(t)}
        </VStack>
      ))}
    </VStack>
  );
}

/** The floor at a glance for the owner dashboard. */
export function FloorStrip({ floor }: { floor: FloorTable[] }) {
  return (
    <VStack as="ul" className={css.strip}>
      {floor.map((t) => (
        <VStack as="li" key={t.table.id} className={`${css.stripTable} ${css[t.state]}`}>
          <span className={css.stripLabel}>{t.table.label}</span>
          <Text type="supporting" color="inherit">
            {TABLE_STATE_LABELS[t.state]}
          </Text>
        </VStack>
      ))}
    </VStack>
  );
}
