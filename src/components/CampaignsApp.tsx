"use client";

import { useState } from "react";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Grid } from "@astryxdesign/core/Grid";
import { Selector } from "@astryxdesign/core/Selector";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useToast } from "@astryxdesign/core/Toast";
import { ChartBarIcon, PaperAirplaneIcon, PencilSquareIcon, UsersIcon } from "@heroicons/react/24/outline";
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
import { PlanNotice } from "./service/PlanNotice";
import service from "./service/service.module.css";
import css from "./ui/app.module.css";
import { Bento, Figure, Figures, Panel, TileSkeleton } from "./ui/Panel";
import { useRun } from "./ui/useRun";

interface Data {
  results: CampaignResult[];
  outbox: { id: string; category: string; to: string; body: string; status: string; adapter: string; at: number }[];
  reachable: Record<CampaignAudience, number>;
  now: number;
}

const when = (ms: number) =>
  new Date(ms).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

const audienceLabel = (a: string) => (a === "all" ? "Everyone" : SEGMENT_LABELS[a as keyof typeof SEGMENT_LABELS] ?? a);

/**
 * Where sending stands. `demo` writes to an outbox on this page, `not_connected` has no WhatsApp Business account
 * yet, and `not_in_plan` needs another plan first.
 */
export type CampaignMode = "demo" | "not_connected" | "not_in_plan";

function Composer({ data, restaurant, busy, run }: { data: Data; restaurant: string; busy: boolean; run: ReturnType<typeof useRun>["run"] }) {
  const [template, setTemplate] = useState<CampaignTemplate>("winback");
  const [audience, setAudience] = useState<CampaignAudience>(CAMPAIGN_TEMPLATES.winback.defaultAudience);
  const [offerKind, setOfferKind] = useState<"percent" | "flat">("percent");
  const [offer, setOffer] = useState("10");
  const [detail, setDetail] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [offerError, setOfferError] = useState<string>();
  const toast = useToast();

  const offerValue = offerKind === "percent" ? Number(offer) : parseRupees(offer);
  const offerText = offerKind === "percent" ? `${offer || "?"}% off` : `${offerValue ? formatINR(offerValue) : "₹?"} off`;
  const preview = renderTemplate(CAMPAIGN_TEMPLATES[template].body, {
    name: "Priya",
    restaurant,
    offer: offerText,
    code: "JK-XXXXXX",
    detail: detail || "something special",
  });
  const reach = data.reachable[audience];
  const needsDetail = template === "new_dish" || template === "event";

  const review = () => {
    if (!offerValue || !Number.isInteger(offerValue)) {
      setOfferError("Enter the offer as a whole percent, or rupees for a flat amount.");
      return;
    }
    setOfferError(undefined);
    setConfirm(true);
  };

  const send = async () => {
    let text = "";
    const ok = await run(async () => {
      const res = await postJson<{ recipients: number; skipped: number }>("/api/owner/campaigns", {
        template,
        audience,
        offerKind,
        offerValue,
        detail: detail.trim() || undefined,
      });
      text = `Put in the outbox for ${res.recipients}. Skipped ${res.skipped} without consent to offers.`;
    });
    if (!ok) return;
    setConfirm(false);
    setDetail("");
    toast({ body: text });
  };

  return (
    <Panel span={3} title="New campaign" icon={PencilSquareIcon}>
      <VStack
        as="form"
        gap={4}
        aria-label="New campaign"
        onSubmit={(e) => {
          e.preventDefault();
          review();
        }}
      >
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
            label: `${audienceLabel(a)} (${data.reachable[a]} opted in)`,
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
          <VStack className={service.message}>
            <Text color="inherit">{preview}</Text>
          </VStack>
          <Text type="supporting" color="inherit">Each customer gets their own coupon code and an opt-out link at the end.</Text>
        </VStack>
        <Button
          type="submit"
          label={`Send to ${reach} customer${reach === 1 ? "" : "s"}`}
          variant="primary"
          size="lg"
          isLoading={busy}
          isDisabled={reach === 0}
        />
        {reach === 0 ? <Text type="supporting" color="inherit">No one in this audience has opted in to offers yet.</Text> : null}
      </VStack>
      <AlertDialog
        isOpen={confirm}
        onOpenChange={setConfirm}
        title={`Send to ${reach} customer${reach === 1 ? "" : "s"}?`}
        description="Simulated: the messages go to the outbox on this page. Customers without consent to offers are skipped."
        actionLabel="Send"
        actionVariant="primary"
        isActionLoading={busy}
        onAction={send}
      />
    </Panel>
  );
}

