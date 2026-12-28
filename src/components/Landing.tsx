"use client";

import { Button } from "@astryxdesign/core/Button";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { formatINR } from "@/domain";
import { LandingFilm } from "./LandingFilm";
import { HeroStage } from "./site/HeroStage";
import { OrderPath } from "./site/OrderPath";
import { ClosingPanel, OpenTile, PlanCards, Questions, Section, StartButtons, Tile } from "./site/parts";
import { FloorArt, GuestArt, KitchenArt, OwnerArt, PaidArt } from "./site/SeatArt";
import { DISHES, SAMPLE_WEEK } from "./site/sample";
import { SiteShell } from "./site/SiteShell";
import css from "./site/site.module.css";
import { FoodMark } from "./ui/FoodMark";
import { WeekBars } from "./ui/WeekBars";
import styles from "./ui/dl.module.css";

const QUESTIONS = [
  { q: "Do guests need an app?", a: "No. The code opens the menu in the phone's browser. There is nothing to install and no account to make." },
  {
    q: "Where does the money go?",
    a: "Straight to your own UPI ID, or to your counter as cash or card. DineLoop never holds it and takes no commission. Your staff confirm each payment before the bill closes.",
  },
  {
    q: "Can I keep my POS?",
    a: "Yes. DineLoop can run beside it. There is no automatic sync with a POS yet, so sales are kept in both.",
  },
  {
    q: "What happens when the trial ends?",
    a: "Guests can still order and your data stays. Loyalty and campaigns pause until you pick a plan that includes them.",
  },
  {
    q: "What about customer data?",
    a: "Sharing a number is optional. Bills and offers are two separate boxes, both unticked, and every offer carries a stop link. Each business only ever sees its own customers.",
  },
];

/** The public home page: what it is, one order from scan to return, the demo, the price. */
export function Landing() {
  return (
    <SiteShell>
      <VStack as="section" className={`${css.wrap} ${css.hero}`}>
        <VStack className={css.heroGrid}>
          <h1 className={css.display}>One slip runs the whole table.</h1>
          <VStack gap={6}>
            <p className={css.lead}>
              Guests scan and order. The kitchen cooks from the same slip. They pay by UPI at the table, and a stamp card gives them a reason to come back.
            </p>
            <StartButtons />
            <Text type="supporting">No card needed. Guests never install an app.</Text>
          </VStack>
        </VStack>
      </VStack>
      <HeroStage restaurant="Juniper Kitchen" table="T4" />

      <Section id="path" title="Follow one order">
        <OrderPath />
      </Section>

      <Section
        id="seats"
        tight
        title="Take any seat in the demo restaurant"
        lead="Juniper Kitchen is made up, but it runs on the real product. Order on your phone and watch the slip arrive on a laptop."
      >
        <VStack className={css.bento}>
          <VStack className={css.span3}>
            <OpenTile tone="blush" title="Sit down as a guest" text="Table T1. Order, call a waiter, split the bill." href="/demo/T1" action="Order at table T1" art={<GuestArt />} />
          </VStack>
          <VStack className={css.span3}>
            <OpenTile tone="ink" title="Stand at the pass" text="Tickets by station, with timers and a late flag." href="/login?as=kitchen&next=/kitchen" action="Open the kitchen" art={<KitchenArt />} />
          </VStack>
          <VStack className={css.span3}>
            <OpenTile tone="sky" title="Walk the floor" text="Confirm orders, answer calls, check payments." href="/login?as=waiter&next=/staff" action="Open the waiter floor" art={<FloorArt />} />
          </VStack>
          <VStack className={css.span3}>
            <OpenTile tone="butter" title="Own the place" text="Today's takings, the menu, customers, campaigns." href="/login?as=owner&next=/owner" action="Open the owner dashboard" art={<OwnerArt />} />
          </VStack>
        </VStack>
      </Section>

      <Section id="menu" title="Your food does the talking" lead="Half and full plates, veg marks, spice and allergens, in rupees. Mark a dish sold out once and every phone shows it.">
        <VStack className={css.photos}>
          {DISHES.slice(0, 5).map((d, i) => (
            <figure key={d.id} className={`${css.photo} ${i === 0 ? css.photoBig : ""}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={i === 0 ? d.photo : d.thumb} alt={d.alt} loading="lazy" />
              <figcaption className={css.photoLabel}>
                <HStack hAlign="between" vAlign="center" gap={2}>
                  <HStack gap={1.5} vAlign="center">
                    <FoodMark veg={d.veg} />
                    <Text weight="semibold" color="inherit">
                      {d.name}
                    </Text>
                  </HStack>
                  <Text color="inherit" className={styles.num}>
                    {formatINR(d.price)}
                  </Text>
                </HStack>
              </figcaption>
            </figure>
          ))}
        </VStack>
        <Text type="supporting">Dishes and prices from the demo menu.</Text>
      </Section>

      <Section id="owner" tight title="Know how the night went before you lock up">
        <VStack className={css.bento}>
          <VStack className={`${css.tile} ${css.white} ${css.span4}`} gap={5}>
            <h3 className={css.h3}>What came in, day by day</h3>
            <WeekBars days={SAMPLE_WEEK} caption="Sample takings for one week" height={220} />
            <Text type="supporting">Sample figures. Yours start with your first confirmed bill.</Text>
          </VStack>
          <Tile tone="mint" span={css.span2} title="Your money stays yours" art={<PaidArt />}>
            Guests pay your UPI ID or your counter. No commission, no wallet in the middle. A bill closes only when your staff confirm the payment.
          </Tile>
          <Tile tone="lilac" span={css.span2} title="A sign-in for everyone">
            Waiter, kitchen, cashier, accountant, manager. Each sees their own screens and nothing else, and access ends the moment you remove it.
          </Tile>
          <Tile tone="sky" span={css.span2} title="A low rating reaches you right away">
            One to three stars land on your dashboard with the comment, so you can put it right. Every guest is free to post on Google as well.
          </Tile>
          <Tile tone="butter" span={css.span2} title="See who changed what">
            Price edits, refused payments, new staff: the activity log keeps the name and the time.
          </Tile>
        </VStack>
      </Section>

      <Section id="pricing" title="One price per outlet. No commission." lead="Start with 14 days of Growth, then choose. Every plan has unlimited tables, orders and staff.">
        <PlanCards />
        <HStack>
          <Button label="Compare plans line by line" variant="secondary" href="/pricing" className={css.cta} />
        </HStack>
      </Section>

      <Section id="film" tight title="A visit in twenty seconds">
        <LandingFilm />
      </Section>

      <Section id="questions" title="Before you ask">
        <Questions items={QUESTIONS} />
      </Section>
      <ClosingPanel />
    </SiteShell>
  );
}
