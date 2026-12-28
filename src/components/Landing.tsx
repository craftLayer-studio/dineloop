"use client";

import { Button } from "@astryxdesign/core/Button";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { formatINR } from "@/domain";
import { LandingFilm } from "./LandingFilm";
import collage from "./site/collage.module.css";
import { HeroStage, SCREENS } from "./site/HeroStage";
import { OrderPath } from "./site/OrderPath";
import { ClosingPanel, OpenTile, PlanCards, Questions, Section, Tile } from "./site/parts";
import { ActivityArt, FloorArt, GuestArt, KitchenArt, OwnerArt, PaidArt, RatingArt, RolesArt } from "./site/SeatArt";
import { DISHES } from "./site/sample";
import { SiteShell } from "./site/SiteShell";
import css from "./site/site.module.css";
import { FoodMark } from "./ui/FoodMark";
import { Doodle, Monitor, TapedPhoto } from "./ui/Paper";
import paper from "./ui/paper.module.css";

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

/** How far each photo of the kraft band leans, in degrees. */
const LEANS = [-2.5, 1.5, -1, 2.5, -1.5];

/** The public home page: what it is, one order from scan to return, the demo, the price. */
export function Landing() {
  return (
    <SiteShell>
      <HeroStage />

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

      <section id="menu" aria-labelledby="menu-h" className={`${paper.kraft} ${collage.band}`}>
        <Doodle kind="samosa" lean={10} className={collage.bandDoodle} />
        <VStack gap={8} className={css.wrap}>
          <div className={collage.bandHead}>
            <h2 id="menu-h" className={css.h2}>
              Your food does the talking
            </h2>
            <p className={css.lead}>Half and full plates, veg marks, spice and allergens, in rupees. Mark a dish sold out once and every phone shows it.</p>
          </div>
          <div className={collage.shots}>
            {DISHES.slice(0, 5).map((d, i) => (
              <TapedPhoto key={d.id} src={d.thumb} alt={d.alt} lean={LEANS[i]} tape={-LEANS[i] * 3} className={collage.shot}>
                <figcaption className={collage.shotLabel}>
                  <HStack gap={1.5} vAlign="center">
                    <FoodMark veg={d.veg} />
                    <Text weight="semibold" color="inherit">
                      {d.name}
                    </Text>
                  </HStack>
                  <Text color="inherit">{formatINR(d.price)}</Text>
                </figcaption>
              </TapedPhoto>
            ))}
          </div>
          <Text type="supporting" color="inherit">
            Dishes and prices from the demo menu.
          </Text>
        </VStack>
      </section>

      <Section id="owner" tight title="Know how the night went before you lock up">
        <VStack gap={4}>
          <div className={collage.desk}>
            <Monitor src={SCREENS.desk} alt="The owner's Today screen: money collected, orders in the kitchen, tables in use and the week in bars" className={collage.deskScreen} />
          </div>
          <VStack className={css.bento}>
            <Tile tone="mint" span={css.span3} title="Your money stays yours" art={<PaidArt />}>
              Guests pay your UPI ID or your counter. No commission, no wallet in the middle. A bill closes only when your staff confirm the payment.
            </Tile>
            <Tile tone="lilac" span={css.span3} title="A sign-in for everyone" art={<RolesArt />}>
              Waiter, kitchen, cashier, accountant, manager. Each sees their own screens and nothing else, and access ends the moment you remove it.
            </Tile>
            <Tile tone="blush" span={css.span3} title="A low rating reaches you right away" art={<RatingArt />}>
              One to three stars land on your dashboard with the comment, so you can put it right. Every guest is free to post on Google as well.
            </Tile>
            <Tile tone="butter" span={css.span3} title="See who changed what" art={<ActivityArt />}>
              Price edits, refused payments, new staff: the activity log keeps the name and the time.
            </Tile>
          </VStack>
          <Text type="supporting">The screen and the examples show the demo restaurant. Its figures are made up.</Text>
        </VStack>
      </Section>

      <Section id="pricing" title="One price per outlet. No commission." lead="Start with 14 days of Growth, then choose. Every plan has unlimited tables, orders and staff.">
        <PlanCards />
        <HStack>
          <Button label="Compare plans line by line" variant="secondary" href="/pricing" className={css.cta} />
        </HStack>
      </Section>

      <Section id="film" tight title="A visit in twenty-five seconds">
        <LandingFilm />
      </Section>

      <Section id="questions" title="Before you ask">
        <Questions items={QUESTIONS} />
      </Section>
      <ClosingPanel />
    </SiteShell>
  );
}
