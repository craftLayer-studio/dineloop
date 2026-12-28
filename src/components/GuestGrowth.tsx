"use client";

import { useEffect, useRef, useState } from "react";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Icon } from "@astryxdesign/core/Icon";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { CONSENT_NOTICE, CONSENT_NOTICE_VERSION, CONSENT_TEXT, formatINR, STAMP_REWARD } from "@/domain";
import { postJson } from "@/lib/live";
import type { GuestView } from "@/server/store";
import css from "./guest/guest.module.css";
import type { Run } from "./guest/visit";
import { LoopMark } from "./ui/marks";

interface GrowthProps {
  view: GuestView;
  base: string;
  busy: boolean;
  run: Run;
}

/**
 * Optional phone capture with a DPDP notice and two separate opt-ins that start unticked.
 * Nothing on the menu or bill depends on it. Stamps show only when the restaurant runs loyalty.
 */
export function PhoneCapture({ view, base, busy, run }: GrowthProps) {
  const [isEditing, setIsEditing] = useState(false);
  if (view.growth.customer && !isEditing) return <SavedCard view={view} customer={view.growth.customer} onChange={() => setIsEditing(true)} />;
  return <PhoneForm view={view} base={base} busy={busy} run={run} onSaved={() => setIsEditing(false)} />;
}

function SavedCard({ view, customer, onChange }: { view: GuestView; customer: NonNullable<GuestView["growth"]["customer"]>; onChange: () => void }) {
  const { loyalty, stampsPerCard } = view.growth;
  const choices = [customer.consent.service ? "Bill on WhatsApp" : "No bill on WhatsApp", customer.consent.marketing ? "offers on" : "offers off"].join(", ");
  return (
    <VStack className={`${css.tile} ${loyalty ? css.butter : ""}`}>
      <HStack gap={2} hAlign="between" vAlign="center">
        <h2 className={css.tileTitle}>{loyalty ? "Loyalty card" : "Your number is saved"}</h2>
        {loyalty ? (
          <Text weight="semibold" className={css.num}>
            {customer.stamps} of {stampsPerCard}
          </Text>
        ) : null}
      </HStack>
      {loyalty ? <Stamps count={customer.stamps} of={stampsPerCard} /> : null}
      <Text>
        Saved for {customer.phoneMasked}. {choices}.{loyalty ? ` Every ${stampsPerCard}th paid visit earns ${formatINR(STAMP_REWARD.value)} off.` : ""}
      </Text>
      <Button label="Change my choices" variant="secondary" onClick={onChange} />
    </VStack>
  );
}

function PhoneForm({ view, base, busy, run, onSaved }: GrowthProps & { onSaved: () => void }) {
  const { loyalty, stampsPerCard } = view.growth;
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [service, setService] = useState(false);
  const [marketing, setMarketing] = useState(false);

  return (
    <VStack
      as="form"
      className={css.tile}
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
        if (ok) onSaved();
      }}
    >
      <VStack gap={2}>
        <h2 className={css.tileTitle} id="stay-h">
          {loyalty ? "Collect a stamp for this visit" : "Stay in touch"}
        </h2>
        <Text color="secondary">
          Optional. {loyalty ? `Every ${stampsPerCard}th paid visit earns ${formatINR(STAMP_REWARD.value)} off. ` : ""}Your order works the same without it.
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
        {view.restaurant.name} is responsible for this data. Notice version {CONSENT_NOTICE_VERSION}.{" "}
        {view.restaurant.isDemo
          ? "Messages in this demo are simulated and never sent."
          : "WhatsApp is not connected here yet, so no message is sent for now."}
      </Text>
      <Button type="submit" label="Save my number" variant="secondary" size="lg" isLoading={busy} isDisabled={phone.trim().length < 10} />
    </VStack>
  );
}

