"use client";

import { useState } from "react";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Drawer, DrawerHeader } from "@astryxdesign/core/Drawer";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { List, ListItem } from "@astryxdesign/core/List";
import { Selector } from "@astryxdesign/core/Selector";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Switch } from "@astryxdesign/core/Switch";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import { PencilSquareIcon, PlusIcon, TrashIcon } from "@heroicons/react/24/outline";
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
import { NonVegSquare, VegSquare } from "./ui/marks";
import { useRun } from "./ui/useRun";

async function send(method: string, url: string, body?: unknown) {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(typeof json.error === "string" ? json.error : "Request failed");
  return json;
}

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

  return (
    <VStack gap={6}>
      {[...menu.categories]
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((category) => {
          const items = groups.find((g) => g.category.id === category.id)?.items ?? [];
          return (
            <VStack as="section" key={category.id} gap={2} aria-labelledby={`cat-${category.id}`}>
              <HStack gap={2} hAlign="between" vAlign="center" wrap="wrap">
                <HStack gap={2} vAlign="center">
                  <Heading level={2} id={`cat-${category.id}`}>
                    {category.name}
                  </Heading>
                  <Badge label={String(items.length)} variant="neutral" />
                </HStack>
                <HStack gap={1}>
                  <Button label="Add dish" size="sm" variant="secondary" icon={<Icon icon={PlusIcon} />} isDisabled={busy} onClick={() => setEditing({ draft: emptyDraft(category.id) })} />
                  <Button label="Rename" size="sm" variant="ghost" isDisabled={busy} onClick={() => setRenaming({ id: category.id, name: category.name })} />
                  {items.length === 0 ? (
                    <Button
                      label="Delete category"
                      size="sm"
                      variant="destructive"
                      isDisabled={busy}
                      onClick={() => run(() => send("DELETE", `/api/owner/menu/categories/${category.id}`), "Category deleted.")}
                    />
                  ) : null}
                </HStack>
              </HStack>
              {items.length === 0 ? <Text color="secondary">No dishes yet. Add the first one.</Text> : null}
              <Card padding={0}>
                <List hasDividers>
                  {items.map((item) => (
                    <ListItem
                      key={item.id}
                      startContent={<Icon icon={item.veg ? VegSquare : NonVegSquare} color={item.veg ? "success" : "error"} size="sm" label={item.veg ? "Vegetarian" : "Non-vegetarian"} />}
                      label={item.name}
                      description={`${item.variants.map((v) => `${v.name} ${formatINR(v.price)}`).join(" / ")}${item.deal ? ` · deal ${item.deal.percentOff}% off` : ""} · ${STATION_LABELS[item.station]}`}
                      endContent={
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
                          <IconButton label={`Edit ${item.name}`} icon={<Icon icon={PencilSquareIcon} />} variant="ghost" size="sm" isDisabled={busy} onClick={() => setEditing({ itemId: item.id, draft: toDraft(item) })} />
                          <IconButton label={`Delete ${item.name}`} icon={<Icon icon={TrashIcon} />} variant="ghost" size="sm" isDisabled={busy} onClick={() => setDeleting(item)} />
                        </HStack>
                      }
                    />
                  ))}
                </List>
              </Card>
            </VStack>
          );
        })}

      <Card padding={4} variant="muted">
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
          <TextInput label="New category" value={newCategory} onChange={(v) => setNewCategory(v.slice(0, 40))} placeholder="Chef's specials" />
          <Button type="submit" label="Add category" variant="secondary" isDisabled={busy || newCategory.trim().length < 2} />
        </HStack>
      </Card>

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
