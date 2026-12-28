"use client";

import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Center } from "@astryxdesign/core/Center";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { useLive } from "@/lib/live";
import type { CafeteriaSiteView } from "@/server/store";
import { Brand } from "./ui/Brand";
import styles from "./ui/dl.module.css";

export function CafeteriaHome() {
  const live = useLive<CafeteriaSiteView>("/api/cafeteria");
  const data = live.data;
  return (
    <VStack gap={0} minHeight="100dvh">
      <VStack as="header" className={styles.field} paddingInline={4} paddingBlock={3}>
        <Center axis="horizontal">
          <HStack gap={2} vAlign="center" width="100%" maxWidth={960}>
            <Brand />
            <Badge label="Cafeteria demo" variant="neutral" />
          </HStack>
        </Center>
      </VStack>
      <Center axis="horizontal">
        <VStack as="main" id="main" gap={6} padding={4} width="100%" maxWidth={960}>
          {live.error ? <Banner status="warning" title={live.error} /> : null}
          <VStack gap={2}>
            <Heading level={1}>{data?.site.name ?? "Campus cafeteria"}</Heading>
            <Text color="secondary" className={styles.measure}>
              Counter QR ordering with pickup tokens and institution meal rules. This is made-up demo data. Payment is
              pay-at-counter; nothing is charged.
            </Text>
          </VStack>
          <VStack gap={3}>
            <Heading level={2}>Counters</Heading>
            <Grid columns={{ minWidth: 240 }} gap={3}>
              {(data?.outlets ?? []).map((outlet) => (
                <VStack key={outlet.id} gap={2} className={styles.tableTent}>
                  <Heading level={3}>{outlet.name}</Heading>
                  <Text type="supporting">{outlet.vendorName}</Text>
                  <Button label="Open menu" variant="primary" href={outlet.href} />
                </VStack>
              ))}
            </Grid>
          </VStack>
          <VStack gap={2}>
            <Heading level={2}>Demo campus IDs</Heading>
            <Grid columns={{ minWidth: 180 }} gap={3}>
              {(data?.demoMembers ?? []).map((member) => (
                <VStack key={member.code} gap={1} className={styles.tableTent}>
                  <Text weight="semibold">{member.code}</Text>
                  <Text>{member.name}</Text>
                  <Text type="supporting">{member.group}</Text>
                </VStack>
              ))}
            </Grid>
          </VStack>
          <HStack gap={2} wrap="wrap">
            <Button label="Counter queue" variant="secondary" href="/login?as=kitchen&next=/cafeteria/queue" />
            <Button label="Counter QR sheet" variant="secondary" href="/login?as=owner&next=/cafeteria/qr" />
            <Button label="Institution report" variant="secondary" href="/login?as=owner&next=/institution" />
            <Button label="Restaurant demo" variant="ghost" href="/" />
          </HStack>
        </VStack>
      </Center>
    </VStack>
  );
}
