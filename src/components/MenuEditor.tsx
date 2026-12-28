"use client";

import { useState } from "react";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Button } from "@astryxdesign/core/Button";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Drawer, DrawerHeader } from "@astryxdesign/core/Drawer";
import { Grid } from "@astryxdesign/core/Grid";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Selector } from "@astryxdesign/core/Selector";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Switch } from "@astryxdesign/core/Switch";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useToast } from "@astryxdesign/core/Toast";
import { ClipboardDocumentListIcon, PencilSquareIcon, PlusIcon, TrashIcon } from "@heroicons/react/24/outline";
import {
  ALLERGEN_LABELS,
  formatINR,
  groupByCategory,
  parseRupees,
  SPICE_LABELS,
  STATION_LABELS,
  type Allergen,
  type Menu,
  type MenuItem,
  type SpiceLevel,
  type Station,
} from "@/domain";
import { useLive } from "@/lib/live";
import css from "./business/business.module.css";
import { MenuImport } from "./business/MenuImport";
import { send } from "./business/send";
import { Bento, Panel } from "./ui/Panel";
import { FoodMark } from "./ui/FoodMark";
import app from "./ui/app.module.css";
import { useRun } from "./ui/useRun";

interface Draft {
  categoryId: string;
  name: string;
  description: string;
  veg: boolean;
  spice: SpiceLevel;
  station: Station;
  prepMinutes: string;
  allergens: Allergen[];
  variants: { id?: string; name: string; price: string }[];
  available: boolean;
  dealLabel: string;
  dealPercentOff: string;
}

const rupees = (paise: number) => (paise / 100).toFixed(paise % 100 === 0 ? 0 : 2);

function toDraft(item: MenuItem): Draft {
  return {
    categoryId: item.categoryId,
    name: item.name,
    description: item.description,
    veg: item.veg,
    spice: item.spice,
    station: item.station,
    prepMinutes: String(item.prepMinutes),
    allergens: item.allergens,
    variants: item.variants.map((v) => ({ id: v.id, name: v.name, price: rupees(v.price) })),
    available: item.available,
    dealLabel: item.deal?.label ?? "",
    dealPercentOff: item.deal ? String(item.deal.percentOff) : "",
  };
}

const emptyDraft = (categoryId: string): Draft => ({
  categoryId,
  name: "",
  description: "",
  veg: true,
  spice: 0,
  station: "curry",
  prepMinutes: "10",
  allergens: [],
  variants: [{ name: "Regular", price: "" }],
  available: true,
  dealLabel: "",
  dealPercentOff: "",
});

/** Turn the form into the API body; prices typed in rupees become paise. */
function toBody(d: Draft) {
  const variants = d.variants.map((v) => {
    const price = parseRupees(v.price);
    if (price === undefined) throw new Error(`Price for "${v.name || "size"}" must be in rupees, like 180 or 180.50`);
    return { id: v.id, name: v.name, price };
  });
  const prepMinutes = Number(d.prepMinutes);
  if (!Number.isInteger(prepMinutes)) throw new Error("Prep time must be a whole number of minutes");
  return {
    ...d,
    prepMinutes,
    variants,
    dealLabel: d.dealLabel.trim() || undefined,
    dealPercentOff: d.dealPercentOff.trim() ? Number(d.dealPercentOff) : undefined,
  };
}

