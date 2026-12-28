"use client";

import { AspectRatio } from "@astryxdesign/core/AspectRatio";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Center } from "@astryxdesign/core/Center";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { Link } from "@astryxdesign/core/Link";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { formatINR } from "@/domain";
import { LandingFilm } from "./LandingFilm";
import { Brand } from "./ui/Brand";
import { NonVegSquare, VegSquare } from "./ui/marks";
import { OrderSlip } from "./ui/OrderSlip";
import styles from "./ui/dl.module.css";

export interface LandingTable {
  label: string;
  seats: number;
  href: string;
}

const DISHES = [
  {
    name: "Paneer Tikka",
    veg: true,
    price: 32000,
    photo: "/demo/dishes/paneer-tikka.jpg",
    alt: "Paneer tikka with peppers on a slate plate",
    station: "Tandoor",
  },
  {
    name: "Chicken 65",
    veg: false,
    price: 38000,
    photo: "/demo/dishes/chicken-65.jpg",
    alt: "Chicken 65 with curry leaves in a steel bowl",
    station: "Grill",
  },
  {
    name: "Butter Chicken",
    veg: false,
    price: 42000,
    photo: "/demo/dishes/butter-chicken.jpg",
    alt: "Butter chicken in a copper bowl",
    station: "Curry",
  },
  {
    name: "Dal Makhani",
    veg: true,
    price: 29000,
    photo: "/demo/dishes/dal-makhani.jpg",
    alt: "Dal makhani with butter naan",
    station: "Curry",
  },
  {
    name: "Veg Dum Biryani",
    veg: true,
    price: 34000,
    photo: "/demo/dishes/veg-biryani.jpg",
    alt: "Veg dum biryani in a clay handi",
    station: "Curry",
  },
  {
    name: "Butter Naan",
    veg: true,
    price: 6000,
    photo: "/demo/dishes/butter-naan.jpg",
    alt: "Butter naan stacked on slate",
    station: "Tandoor",
  },
] as const;

const TICKETS = [
  { table: "T3", order: "A7F2", status: "Cooking", wait: "6 min", tone: "orange" as const, dish: "Paneer Tikka, Butter Naan" },
  { table: "T1", order: "B91C", status: "Waiting", wait: "Just now", tone: "yellow" as const, dish: "Chicken 65, Masala Chai" },
  { table: "T5", order: "C04E", status: "Ready", wait: "12 min", tone: "green" as const, dish: "Dal Makhani, Veg Dum Biryani" },
];

function FoodMark({ veg }: { veg: boolean }) {
  return <Icon icon={veg ? VegSquare : NonVegSquare} color={veg ? "success" : "error"} size="sm" label={veg ? "Vegetarian" : "Non-vegetarian"} />;
}

