"use client";

import { Card } from "@astryxdesign/core/Card";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { Brand } from "./ui/Brand";
import styles from "./ui/dl.module.css";

export interface QrCode {
  id: string;
  label: string;
  url: string;
  dataUri: string;
}

/** One printable card per table: restaurant, QR, table number, what scanning does. */
export function QrSheet({ restaurant, codes }: { restaurant: string; codes: QrCode[] }) {
  return (
    <Grid columns={{ minWidth: 220 }} gap={4} role="list" aria-label="Table QR codes">
      {codes.map((c) => (
        <Card key={c.id} padding={5} role="listitem" className={styles.qrCard}>
          <VStack gap={3} hAlign="center">
            <Text weight="semibold">{restaurant}</Text>
            {/* eslint-disable-next-line @next/next/no-img-element -- server-made SVG QR code as a data URI */}
            <img src={c.dataUri} alt={`QR code for table ${c.label}`} className={styles.qrImage} />
            <Heading level={2}>Table {c.label}</Heading>
            <Text type="supporting">Scan to see the menu, order and pay</Text>
            <Brand size="lg" />
            <VStack className={styles.noPrint}>
              <Link href={c.url} type="supporting">
                Open table {c.label}
              </Link>
            </VStack>
          </VStack>
        </Card>
      ))}
    </Grid>
  );
}
