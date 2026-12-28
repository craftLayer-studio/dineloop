"use client";

import { BottomSheet } from "@astryxdesign/core/BottomSheet";
import { Button } from "@astryxdesign/core/Button";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { cartTotal, findItem, findVariant, formatINR, MAX_NOTE_LENGTH, MAX_QTY_PER_LINE, setLineQty, unitPrice, type Cart } from "@/domain";
import type { GuestView } from "@/server/store";
import { FoodMark } from "../ui/FoodMark";
import css from "./guest.module.css";
import { DockAction, DockSummary } from "./OrderBar";
import { QtyStepper } from "./QtyStepper";

/** The order before it is sent: change amounts and notes, then place it. */
export function CartSheet({
  view,
  cart,
  setCart,
  isOpen,
  onOpenChange,
  busy,
  onPlace,
}: {
  view: GuestView;
  cart: Cart;
  setCart: (c: Cart) => void;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  busy: boolean;
  onPlace: () => void;
}) {
  return (
    <BottomSheet isOpen={isOpen} onOpenChange={onOpenChange} label="Your order" purpose="form">
      <VStack gap={4}>
        <HStack hAlign="between" vAlign="center" gap={3}>
          <h2 className={css.sheetTitle}>Your order</h2>
          <Text color="secondary">Table {view.table.label}</Text>
        </HStack>
        {cart.length === 0 ? <Text color="secondary">Your order is empty.</Text> : null}
        <ul className={css.lines}>
          {cart.map((line, index) => {
            const item = findItem(view.menu, line.itemId);
            const variant = item && findVariant(item, line.variantId);
            if (!item || !variant) {
              return (
                <li key={`gone-${index}`} className={css.line}>
                  <HStack gap={3} hAlign="between" vAlign="center">
                    <Text color="accent">A dish you added is no longer on the menu. Remove it to place the order.</Text>
                    <Button label="Remove" variant="secondary" onClick={() => setCart(setLineQty(cart, index, 0))} />
                  </HStack>
                </li>
              );
            }
            return (
              <li key={`${line.itemId}-${line.variantId}-${index}`} className={css.line}>
                <HStack gap={3} hAlign="between" vAlign="start">
                  <HStack gap={2} vAlign="center">
                    <FoodMark veg={item.veg} />
                    <Text weight="semibold">
                      {item.name}
                      {item.variants.length > 1 ? ` (${variant.name})` : ""}
                    </Text>
                  </HStack>
                  <Text className={css.price}>{formatINR(unitPrice(item, variant) * line.qty)}</Text>
                </HStack>
                {item.available ? null : <Text color="accent">Sold out since you added it. Remove it to place the order.</Text>}
                <HStack gap={3} vAlign="end" wrap="wrap">
                  <QtyStepper
                    label={item.name}
                    value={line.qty}
                    canMore={line.qty < MAX_QTY_PER_LINE}
                    onLess={() => setCart(setLineQty(cart, index, line.qty - 1))}
                    onMore={() => setCart(setLineQty(cart, index, line.qty + 1))}
                  />
                  <VStack className={css.grow}>
                    <TextInput
                      label="Note for the kitchen"
                      isOptional
                      placeholder="Less oil, no onion"
                      value={line.note ?? ""}
                      onChange={(v) => setCart(cart.map((l, i) => (i === index ? { ...l, note: v.slice(0, MAX_NOTE_LENGTH) } : l)))}
                    />
                  </VStack>
                </HStack>
              </li>
            );
          })}
        </ul>
        <VStack className={css.sheetFoot}>
          <HStack className={css.bar}>
            <DockSummary note={`plus ${view.restaurant.taxPercent}% GST on the bill`} figure={formatINR(cartTotal(view.menu, cart))} />
            <DockAction label="Place order" isLoading={busy} isDisabled={cart.length === 0} onClick={onPlace} />
          </HStack>
        </VStack>
      </VStack>
    </BottomSheet>
  );
}
