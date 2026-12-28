"use client";

import { Badge } from "@astryxdesign/core/Badge";
import { Icon } from "@astryxdesign/core/Icon";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { formatINR } from "@/domain";
import { FoodMark } from "../ui/FoodMark";
import { LoopMark } from "../ui/marks";
import styles from "../ui/dl.module.css";
import { DISHES } from "./sample";
import css from "./site.module.css";

const STAMPS = 5;
const STAMPS_EARNED = 3;

function ScanArt() {
  return (
    <VStack className={`${css.stopArt} ${css.blush}`} gap={3}>
      {DISHES.slice(0, 2).map((d) => (
        <HStack key={d.id} gap={3} vAlign="center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={d.thumb} alt="" className={css.thumb} style={{ inlineSize: "4rem" }} loading="lazy" />
          <VStack gap={0}>
            <HStack gap={1} vAlign="center">
              <FoodMark veg={d.veg} />
              <Text weight="semibold">{d.name}</Text>
            </HStack>
            <Text className={styles.num}>{formatINR(d.price)}</Text>
          </VStack>
        </HStack>
      ))}
    </VStack>
  );
}

function CookArt() {
  return (
    <VStack className={`${css.stopArt} ${css.ink}`} gap={3}>
      <HStack hAlign="between" vAlign="center">
        <Text weight="bold" size="2xl" color="inherit" className={styles.num}>
          T4
        </Text>
        <Badge label="Cooking" variant="orange" />
      </HStack>
      <Text color="inherit">2× Butter Naan</Text>
      <Text color="inherit">1× Paneer Tikka, full</Text>
      <Text className={css.onInkSoft}>6 of 15 min</Text>
    </VStack>
  );
}

function PayArt() {
  return (
    <VStack className={`${css.stopArt} ${css.white}`}>
      <dl className={css.receipt}>
        <dt>Food</dt>
        <dd>{formatINR(80_000)}</dd>
        <dt>GST 5%</dt>
        <dd>{formatINR(4_000)}</dd>
        <dt>Tip 10%</dt>
        <dd>{formatINR(8_000)}</dd>
        <dt className={css.receiptTotal}>Split by 2</dt>
        <dd className={css.receiptTotal}>{formatINR(46_000)}</dd>
      </dl>
    </VStack>
  );
}

function ReturnArt() {
  return (
    <VStack className={`${css.stopArt} ${css.butter}`} gap={3}>
      <VStack className={css.stamps}>
        {Array.from({ length: STAMPS }, (_, i) => (
          <span key={i} className={`${css.stamp} ${i < STAMPS_EARNED ? css.stampOn : ""}`}>
            {i < STAMPS_EARNED ? <Icon icon={LoopMark} size="sm" color="inherit" /> : null}
          </span>
        ))}
      </VStack>
      <Text weight="semibold">Two more visits to ₹150 off</Text>
    </VStack>
  );
}

const STOPS = [
  { title: "Scan", text: "The code on the table opens your menu in the browser: veg marks, spice, allergens, half and full plates.", Art: ScanArt },
  { title: "Cook", text: "A waiter confirms and each dish lands on its own station, oldest first, with a timer.", Art: CookArt },
  { title: "Pay", text: "GST, tip and split are worked out. The guest pays your UPI ID and staff confirm it arrived.", Art: PayArt },
  { title: "Return", text: "Guests who leave a number collect a stamp for every paid visit. Five stamps take ₹150 off the next bill.", Art: ReturnArt },
];

export function OrderPath() {
  return (
    <VStack as="ol" className={css.path}>
      {STOPS.map(({ title, text, Art }) => (
        <VStack as="li" key={title} gap={4} className={css.stop}>
          <h3 className={css.h3}>{title}</h3>
          <Text color="secondary">{text}</Text>
          <Art />
        </VStack>
      ))}
    </VStack>
  );
}
