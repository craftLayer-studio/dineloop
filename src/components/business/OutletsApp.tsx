"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { BuildingStorefrontIcon, PlusIcon } from "@heroicons/react/24/outline";
import type { BusinessView } from "@/server/store";
import { Bento, Panel } from "../ui/Panel";
import app from "../ui/app.module.css";
import { useRun } from "../ui/useRun";
import css from "./business.module.css";
import { send } from "./send";
import { useOpenOutlet } from "./useOpenOutlet";

export function OutletsApp({
  outlets,
  currentId,
  canAdd,
  isReadOnly,
}: {
  outlets: BusinessView["outlets"];
  currentId: string;
  /** The plan covers one more outlet. */
  canAdd: boolean;
  isReadOnly: boolean;
}) {
  const router = useRouter();
  const { busy, run } = useRun(() => router.refresh());
  const { opening, open } = useOpenOutlet();
  const [name, setName] = useState("");
  const [city, setCity] = useState("");

  const add = async () => {
    let id = "";
    const ok = await run(async () => {
      ({ id } = await send<{ id: string }>("POST", "/api/owner/outlets", { name, city }));
    }, `${name.trim()} added as a draft.`);
    if (ok) await open(id, "/owner/setup");
  };

  return (
    <Bento>
      <Panel title={`${outlets.length} ${outlets.length === 1 ? "outlet" : "outlets"}`} icon={BuildingStorefrontIcon} span={isReadOnly ? 6 : 4}>
        <VStack as="ul" className={app.rows}>
          {outlets.map((o) => (
            <VStack as="li" key={o.id} className={css.person}>
              <VStack gap={0} className={css.personText}>
                <HStack gap={2} vAlign="center" wrap="wrap">
                  <Text weight="semibold">{o.name}</Text>
                  <Badge label={o.status === "published" ? "Open to guests" : "Draft"} variant={o.status === "published" ? "green" : "neutral"} />
                </HStack>
                <Text color="secondary">{o.city}</Text>
              </VStack>
              {o.id === currentId ? (
                <Text color="secondary">You are here</Text>
              ) : isReadOnly ? null : (
                <Button label="Switch" aria-label={`Switch to ${o.name}`} variant="secondary" isLoading={opening === o.id} isDisabled={opening !== undefined} onClick={() => void open(o.id)} />
              )}
            </VStack>
          ))}
        </VStack>
      </Panel>
      {isReadOnly ? null : (
        <Panel title="Add an outlet" icon={PlusIcon} tone="sky" span={2}>
          {canAdd ? (
            <VStack
              as="form"
              gap={4}
              onSubmit={(e) => {
                e.preventDefault();
                void add();
              }}
            >
              <Text color="inherit">It gets its own menu, tables, prices and reports, and starts as a draft. Your plan is charged per outlet.</Text>
              <TextInput label="Outlet name" isRequired value={name} onChange={(v) => setName(v.slice(0, 80))} />
              <TextInput label="City" isRequired value={city} onChange={(v) => setCity(v.slice(0, 60))} />
              <Button type="submit" label="Add and set up" variant="primary" isLoading={busy || opening !== undefined} isDisabled={name.trim().length < 2 || city.trim().length < 2} />
            </VStack>
          ) : (
            <>
              <Text color="inherit">Your plan covers one outlet. Pro covers as many as you run, priced per outlet, with one place to switch between them.</Text>
              <HStack>
                <Button label="See plans" variant="primary" href="/owner/plan" />
              </HStack>
            </>
          )}
        </Panel>
      )}
    </Bento>
  );
}
