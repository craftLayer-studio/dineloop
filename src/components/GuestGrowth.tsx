"use client";

import { useEffect, useRef, useState } from "react";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import { ToggleButton, ToggleButtonGroup } from "@astryxdesign/core/ToggleButton";
import { StarIcon as StarOutline } from "@heroicons/react/24/outline";
import { StarIcon as StarSolid } from "@heroicons/react/24/solid";
import { type Bill, CONSENT_NOTICE, CONSENT_NOTICE_VERSION, CONSENT_TEXT, formatINR } from "@/domain";
import { postJson } from "@/lib/live";
import type { GuestView } from "@/server/store";
import type { Run } from "./GuestApp";
import styles from "./ui/dl.module.css";

/**
 * Optional phone capture with a DPDP notice and two separate opt-ins that start unticked.
 * Nothing on the menu or bill depends on it.
 */
export function PhoneCapture({ view, base, busy, run }: { view: GuestView; base: string; busy: boolean; run: Run }) {
  const linked = view.growth.customer;
  const [open, setOpen] = useState(false);
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [service, setService] = useState(false);
  const [marketing, setMarketing] = useState(false);

  if (linked && !open) {
    return (
      <Card padding={4} className={styles.fieldSoft}>
        <VStack gap={3}>
          <HStack gap={2} hAlign="between" vAlign="center">
            <Heading level={2}>Loyalty card</Heading>
            <Text type="supporting" className={styles.num}>
              {linked.stamps} of {view.growth.stampsPerCard}
            </Text>
          </HStack>
          <Stamps count={linked.stamps} of={view.growth.stampsPerCard} />
          <Text type="supporting">
            Saved for {linked.phoneMasked}
            {linked.consent.service ? " · bill on WhatsApp" : ""}
            {linked.consent.marketing ? " · offers on" : " · no offers"}. Every {view.growth.stampsPerCard}th paid visit
            earns {formatINR(15000)} off.
          </Text>
          <HStack>
            <Button label="Change my choices" variant="ghost" size="sm" onClick={() => setOpen(true)} />
          </HStack>
        </VStack>
      </Card>
    );
  }

  return (
    <Card padding={4}>
      <VStack
        as="form"
        gap={3}
        aria-labelledby="stay-h"
        onSubmit={async (e) => {
          e.preventDefault();
          const ok = await run(
            () =>
              postJson(`${base}/customer`, {
                sessionId: view.session.id,
                phone,
                name: name.trim() || undefined,
                consentService: service,
                consentMarketing: marketing,
              }),
            "Saved. Thank you!",
          );
          if (ok) setOpen(false);
        }}
      >
        <VStack gap={1}>
          <Heading level={2} id="stay-h">
            Collect a stamp for this visit
          </Heading>
          <Text color="secondary">
            Optional. Every {view.growth.stampsPerCard}th paid visit earns {formatINR(15000)} off. Your order works the
            same without it.
          </Text>
        </VStack>
        <TextInput
          label="Mobile number"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="98765 43210"
          value={phone}
          onChange={setPhone}
          isRequired
        />
        <TextInput label="Name" isOptional autoComplete="given-name" value={name} onChange={setName} />
        <Text type="supporting">{CONSENT_NOTICE}</Text>
        <CheckboxInput label={CONSENT_TEXT.service} value={service} onChange={setService} />
        <CheckboxInput label={CONSENT_TEXT.marketing} value={marketing} onChange={setMarketing} />
        <Text type="supporting">
          {view.restaurant.name} is responsible for this data. Notice version {CONSENT_NOTICE_VERSION}. Messages in this
          demo are simulated and never sent.
        </Text>
        <Button type="submit" label="Save my number" variant="primary" isLoading={busy} isDisabled={phone.trim().length < 10} />
      </VStack>
    </Card>
  );
}

function Stamps({ count, of }: { count: number; of: number }) {
  return (
    <HStack gap={1} role="img" aria-label={`${count} of ${of} stamps`}>
      {Array.from({ length: of }, (_, i) => (
        <Icon key={i} icon={i < count ? StarSolid : StarOutline} size="lg" color={i < count ? "accent" : "secondary"} />
      ))}
    </HStack>
  );
}

/** Enter a coupon won earlier (wheel, loyalty or a WhatsApp offer). */
export function CouponCard({
  view,
  base,
  busy,
  run,
  onApplied,
}: {
  view: GuestView;
  base: string;
  busy: boolean;
  run: Run;
  onApplied: () => Promise<unknown>;
}) {
  const [code, setCode] = useState("");
  if (view.growth.coupon) {
    return <Banner status="success" title={`Coupon ${view.growth.coupon.code} applied`} description={view.growth.coupon.label} />;
  }
  return (
    <Card padding={4}>
      <HStack
        as="form"
        gap={2}
        vAlign="end"
        onSubmit={(e) => {
          e.preventDefault();
          void run(async () => {
            await postJson(`${base}/coupon`, { sessionId: view.session.id, code });
            await onApplied();
          }, "Coupon applied.");
        }}
      >
        <TextInput
          label="Coupon code"
          isOptional
          value={code}
          placeholder="JK-AB23CD"
          autoCapitalize="characters"
          onChange={(v) => setCode(v.toUpperCase())}
        />
        <Button type="submit" label="Apply" variant="secondary" isDisabled={busy || code.trim().length < 6} />
      </HStack>
    </Card>
  );
}

