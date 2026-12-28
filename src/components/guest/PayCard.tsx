"use client";

import { useState } from "react";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { RadioList, RadioListItem } from "@astryxdesign/core/RadioList";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { buildUpiUri, formatINR, isValidVpa, PAYMENT_METHOD_LABELS, type Bill, type BillPart, type PaymentMethod } from "@/domain";
import { postJson } from "@/lib/live";
import type { GuestView } from "@/server/store";
import css from "./guest.module.css";
import { paymentMethods, shareState } from "./logic";
import { useApiBase, type Run } from "./visit";

/**
 * Pay one share. In the demo a tap simulates the payment. At a real restaurant a tap only tells staff to look:
 * the share stays unpaid until they confirm the money arrived.
 */
export function PayCard({ view, bill, refused, busy, run }: { view: GuestView; bill: Bill; refused: number[]; busy: boolean; run: Run }) {
  const base = useApiBase();
  const { isDemo, upiVpa } = view.restaurant;
  const hasUpi = isValidVpa(upiVpa);
  const methods = paymentMethods({ isDemo, hasUpi });
  const [chosen, setMethod] = useState<PaymentMethod>(methods[0]);
  const [email, setEmail] = useState("");
  const [selected, setSelected] = useState<number>();
  const due = bill.parts.filter((p) => shareState(p) === "due");
  const part = due.find((p) => p.index === selected) ?? due[0];
  // The restaurant can add or remove its UPI ID while this page is open.
  const method = methods.includes(chosen) ? chosen : methods[0];
  if (!part) return null;

  const pay = () =>
    run(
      () =>
        postJson(`${base}/bill/pay`, {
          sessionId: view.session.id,
          partIndex: part.index,
          amount: part.amount,
          method,
          receiptEmail: email.trim() || undefined,
        }),
      isDemo ? `Share ${part.index + 1} paid (simulated).` : "Staff will check that your payment arrived.",
    );

  return (
    <VStack className={css.tile}>
      <h2 className={css.tileTitle}>{isDemo || hasUpi ? "Pay at the table" : "Pay at the counter"}</h2>
      {refused.length > 0 ? (
        <Banner
          status="error"
          title={refused.length === 1 && bill.parts.length === 1 ? "Staff could not find your payment" : `Staff could not find the payment for share ${refused.map((i) => i + 1).join(", ")}`}
          description="Check your payment app first. If the money left your account, show it to your waiter. If it did not, pay again below."
        />
      ) : null}
      {bill.parts.length > 1 ? <Shares bill={bill} selected={part.index} onSelect={setSelected} /> : null}
      <VStack gap={2}>
        <Text type="label">How are you paying?</Text>
        <SegmentedControl label="How are you paying?" size="lg" layout="fill" value={method} onChange={(v) => setMethod(v as PaymentMethod)}>
          {methods.map((m) => (
            <SegmentedControlItem key={m} value={m} label={m === "bank_transfer" ? "Bank" : PAYMENT_METHOD_LABELS[m]} />
          ))}
        </SegmentedControl>
      </VStack>
      {isDemo ? <DemoHelp method={method} /> : <RealHelp method={method} vpa={upiVpa} />}
      {method === "upi" && hasUpi && part.amount > 0 ? <Button label={`Open UPI app, ${formatINR(part.amount)}`} variant="secondary" size="lg" width="100%" href={upiLink(view, bill, part)} /> : null}
      {isDemo ? (
        <TextInput
          label="Email for the receipt"
          isOptional
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          description="Stored with the bill. The demo does not send email."
          value={email}
          onChange={setEmail}
        />
      ) : null}
      <VStack gap={2}>
        <Button
          label={isDemo ? `Mark paid (simulated), ${formatINR(part.amount)}` : `I have paid ${formatINR(part.amount)}`}
          variant="primary"
          size="lg"
          width="100%"
          isLoading={busy}
          onClick={pay}
        />
        {isDemo ? null : (
          <Text type="supporting" color="secondary">
            Tap after you have paid. Staff check that the money arrived before the bill closes.
          </Text>
        )}
      </VStack>
    </VStack>
  );
}

function upiLink(view: GuestView, bill: Bill, part: BillPart): string {
  return buildUpiUri({
    vpa: view.restaurant.upiVpa,
    payeeName: view.restaurant.name,
    amount: part.amount,
    note: `Table ${view.table.label} share ${part.index + 1}`,
    reference: `${bill.id}-${part.index + 1}`,
  });
}

function Shares({ bill, selected, onSelect }: { bill: Bill; selected: number; onSelect: (index: number) => void }) {
  const note = (p: BillPart) => {
    if (p.payment) return `Paid by ${PAYMENT_METHOD_LABELS[p.payment.method]}`;
    return p.claimed ? "Waiting for staff to check" : undefined;
  };
  return (
    <RadioList label="Which share are you paying?" value={String(selected)} onChange={(v) => onSelect(Number(v))}>
      {bill.parts.map((p) => (
        <RadioListItem
          key={p.index}
          value={String(p.index)}
          isDisabled={shareState(p) !== "due"}
          label={`Share ${p.index + 1}`}
          description={note(p)}
          endContent={<Text className={css.price}>{formatINR(p.amount)}</Text>}
        />
      ))}
    </RadioList>
  );
}

function RealHelp({ method, vpa }: { method: PaymentMethod; vpa: string }) {
  if (method === "upi") {
    return (
      <VStack gap={1}>
        <Text>The button opens your UPI app with the amount filled in. You can also pay this UPI ID:</Text>
        <Text weight="semibold">{vpa}</Text>
      </VStack>
    );
  }
  return <Text>{method === "card" ? "Pay by card at the counter, or ask your waiter for the card machine." : "Pay at the counter, or hand the cash to your waiter."}</Text>;
}

const DEMO_HELP: Record<PaymentMethod, string> = {
  upi: "At a real table this opens GPay, PhonePe, Paytm or BHIM with the amount filled in.",
  card: "Card payment is simulated in this demo.",
  cash: "Cash is simulated too: the demo records it when you tap.",
  bank_transfer: "The demo has no real bank account. The transfer is simulated.",
};

function DemoHelp({ method }: { method: PaymentMethod }) {
  return (
    <VStack gap={3}>
      <Text>{DEMO_HELP[method]}</Text>
      {method === "upi" ? (
        <Banner status="warning" title="Demo UPI ID" description="Do not complete a real payment. Use the button below to simulate it." collapsible={false} />
      ) : null}
    </VStack>
  );
}
