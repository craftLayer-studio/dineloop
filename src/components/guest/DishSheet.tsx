"use client";

import { useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { RadioList, RadioListItem } from "@astryxdesign/core/RadioList";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { findVariant, formatINR, MAX_NOTE_LENGTH, MAX_QTY_PER_LINE, unitPrice, type CartLine, type MenuItem } from "@/domain";
import { FoodMark } from "../ui/FoodMark";
import { DishSticker } from "../ui/Paper";
import { DishFacts } from "./DishRow";
import css from "./guest.module.css";
import { kitchenNote, SPICE_CHOICE_LABELS, type DishPhoto, type SpiceChoice } from "./logic";
import { QtyStepper } from "./QtyStepper";

const SPICE_CHOICES = Object.keys(SPICE_CHOICE_LABELS) as SpiceChoice[];

/** One dish in full: size, spice and a note for the kitchen, then how many. */
export function DishSheet({ item, photo, onAdd }: { item: MenuItem; photo?: DishPhoto; onAdd: (line: CartLine) => void }) {
  const [variantId, setVariantId] = useState(item.variants[0].id);
  const [spice, setSpice] = useState<SpiceChoice>("chef");
  const [note, setNote] = useState("");
  const [qty, setQty] = useState(1);
  const variant = findVariant(item, variantId) ?? item.variants[0];

  return (
    <VStack gap={5}>
      {photo ? (
        <div className={css.sheetPlate}>
          <DishSticker src={photo.full} alt={item.name} lean={-4} className={css.sheetSticker} />
        </div>
      ) : null}
      <VStack gap={2}>
        <HStack gap={2} vAlign="center">
          <FoodMark veg={item.veg} />
          {item.deal ? <Text type="supporting">{item.deal.label}</Text> : null}
        </HStack>
        <h2 className={css.sheetTitle}>{item.name}</h2>
        <Text color="secondary">{item.description}</Text>
        <DishFacts item={item} />
      </VStack>
      {item.variants.length > 1 ? (
        <RadioList label="Size" value={variant.id} onChange={setVariantId}>
          {item.variants.map((v) => (
            <RadioListItem key={v.id} value={v.id} label={v.name} endContent={<Text className={css.price}>{formatINR(unitPrice(item, v))}</Text>} />
          ))}
        </RadioList>
      ) : null}
      {item.spice > 0 ? (
        <VStack gap={2}>
          <Text type="label">Spice</Text>
          <SegmentedControl label="Spice" size="lg" layout="fill" value={spice} onChange={(v) => setSpice(v as SpiceChoice)}>
            {SPICE_CHOICES.map((c) => (
              <SegmentedControlItem key={c} value={c} label={SPICE_CHOICE_LABELS[c]} />
            ))}
          </SegmentedControl>
        </VStack>
      ) : null}
      <TextInput
        label="Note for the kitchen"
        isOptional
        placeholder="Less oil, no onion"
        value={note}
        onChange={(v) => setNote(v.slice(0, MAX_NOTE_LENGTH))}
      />
      <HStack gap={3} vAlign="center" className={css.sheetFoot}>
        <QtyStepper
          label={item.name}
          value={qty}
          canLess={qty > 1}
          canMore={qty < MAX_QTY_PER_LINE}
          onLess={() => setQty(qty - 1)}
          onMore={() => setQty(qty + 1)}
        />
        <Button
          label={`Add, ${formatINR(unitPrice(item, variant) * qty)}`}
          aria-label={`Add ${qty} ${item.name}${item.variants.length > 1 ? `, ${variant.name}` : ""} to order, ${formatINR(unitPrice(item, variant) * qty)}`}
          variant="primary"
          size="lg"
          className={css.grow}
          onClick={() => onAdd({ itemId: item.id, variantId: variant.id, qty, note: kitchenNote(spice, note) })}
        />
      </HStack>
    </VStack>
  );
}
