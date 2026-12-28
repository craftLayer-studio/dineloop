"use client";

import { useMemo, useState } from "react";
import { BottomSheet } from "@astryxdesign/core/BottomSheet";
import { Button } from "@astryxdesign/core/Button";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Icon } from "@astryxdesign/core/Icon";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { ToggleButton } from "@astryxdesign/core/ToggleButton";
import { AdjustmentsHorizontalIcon } from "@heroicons/react/24/outline";
import { addToCart, ALLERGEN_LABELS, formatINR, groupByCategory, unitPrice, type Allergen, type Cart, type CartLine, type MenuItem } from "@/domain";
import type { GuestView } from "@/server/store";
import { FoodMark } from "../ui/FoodMark";
import { VegSquare } from "../ui/marks";
import { Tape } from "../ui/Paper";
import paper from "../ui/paper.module.css";
import { DishRow } from "./DishRow";
import { DishSheet } from "./DishSheet";
import css from "./guest.module.css";
import { countInCart, dishPhoto, type DishPhoto } from "./logic";

/** Demo dish that comes first in the photo strip above the menu, when it fits the filters. */
const LEAD_DISH = "butter-chicken";
const MAX_PICKS = 6;
const FILTER_ALLERGENS: Allergen[] = ["dairy", "gluten", "nuts", "peanuts", "egg", "fish"];

export function MenuSection({
  view,
  cart,
  setCart,
  isClosed,
  onBill,
}: {
  view: GuestView;
  cart: Cart;
  setCart: (c: Cart) => void;
  isClosed: boolean;
  onBill: () => void;
}) {
  const [vegOnly, setVegOnly] = useState(false);
  const [avoid, setAvoid] = useState<Allergen[]>([]);
  const [filterOpen, setFilterOpen] = useState(false);
  // `opened` counts up so the sheet starts fresh each time, and keeps its dish while it slides away.
  const [sheet, setSheet] = useState<{ item: MenuItem; opened: number; isOpen: boolean }>();
  const groups = useMemo(() => groupByCategory(view.menu), [view.menu]);
  const { isDemo } = view.restaurant;

  if (isClosed) {
    return (
      <VStack className={css.tile}>
        <h2 className={css.sheetTitle}>This visit is closed</h2>
        <Text>Open the bill to leave a review, or start a new visit at this table.</Text>
        <Button label="Open the bill" variant="primary" size="lg" onClick={onBill} />
      </VStack>
    );
  }

  const fits = (item: MenuItem) => (!vegOnly || item.veg) && !item.allergens.some((a) => avoid.includes(a));
  const add = (line: CartLine) => setCart(addToCart(cart, line));
  const open = (item: MenuItem) => setSheet({ item, opened: (sheet?.opened ?? 0) + 1, isOpen: true });
  const picks = view.menu.items
    .flatMap((item) => {
      const photo = item.available && fits(item) ? dishPhoto(item.id, isDemo) : undefined;
      return photo ? [{ item, photo }] : [];
    })
    .sort((a, b) => Number(b.item.id === LEAD_DISH) - Number(a.item.id === LEAD_DISH))
    .slice(0, MAX_PICKS);

  return (
    <VStack gap={8}>
      <VStack gap={4}>
        <HStack gap={2} wrap="wrap" className={css.filters}>
          <ToggleButton label="Veg only" icon={<Icon icon={VegSquare} color="success" />} isPressed={vegOnly} onPressedChange={setVegOnly} />
          <Button
            label={avoid.length > 0 ? `Allergens, ${avoid.length} left out` : "Allergens"}
            variant="secondary"
            icon={<Icon icon={AdjustmentsHorizontalIcon} />}
            onClick={() => setFilterOpen(true)}
          />
        </HStack>
        {picks.length > 0 ? <Picks picks={picks} onOpen={open} /> : null}
      </VStack>

      {groups.map(({ category, items }) => {
        const shown = items.filter(fits);
        return (
          <VStack as="section" key={category.id} id={`cat-${category.id}`} gap={3} className={css.category} aria-labelledby={`h-${category.id}`}>
            <h2 className={css.categoryName} id={`h-${category.id}`}>
              {category.name}
            </h2>
            {shown.length === 0 ? <Text color="secondary">Nothing here matches your filters.</Text> : null}
            <ul className={css.dishes}>
              {shown.map((item) => (
                <li key={item.id}>
                  <DishRow
                    item={item}
                    photo={dishPhoto(item.id, isDemo)}
                    inOrder={countInCart(cart, item.id)}
                    onAdd={() => add({ itemId: item.id, variantId: item.variants[0].id, qty: 1 })}
                    onOpen={() => open(item)}
                  />
                </li>
              ))}
            </ul>
          </VStack>
        );
      })}

      <BottomSheet isOpen={sheet?.isOpen ?? false} onOpenChange={(isOpen) => setSheet(sheet && { ...sheet, isOpen })} label={sheet?.item.name ?? "Dish"}>
        {sheet ? (
          <DishSheet
            key={sheet.opened}
            item={sheet.item}
            photo={dishPhoto(sheet.item.id, isDemo)}
            onAdd={(line) => {
              add(line);
              setSheet({ ...sheet, isOpen: false });
            }}
          />
        ) : null}
      </BottomSheet>

      <BottomSheet isOpen={filterOpen} onOpenChange={setFilterOpen} label="Leave out dishes with">
        <VStack gap={4}>
          <VStack gap={1}>
            <h2 className={css.sheetTitle}>Leave out dishes with</h2>
            <Text color="secondary">Based on what the restaurant listed. Tell your waiter about a serious allergy.</Text>
          </VStack>
          <VStack className={css.allergens}>
            {FILTER_ALLERGENS.map((a) => (
              <CheckboxInput
                key={a}
                label={ALLERGEN_LABELS[a]}
                value={avoid.includes(a)}
                onChange={(on) => setAvoid(on ? [...avoid, a] : avoid.filter((x) => x !== a))}
              />
            ))}
          </VStack>
          <Button label="Show dishes" variant="primary" size="lg" width="100%" onClick={() => setFilterOpen(false)} />
        </VStack>
      </BottomSheet>
    </VStack>
  );
}

/** Dishes with a photo, on a torn strip of kraft that scrolls sideways. Each one opens its sheet. */
function Picks({ picks, onOpen }: { picks: { item: MenuItem; photo: DishPhoto }[]; onOpen: (item: MenuItem) => void }) {
  return (
    <section className={`${paper.kraft} ${css.picks}`} aria-labelledby="picks">
      <h2 id="picks" className={css.picksTitle}>
        See it before you order it
      </h2>
      <ul className={css.picksRow}>
        {picks.map(({ item, photo }, i) => {
          const from = Math.min(...item.variants.map((v) => unitPrice(item, v)));
          return (
            <li key={item.id}>
              <button type="button" className={css.pick} onClick={() => onOpen(item)}>
                {i === 0 ? <Tape tiltBy={-5} /> : null}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={i === 0 ? photo.full : photo.thumb} alt="" fetchPriority={i === 0 ? "high" : undefined} loading={i > 1 ? "lazy" : undefined} />
                <span className={css.pickName}>
                  <FoodMark veg={item.veg} />
                  {item.name}
                </span>
                <span className={css.pickFoot}>
                  {item.variants.length > 1 ? "From " : ""}
                  {formatINR(from)}
                  <span className={css.go}>Choose</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
