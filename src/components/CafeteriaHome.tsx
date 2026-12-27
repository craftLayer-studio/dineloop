"use client";

import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { List, ListItem } from "@astryxdesign/core/List";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { useLive } from "@/lib/live";
import type { CafeteriaSiteView } from "@/server/store";
import { Brand } from "./ui/Brand";

export function CafeteriaHome() {
  const live = useLive<CafeteriaSiteView>("/api/cafeteria");
  const data = live.data;
  return (
    <VStack gap={5} padding={4} maxWidth={800}>
      <HStack gap={2} vAlign="center">
        <Brand />
        <Badge label="Cafeteria demo" variant="neutral" />
      </HStack>
      {live.error ? <Banner status="warning" title={live.error} /> : null}
      <VStack gap={2}>
        <Heading level={1}>{data?.site.name ?? "Campus cafeteria"}</Heading>
        <Text color="secondary">
          Counter QR ordering with pickup tokens and institution meal rules. This is made-up demo data. Payment is
          pay-at-counter; nothing is charged.
        </Text>
      </VStack>
      <VStack gap={2}>
        <Heading level={2}>Counters</Heading>
        <List>
          {(data?.outlets ?? []).map((outlet) => (
            <ListItem
              key={outlet.id}
              label={outlet.name}
              description={outlet.vendorName}
              endContent={<Button label="Open menu" variant="secondary" href={outlet.href} />}
            />
          ))}
        </List>
      </VStack>
      <VStack gap={2}>
        <Heading level={2}>Demo campus IDs</Heading>
        <List>
          {(data?.demoMembers ?? []).map((member) => (
            <ListItem key={member.code} label={`${member.code} · ${member.name}`} description={member.group} />
          ))}
        </List>
      </VStack>
      <HStack gap={2} wrap="wrap">
        <Button label="Counter queue" variant="secondary" href="/login?as=kitchen&next=/cafeteria/queue" />
        <Button label="Counter QR sheet" variant="secondary" href="/login?as=owner&next=/cafeteria/qr" />
        <Button label="Institution report" variant="secondary" href="/login?as=owner&next=/institution" />
        <Button label="Restaurant demo" variant="ghost" href="/" />
      </HStack>
    </VStack>
  );
}
