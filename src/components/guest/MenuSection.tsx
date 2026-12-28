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
import { VegSquare } from "../ui/marks";
import { DishRow } from "./DishRow";
import { DishSheet } from "./DishSheet";
import css from "./guest.module.css";
import { countInCart, dishPhoto, type DishPhoto } from "./logic";

/** Demo dish shown large above the menu when it fits the filters; otherwise the first dish with a photo. */
const LEAD_DISH = "butter-chicken";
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
  const withPhoto = view.menu.items.filter((i) => i.available && fits(i) && dishPhoto(i.id, isDemo));
  const lead = withPhoto.find((i) => i.id === LEAD_DISH) ?? withPhoto[0];
  const leadPhoto = lead && dishPhoto(lead.id, isDemo);

  return (
    <VStack gap={8}>
      <VStack gap={4}>
        <HStack gap={2} wrap="wrap">
          <ToggleButton label="Veg only" icon={<Icon icon={VegSquare} color="success" />} isPressed={vegOnly} onPressedChange={setVegOnly} />
          <Button
            label={avoid.length > 0 ? `Allergens, ${avoid.length} left out` : "Allergens"}
            variant="secondary"
            icon={<Icon icon={AdjustmentsHorizontalIcon} />}
            onClick={() => setFilterOpen(true)}
          />
        </HStack>
        {lead && leadPhoto ? <LeadDish item={lead} photo={leadPhoto} onOpen={() => open(lead)} /> : null}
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

function LeadDish({ item, photo, onOpen }: { item: MenuItem; photo: DishPhoto; onOpen: () => void }) {
  const from = Math.min(...item.variants.map((v) => unitPrice(item, v)));
  return (
    <button type="button" className={css.lead} onClick={onOpen}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={photo.full} alt="" className={css.leadPhoto} fetchPriority="high" />
      <span className={css.leadName}>{item.name}</span>
      <span>{item.description}</span>
      <span className={css.leadFoot}>
        <span className={css.price}>
          {item.variants.length > 1 ? "From " : ""}
          {formatINR(from)}
        </span>
        <span className={css.go}>Choose</span>
      </span>
    </button>
  );
}