function Stamps({ count, of }: { count: number; of: number }) {
  return (
    <VStack className={css.stamps} role="img" aria-label={`${count} of ${of} stamps`}>
      {Array.from({ length: of }, (_, i) => (
        <span key={i} className={`${css.stamp} ${i < count ? css.stampOn : ""}`}>
          {i < count ? <Icon icon={LoopMark} color="inherit" /> : null}
        </span>
      ))}
    </VStack>
  );
}

/** Enter a coupon won earlier (wheel, loyalty or an offer from the restaurant). */
export function CouponCard({ view, base, busy, run, onApplied }: GrowthProps & { onApplied: () => Promise<unknown> }) {
  const [code, setCode] = useState("");
  if (view.growth.coupon) {
    return <Banner status="success" title={`Coupon ${view.growth.coupon.code} applied`} description={view.growth.coupon.label} />;
  }
  return (
    <HStack
      as="form"
      className={`${css.tile} ${css.tileRow}`}
      onSubmit={(e) => {
        e.preventDefault();
        void run(async () => {
          await postJson(`${base}/coupon`, { sessionId: view.session.id, code });
          await onApplied();
        }, "Coupon applied.");
      }}
    >
      <VStack className={css.grow}>
        <TextInput
          label="Coupon code"
          isOptional
          value={code}
          placeholder="JK-AB23CD"
          autoCapitalize="characters"
          onChange={(v) => setCode(v.toUpperCase())}
        />
      </VStack>
      <Button type="submit" label="Apply" variant="secondary" isDisabled={busy || code.trim().length < 6} />
    </HStack>
  );
}

const SPIN_MS = 1300;
const SPIN_STEP_MS = 110;

/** One spin per paid visit; every slice is a coupon for the next visit. The lit slice steps while it spins. */
export function SpinCard({ view, base, busy, run }: GrowthProps) {
  const [spinning, setSpinning] = useState(false);
  const [lit, setLit] = useState(-1);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  const won = view.growth.spin;
  const prizes = view.growth.prizes;

  useEffect(() => () => clearInterval(timer.current), []);

  if (won) {
    return (
      <VStack className={`${css.tile} ${css.lilac}`}>
        <VStack gap={2}>
          <Text type="label">You won</Text>
          <h2 className={css.sheetTitle}>{won.label} on your next visit</h2>
        </VStack>
        <Text className={css.code} aria-label={`Coupon code ${won.code.split("").join(" ")}`}>
          {won.code}
        </Text>
        <Text>
          Use it{won.minBill > 0 ? ` on bills of ${formatINR(won.minBill)} or more` : ""} until{" "}
          {new Date(won.validTo).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" })}.
          {view.growth.customer ? " It is saved to your number." : " Take a screenshot, or save your number below to keep it."}
        </Text>
      </VStack>
    );
  }

  const spin = async () => {
    setSpinning(true);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduced) {
      let i = 0;
      timer.current = setInterval(() => setLit((i = (i + 1) % prizes.length)), SPIN_STEP_MS);
      await new Promise((r) => setTimeout(r, SPIN_MS));
      clearInterval(timer.current);
    }
    await run(() => postJson(`${base}/spin`, { sessionId: view.session.id }));
    setLit(-1);
    setSpinning(false);
  };

  return (
    <VStack className={`${css.tile} ${css.lilac}`}>
      <VStack gap={2}>
        <h2 className={css.tileTitle}>Spin the wheel</h2>
        <Text>One spin per paid visit. Every prize is a coupon for your next visit.</Text>
      </VStack>
      <ul className={css.prizes} aria-label="Prizes">
        {prizes.map((p, i) => (
          <li key={p.id} className={`${css.prize} ${i === lit ? css.prizeOn : ""}`}>
            {p.label}
          </li>
        ))}
      </ul>
      <Button label={spinning ? "Spinning…" : "Spin"} variant="primary" size="lg" isLoading={spinning} isDisabled={busy} onClick={spin} />
    </VStack>
  );
}