/** Persuade surface: food, the guest menu, the kitchen ticket and the owner tiles, then one tap into the demo. */
export function Landing({ tables, restaurant }: { tables: LandingTable[]; restaurant: { name: string; city: string } }) {
  const first = tables[0];
  const orderHref = first?.href ?? "#tables-h";
  const orderLabel = first ? `Order at table ${first.label}` : "See the tables";

  return (
    <VStack gap={0} minHeight="100dvh" className={styles.landing}>
      <VStack as="header" className={styles.pass} paddingInline={4} paddingBlock={3}>
        <Center axis="horizontal">
          <HStack gap={3} width="100%" maxWidth={1200} hAlign="between" vAlign="center">
            <HStack gap={2} vAlign="center">
              <Brand />
              <Badge label="Demo" variant="neutral" />
            </HStack>
            <HStack gap={1} vAlign="center">
              <Button label="The menu" variant="ghost" size="sm" href="#menu-h" className={`${styles.wideOnly} ${styles.passBtn}`} />
              <Button label="Account" variant="ghost" size="sm" href="/account" className={styles.passBtn} />
              <Button label="Staff sign in" variant="ghost" size="sm" href="/login" className={styles.passBtn} />
            </HStack>
          </HStack>
        </Center>
      </VStack>

      <VStack as="main" id="main" gap={0}>
        <VStack as="section" aria-labelledby="hero-h" className={styles.heroStage}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={styles.heroPhoto} src="/demo/dishes/butter-chicken.jpg" alt="" />
          <VStack className={styles.heroScrim} gap={0} />
          <Center axis="horizontal" className={styles.heroInner}>
            <VStack gap={8} width="100%" maxWidth={1200} className={styles.passCopy}>
              <VStack gap={5} maxWidth={640}>
                <Heading level={1} id="hero-h" color="inherit" className={styles.heroTitle}>
                  The QR on the table is the menu.
                </Heading>
                <Text type="large" color="inherit" className={styles.measure}>
                  Guests order from the phone. The kitchen cooks from the same slip. After they pay, the ones who opt in can come back.
                </Text>
                <HStack gap={3} wrap="wrap" vAlign="center">
                  <Button label={orderLabel} variant="primary" size="lg" href={orderHref} />
                  <Button label="Open the kitchen" variant="secondary" size="lg" href="/login?as=kitchen&next=/kitchen" className={styles.heroGhost} />
                </HStack>
                <Text type="supporting" color="inherit">
                  {restaurant.name}, {restaurant.city} is a made-up demo restaurant. Payments and messages are simulated: nothing is charged and nothing is sent.
                </Text>
              </VStack>

              <Grid columns={{ minWidth: 220, max: 4 }} gap={3} className={styles.heroDock}>
                <Card padding={0} className={styles.guestCard} elevation="low">
                  <VStack gap={0}>
                    <HStack gap={2} hAlign="between" vAlign="center" padding={3}>
                      <VStack gap={0}>
                        <Text weight="semibold">{restaurant.name}</Text>
                        <Text type="supporting">Table {first?.label ?? "T1"} menu</Text>
                      </VStack>
                      <Badge label="No app" variant="orange" />
                    </HStack>
                    {DISHES.slice(0, 3).map((dish) => (
                      <HStack key={dish.name} gap={3} vAlign="center" paddingInline={3} paddingBlock={2} className={styles.guestRow}>
                        <AspectRatio ratio={1} fit="cover" className={styles.guestThumb}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={dish.photo} alt="" />
                        </AspectRatio>
                        <VStack gap={0} className={styles.guestMeta}>
                          <HStack gap={1} vAlign="center">
                            <FoodMark veg={dish.veg} />
                            <Text weight="semibold">{dish.name}</Text>
                          </HStack>
                          <Text type="supporting">{dish.station}</Text>
                        </VStack>
                        <Text weight="semibold" className={styles.num}>
                          {formatINR(dish.price)}
                        </Text>
                      </HStack>
                    ))}
                    <HStack padding={3}>
                      <Button label={orderLabel} variant="primary" href={orderHref} width="100%" />
                    </HStack>
                  </VStack>
                </Card>

                <OrderSlip
                  title="Table T3, order A7F2"
                  status="cooking"
                  meta="Sample slip. Sent to the kitchen 6 min ago."
                  size="lg"
                  tone={<Badge label="Tandoor" variant="neutral" />}
                  lines={[
                    { qty: 1, name: "Paneer Tikka", variantName: "Full" },
                    { qty: 2, name: "Butter Naan", variantName: "Each" },
                    { qty: 1, name: "Dal Makhani", variantName: "Half", note: "Less butter, please" },
                  ]}
                />

                <Card variant="yellow" padding={4} className={styles.tile}>
                  <VStack gap={2}>
                    <Text type="supporting">Kitchen pass</Text>
                    <Heading level={3}>Three tickets on the rail</Heading>
                    <Text>Tandoor, curry, grill and cold each see their own dishes, oldest first, with a late flag.</Text>
                    <Link href="/login?as=kitchen&next=/kitchen">Open the kitchen display</Link>
                  </VStack>
                </Card>

                <Card variant="cyan" padding={4} className={styles.tile}>
                  <VStack gap={2}>
                    <Text type="supporting">Floor</Text>
                    <Heading level={3}>Six tables in the demo</Heading>
                    <Text>A waiter confirms the slip, carries ready plates, and takes cash when the guest asks.</Text>
                    <Link href="/login?as=waiter&next=/staff">Open the waiter floor</Link>
                  </VStack>
                </Card>
              </Grid>
            </VStack>
          </Center>
        </VStack>

        <VStack as="section" id="menu" aria-labelledby="menu-h" paddingInline={4} paddingBlock={10}>
          <Center axis="horizontal">
            <VStack gap={6} width="100%" maxWidth={1200}>
              <VStack gap={2}>
                <Heading level={2} id="menu-h">
                  What the guest sees after the scan
                </Heading>
                <Text color="secondary" className={styles.measure}>
                  Half and full plates, veg marks, spice, allergens and the price in rupees. These dishes are from the Juniper Kitchen demo menu.
                </Text>
              </VStack>
              <Grid columns={{ minWidth: 220, max: 3 }} gap={4}>
                {DISHES.map((dish) => (
                  <Card key={dish.name} padding={0} className={styles.dishCard}>
                    <VStack gap={0}>
                      <AspectRatio ratio={4 / 3} fit="cover">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={dish.photo} alt={dish.alt} />
                      </AspectRatio>
                      <VStack gap={2} padding={4}>
                        <HStack gap={2} hAlign="between" vAlign="center">
                          <HStack gap={2} vAlign="center">
                            <FoodMark veg={dish.veg} />
                            <Heading level={3}>{dish.name}</Heading>
                          </HStack>
                          <Text weight="semibold" className={styles.num}>
                            {formatINR(dish.price)}
                          </Text>
                        </HStack>
                        <Text type="supporting">{dish.station} station</Text>
                      </VStack>
                    </VStack>
                  </Card>
                ))}
              </Grid>
              <HStack>
                <Button label={orderLabel} variant="primary" size="lg" href={orderHref} />
              </HStack>
            </VStack>
          </Center>
        </VStack>

        <VStack as="section" aria-labelledby="pass-h" className={styles.fieldSoft} paddingInline={4} paddingBlock={10}>
          <Center axis="horizontal">
            <VStack gap={6} width="100%" maxWidth={1200}>
              <VStack gap={2}>
                <Heading level={2} id="pass-h">
                  The pass cooks from the ticket
                </Heading>
                <Text color="secondary" className={styles.measure}>
                  Sample tickets, not live orders. On the kitchen display each card is a real slip: table, wait, station, one tap to start and bump.
                </Text>
              </VStack>
              <Grid columns={{ minWidth: 240, max: 3 }} gap={4}>
                {TICKETS.map((ticket) => (
                  <Card key={ticket.order} variant={ticket.tone} padding={4}>
                    <VStack gap={3}>
                      <HStack hAlign="between" vAlign="center">
                        <Heading level={3}>Table {ticket.table}</Heading>
                        <Badge label={ticket.status} variant={ticket.tone === "green" ? "success" : ticket.tone === "yellow" ? "warning" : "orange"} />
                      </HStack>
                      <Text type="supporting">
                        Order {ticket.order}, {ticket.wait}
                      </Text>
                      <Text>{ticket.dish}</Text>
                    </VStack>
                  </Card>
                ))}
              </Grid>
            </VStack>
          </Center>
        </VStack>

        <VStack as="section" aria-labelledby="owner-h" paddingInline={4} paddingBlock={10}>
          <Center axis="horizontal">
            <VStack gap={6} width="100%" maxWidth={1200}>
              <VStack gap={2}>
                <Heading level={2} id="owner-h">
                  After service, the owner sees the loop
                </Heading>
                <Text color="secondary" className={styles.measure}>
                  Today&apos;s tables, who came back, and who asked for WhatsApp offers. Demo figures stay on the owner screens, labelled as made up.
                </Text>
              </VStack>
              <Grid columns={{ minWidth: 260, max: 2 }} gap={4}>
                <Card variant="orange" padding={5} minHeight={220} className={styles.tile}>
                  <VStack gap={3} height="100%" vAlign="between">
                    <VStack gap={2}>
                      <Text type="supporting">Pay at the table</Text>
                      <Heading level={3}>GST bill, tip, split, then UPI</Heading>
                      <Text>The guest follows the food, calls a waiter, and pays without leaving the table page.</Text>
                    </VStack>
                    <Link href={orderHref}>Try a table order</Link>
                  </VStack>
                </Card>
                <Card padding={0} className={styles.filmCard}>
                  <AspectRatio ratio={16 / 9} fit="cover">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/demo/dishes/dal-makhani.jpg" alt="Dal makhani from the demo menu" />
                  </AspectRatio>
                </Card>
                <Card variant="purple" padding={5} className={styles.tile}>
                  <VStack gap={2}>
                    <Text type="supporting">Come back</Text>
                    <Heading level={3}>Stamp, spin, private review</Heading>
                    <Text>A loyalty stamp and one spin, only if the guest chooses to share a number.</Text>
                  </VStack>
                </Card>
                <Card variant="teal" padding={5} className={styles.tile}>
                  <VStack gap={2}>
                    <Text type="supporting">Campus</Text>
                    <Heading level={3}>Counters and pickup tokens</Heading>
                    <Text>The same demo runs a cafeteria: meal benefit, queue screen, QR sheet.</Text>
                    <Link href="/cafeteria">Open the cafeteria demo</Link>
                  </VStack>
                </Card>
                <Card variant="yellow" padding={5} className={styles.tile}>
                  <VStack gap={2}>
                    <Text type="supporting">Owner desk</Text>
                    <Heading level={3}>Menu, QR codes, customers, campaigns</Heading>
                    <Text>WhatsApp offers go only to guests who ticked offers. The outbox is on the Campaigns screen.</Text>
                    <Link href="/login?as=owner&next=/owner">Open the owner dashboard</Link>
                  </VStack>
                </Card>
                <Card variant="cyan" padding={5} className={styles.tile}>
                  <VStack gap={2}>
                    <Text type="supporting">Staff sign-in</Text>
                    <Heading level={3}>Phone and a one-time code</Heading>
                    <Text>In the demo the code is shown on screen, so kitchen, floor and owner each open in two taps.</Text>
                    <Link href="/login">Open staff sign in</Link>
                  </VStack>
                </Card>
              </Grid>
            </VStack>
          </Center>
        </VStack>

        <VStack as="section" aria-labelledby="tables-h" className={styles.pass} paddingInline={4} paddingBlock={10}>
          <Center axis="horizontal">
            <VStack gap={5} width="100%" maxWidth={1200} className={styles.passCopy}>
              <VStack gap={2}>
                <Heading level={2} id="tables-h" color="inherit">
                  Pick a table tent
                </Heading>
                <Text color="inherit" className={styles.measure}>
                  Each tent opens that table&apos;s QR menu. Keep this page on a laptop and place an order on the phone to watch the slip travel.
                </Text>
              </VStack>
              <Grid columns={{ minWidth: 140, max: 6 }} gap={3}>
                {tables.map((t) => (
                  <Link key={t.href} href={t.href} className={styles.tableCard} color="inherit">
                    <VStack gap={2}>
                      <Text className={styles.tableChip} color="inherit">
                        {t.label}
                      </Text>
                      <Text type="supporting" color="inherit">
                        {t.seats} seats
                      </Text>
                    </VStack>
                  </Link>
                ))}
              </Grid>
            </VStack>
          </Center>
        </VStack>

        <VStack as="section" aria-labelledby="film-h" paddingInline={4} paddingBlock={10}>
          <Center axis="horizontal">
            <VStack gap={3} width="100%" maxWidth={880}>
              <Heading level={2} id="film-h">
                Watch a visit
              </Heading>
              <LandingFilm />
            </VStack>
          </Center>
        </VStack>

        <VStack as="section" aria-labelledby="honest-h" paddingInline={4} paddingBlockEnd={10}>
          <Center axis="horizontal">
            <VStack gap={2} width="100%" maxWidth={1200}>
              <Heading level={2} id="honest-h">
                What is real in this demo
              </Heading>
              <Text color="secondary" className={styles.measure}>
                Orders, the kitchen display, bills, the customer list, consent records and campaign results are stored in a real Postgres database.
                Payments are simulated and nothing is charged; the UPI button opens your UPI app with a demo ID, so do not complete it. WhatsApp
                messages go to an outbox you can read on the Campaigns screen and never reach a phone. Every name and number is invented.
              </Text>
            </VStack>
          </Center>
        </VStack>
      </VStack>

      <VStack as="footer" paddingInline={4} paddingBlock={6} className={styles.pass}>
        <Center axis="horizontal">
          <HStack gap={4} width="100%" maxWidth={1200} hAlign="between" vAlign="center" wrap="wrap" className={styles.passCopy}>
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
