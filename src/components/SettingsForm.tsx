"use client";

import { useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useRun } from "./ui/useRun";

export function SettingsForm({
  googleReviewUrl,
  taxPercent,
  upiVpa,
  isDemo,
}: {
  googleReviewUrl: string;
  taxPercent: number;
  upiVpa: string;
  isDemo: boolean;
}) {
  const [url, setUrl] = useState(googleReviewUrl);
  const [tax, setTax] = useState(String(taxPercent));
  const [vpa, setVpa] = useState(upiVpa);
  const { busy, run } = useRun();
  return (
    <Card padding={5} maxWidth={720}>
      <VStack
        as="form"
        gap={4}
        aria-labelledby="review-h"
        onSubmit={(e) => {
          e.preventDefault();
          void run(async () => {
            const taxPercentValue = Number(tax);
            if (tax.trim() === "" || !Number.isFinite(taxPercentValue)) throw new Error("GST percent must be a number");
            const res = await fetch("/api/owner/settings", {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                googleReviewUrl: url.trim() || null,
                taxPercent: taxPercentValue,
                upiVpa: vpa.trim(),
              }),
            });
            const json = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(typeof json.error === "string" ? json.error : "Could not save");
          }, "Saved.");
        }}
      >
        <VStack gap={1}>
          <Heading level={2} id="review-h">
            Review funnel
          </Heading>
          <Text color="secondary">
            After paying, guests who give 4 or 5 stars are invited to post on Google with this link. 1 to 3 stars stay
            private and appear on your Today screen so you can follow up.
          </Text>
        </VStack>
        <TextInput
          label="Google review link"
          htmlName="googleReviewUrl"
          type="url"
          inputMode="url"
          placeholder="https://g.page/r/…/review"
          description={`Find it in Google Business Profile under “Ask for reviews”.${isDemo ? " The demo uses a placeholder link." : ""}`}
          value={url}
          onChange={setUrl}
        />
        <VStack gap={1}>
          <Heading level={2} id="bill-h">
            Billing
          </Heading>
          <Text color="secondary">
            GST is added to the bill after discounts. Guests pay the UPI ID below from their phone.
            {isDemo ? " The demo UPI handle is a placeholder: never pay to it." : ""}
          </Text>
        </VStack>
        <TextInput
          label="GST percent"
          htmlName="taxPercent"
          inputMode="decimal"
          placeholder="5"
          description="Typical restaurant GST is 5% without input tax credit, or 18% with it."
          value={tax}
          onChange={setTax}
        />
        <TextInput
          label="UPI ID"
          htmlName="upiVpa"
          placeholder="name@bank"
          description="Guests see a pay button and QR for this handle."
          value={vpa}
          onChange={setVpa}
        />
        <HStack>
          <Button type="submit" label="Save" variant="primary" isLoading={busy} />
        </HStack>
      </VStack>
    </Card>
  );
}
