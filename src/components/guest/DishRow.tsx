"use client";

import { useEffect, useState } from "react";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { FireIcon, PlusIcon } from "@heroicons/react/24/outline";
import { ALLERGEN_LABELS, formatINR, SPICE_LABELS, unitPrice, type MenuItem } from "@/domain";
import { FoodMark } from "../ui/FoodMark";
import css from "./guest.module.css";
import type { DishPhoto } from "./logic";

const ADDED_MS = 1200;

function Spice({ level }: { level: MenuItem["spice"] }) {
  return (
    <HStack gap={0.5} vAlign="center">
      {Array.from({ length: level }, (_, i) => (
        <Icon key={i} icon={FireIcon} size="xsm" color="accent" />
      ))}
      <Text type="supporting">{SPICE_LABELS[level]}</Text>
    </HStack>
  );
}

/** Spice and allergens in one line. The restaurant enters both. */
export function DishFacts({ item }: { item: MenuItem }) {
  return (
    <HStack gap={3} vAlign="center" wrap="wrap">
      <Spice level={item.spice} />
      <Text type="supporting">
        {item.allergens.length > 0 ? `Contains ${item.allergens.map((a) => ALLERGEN_LABELS[a].toLowerCase()).join(", ")}` : "No listed allergens"}
      </Text>
    </HStack>
  );
}

function Price({ item }: { item: MenuItem }) {
  const [first] = item.variants;
  if (item.variants.length > 1) {
    return <Text className={css.price}>From {formatINR(Math.min(...item.variants.map((v) => unitPrice(item, v))))}</Text>;
  }
  return (
    <HStack gap={2} vAlign="center">
      <Text className={css.price}>{formatINR(unitPrice(item, first))}</Text>
      {item.deal ? (
        <Text type="supporting" hasStrikethrough className={css.num}>
          {formatINR(first.price)}
        </Text>
      ) : null}
    </HStack>
  );
}

/** One dish. A single size goes straight into the order; a dish with sizes opens its sheet first. */
export function DishRow({
  item,
  photo,
  inOrder,
  onAdd,
  onOpen,
}: {
  item: MenuItem;
  photo?: DishPhoto;
  inOrder: number;
  onAdd: () => void;
  onOpen: () => void;
}) {
  const [added, setAdded] = useState(false);
  const hasSizes = item.variants.length > 1;

  useEffect(() => {
    if (!added) return;
    const t = setTimeout(() => setAdded(false), ADDED_MS);
    return () => clearTimeout(t);
  }, [added]);

  return (
    <article aria-labelledby={`dish-${item.id}`} className={`${css.dish} ${photo ? css.dishWithPhoto : ""} ${item.available ? "" : css.dishGone}`}>
      <VStack className={css.dishText}>
        <HStack gap={2} vAlign="center">
          <FoodMark veg={item.veg} />
          {item.deal ? <Badge label={item.deal.label} variant="orange" /> : null}
        </HStack>
        <VStack gap={1}>
          <h3 id={`dish-${item.id}`} className={css.dishName}>
            {item.name}
          </h3>
          <Price item={item} />
        </VStack>
        <Text color="secondary">{item.description}</Text>
        <DishFacts item={item} />
        {inOrder > 0 ? <Text className={css.inOrder}>{inOrder} in your order</Text> : null}
      </VStack>
      <VStack className={css.dishSide}>
        {photo ? (
          <button type="button" className={css.photoButton} disabled={!item.available} onClick={onOpen} aria-label={`See ${item.name}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo.thumb} alt="" className={css.photo} loading="lazy" />
          </button>
        ) : null}
        {item.available ? (
          <Button
            label={added ? "Added" : "Add"}
            aria-label={hasSizes ? `Choose a size of ${item.name}` : `Add ${item.name} to order`}
            variant="secondary"
            elevation="low"
            className={css.add}
            icon={<Icon icon={PlusIcon} />}
            onClick={() => {
              if (hasSizes) return onOpen();
              onAdd();
              setAdded(true);
            }}
          />
        ) : (
          <span className={css.gone}>Sold out</span>
        )}
      </VStack>
    </article>
  );
}