/** One spin per paid visit; every slice is a coupon for the next visit. The lit slice steps while it spins. */
export function SpinCard({ view, base, busy, run }: { view: GuestView; base: string; busy: boolean; run: Run }) {
  const [spinning, setSpinning] = useState(false);
  const [lit, setLit] = useState(-1);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  const won = view.growth.spin;
  const prizes = view.growth.prizes;

  useEffect(() => () => clearInterval(timer.current), []);

  if (won) {
    return (
      <Card padding={5} className={styles.field}>
        <VStack gap={2}>
          <Text type="label" color="inherit">
            You won
          </Text>
          <Heading level={2}>{won.label} on your next visit</Heading>
          <Text className={styles.code} aria-label={`Coupon code ${won.code.split("").join(" ")}`}>
            {won.code}
          </Text>
          <Text color="inherit">
            Use it{won.minBill > 0 ? ` on bills of ${formatINR(won.minBill)} or more` : ""} until{" "}
            {new Date(won.validTo).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" })}.
            {view.growth.customer ? " It is saved to your number." : " Take a screenshot, or save your number below to keep it."}
          </Text>
        </VStack>
      </Card>
    );
  }

  const spin = async () => {
    setSpinning(true);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduced) {
      let i = 0;
      timer.current = setInterval(() => setLit((i = (i + 1) % prizes.length)), 110);
      await new Promise((r) => setTimeout(r, 1300));
      clearInterval(timer.current);
    }
    await run(() => postJson(`${base}/spin`, { sessionId: view.session.id }));
    setLit(-1);
    setSpinning(false);
  };

  return (
    <Card padding={4}>
      <VStack gap={3}>
        <VStack gap={1}>
          <Heading level={2}>Spin the wheel</Heading>
          <Text color="secondary">One spin per paid visit. Every prize is a coupon for your next visit.</Text>
        </VStack>
        <Grid columns={{ minWidth: 96 }} gap={2} role="list" aria-label="Prizes">
          {prizes.map((p, i) => (
            <Card key={p.id} padding={3} variant="muted" role="listitem" className={`${styles.prize} ${i === lit ? styles.prizeOn : ""}`}>
              <Text weight="semibold" color="inherit">
                {p.label}
              </Text>
            </Card>
          ))}
        </Grid>
        <Button label={spinning ? "Spinning…" : "Spin"} variant="primary" size="lg" isLoading={spinning} isDisabled={busy} onClick={spin} />
      </VStack>
    </Card>
  );
}

/** After the bill is settled: thanks, the spin, the loyalty card and the review funnel. */
export function PaidSection({
  view,
  bill,
  base,
  busy,
  run,
  onNewVisit,
}: {
  view: GuestView;
  bill: Bill;
  base: string;
  busy: boolean;
  run: Run;
  onNewVisit: () => void;
}) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  return (
    <VStack as="section" aria-label="Paid" gap={4}>
      <Banner
        status="success"
        title="Paid. Thank you!"
        description={`${formatINR(bill.summary.total)} settled${bill.receiptEmail ? `. Receipt address saved: ${bill.receiptEmail} (not sent in the demo).` : "."}`}
      />
      <SpinCard view={view} base={base} busy={busy} run={run} />
      <PhoneCapture view={view} base={base} busy={busy} run={run} />
      {view.review ? (
        <Card padding={4}>
          <VStack gap={2}>
            <Heading level={2}>Thanks for the review</Heading>
            <Stamps count={view.review.rating} of={5} />
            {view.review.rating >= 4 && view.growth.googleReviewUrl ? (
              <>
                <Text>Glad you enjoyed it. Would you share that on Google? It helps a small restaurant a lot.</Text>
                <HStack>
                  <Button label="Post a Google review" variant="primary" href={view.growth.googleReviewUrl} target="_blank" rel="noopener noreferrer" />
                </HStack>
              </>
            ) : null}
            {view.review.rating <= 3 ? (
              <Text color="secondary">Sorry it was not great. Your feedback went privately to the owner, who will look into it.</Text>
            ) : null}
          </VStack>
        </Card>
      ) : (
        <Card padding={4}>
          <VStack gap={3}>
            <Heading level={2}>How was it?</Heading>
            <ToggleButtonGroup label="Rating out of 5" value={rating ? String(rating) : null} onChange={(v) => setRating(v ? Number(v) : 0)}>
              {[1, 2, 3, 4, 5].map((n) => (
                <ToggleButton
                  key={n}
                  value={String(n)}
                  label={`${n} ${n === 1 ? "star" : "stars"}`}
                  isIconOnly
                  icon={<Icon icon={n <= rating ? StarSolid : StarOutline} color={n <= rating ? "accent" : "secondary"} />}
                />
              ))}
            </ToggleButtonGroup>
            <TextArea label="Anything to add?" isOptional rows={2} maxLength={500} value={comment} onChange={setComment} />
            <HStack>
              <Button
                label="Send review"
                variant="primary"
                isLoading={busy}
                isDisabled={rating === 0}
                onClick={() => run(() => postJson(`${base}/review`, { sessionId: view.session.id, rating, comment }), "Review saved.")}
              />
            </HStack>
          </VStack>
        </Card>
      )}
      <Button label="Start a new visit at this table" variant="ghost" onClick={onNewVisit} />
    </VStack>
  );
}
