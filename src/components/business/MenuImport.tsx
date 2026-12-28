"use client";

import { useMemo, useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Drawer, DrawerHeader } from "@astryxdesign/core/Drawer";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { formatINR, STATION_LABELS, type Menu } from "@/domain";
import { FoodMark } from "../ui/FoodMark";
import app from "../ui/app.module.css";
import css from "./business.module.css";
import { FormError } from "./FormError";
import { importText, previewImport } from "./import-preview";
import { send } from "./send";

const EXAMPLE = "Starters, Paneer Tikka, 320, veg\nMains, Butter Chicken, 420, nonveg\nBreads, Butter Naan, 60, veg";

/** Paste a price list, see what it becomes, then save the readable lines in one go. */
export function MenuImport({ menu, isOpen, onClose, onSaved }: { menu: Menu; isOpen: boolean; onClose: () => void; onSaved: (dishes: number) => void }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const { dishes, skipped } = useMemo(() => previewImport(text, menu), [text, menu]);

  const save = async () => {
    setBusy(true);
    setError(undefined);
    try {
      const saved = await send<{ dishes: number }>("POST", "/api/owner/menu/import", { text: importText(dishes) });
      setText("");
      onSaved(saved.dishes);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the menu.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Drawer isOpen={isOpen} onOpenChange={(open) => !open && onClose()} label="Paste your price list" purpose="form" experimental={{ isFullWidthOnMobile: true }}>
      <VStack
        as="form"
        gap={4}
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <DrawerHeader title="Paste your price list" onOpenChange={(open) => !open && onClose()} />
        <Text color="secondary">One dish per line: category, dish, price in rupees, then veg or nonveg. You can also copy four columns from a spreadsheet.</Text>
        <TextArea label="Price list" rows={8} placeholder={EXAMPLE} hasSpellCheck={false} value={text} onChange={setText} />
        <FormError message={error} />
        <VStack gap={3} aria-live="polite">
          {dishes.length > 0 ? (
            <VStack gap={1}>
              <Text weight="semibold">
                {dishes.length} {dishes.length === 1 ? "dish" : "dishes"} to add
              </Text>
              <VStack as="ul" className={`${app.rows} ${css.importList}`}>
                {dishes.map((d) => (
                  <VStack as="li" key={`${d.category}|${d.name}`} className={app.row}>
                    <HStack gap={2} vAlign="center">
                      <FoodMark veg={d.veg} />
                      <VStack gap={0}>
                        <Text>{d.name}</Text>
                        <Text type="supporting">
                          {d.category}, {STATION_LABELS[d.station]}
                        </Text>
                      </VStack>
                    </HStack>
                    <Text weight="semibold" className={app.num}>
                      {formatINR(d.price)}
                    </Text>
                  </VStack>
                ))}
              </VStack>
            </VStack>
          ) : null}
          {skipped.length > 0 ? (
            <VStack gap={1}>
              <Text weight="semibold">
                {skipped.length} {skipped.length === 1 ? "line" : "lines"} left out
              </Text>
              <VStack as="ul" className={`${app.rows} ${css.importList}`}>
                {skipped.map((reason) => (
                  <li key={reason}>
                    <Text color="secondary">{reason}</Text>
                  </li>
                ))}
              </VStack>
            </VStack>
          ) : null}
        </VStack>
        <Text type="supporting">The kitchen station is a guess from the category, and prep time starts at 15 minutes. Edit any dish afterwards.</Text>
        <HStack gap={2} hAlign="end">
          <Button label="Cancel" variant="ghost" onClick={onClose} />
          <Button
            type="submit"
            label={dishes.length > 0 ? `Add ${dishes.length} ${dishes.length === 1 ? "dish" : "dishes"}` : "Add dishes"}
            variant="primary"
            isLoading={busy}
            isDisabled={dishes.length === 0}
          />
        </HStack>
      </VStack>
    </Drawer>
  );
}
