"use client";

import { useState } from "react";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { List, ListItem } from "@astryxdesign/core/List";
import { Selector } from "@astryxdesign/core/Selector";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useToast } from "@astryxdesign/core/Toast";
import {
  CAMPAIGN_TEMPLATES,
  formatINR,
  parseRupees,
  renderTemplate,
  SEGMENT_LABELS,
  type CampaignAudience,
  type CampaignTemplate,
} from "@/domain";
import { postJson, useLive } from "@/lib/live";
import type { CampaignResult } from "@/server/store";
import { useRun } from "./ui/useRun";
import styles from "./ui/dl.module.css";

interface Data {
  results: CampaignResult[];
  outbox: { id: string; category: string; to: string; body: string; status: string; adapter: string; at: number }[];
  reachable: Record<CampaignAudience, number>;
  now: number;
}

const when = (ms: number) =>
  new Date(ms).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

const audienceLabel = (a: string) => (a === "all" ? "Everyone" : SEGMENT_LABELS[a as keyof typeof SEGMENT_LABELS] ?? a);

/** WhatsApp offers to marketing-consented customers through the simulated adapter, with results and the outbox. */
export function CampaignsApp() {
  const live = useLive<Data>("/api/owner/campaigns", 10_000);
  const [template, setTemplate] = useState<CampaignTemplate>("winback");
  const [audience, setAudience] = useState<CampaignAudience>(CAMPAIGN_TEMPLATES.winback.defaultAudience);
  const [offerKind, setOfferKind] = useState<"percent" | "flat">("percent");
  const [offer, setOffer] = useState("10");
  const [detail, setDetail] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [offerError, setOfferError] = useState<string>();
  const { busy, run } = useRun(live.refresh);
  const toast = useToast();
  const data = live.data;

  const offerValue = offerKind === "percent" ? Number(offer) : parseRupees(offer);
  const offerText = offerKind === "percent" ? `${offer || "?"}% off` : `${offerValue ? formatINR(offerValue) : "₹?"} off`;
  const preview = renderTemplate(CAMPAIGN_TEMPLATES[template].body, {
    name: "Priya",
    restaurant: "your restaurant",
    offer: offerText,
    code: "JK-XXXXXX",
    detail: detail || "something special",
  });
  const reach = data?.reachable[audience] ?? 0;
  const needsDetail = template === "new_dish" || template === "event";

  const review = () => {
    if (!offerValue || !Number.isInteger(offerValue)) {
      setOfferError("Enter the offer as a whole percent, or rupees for a flat amount.");
      return;
    }
    setOfferError(undefined);
    setConfirm(true);
  };

  return (
    <VStack gap={6}>
      <Banner
        status="info"
        title="Simulated WhatsApp"
        description="Messages land in the outbox below and never reach a phone. Only customers who ticked “offers” receive campaigns, and every message carries an opt-out link."
        collapsible={false}
      />

      <Grid columns={{ minWidth: 340, max: 2 }} gap={6}>
        <Card padding={5}>
          <VStack
            as="form"
            gap={4}
            aria-labelledby="new-h"
            onSubmit={(e) => {
              e.preventDefault();
              review();
            }}
          >
            <Heading level={2} id="new-h">
              New campaign
            </Heading>
            <Selector
              label="Template"
              value={template}
              onChange={(v) => {
                if (!v) return;
                const t = v as CampaignTemplate;
                setTemplate(t);
                setAudience(CAMPAIGN_TEMPLATES[t].defaultAudience);
              }}
              options={(Object.keys(CAMPAIGN_TEMPLATES) as CampaignTemplate[]).map((t) => ({ value: t, label: CAMPAIGN_TEMPLATES[t].label }))}
            />
            <Selector
              label="Audience"
              value={audience}
              onChange={(v) => v && setAudience(v as CampaignAudience)}
              options={(["all", "new", "regular", "lapsed"] as const).map((a) => ({
                value: a,
                label: `${audienceLabel(a)} (${data?.reachable[a] ?? 0} opted in)`,
              }))}
            />
            <Grid columns={2} gap={3}>
              <Selector
                label="Offer type"
                value={offerKind}
                onChange={(v) => {
                  if (!v) return;
                  const k = v as "percent" | "flat";
                  setOfferKind(k);
                  setOffer(k === "percent" ? "10" : "100");
                }}
                options={[
                  { value: "percent", label: "Percent off" },
                  { value: "flat", label: "Rupees off" },
                ]}
              />
              <TextInput
                label={offerKind === "percent" ? "Percent (5 to 50)" : "Rupees (20 to 1,000)"}
                inputMode="numeric"
                value={offer}
                onChange={setOffer}
                status={offerError ? { type: "error", message: offerError } : undefined}
              />
            </Grid>
            {needsDetail ? (
              <TextInput
                label={template === "new_dish" ? "Dish" : "Event"}
                value={detail}
                onChange={(v) => setDetail(v.slice(0, 120))}
                placeholder={template === "new_dish" ? "Smoked paneer tikka" : "Live ghazal night, Friday 8 pm"}
              />
            ) : null}
            <VStack gap={1}>
              <Text type="label">Preview</Text>
              <VStack padding={3} className={styles.waBubble}>
                <Text>{preview}</Text>
              </VStack>
              <Text type="supporting">Each customer gets their own coupon code and an opt-out link at the end.</Text>
            </VStack>
            <Button
              type="submit"
              label={`Send to ${reach} customer${reach === 1 ? "" : "s"}`}
              variant="primary"
              size="lg"
              isLoading={busy}
              isDisabled={reach === 0}
            />
            {reach === 0 && data ? <Text type="supporting">No one in this audience has opted in to offers yet.</Text> : null}
          </VStack>
        </Card>

        <VStack gap={6}>
          <VStack as="section" gap={3} aria-labelledby="res-h">
            <Heading level={2} id="res-h">
              Results
            </Heading>
            {data && data.results.length === 0 ? <Text color="secondary">No campaigns yet.</Text> : null}
            {data && data.results.length > 0 ? (
              <VStack className={styles.scrollX}>
                <Table density="compact" aria-label="Campaign results">
                  <TableHeader>
                    <TableRow>
                      <TableHeaderCell>Campaign</TableHeaderCell>
                      <TableHeaderCell>Sent</TableHeaderCell>
                      <TableHeaderCell>Skipped</TableHeaderCell>
                      <TableHeaderCell>Redeemed</TableHeaderCell>
                      <TableHeaderCell>Revenue</TableHeaderCell>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.results.map((r) => (
                      <TableRow key={r.id}>
                        <TableCell>
                          <VStack gap={0}>
                            <Text weight="semibold">{r.name}</Text>
                            <Text type="supporting">
                              {audienceLabel(r.audience)} · {when(r.createdAt)}
                            </Text>
                          </VStack>
                        </TableCell>
                        <TableCell>
                          <Text className={styles.num}>{r.recipients}</Text>
                        </TableCell>
                        <TableCell>
                          <Text className={styles.num}>{r.skipped}</Text>
                        </TableCell>
                        <TableCell>
                          <Text className={styles.num}>{r.redeemed}</Text>
                        </TableCell>
                        <TableCell>
                          <Text className={styles.num}>{formatINR(r.revenue)}</Text>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </VStack>
            ) : null}
            <Text type="supporting">Skipped: in the audience but without consent to offers. Redeemed: coupons used on a paid bill.</Text>
          </VStack>

          <VStack as="section" gap={3} aria-labelledby="out-h">
            <Heading level={2} id="out-h">
              Outbox
            </Heading>
            {data && data.outbox.length === 0 ? <Text color="secondary">No messages yet.</Text> : null}
            <List hasDividers edge="flush">
              {data?.outbox.slice(0, 20).map((m) => (
                <ListItem
                  key={m.id}
                  label={
                    <HStack gap={2} vAlign="center" wrap="wrap">
                      <Text weight="semibold" className={styles.num}>
                        {m.to}
                      </Text>
                      <Badge label={m.category === "marketing" ? "Offer" : "Bill update"} variant={m.category === "marketing" ? "orange" : "neutral"} />
                      <Text type="supporting">
                        {when(m.at)} · {m.status.replace(/_/g, " ")}
                      </Text>
                    </HStack>
                  }
                  description={<Text color="secondary">{m.body}</Text>}
                />
              ))}
            </List>
          </VStack>
        </VStack>
      </Grid>

      <AlertDialog
        isOpen={confirm}
        onOpenChange={setConfirm}
        title={`Send to ${reach} customer${reach === 1 ? "" : "s"}?`}
        description="Simulated: the messages go to the outbox on this page. Customers without consent to offers are skipped."
        actionLabel="Send"
        actionVariant="primary"
        isActionLoading={busy}
        onAction={async () => {
          let text = "";
          const ok = await run(async () => {
            const res = await postJson<{ recipients: number; skipped: number }>("/api/owner/campaigns", {
              template,
              audience,
              offerKind,
              offerValue,
              detail: detail.trim() || undefined,
            });
            text = `Sent to ${res.recipients}. Skipped ${res.skipped} without consent to offers.`;
          });
          if (ok) {
            setConfirm(false);
            setDetail("");
            if (text) toast({ body: text });
          }
        }}
      />
    </VStack>
  );
}
