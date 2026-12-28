import { Card } from "@astryxdesign/core/Card";
import { VStack } from "@astryxdesign/core/Stack";
import { formatINR, type Bill } from "@/domain";
import styles from "../ui/dl.module.css";
import css from "./guest.module.css";

/** The bill on the same paper as the order slip. */
export function BillSlip({ bill }: { bill: Bill }) {
  const s = bill.summary;
  return (
    <Card padding={5} className={styles.slip}>
      <VStack gap={3}>
        <h2 className={css.tileTitle}>Bill</h2>
        <hr className={styles.tear} />
        <dl className={css.receipt} aria-label="Bill">
          {s.lines.map((l, i) => (
            <Row
              key={i}
              label={`${l.qty} × ${l.name}${l.variantName === "Regular" ? "" : ` (${l.variantName})`}`}
              amount={formatINR(l.total)}
            />
          ))}
        </dl>
        <hr className={styles.tear} />
        <dl className={css.receipt} aria-label="Total">
          <Row label="Subtotal" amount={formatINR(s.subtotal)} />
          {s.discount ? <Row label={s.discountLabel ?? "Discount"} amount={`−${formatINR(s.discount)}`} /> : null}
          <Row label={`GST ${s.taxPercent}%`} amount={formatINR(s.tax)} />
          {s.tip > 0 ? <Row label={`Tip ${s.tipPercent}%`} amount={formatINR(s.tip)} /> : null}
          <Row label="Total" amount={formatINR(s.total)} isTotal />
        </dl>
      </VStack>
    </Card>
  );
}

function Row({ label, amount, isTotal = false }: { label: string; amount: string; isTotal?: boolean }) {
  return (
    <>
      <dt className={isTotal ? css.receiptTotal : undefined}>{label}</dt>
      <dd className={isTotal ? css.receiptTotal : undefined}>{amount}</dd>
    </>
  );
}