/** Owner's menu editor: categories, dishes, sizes and prices, deals and availability. */
export function MenuEditor() {
  const live = useLive<{ menu: Menu; now: number }>("/api/owner/menu", 15_000);
  const [editing, setEditing] = useState<{ itemId?: string; draft: Draft }>();
  const [newCategory, setNewCategory] = useState("");
  const [renaming, setRenaming] = useState<{ id: string; name: string }>();
  const [deleting, setDeleting] = useState<MenuItem>();
  const [importing, setImporting] = useState(false);
  const toast = useToast();
  const { busy, run } = useRun(live.refresh);
  const menu = live.data?.menu;

  const save = async () => {
    if (!editing) return;
    const ok = await run(
      () =>
        editing.itemId
          ? send("PUT", `/api/owner/menu/items/${editing.itemId}`, toBody(editing.draft))
          : send("POST", "/api/owner/menu/items", toBody(editing.draft)),
      editing.itemId ? "Dish saved. Guests see it within seconds." : "Dish added. Guests see it within seconds.",
    );
    if (ok) setEditing(undefined);
  };

  if (!menu) return <Skeleton height={320} />;
  const groups = groupByCategory(menu);
  const isEmpty = menu.items.length === 0;

  return (
    <VStack gap={4}>
      <Bento>
        <Panel title={isEmpty ? "Start with your price list" : "Add many dishes at once"} icon={ClipboardDocumentListIcon} tone="butter" span={3}>
          <Text color="inherit">Paste it from a message or a spreadsheet. You see every dish and price before it is saved.</Text>
          <HStack>
            <Button label="Paste a price list" variant={isEmpty ? "primary" : "secondary"} isDisabled={busy} onClick={() => setImporting(true)} />
          </HStack>
        </Panel>
        <Panel title="Add a category" icon={PlusIcon} span={3}>
          <HStack
            as="form"
            gap={2}
            vAlign="end"
            wrap="wrap"
            onSubmit={(e) => {
              e.preventDefault();
              void run(() => send("POST", "/api/owner/menu/categories", { name: newCategory }), "Category added.").then((ok) => ok && setNewCategory(""));
            }}
          >
            <TextInput label="Category name" value={newCategory} onChange={(v) => setNewCategory(v.slice(0, 40))} placeholder="Chef's specials" />
            <Button type="submit" label="Add category" variant="secondary" isDisabled={busy || newCategory.trim().length < 2} />
          </HStack>
        </Panel>
        {[...menu.categories]
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map((category) => {
            const items = groups.find((g) => g.category.id === category.id)?.items ?? [];
            return (
              <Panel
                key={category.id}
                title={category.name}
                action={
                  <HStack gap={1} wrap="wrap">
                    <Button label="Add dish" aria-label={`Add dish to ${category.name}`} variant="secondary" icon={<Icon icon={PlusIcon} />} isDisabled={busy} onClick={() => setEditing({ draft: emptyDraft(category.id) })} />
                    <Button label="Rename" aria-label={`Rename ${category.name}`} variant="ghost" isDisabled={busy} onClick={() => setRenaming({ id: category.id, name: category.name })} />
                    {items.length === 0 ? (
                      <Button
                        label="Delete category"
                        aria-label={`Delete category ${category.name}`}
                        variant="ghost"
                        isDisabled={busy}
                        onClick={() => run(() => send("DELETE", `/api/owner/menu/categories/${category.id}`), "Category deleted.")}
                      />
                    ) : null}
                  </HStack>
                }
              >
                {items.length === 0 ? <Text color="secondary">No dishes yet. Add the first one.</Text> : null}
                <VStack as="ul" className={app.rows}>
                  {items.map((item) => (
                    <VStack as="li" key={item.id} className={css.person}>
                      <HStack gap={3} vAlign="center" className={css.personText}>
                        <FoodMark veg={item.veg} />
                        <VStack gap={0}>
                          <Text weight="semibold">{item.name}</Text>
                          <Text color="secondary" className={app.num}>
                            {item.variants.map((v) => (item.variants.length > 1 ? `${v.name} ${formatINR(v.price)}` : formatINR(v.price))).join(", ")}
                            {item.deal ? `, ${item.deal.percentOff}% off` : ""}
                          </Text>
                          <Text type="supporting">{STATION_LABELS[item.station]} station</Text>
                        </VStack>
                      </HStack>
                      <HStack gap={2} vAlign="center">
                        <Switch
                          label={item.available ? "On the menu" : "Sold out"}
                          value={item.available}
                          isDisabled={busy}
                          onChange={(on) =>
                            run(
                              () => send("PATCH", `/api/owner/menu/items/${item.id}`, { available: on }),
                              on ? `${item.name} is back on the menu.` : `${item.name} marked sold out.`,
                            )
                          }
                        />
                        <IconButton label={`Edit ${item.name}`} icon={<Icon icon={PencilSquareIcon} />} variant="ghost" isDisabled={busy} onClick={() => setEditing({ itemId: item.id, draft: toDraft(item) })} />
                        <IconButton label={`Delete ${item.name}`} icon={<Icon icon={TrashIcon} />} variant="ghost" isDisabled={busy} onClick={() => setDeleting(item)} />
                      </HStack>
                    </VStack>
                  ))}
                </VStack>
              </Panel>
            );
          })}
      </Bento>

      <MenuImport
        menu={menu}
        isOpen={importing}
        onClose={() => setImporting(false)}
        onSaved={(dishes) => {
          setImporting(false);
          live.refresh();
          toast({ body: `${dishes} ${dishes === 1 ? "dish" : "dishes"} added.`, uniqueID: "dl-run", autoHideDuration: 3500 });
        }}
      />

      <Drawer isOpen={editing !== undefined} onOpenChange={(open) => !open && setEditing(undefined)} label={editing?.itemId ? "Edit dish" : "Add a dish"} purpose="form" experimental={{ isFullWidthOnMobile: true }}>
        {editing ? (
          <ItemForm
            menu={menu}
            draft={editing.draft}
            isNew={!editing.itemId}
            busy={busy}
            onChange={(draft) => setEditing({ ...editing, draft })}
            onSave={save}
            onCancel={() => setEditing(undefined)}
          />
        ) : null}
      </Drawer>

      <Dialog isOpen={renaming !== undefined} onOpenChange={(open) => !open && setRenaming(undefined)} purpose="form">
        <DialogHeader title="Rename category" onOpenChange={(open) => !open && setRenaming(undefined)} />
        {renaming ? (
          <VStack
            as="form"
            gap={3}
            padding={4}
            onSubmit={(e) => {
              e.preventDefault();
              void run(() => send("PATCH", `/api/owner/menu/categories/${renaming.id}`, { name: renaming.name }), "Category renamed.").then(
                (ok) => ok && setRenaming(undefined),
              );
            }}
          >
            <TextInput label="Category name" value={renaming.name} onChange={(v) => setRenaming({ ...renaming, name: v.slice(0, 40) })} hasAutoFocus />
            <HStack gap={2} hAlign="end">
              <Button label="Cancel" variant="ghost" onClick={() => setRenaming(undefined)} />
              <Button type="submit" label="Save" variant="primary" isLoading={busy} isDisabled={renaming.name.trim().length < 2} />
            </HStack>
          </VStack>
        ) : null}
      </Dialog>

      <AlertDialog
        isOpen={deleting !== undefined}
        onOpenChange={(open) => !open && setDeleting(undefined)}
        title={`Delete ${deleting?.name ?? "this dish"}?`}
        description="It disappears from guest menus straight away. Past bills keep their copy."
        actionLabel="Delete dish"
        isActionLoading={busy}
        onAction={async () => {
          const item = deleting;
          if (!item) return;
          const ok = await run(() => send("DELETE", `/api/owner/menu/items/${item.id}`), `${item.name} deleted.`);
          if (ok) setDeleting(undefined);
        }}
      />
    </VStack>
  );
}

