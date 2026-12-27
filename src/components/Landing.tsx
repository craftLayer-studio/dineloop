"use client";

import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Center } from "@astryxdesign/core/Center";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import {
  ArrowRightIcon,
  BuildingStorefrontIcon,
  ChartBarIcon,
  FireIcon,
  QrCodeIcon,
  UserGroupIcon,
} from "@heroicons/react/24/outline";
import { LandingFilm } from "./LandingFilm";
import { Brand } from "./ui/Brand";
import { OrderSlip } from "./ui/OrderSlip";
import styles from "./ui/dl.module.css";

export interface LandingTable {
  label: string;
  seats: number;
  href: string;
}

const LOOP = [
  {
    title: "Scan and order",
    text: "The QR on the table opens the menu in the browser: half and full plates, veg marks, allergens, spice, deals. No app.",
  },
  {
    title: "The kitchen gets the slip",
    text: "A waiter confirms with one tap and the order lands on the kitchen display by station, with a timer on every ticket.",
  },
  {
    title: "Pay at the table",
    text: "GST bill, tip, even split, then UPI, card, cash or bank transfer. Guests follow their food and call a waiter from the same page.",
  },
  {
    title: "Stamp, spin, review",
    text: "Guests who choose to share a number collect a loyalty stamp and one spin of the wheel. Four or five stars go to Google; the rest come privately to you.",
  },
  {
    title: "Bring them back",
    text: "Win-back and weekday offers go on WhatsApp only to guests who ticked “offers”. The dashboard counts who came back and what they spent.",
  },
];

