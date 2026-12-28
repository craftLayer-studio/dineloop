"use client";

import { Card } from "@astryxdesign/core/Card";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { Brand } from "./ui/Brand";
import styles from "./ui/dl.module.css";

export interface CafeteriaQrCode {
  id: string;
  label: string;
  vendorName: string;
  url: string;
  dataUri: string;
}

/** One printable card per cafeteria counter: site, QR, counter name, what scanning does. */
export function CafeteriaQrSheet({ site, codes }: { site: string; codes: CafeteriaQrCode[] }) {
  return (
    <Grid columns={{ minWidth: 220 }} gap={4} role="list" aria-label="Counter QR codes">
      {codes.map((c) => (
        <Card key={c.id} padding={5} role="listitem" className={styles.qrCard}>
          <VStack gap={3} hAlign="center">
            <Text color="secondary">{site}</Text>
            {/* eslint-disable-next-line @next/next/no-img-element -- server-made SVG QR code as a data URI */}
            <img src={c.dataUri} alt={`QR code for ${c.label}`} className={styles.qrImage} />
            <Heading level={2} className={styles.wordmark}>
              {c.label}
            </Heading>
            <Text type="supporting">{c.vendorName}</Text>
            <Text type="supporting">Scan to order. Pay and collect at the counter.</Text>
            <Brand size="lg" />
            <VStack className={styles.noPrint}>
              <Link href={c.url} type="supporting">
                Open {c.label}
              </Link>
            </VStack>
          </VStack>
        </Card>
      ))}
    </Grid>
  );
}
