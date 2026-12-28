"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { CheckIcon } from "@heroicons/react/24/solid";
import type { OutletStatus, SetupStep } from "@/domain";
import { Bento, Figure, Panel } from "../ui/Panel";
import app from "../ui/app.module.css";
import { useRun } from "../ui/useRun";
import css from "./business.module.css";
import { send } from "./send";

function StepRow({ step, no }: { step: SetupStep; no: number }) {
  return (
    <VStack as="li" className={css.step}>
      <span className={`${css.stepMark} ${step.done ? css.stepDone : ""}`}>
        {step.done ? <Icon icon={CheckIcon} size="sm" label="Done" /> : no}
      </span>
      <VStack gap={0}>
        <HStack gap={2} vAlign="center" wrap="wrap">
          <Text weight="semibold">{step.title}</Text>
          {step.required ? null : <Badge label="Optional" variant="neutral" />}
        </HStack>
        <Text color="secondary">{step.description}</Text>
      </VStack>
      <Button label={step.done ? "Edit" : "Open"} aria-label={`${step.done ? "Edit" : "Open"}: ${step.title}`} variant={step.done ? "ghost" : "secondary"} href={step.href} />
    </VStack>
  );
}

/** What is left before guests can order, and the switch that opens the outlet. */
export function SetupApp({
  steps,
  status,
  ready,
  guestLink,
  isReadOnly,
}: {
  steps: SetupStep[];
  status: OutletStatus;
  ready: boolean;
  guestLink?: string;
  isReadOnly: boolean;
}) {
  const router = useRouter();
  const { busy, run } = useRun(() => router.refresh());
  const [closing, setClosing] = useState(false);
  const done = steps.filter((s) => s.done).length;
  const published = status === "published";
  const setStatus = (to: OutletStatus, message: string) => run(() => send("POST", "/api/owner/outlet", { status: to }), message);

  return (
    <Bento>
      <Panel tone="ink" span={2}>
        <Figure big value={`${done}/${steps.length}`} label={published ? "Open to guests" : "steps done"} />
        <ProgressBar label="Setup progress" isLabelHidden value={done} max={steps.length} />
        <Text color="inherit">
          {published
            ? "Guests who scan a table code can order now."
            : ready
              ? "Everything guests need is there. Publish when your codes are on the tables."
              : "Publish opens once the required steps are done. Until then only your team can see the menu."}
        </Text>
        {isReadOnly ? null : published ? (
          <Button label="Take back to draft" variant="secondary" className={app.onInkButton} isDisabled={busy} onClick={() => setClosing(true)} />
        ) : (
          <Button
            label="Publish"
            variant="primary"
            size="lg"
            isLoading={busy}
            isDisabled={!ready}
            onClick={() => void setStatus("published", "Published. Guests can order from every table code.")}
          />
        )}
      </Panel>
      <Panel
        title="Get your outlet ready"
        span={4}
        action={guestLink ? <Button label="See it as a guest" size="sm" variant="secondary" href={guestLink} target="_blank" /> : undefined}
      >
        <VStack as="ol" className={app.rows}>
          {steps.map((step, i) => (
            <StepRow key={step.id} step={step} no={i + 1} />
          ))}
        </VStack>
      </Panel>
      <AlertDialog
        isOpen={closing}
        onOpenChange={setClosing}
        title="Take this outlet back to draft?"
        description="Guests who scan a code will see that the restaurant is not taking orders. Nothing is deleted."
        actionLabel="Take back to draft"
        isActionLoading={busy}
        onAction={async () => {
          if (await setStatus("draft", "Back to draft. Guests cannot order.")) setClosing(false);
        }}
      />
    </Bento>
  );
}