function Reach({ data }: { data: Data }) {
  return (
    <Panel tone="mint" span={6} title="Guests who said yes to offers" icon={UsersIcon}>
      <Figures>
        <Figure big value={String(data.reachable.all)} label="in total" />
        <Figure value={String(data.reachable.new)} label="new" />
        <Figure value={String(data.reachable.regular)} label="regular" />
        <Figure value={String(data.reachable.lapsed)} label="not seen in 30 days" />
      </Figures>
    </Panel>
  );
}

function Results({ data, span }: { data: Data; span: 3 | 6 }) {
  return (
    <Panel span={span} title="Results" icon={ChartBarIcon}>
      {data.results.length === 0 ? (
        <Text color="inherit">No campaigns yet.</Text>
      ) : (
        <VStack className={service.scrollX}>
          <Table density="balanced" aria-label="Campaign results">
            <TableHeader>
              <TableRow>
                <TableHeaderCell>Campaign</TableHeaderCell>
                <TableHeaderCell>Sent</TableHeaderCell>
                <TableHeaderCell>Skipped</TableHeaderCell>
                <TableHeaderCell>Used</TableHeaderCell>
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
                        {audienceLabel(r.audience)}, {when(r.createdAt)}
                      </Text>
                    </VStack>
                  </TableCell>
                  {[r.recipients, r.skipped, r.redeemed, formatINR(r.revenue)].map((value, i) => (
                    <TableCell key={i}>
                      <Text className={css.num}>{value}</Text>
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </VStack>
      )}
      <Text type="supporting" color="inherit">
        Skipped: in the audience but without consent to offers. Used: coupons redeemed on a paid bill.
      </Text>
    </Panel>
  );
}

const OUTBOX_ROWS = 20;

function Outbox({ data }: { data: Data }) {
  return (
    <Panel title="Outbox" icon={PaperAirplaneIcon}>
      {data.outbox.length === 0 ? (
        <Text color="inherit">No messages yet.</Text>
      ) : (
        <VStack as="ul" className={css.rows}>
          {data.outbox.slice(0, OUTBOX_ROWS).map((m) => (
            <VStack as="li" key={m.id} className={css.row} gap={1} style={{ alignItems: "stretch", flexDirection: "column" }}>
              <HStack gap={2} vAlign="center" wrap="wrap">
                <Text weight="semibold" className={css.num}>
                  {m.to}
                </Text>
                <Badge label={m.category === "marketing" ? "Offer" : "Bill update"} variant={m.category === "marketing" ? "orange" : "neutral"} />
                <Text type="supporting">
                  {when(m.at)}, {m.status.replace(/_/g, " ")}
                </Text>
              </HStack>
              <Text color="inherit" className={css.measure} wordBreak="break-word">
                {m.body}
              </Text>
            </VStack>
          ))}
        </VStack>
      )}
    </Panel>
  );
}

function ModeNotice({ mode, canChangePlan }: { mode: CampaignMode; canChangePlan: boolean }) {
  if (mode === "not_in_plan") {
    return (
      <PlanNotice
        title="Campaigns are not in your current plan"
        description="Your guest list, consent records and past results stay. Growth and Pro include campaigns."
        canChangePlan={canChangePlan}
      />
    );
  }
  if (mode === "not_connected") {
    return (
      <Banner
        status="warning"
        title="WhatsApp is not connected, so no campaign can be sent yet"
        description="Sending needs your own WhatsApp Business account. Write to us and we set it up with you. Guests can already say yes to offers at the table, and that is saved."
        collapsible={false}
        endContent={<Button label="Write to us" size="sm" variant="secondary" href="/contact" />}
      />
    );
  }
  return (
    <Banner
      status="info"
      title="Simulated WhatsApp"
      description="Messages land in the outbox below and never reach a phone. Only guests who ticked offers are included, and every message carries a stop link."
      collapsible={false}
    />
  );
}

/** Offers to guests who agreed to them. Only the demo can send, and only to the outbox on this page. */
export function CampaignsApp({ mode, restaurant, canChangePlan }: { mode: CampaignMode; restaurant: string; canChangePlan: boolean }) {
  const live = useLive<Data>("/api/owner/campaigns", 10_000);
  const { busy, run } = useRun(live.refresh);
  const data = live.data;
  const canCompose = mode === "demo";
  return (
    <VStack gap={4}>
      {live.error ? <Banner status="warning" title={live.error} /> : null}
      <ModeNotice mode={mode} canChangePlan={canChangePlan} />
      {!data ? (
        <TileSkeleton height={320} />
      ) : (
        <Bento>
          {canCompose ? <Composer data={data} restaurant={restaurant} busy={busy} run={run} /> : <Reach data={data} />}
          <Results data={data} span={canCompose ? 3 : 6} />
          {canCompose || data.outbox.length > 0 ? <Outbox data={data} /> : null}
        </Bento>
      )}
    </VStack>
  );
}
