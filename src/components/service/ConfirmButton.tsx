"use client";

import { useState } from "react";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Button, type ButtonProps } from "@astryxdesign/core/Button";

/** A button for something that cannot be undone here: it asks once, then runs. */
export function ConfirmButton({
  title,
  description,
  actionLabel,
  isDestructive = false,
  onConfirm,
  ...button
}: Omit<ButtonProps, "onClick" | "clickAction"> & {
  title: string;
  description: string;
  actionLabel: string;
  isDestructive?: boolean;
  /** Resolves to whether it worked. The question stays open when it did not. */
  onConfirm: () => Promise<boolean>;
}) {
  const [isOpen, setOpen] = useState(false);
  const [working, setWorking] = useState(false);
  return (
    <>
      <Button {...button} onClick={() => setOpen(true)} />
      <AlertDialog
        isOpen={isOpen}
        onOpenChange={setOpen}
        title={title}
        description={description}
        cancelLabel="Go back"
        actionLabel={actionLabel}
        actionVariant={isDestructive ? "destructive" : "primary"}
        isActionLoading={working}
        onAction={async () => {
          setWorking(true);
          const ok = await onConfirm();
          setWorking(false);
          if (ok) setOpen(false);
        }}
      />
    </>
  );
}
