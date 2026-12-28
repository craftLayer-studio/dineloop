"use client";

import type { ReactNode } from "react";
import { Badge } from "@astryxdesign/core/Badge";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TABLE_STATE_LABELS, type TableState } from "@/domain";
import { OrderSlip } from "../ui/OrderSlip";
import { TABLE_BADGE } from "../ui/status";
import { WeekBars } from "../ui/WeekBars";
import { SCREENS } from "./HeroStage";
import { Phone } from "../ui/Paper";
import { ClosingPanel, PageIntro, Section, StartButtons, Ticks, type Tone } from "./parts";
import { SAMPLE_WEEK } from "./sample";
import { SiteShell } from "./SiteShell";
import page from "./pages.module.css";
import css from "./site.module.css";

interface Chapter {
  id: string;
  who: string;
  title: string;
  lead: string;
  points: string[];
  tone: Tone;
  art: ReactNode;
}

const FLOOR: { label: string; state: TableState; note: string }[] = [
  { label: "T1", state: "eating", note: "Seated 34 min" },
  { label: "T2", state: "needs_help", note: "Called 1 min ago" },
  { label: "T3", state: "free", note: "Ready for guests" },
  { label: "T4", state: "bill_requested", note: "₹920 due" },
];

function FloorArt() {
  return (
    <VStack className={page.floor}>
      {FLOOR.map((t) => (
        <VStack key={t.label} className={page.floorTable}>
          <Text className={page.floorLabel}>{t.label}</Text>
          <HStack>
            <Badge label={TABLE_STATE_LABELS[t.state]} variant={TABLE_BADGE[t.state]} />
          </HStack>
          <Text type="supporting">{t.note}</Text>
        </VStack>
      ))}
    </VStack>
  );
}

const CHAPTERS: Chapter[] = [
  {
    id: "guest",
    who: "Guests",
    title: "The guest never waits for a menu",
    lead: "The code on the table opens the menu in the phone's browser. Everyone at the table orders onto the same bill.",
    points: [
      "Half and full plates, veg marks, spice level and allergens",
      "Veg only, or leave out dishes with an allergen",
      "A note to the kitchen on any dish",
      "Call a waiter or ask for the bill",
      "Tip, split up to 20 ways, and open a UPI app with the amount filled in",
    ],
    tone: "blush",
    art: <Phone src={SCREENS.menu} alt="The guest menu on a phone, with two dishes in the order." className={page.chapterPhone} />,
  },
  {
    id: "kitchen",
    who: "Kitchen",
    title: "The kitchen cooks from the same slip",
    lead: "Each dish lands on its own station. Late tickets move to the front, then the oldest.",
    points: [
      "Five stations: tandoor, curry and rice, grill and fry, cold and desserts, drinks",
      "A timer on every ticket, measured against the prep time you set",
      "Start and finish a dish, or bump the whole ticket",
      "Dark screen, large type, no typing",
    ],
    tone: "ink",
    art: (
      <OrderSlip
        size="lg"
        title="T4, order 7K2M"
        status="cooking"
        meta="12 min since sent. Target 15 min."
        lines={[
          { qty: 1, name: "Paneer Tikka", variantName: "Full" },
          { qty: 2, name: "Butter Naan", variantName: "Regular", note: "One without butter" },
        ]}
      />
    ),
  },
  {
    id: "floor",
    who: "Floor staff",
    title: "The floor shows who needs you next",
    lead: "Waiters confirm each order before it reaches the kitchen, see every call, and close the bill themselves.",
    points: [
      "Five table states, from free to bill requested",
      "Calls from tables with how long they have waited",
      "Ready dishes to carry out",
      "Confirm that a UPI payment arrived, or mark cash as collected",
    ],
    tone: "sky",
    art: <FloorArt />,
  },
  {
    id: "owner",
    who: "Owners",
    title: "The owner sees the day without asking",
    lead: "Takings, tables in use, top dishes and low ratings on one page. Longer periods are in reports.",
    points: [
      "Paste a price list of up to 300 dishes, or edit them one by one",
      "Mark a dish sold out and every phone shows it",
      "Reports for 7, 30 or 90 days, with a CSV download",
      "Nine staff roles, each with its own screens",
      "An activity log that names who changed what",
    ],
    tone: "butter",
    art: (
      <VStack className={`${css.tile} ${css.white}`} gap={4}>
        <WeekBars days={SAMPLE_WEEK} caption="Sample takings for one week" height={220} />
        <Text type="supporting">Sample figures.</Text>
      </VStack>
    ),
  },
];

const RETURNING = [
  { title: "A number, if they want to give one", text: "Sharing a mobile number is optional and the order works the same without it. Bills and offers are separate choices, both unticked." },
  { title: "A stamp for every paid visit", text: "Five stamps take ₹150 off the next bill. The coupon is made and checked by the server, so it works once." },
  { title: "One spin after the bill", text: "Every slice of the wheel is a coupon for the next visit." },
  { title: "Ratings you can act on", text: "One to three stars go to your dashboard at once. Add your Google link and guests can post there too." },
];

const NOT_YET = [
  { title: "WhatsApp messages to real guests", text: "The demo shows how campaigns and bills would look. Nothing is sent." },
  { title: "A card or UPI gateway", text: "Guests pay your UPI ID directly, and your staff confirm the money arrived." },
  { title: "POS and printer links", text: "DineLoop runs beside your POS. Slips are on screen, not on paper." },
  { title: "Stock and recipes", text: "There is no inventory module." },
  { title: "Your own dish photos and emailed receipts", text: "Both are planned. Menus are text for now." },
];

export function FeaturesPage() {
  return (
    <SiteShell>
      <PageIntro title="Four people, one order." lead="A guest, a cook, a waiter and an owner look at the same slip, each on their own screen. Screens refresh every few seconds.">
        <StartButtons />
        <nav aria-label="On this page" className={page.jump}>
          {CHAPTERS.map((c) => (
            <a key={c.id} href={`#${c.id}`} className={page.jumpLink}>
              {c.who}
            </a>
          ))}
        </nav>
      </PageIntro>

      <VStack className={page.chapters}>
        {CHAPTERS.map((c, i) => (
          <VStack as="section" key={c.id} id={c.id} aria-labelledby={`${c.id}-h`} className={`${page.chapter} ${css[c.tone]} ${i % 2 ? page.chapterFlip : ""}`}>
            <VStack gap={5}>
              <h2 id={`${c.id}-h`} className={css.h2}>
                {c.title}
              </h2>
              <p className={css.lead}>{c.lead}</p>
              <Ticks items={c.points} />
            </VStack>
            <VStack className={page.chapterArt}>{c.art}</VStack>
          </VStack>
        ))}
      </VStack>

      <Section id="returning" title="Then give them a reason to return">
        <ul className={`${page.ledger} ${page.ledgerPlain}`}>
          {RETURNING.map((r) => (
            <li key={r.title}>
              <VStack gap={2}>
                <h3 className={css.h3}>{r.title}</h3>
                <Text className={css.measure}>{r.text}</Text>
              </VStack>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="not-yet" tight title="What it does not do yet" lead="Better to know now than in week two.">
        <ul className={page.ledgerList}>
          {NOT_YET.map((n) => (
            <li key={n.title} className={page.answerRow}>
              <Text weight="semibold" type="large">
                {n.title}
              </Text>
              <Text className={css.measure}>{n.text}</Text>
            </li>
          ))}
        </ul>
      </Section>
      <ClosingPanel />
    </SiteShell>
  );
}
