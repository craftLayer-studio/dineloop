"use client";

import { Banner } from "@astryxdesign/core/Banner";
import { Card } from "@astryxdesign/core/Card";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { List, ListItem } from "@astryxdesign/core/List";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { formatINR } from "@/domain";
import { useLive } from "@/lib/live";
import type { InstitutionReport } from "@/server/store";

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Card padding={4}>
      <VStack gap={1}>
        <Text type="supporting">{label}</Text>
        <Text type="large" size="2xl" weight="bold">
          {value}
        </Text>
      </VStack>
    </Card>
  );
}

export function InstitutionApp() {
  const live = useLive<InstitutionReport>("/api/institution");
  const data = live.data;
  return (
    <VStack gap={5}>
      {live.error ? <Banner status="warning" title={live.error} /> : null}
      <Text color="secondary">
        Demo campus report since midnight IST. GMV is food value, not DineLoop revenue. Subsidy is what the institution
        covers under the meal rules. Confirmed at counter is diner cash staff marked as received, not unpaid payables.
      </Text>
      <Grid columns={{ minWidth: 180 }} gap={3}>
        <Stat label="Orders today" value={String(data?.orders ?? "—")} />
        <Stat label="Food value" value={data ? formatINR(data.gmvPaise) : "—"} />
        <Stat label="Institution subsidy" value={data ? formatINR(data.subsidyPaise) : "—"} />
        <Stat label="Confirmed at counter" value={data ? formatINR(data.dinerPaidPaise) : "—"} />
      </Grid>
      <VStack gap={2}>
        <Heading level={2}>Outlets</Heading>
        <List>
          {(data?.byOutlet ?? []).map((outlet) => (
            <ListItem
              key={outlet.outletId}
              label={outlet.name}
              description={`${outlet.orders} orders · ${formatINR(outlet.gmvPaise)} · subsidy ${formatINR(outlet.subsidyPaise)}`}
            />
          ))}
        </List>
      </VStack>
      <VStack gap={2}>
        <Heading level={2}>Meal rules</Heading>
        <List>
          {(data?.groups ?? []).map((group) => (
            <ListItem
              key={group.id}
              label={group.name}
              description={
                group.kind === "none"
                  ? "Diner pays in full"
                  : `${group.percentCovered}% covered${group.dailyCapPaise !== null ? ` · daily cap ${formatINR(group.dailyCapPaise)}` : ""}`
              }
            />
          ))}
        </List>
      </VStack>
      <VStack gap={2}>
        <Heading level={2}>Members</Heading>
        <List>
          {(data?.members ?? []).map((member) => (
            <ListItem key={member.code} label={`${member.code} · ${member.name}`} description={member.group} />
          ))}
        </List>
      </VStack>
      <VStack gap={2}>
        <Heading level={2}>Recent orders</Heading>
        {(data?.recent ?? []).length === 0 ? <Text color="secondary">No cafeteria orders yet today.</Text> : null}
        <List>
          {(data?.recent ?? []).map((order) => (
            <ListItem
              key={order.id}
              label={`${order.pickupToken} · ${order.outletName}`}
              description={`${order.memberCode} · subsidy ${formatINR(order.subsidyPaise)} · ${order.status}`}
            />
          ))}
        </List>
      </VStack>
      <HStack>
        <Text type="supporting">{data?.site.name}</Text>
      </HStack>
    </VStack>
  );
}
