"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { Selector } from "@astryxdesign/core/Selector";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { PrinterIcon } from "@heroicons/react/24/outline";
import { postJson } from "@/lib/live";
import { useRun } from "./ui/useRun";

/** Print the sheet, re-issue a table's code, add a table. */
export function QrTools({ tables }: { tables: { id: string; label: string }[] }) {
  const router = useRouter();
  const { busy, run } = useRun(() => router.refresh());
  const [label, setLabel] = useState("");
  const [seats, setSeats] = useState("4");
  const [rotate, setRotate] = useState<string>(tables[0]?.id ?? "");
  const [confirm, setConfirm] = useState(false);
  const rotating = tables.find((t) => t.id === rotate);

  return (
    <VStack gap={4}>
      <HStack>
        <Button label="Print QR sheet" variant="primary" icon={<Icon icon={PrinterIcon} />} onClick={() => window.print()} />
      </HStack>
      <HStack gap={4} wrap="wrap" vAlign="stretch">
        <Card padding={4}>
          <VStack gap={3}>
            <Heading level={2}>Re-issue a code</Heading>
            <Text type="supporting">Use it if a printed code was copied or a table moved. The old code stops working.</Text>
            <HStack gap={2} vAlign="end" wrap="wrap">
              <Selector label="Table" value={rotate} onChange={setRotate} options={tables.map((t) => ({ value: t.id, label: t.label }))} />
              <Button label="Re-issue" variant="secondary" isDisabled={busy || !rotate} onClick={() => setConfirm(true)} />
            </HStack>
          </VStack>
        </Card>
        <Card padding={4}>
          <VStack
            as="form"
            gap={3}
            onSubmit={(e) => {
              e.preventDefault();
              void run(() => postJson("/api/owner/tables", { label, seats: Number(seats) }), `Table ${label} added. Print its code.`).then(
                (ok) => ok && setLabel(""),
              );
            }}
          >
            <Heading level={2}>Add a table</Heading>
            <HStack gap={2} vAlign="end" wrap="wrap">
              <TextInput label="Label" value={label} onChange={(v) => setLabel(v.slice(0, 12))} placeholder="T7" isRequired />
              <TextInput label="Seats" inputMode="numeric" value={seats} onChange={(v) => setSeats(v.replace(/\D/g, "").slice(0, 2))} />
              <Button type="submit" label="Add table" variant="secondary" isDisabled={busy || !label.trim() || !Number(seats)} />
            </HStack>
          </VStack>
        </Card>
      </HStack>
      <AlertDialog
        isOpen={confirm}
        onOpenChange={setConfirm}
        title={`Re-issue the code for ${rotating?.label ?? "this table"}?`}
        description="The printed code stops working straight away. Print the new one and swap it on the table."
        actionLabel="Re-issue code"
        isActionLoading={busy}
        onAction={async () => {
          if (!rotating) return;
          const ok = await run(() => postJson(`/api/owner/tables/${rotating.id}/rotate`), `New code issued for ${rotating.label}. Print it again.`);
          if (ok) setConfirm(false);
        }}
      />
    </VStack>
  );
}
