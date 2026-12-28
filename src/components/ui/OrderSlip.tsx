"use client";

import type { ReactNode } from "react";
import { Badge } from "@astryxdesign/core/Badge";
import { Card } from "@astryxdesign/core/Card";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { ORDER_STATUS_LABELS, type OrderStatus } from "@/domain";
import { ORDER_BADGE } from "./status";
import styles from "./dl.module.css";

export interface SlipLine {
  qty: number;
  name: string;
  variantName: string;
  note?: string;
}

/**
 * The order slip (KOT): table and order number, status, a tear line, then the dishes with tabular quantities.
 * The same slip is the guest's receipt of what they ordered, the waiter's ticket and the kitchen's ticket.
 */
export function OrderSlip({
  title,
  status,
  meta,
  lines,
  size = "md",
  footer,
  tone,
}: {
  title: string;
  status?: OrderStatus;
  meta?: ReactNode;
  lines: SlipLine[];
  size?: "md" | "lg";
  footer?: ReactNode;
  tone?: ReactNode;
}) {
  const big = size === "lg";
  return (
    <Card className={styles.slip} padding={big ? 4 : 3}>
      <VStack gap={big ? 3 : 2}>
        <HStack gap={2} hAlign="between" vAlign="center" wrap="wrap">
          <Text type="large" weight="bold" size={big ? "xl" : "lg"} className={styles.wordmark}>
            {title}
          </Text>
          <HStack gap={1.5} vAlign="center">
            {tone}
            {status ? <Badge label={ORDER_STATUS_LABELS[status]} variant={ORDER_BADGE[status]} /> : null}
          </HStack>
        </HStack>
        {meta ? <Text type="supporting">{meta}</Text> : null}
        <hr className={styles.tear} />
        <VStack as="ul" gap={big ? 2 : 1}>
          {lines.map((l, i) => (
            <HStack as="li" key={i} gap={2} vAlign="start">
              <Text weight="bold" size={big ? "xl" : "base"} className={styles.qty}>
                {l.qty}×
              </Text>
              <VStack gap={0}>
                <Text size={big ? "xl" : "base"} weight={big ? "semibold" : "normal"}>
                  {l.name}
                  {l.variantName !== "Regular" ? ` (${l.variantName})` : ""}
                </Text>
                {l.note ? (
                  <Text type="supporting" color="accent" size={big ? "base" : undefined}>
                    Note: {l.note}
                  </Text>
                ) : null}
              </VStack>
            </HStack>
          ))}
        </VStack>
        {footer ? <HStack gap={2} wrap="wrap">{footer}</HStack> : null}
      </VStack>
    </Card>
  );
}
