"use client";

import { Button } from "@astryxdesign/core/Button";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { formatINR } from "@/domain";
import { mailto } from "./links";
import page from "./pages.module.css";
import { ClosingPanel, PageIntro } from "./parts";
import { SiteShell } from "./SiteShell";
import css from "./site.module.css";

const FIRST_DAY = [
  { title: "Create your business", text: "A name, a city and one outlet. It starts as a draft, so nothing is public yet." },
  { title: "Paste your price list", text: "One dish per line with its category, price and veg or non-veg. Each dish is sent to a kitchen station, and you can change which." },
  { title: "Add tables and print the codes", text: "Every table has its own code. If one is copied, issue a new one and the old one stops working." },
  { title: "Invite the team", text: "Send each person a link with their role. The kitchen sees the kitchen, the waiter sees the floor." },
  { title: "Publish", text: "Guests can order from that moment. Take the outlet back to draft whenever you need to." },
];

const CAFE = [
  { title: "One person can run it all", text: "The owner's sign-in opens the floor, the kitchen and the bill, so a quiet morning needs one screen." },
  { title: "Drinks queue on their own", text: "Tea, coffee and shakes go to the drinks station, food to the others." },
  { title: "Regulars get counted", text: "A stamp per paid visit, and ₹150 off after five." },
];

const DOSA = 7_000;
const COVERED = DOSA / 2;

export function SolutionsPage() {
  return (
    <SiteShell>
      <PageIntro
        title="Built for tables. Tried on a campus."
        lead="Table service is ready to run. Campus counters are a working demo. Here is how each one goes, and where it stops."
      />

      <VStack as="section" id="restaurants" aria-labelledby="restaurants-h" className={`${css.wrap} ${page.anchor}`} gap={8}>
        <VStack className={page.split}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/demo/dishes/veg-biryani.webp" alt="Veg dum biryani in a clay handi, from the demo menu" className={page.splitPhoto} />
          <VStack gap={5}>
            <h2 id="restaurants-h" className={css.h2}>
              Restaurants with a dinner rush
            </h2>
            <p className={css.lead}>
              Guests order while waiters serve. A waiter still confirms each order, so nobody cooks a mistake, and closes each bill once the money is in.
            </p>
            <h3 className={css.h3}>From sign-up to the first order</h3>
            <ol className={page.numbered}>
              {FIRST_DAY.map((s) => (
                <li key={s.title}>
                  <VStack gap={1}>
                    <Text weight="semibold" type="large">
                      {s.title}
                    </Text>
                    <Text>{s.text}</Text>
                  </VStack>
                </li>
              ))}
            </ol>
          </VStack>
        </VStack>
      </VStack>

      <VStack as="section" id="cafes" aria-labelledby="cafes-h" className={page.band}>
        <VStack className={css.wrap} gap={8}>
          <h2 id="cafes-h" className={css.h2}>
            Cafes with two people on shift
          </h2>
          <VStack className={css.bento}>
            {CAFE.map((c, i) => (
              <VStack key={c.title} className={`${css.tile} ${css.span2} ${[css.butter, css.mint, css.lilac][i]}`} gap={3}>
                <h3 className={css.h3}>{c.title}</h3>
                <Text color="inherit">{c.text}</Text>
              </VStack>
            ))}
          </VStack>
          <Text type="large" className={css.measure}>
            Where it stops: one shared code at a take-away counter is a poor fit, because everyone who scans it lands on the same bill. Give each table its own code.
          </Text>
        </VStack>
      </VStack>

      <VStack as="section" id="campus" aria-labelledby="campus-h" className={`${css.stageWrap} ${page.anchor}`} style={{ paddingBlockEnd: "clamp(3rem, 6vw, 5rem)" }}>
        <VStack className={css.stage}>
          <VStack className={page.split}>
            <VStack gap={5}>
              <h2 id="campus-h" className={css.h2}>
                Campus cafeterias with many counters
              </h2>
              <p className={css.lead}>
                Scan a counter, enter a campus ID, see what the institution covers, and collect with a token. Each counter works its own queue, and the
                institution gets a report for the day.
              </p>
              <Text className={`${css.onInkSoft} ${css.measure}`}>
                North Campus Canteen is a made-up site running on the real code. Payment is at the counter. You cannot set up a campus yourself yet, so
                write to us if you run one.
              </Text>
              <HStack gap={3} wrap="wrap">
                <Button label="Open the campus demo" variant="primary" href="/cafeteria" className={css.cta} />
                <Button label="Talk about your campus" variant="ghost" href={mailto("Campus cafeteria")} className={`${css.cta} ${css.ctaOutline}`} />
              </HStack>
            </VStack>
            <VStack className={`${css.tile} ${css.butter}`} gap={5}>
              <Text color="inherit" weight="semibold">
                Collect at South Indian counter
              </Text>
              <p className={page.token}>C014</p>
              <dl className={page.amounts}>
                <dt>Masala dosa</dt>
                <dd>{formatINR(DOSA)}</dd>
                <dt>Student meal benefit, 50%</dt>
                <dd>{formatINR(COVERED)}</dd>
                <dt>To pay at the counter</dt>
                <dd>{formatINR(DOSA - COVERED)}</dd>
              </dl>
              <Text type="supporting" color="inherit">
                Sample order.
              </Text>
            </VStack>
          </VStack>
        </VStack>
      </VStack>
      <ClosingPanel />
    </SiteShell>
  );
}