/** Persuade surface: what DineLoop does, proven by the demo restaurant, with the demo one tap away. */
export function Landing({ tables, restaurant }: { tables: LandingTable[]; restaurant: { name: string; city: string } }) {
  const first = tables[0];
  return (
    <VStack gap={0} minHeight="100dvh">
      <VStack as="header" className={styles.field} paddingInline={4} paddingBlock={3}>
        <Center axis="horizontal">
          <HStack gap={3} width="100%" maxWidth={1200} hAlign="between" vAlign="center">
            <HStack gap={2} vAlign="center">
              <Brand />
              <Badge label="Demo" variant="neutral" />
            </HStack>
            <HStack gap={1} vAlign="center">
              <Button label="How it works" variant="ghost" size="sm" href="#loop" className={styles.wideOnly} />
              <Button label="Account" variant="ghost" size="sm" href="/account" />
              <Button label="Staff sign in" variant="ghost" size="sm" href="/login" />
            </HStack>
          </HStack>
        </Center>
      </VStack>

      <VStack as="main" id="main" gap={0}>
        <VStack as="section" aria-labelledby="hero-h" className={styles.field} paddingInline={4} paddingBlockStart={6} paddingBlockEnd={10}>
          <Center axis="horizontal">
            <Grid columns={{ minWidth: 320, max: 2 }} gap={8} width="100%" maxWidth={1200}>
              <VStack gap={5} vAlign="center">
                <Heading level={1} id="hero-h" className={styles.hero}>
                  Every table orders, pays and comes back.
                </Heading>
                <Text type="large" className={styles.measure}>
                  DineLoop is QR ordering for Indian restaurants, cafes and campus cafeterias. Guests order and pay by UPI
                  from their phone, the kitchen gets the slip, and a paid visit can turn into a regular through a
                  consented loyalty card, a spin of the wheel and WhatsApp offers.
                </Text>
                <VStack gap={2} hAlign="start">
                  {first ? (
                    <Button
                      label={`Try the demo: order at table ${first.label}`}
                      variant="primary"
                      size="lg"
                      href={first.href}
                      endContent={<Icon icon={ArrowRightIcon} />}
                    />
                  ) : null}
                  <HStack gap={2} wrap="wrap">
                    <Button label="Kitchen display" variant="secondary" href="/login?as=kitchen&next=/kitchen" />
                    <Button label="Owner dashboard" variant="secondary" href="/login?as=owner&next=/owner" />
                    <Button label="Cafeteria demo" variant="secondary" href="/cafeteria" />
                  </HStack>
                </VStack>
                <Text type="supporting" color="inherit">
                  {restaurant.name}, {restaurant.city} is a made-up demo restaurant. Payments and messages are simulated:
                  nothing is charged and nothing is sent.
                </Text>
              </VStack>
              <VStack gap={3} vAlign="center" hAlign="stretch" maxWidth={440}>
                <OrderSlip
                  title="Table T3 · #A7F2"
                  status="cooking"
                  meta="Sample slip · sent to the kitchen 6 min ago · ready in about 9 min"
                  size="lg"
                  tone={<Badge label="Tandoor" variant="neutral" />}
                  lines={[
                    { qty: 1, name: "Paneer Tikka", variantName: "Full" },
                    { qty: 2, name: "Butter Naan", variantName: "Regular" },
                    { qty: 1, name: "Dal Makhani", variantName: "Half", note: "Less butter, please" },
                    { qty: 2, name: "Masala Chaas", variantName: "Regular" },
                  ]}
                />
                <Text type="supporting" color="inherit">
                  The same slip is the guest&apos;s live order, the waiter&apos;s ticket and the kitchen&apos;s ticket.
                </Text>
              </VStack>
            </Grid>
          </Center>
        </VStack>

        <VStack as="section" aria-labelledby="film-h" paddingInline={4} paddingBlock={8}>
          <Center axis="horizontal">
            <VStack gap={3} width="100%" maxWidth={1200}>
              <Heading level={2} id="film-h">
                Watch the demo
              </Heading>
              <LandingFilm />
            </VStack>
          </Center>
        </VStack>

        <VStack as="section" aria-labelledby="tables-h" paddingInline={4} paddingBlock={10}>
          <Center axis="horizontal">
            <VStack gap={4} width="100%" maxWidth={1200}>
              <VStack gap={1}>
                <Heading level={2} id="tables-h">
                  Sit at any table
                </Heading>
                <Text color="secondary" className={styles.measure}>
                  Each button is that table&apos;s QR code. Open one on your phone and another screen on a laptop to watch
                  an order travel from guest to kitchen.
                </Text>
              </VStack>
              <Grid columns={{ minWidth: 140 }} gap={3}>
                {tables.map((t) => (
                  <Card key={t.href} padding={3}>
                    <VStack gap={2}>
                      <HStack gap={2} vAlign="center" hAlign="between">
                        <Text type="large" weight="bold" size="2xl">
                          {t.label}
                        </Text>
                        <Icon icon={QrCodeIcon} color="secondary" />
                      </HStack>
                      <Text type="supporting">{t.seats} seats</Text>
                      <Button label={`Open table ${t.label}`} variant="secondary" size="sm" href={t.href} width="100%" />
                    </VStack>
                  </Card>
                ))}
              </Grid>
            </VStack>
          </Center>
        </VStack>

        <VStack as="section" id="loop" aria-labelledby="loop-h" className={styles.fieldSoft} paddingInline={4} paddingBlock={10}>
          <Center axis="horizontal">
            <VStack gap={6} width="100%" maxWidth={1200}>
              <Heading level={2} id="loop-h">
                One visit, start to finish, and the next one
              </Heading>
              <Grid role="list" aria-label="How DineLoop works" columns={{ minWidth: 200 }} gap={6}>
                {LOOP.map((step, i) => (
                  <VStack role="listitem" key={step.title} gap={2}>
                    <Text type="display-3" weight="bold" color="accent" className={styles.num}>
                      {i + 1}
                    </Text>
                    <Heading level={3}>{step.title}</Heading>
                    <Text color="secondary">{step.text}</Text>
                  </VStack>
                ))}
              </Grid>
            </VStack>
          </Center>
        </VStack>

        <VStack as="section" aria-labelledby="screens-h" paddingInline={4} paddingBlock={10}>
          <Center axis="horizontal">
            <Grid columns={{ minWidth: 320, max: 2 }} gap={8} width="100%" maxWidth={1200}>
              <VStack gap={2}>
                <Heading level={2} id="screens-h">
                  Every screen in the demo
                </Heading>
                <Text color="secondary">
                  Staff screens use phone and a one-time code. In the demo the code is shown on screen, so each link signs
                  you in with two taps.
                </Text>
              </VStack>
              <List hasDividers density="spacious">
                <ListItem
                  label="Guest menu, order and bill"
                  description={first ? `Table ${first.label}, no sign-in` : "Pick a table above"}
                  startContent={<Icon icon={QrCodeIcon} color="accent" />}
                  endContent={<Icon icon={ArrowRightIcon} color="secondary" />}
                  href={first?.href ?? "#tables-h"}
                />
                <ListItem
                  label="Floor map and orders"
                  description="Waiter: confirm orders, answer calls, mark served"
                  startContent={<Icon icon={UserGroupIcon} color="accent" />}
                  endContent={<Icon icon={ArrowRightIcon} color="secondary" />}
                  href="/login?as=waiter&next=/staff"
                />
                <ListItem
                  label="Kitchen display"
                  description="Kitchen: tickets by station, item status and timers"
                  startContent={<Icon icon={FireIcon} color="accent" />}
                  endContent={<Icon icon={ArrowRightIcon} color="secondary" />}
                  href="/login?as=kitchen&next=/kitchen"
                />
                <ListItem
                  label="Owner: today, menu, customers, campaigns"
                  description="Loyalty and games, QR sheet, GST, UPI and reset demo"
                  startContent={<Icon icon={ChartBarIcon} color="accent" />}
                  endContent={<Icon icon={ArrowRightIcon} color="secondary" />}
                  href="/login?as=owner&next=/owner"
                />
                <ListItem
                  label="Cafeteria counter menu"
                  description="Campus counters, pickup tokens, meal rules, no sign-in"
                  startContent={<Icon icon={BuildingStorefrontIcon} color="accent" />}
                  endContent={<Icon icon={ArrowRightIcon} color="secondary" />}
                  href="/cafeteria"
                />
                <ListItem
                  label="Cafeteria queue"
                  description="Kitchen: pickup tokens by counter"
                  startContent={<Icon icon={FireIcon} color="accent" />}
                  endContent={<Icon icon={ArrowRightIcon} color="secondary" />}
                  href="/login?as=kitchen&next=/cafeteria/queue"
                />
                <ListItem
                  label="Institution report"
                  description="Owner: orders, subsidy spend, members and outlet mix"
                  startContent={<Icon icon={ChartBarIcon} color="accent" />}
                  endContent={<Icon icon={ArrowRightIcon} color="secondary" />}
                  href="/login?as=owner&next=/institution"
                />
                <ListItem
                  label="Cafeteria QR sheet"
                  description="Owner: print counter QR codes for the campus"
                  startContent={<Icon icon={QrCodeIcon} color="accent" />}
                  endContent={<Icon icon={ArrowRightIcon} color="secondary" />}
                  href="/login?as=owner&next=/cafeteria/qr"
                />
              </List>
            </Grid>
          </Center>
        </VStack>

        <VStack as="section" aria-labelledby="honest-h" paddingInline={4} paddingBlockEnd={10}>
          <Center axis="horizontal">
            <Card variant="muted" padding={5} width="100%" maxWidth={1200}>
              <VStack gap={3}>
                <HStack gap={2} vAlign="center">
                  <Icon icon={BuildingStorefrontIcon} color="secondary" />
                  <Heading level={2} id="honest-h">
                    What is real in this demo
                  </Heading>
                </HStack>
                <Text color="secondary" className={styles.measure}>
                  Orders, the kitchen display, bills, the customer list, consent records and campaign results are stored in
                  a real Postgres database. Payments are simulated and nothing is charged; the UPI button opens your UPI
                  app with a demo ID, so do not complete it. WhatsApp messages go to an outbox you can read on the
                  Campaigns screen and never reach a phone. Every name and number is invented.
                </Text>
              </VStack>
            </Card>
          </Center>
        </VStack>
      </VStack>

      <VStack as="footer" paddingInline={4} paddingBlock={6} className={styles.field}>
        <Center axis="horizontal">
          <HStack gap={4} width="100%" maxWidth={1200} hAlign="between" vAlign="center" wrap="wrap">
            <Brand size="lg" />
            <HStack gap={4} wrap="wrap">
              <Link href="mailto:dineloop@craftlayer.store" color="inherit">
                dineloop@craftlayer.store
              </Link>
              <Link href="https://github.com/craftLayer-studio/dineloop" color="inherit">
                GitHub
              </Link>
              <Link href="https://craftlayer.store" color="inherit">
                A CraftLayer product
              </Link>
            </HStack>
          </HStack>
        </Center>
      </VStack>
    </VStack>
  );
}
