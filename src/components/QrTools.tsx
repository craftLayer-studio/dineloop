"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Button } from "@astryxdesign/core/Button";
import { Selector } from "@astryxdesign/core/Selector";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { PencilSquareIcon, PlusIcon } from "@heroicons/react/24/outline";
import { postJson } from "@/lib/live";
import { send } from "./business/send";
import { Bento, Panel } from "./ui/Panel";
import { useRun } from "./ui/useRun";

type Asking = "rotate" | "remove";

/** Add a table, replace a table's code, or take a table away. */
export function QrTools({ tables, isDemo }: { tables: { id: string; label: string }[]; isDemo: boolean }) {
  const router = useRouter();
  const { busy, run } = useRun(() => router.refresh());
  const [label, setLabel] = useState("");
  const [seats, setSeats] = useState("4");
  const [chosen, setChosen] = useState<string>(tables[0]?.id ?? "");
  const [asking, setAsking] = useState<Asking>();
  // The chosen table may have just been removed: fall back to the first one left.
  const table = tables.find((t) => t.id === chosen) ?? tables[0];

  const confirm = async () => {
    if (!table) return;
    const ok =
      asking === "remove"
        ? await run(() => send("DELETE", `/api/owner/tables/${table.id}`), `Table ${table.label} removed. Take its code off the table.`)
        : await run(() => postJson(`/api/owner/tables/${table.id}/rotate`), `New code for ${table.label}. Print it again.`);
    if (ok) setAsking(undefined);
  };

  return (
    <Bento>
      <Panel title="Add a table" icon={PlusIcon} tone="mint" span={3}>
        <HStack
          as="form"
          gap={2}
          vAlign="end"
          wrap="wrap"
          onSubmit={(e) => {
            e.preventDefault();
            void run(() => postJson("/api/owner/tables", { label, seats: Number(seats) }), `Table ${label} added. Print its code.`).then((ok) => ok && setLabel(""));
          }}
        >
          <TextInput label="Label" value={label} onChange={(v) => setLabel(v.slice(0, 12))} placeholder="T7" isRequired width={120} />
          <TextInput label="Seats" inputMode="numeric" value={seats} onChange={(v) => setSeats(v.replace(/\D/g, "").slice(0, 2))} width={96} />
          <Button type="submit" label="Add table" variant="primary" isDisabled={busy || !label.trim() || !Number(seats)} />
        </HStack>
      </Panel>
      {table ? (
        <Panel title="Change a table" icon={PencilSquareIcon} span={3}>
          <Text color="secondary">
            Replace a code if it was copied or lost. The old print stops working at once.
            {isDemo ? " Other visitors are using these tables, so the shared demo keeps them as they are." : ""}
          </Text>
          {isDemo ? null : <HStack gap={2} vAlign="end" wrap="wrap">
            <Selector label="Table" value={table.id} onChange={(v) => v && setChosen(v)} options={tables.map((t) => ({ value: t.id, label: t.label }))} />
            <Button label="Replace code" variant="secondary" isDisabled={busy} onClick={() => setAsking("rotate")} />
            <Button label="Remove table" variant="ghost" isDisabled={busy} onClick={() => setAsking("remove")} />
          </HStack>}
        </Panel>
      ) : null}
      <VStack>
        <AlertDialog
          isOpen={asking !== undefined}
          onOpenChange={(open) => !open && setAsking(undefined)}
          title={asking === "remove" ? `Remove table ${table?.label ?? ""}?` : `Replace the code of table ${table?.label ?? ""}?`}
          description={
            asking === "remove"
              ? "Its code stops working and it leaves the floor. Past orders and bills stay in your reports."
              : "The printed code stops working straight away. Print the new one and swap it on the table."
          }
          actionLabel={asking === "remove" ? "Remove table" : "Replace code"}
          isActionLoading={busy}
          onAction={confirm}
        />
      </VStack>
    </Bento>
  );
}

export function PrintButton() {
  return <Button label="Print all codes" variant="primary" onClick={() => window.print()} />;
}
