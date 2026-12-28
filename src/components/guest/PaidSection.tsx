"use client";

import { useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { ToggleButton, ToggleButtonGroup } from "@astryxdesign/core/ToggleButton";
import { StarIcon as StarOutline } from "@heroicons/react/24/outline";
import { StarIcon as StarSolid } from "@heroicons/react/24/solid";
import { formatINR, type Bill } from "@/domain";
import { postJson } from "@/lib/live";
import type { GuestView } from "@/server/store";
import { PhoneCapture, SpinCard } from "../GuestGrowth";
import css from "./guest.module.css";
import type { Run } from "./visit";

const RATINGS = [1, 2, 3, 4, 5] as const;
/** Ratings up to this one also become a follow-up for the owner. The server decides; this is only for the text. */
const OWNER_FOLLOWS_UP = 3;

/** After the bill is settled: thanks, the spin, the loyalty card and the review. */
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
  return (
    <VStack as="section" aria-label="Paid" gap={4}>
      <VStack className={`${css.tile} ${css.mint}`} role="status">
        <Text>{view.restaurant.isDemo ? "Paid. This payment was simulated." : "Paid. Staff have confirmed it."}</Text>
        <p className={css.figure}>{formatINR(bill.summary.total)}</p>
        <Text>
          Thank you for eating at {view.restaurant.name}.
          {bill.receiptEmail ? ` Receipt address saved: ${bill.receiptEmail} (the demo does not send email).` : ""}
        </Text>
      </VStack>
      {view.growth.reward ? (
        <VStack className={`${css.tile} ${css.butter}`} role="status">
          <h2 className={css.tileTitle}>Your stamp card is full: {view.growth.reward.label}</h2>
          <p className={css.figure}>{view.growth.reward.code}</p>
          <Text>
            Take a screenshot of this code. Enter it on the bill of your next visit, before{" "}
            {new Date(view.growth.reward.validTo).toLocaleDateString("en-IN", { day: "numeric", month: "long", timeZone: "Asia/Kolkata" })}.
          </Text>
        </VStack>
      ) : null}
      {view.growth.loyalty || view.growth.spin ? <SpinCard view={view} base={base} busy={busy} run={run} /> : null}
      <Review view={view} base={base} busy={busy} run={run} />
      <PhoneCapture view={view} base={base} busy={busy} run={run} />
      <Button label="Start a new visit at this table" variant="ghost" onClick={onNewVisit} />
    </VStack>
  );
}

function Review({ view, base, busy, run }: { view: GuestView; base: string; busy: boolean; run: Run }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");

  if (view.review) return <Reviewed rating={view.review.rating} googleReviewUrl={view.growth.googleReviewUrl} />;
  return (
    <VStack className={css.tile}>
      <h2 className={css.tileTitle}>How was it?</h2>
      <ToggleButtonGroup label="Rating out of 5" className={css.stars} value={rating ? String(rating) : null} onChange={(v) => setRating(v ? Number(v) : 0)}>
        {RATINGS.map((n) => (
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
      <Button
        label="Send review"
        variant="primary"
        size="lg"
        isLoading={busy}
        isDisabled={rating === 0}
        onClick={() => run(() => postJson(`${base}/review`, { sessionId: view.session.id, rating, comment }), "Review saved.")}
      />
    </VStack>
  );
}

/** Every guest gets the same Google link, whatever they rated. A low rating also reaches the owner. */
function Reviewed({ rating, googleReviewUrl }: { rating: number; googleReviewUrl?: string }) {
  return (
    <VStack className={css.tile}>
      <h2 className={css.tileTitle}>Thanks for the review</h2>
      <HStack gap={1} role="img" aria-label={`${rating} out of 5 stars`}>
        {RATINGS.map((n) => (
          <Icon key={n} icon={n <= rating ? StarSolid : StarOutline} size="lg" color={n <= rating ? "accent" : "secondary"} />
        ))}
      </HStack>
      <Text>{rating <= OWNER_FOLLOWS_UP ? "Sorry it was not better. The owner has your feedback and can put it right." : "Good to hear. The restaurant has your review."}</Text>
      {googleReviewUrl ? (
        <Button label="Post a review on Google" variant="secondary" size="lg" href={googleReviewUrl} target="_blank" rel="noopener noreferrer" />
      ) : null}
    </VStack>
  );
}
