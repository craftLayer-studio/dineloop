"use client";

import { Button } from "@astryxdesign/core/Button";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { formatINR, PAYMENT_METHOD_LABELS, type PaymentMethod } from "@/domain";
import { postJson } from "@/lib/live";
import type { FloorTable } from "@/server/store";
import { ConfirmButton } from "./ConfirmButton";
import css from "./service.module.css";

const COUNTER_METHODS = ["cash", "upi", "card"] as const satisfies readonly PaymentMethod[];

/** "in cash", "by UPI", "by card". */
export function byMethod(method: PaymentMethod): string {
  if (method === "cash") return "in cash";
  return `by ${method === "upi" ? "UPI" : PAYMENT_METHOD_LABELS[method].toLowerCase()}`;
}

type Share = NonNullable<FloorTable["unpaidShares"]>[number];
type Run = (fn: () => Promise<unknown>, ok?: string) => Promise<boolean>;

/** The unpaid shares of one table. Nothing here is paid until staff say the money is in. */
export function BillShares({ table, busy, run }: { table: FloorTable; busy: boolean; run: Run }) {
  const { sessionId, unpaidShares = [] } = table;
  const label = table.table.label;
  if (!sessionId || unpaidShares.length === 0) return null;
  const settle = (share: Share, body: { action: "confirm"; method: PaymentMethod; amount: number } | { action: "reject" }, ok: string) =>
    run(() => postJson(`/api/staff/tables/${table.table.id}/payments`, { ...body, sessionId, partIndex: share.index }), ok);
  const nameOf = (share: Share) => (unpaidShares.length > 1 ? `Share ${share.index + 1}` : "Whole bill");

  return (
    <VStack as="ul" className={css.cards} aria-label={`Table ${label}, unpaid`}>
      {unpaidShares.map((share) =>
        share.claimed ? (
          <VStack as="li" key={share.index} className={`${css.card} ${css.claimed}`}>
            <VStack gap={0}>
              <Text color="inherit" weight="semibold">
                Guest says paid {byMethod(share.claimed)}, {formatINR(share.amount)}
              </Text>
              <Text type="supporting" color="inherit">
                {nameOf(share)}. Check that the money arrived before you confirm.
              </Text>
            </VStack>
            <HStack gap={2} wrap="wrap">
              <Button
                label={`Confirm ${formatINR(share.amount)}`}
                variant="primary"
                className={`${css.touch} ${css.grow}`}
                isDisabled={busy}
                onClick={() => void settle(share, { action: "confirm", method: share.claimed!, amount: share.amount }, `Table ${label}: ${formatINR(share.amount)} confirmed.`)}
              />
              <Button
                label="Not received"
                variant="secondary"
                className={`${css.touch} ${css.grow}`}
                isDisabled={busy}
                onClick={() => void settle(share, { action: "reject" }, `Table ${label}: marked as not received. The guest can pay again.`)}
              />
            </HStack>
          </VStack>
        ) : (
          <VStack as="li" key={share.index} className={css.card}>
            <HStack hAlign="between" vAlign="center" gap={3}>
              <Text color="inherit">{nameOf(share)}</Text>
              <span className={css.amount}>{formatINR(share.amount)}</span>
            </HStack>
            <HStack gap={2}>
              {COUNTER_METHODS.map((method) => (
                <ConfirmButton
                  key={method}
                  label={PAYMENT_METHOD_LABELS[method]}
                  aria-label={`${PAYMENT_METHOD_LABELS[method]}, ${formatINR(share.amount)}, table ${label}`}
                  variant="secondary"
                  className={css.touch}
                  width="100%"
                  isDisabled={busy}
                  title={`Got ${formatINR(share.amount)} ${byMethod(method)}?`}
                  description={`Table ${label}, ${nameOf(share).toLowerCase()}. Confirm only when you have the money. This is recorded with your name.`}
                  actionLabel={`Yes, ${formatINR(share.amount)} received`}
                  onConfirm={() => settle(share, { action: "confirm", method, amount: share.amount }, `Table ${label}: ${formatINR(share.amount)} ${byMethod(method)} recorded.`)}
                />
              ))}
            </HStack>
          </VStack>
        ),
      )}
    </VStack>
  );
}