function ItemForm({
  menu,
  draft,
  isNew,
  busy,
  onChange,
  onSave,
  onCancel,
}: {
  menu: Menu;
  draft: Draft;
  isNew: boolean;
  busy: boolean;
  onChange: (d: Draft) => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => onChange({ ...draft, [key]: value });
  return (
    <VStack
      as="form"
      gap={4}
      onSubmit={(e) => {
        e.preventDefault();
        onSave();
      }}
    >
      <DrawerHeader title={isNew ? "Add a dish" : `Edit ${draft.name}`} onOpenChange={(open) => !open && onCancel()} />
      <TextInput label="Name" value={draft.name} onChange={(v) => set("name", v.slice(0, 80))} isRequired />
      <Selector
        label="Category"
        value={draft.categoryId}
        onChange={(v) => v && set("categoryId", v)}
        options={menu.categories.map((c) => ({ value: c.id, label: c.name }))}
      />
      <TextArea label="Description" rows={3} value={draft.description} onChange={(v) => set("description", v.slice(0, 300))} />
      <Grid columns={2} gap={3}>
        <Selector
          label="Kitchen station"
          value={draft.station}
          onChange={(v) => v && set("station", v as Station)}
          options={Object.entries(STATION_LABELS).map(([k, v]) => ({ value: k, label: v }))}
        />
        <Selector
          label="Spice"
          value={String(draft.spice)}
          onChange={(v) => v && set("spice", Number(v) as SpiceLevel)}
          options={Object.entries(SPICE_LABELS).map(([k, v]) => ({ value: k, label: v }))}
        />
        <TextInput label="Prep time (minutes)" inputMode="numeric" value={draft.prepMinutes} onChange={(v) => set("prepMinutes", v.replace(/\D/g, ""))} />
      </Grid>
      <HStack gap={4} wrap="wrap">
        <Switch label="Vegetarian" value={draft.veg} onChange={(v) => set("veg", v)} />
        <Switch label="Available now" value={draft.available} onChange={(v) => set("available", v)} />
      </HStack>

      <VStack gap={2}>
        <Text type="label">Allergens</Text>
        <Grid columns={{ minWidth: 130 }} gap={1}>
          {(Object.keys(ALLERGEN_LABELS) as Allergen[]).map((a) => (
            <CheckboxInput
              key={a}
              label={ALLERGEN_LABELS[a]}
              value={draft.allergens.includes(a)}
              onChange={(on) => set("allergens", on ? [...draft.allergens, a] : draft.allergens.filter((x) => x !== a))}
            />
          ))}
        </Grid>
      </VStack>

      <VStack gap={2}>
        <Text type="label">Sizes and prices (₹)</Text>
        {draft.variants.map((v, i) => (
          <HStack key={i} gap={2} vAlign="end">
            <TextInput
              label={`Size ${i + 1}`}
              value={v.name}
              placeholder="Half"
              onChange={(name) => set("variants", draft.variants.map((x, j) => (j === i ? { ...x, name: name.slice(0, 30) } : x)))}
            />
            <TextInput
              label="Price"
              inputMode="decimal"
              value={v.price}
              placeholder="180"
              onChange={(price) => set("variants", draft.variants.map((x, j) => (j === i ? { ...x, price } : x)))}
            />
            {draft.variants.length > 1 ? (
              <IconButton
                label={`Remove size ${v.name || i + 1}`}
                icon={<Icon icon={TrashIcon} />}
                variant="ghost"
                onClick={() => set("variants", draft.variants.filter((_, j) => j !== i))}
              />
            ) : null}
          </HStack>
        ))}
        {draft.variants.length < 6 ? (
          <HStack>
            <Button label="Add size" size="sm" variant="ghost" icon={<Icon icon={PlusIcon} />} onClick={() => set("variants", [...draft.variants, { name: "", price: "" }])} />
          </HStack>
        ) : null}
      </VStack>

      <Grid columns={2} gap={3}>
        <TextInput label="Deal label" isOptional value={draft.dealLabel} placeholder="Happy hour: 20% off" onChange={(v) => set("dealLabel", v.slice(0, 60))} />
        <TextInput label="Deal discount %" isOptional inputMode="numeric" value={draft.dealPercentOff} placeholder="20" onChange={(v) => set("dealPercentOff", v)} />
      </Grid>

      <HStack gap={2} hAlign="end">
        <Button label="Cancel" variant="ghost" onClick={onCancel} />
        <Button type="submit" label={isNew ? "Add dish" : "Save dish"} variant="primary" isLoading={busy} />
      </HStack>
    </VStack>
  );
}
