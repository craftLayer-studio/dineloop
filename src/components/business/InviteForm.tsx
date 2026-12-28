"use client";

import { useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useToast } from "@astryxdesign/core/Toast";
import type { StaffRole } from "@/domain";
import { AccessFields, type Access } from "./AccessFields";
import css from "./business.module.css";
import { FormError } from "./FormError";
import { send } from "./send";

/** Create an invitation and show its link once. The person inviting shares the link; no email is sent. */
export function InviteForm({
  actorRole,
  outlets,
  days,
  onCreated,
}: {
  actorRole: StaffRole;
  outlets: { id: string; name: string }[];
  days: number;
  onCreated: () => void;
}) {
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [access, setAccess] = useState<Access>({ role: "waiter", outletId: outlets.length === 1 ? outlets[0].id : "" });
  const [made, setMade] = useState<{ email: string; link: string }>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const create = async () => {
    setBusy(true);
    setError(undefined);
    try {
      const { link } = await send<{ link: string }>("POST", "/api/owner/team/invitations", {
        email,
        role: access.role,
        restaurantId: access.outletId || undefined,
      });
      setMade({ email: email.trim(), link });
      setEmail("");
      onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the invitation.");
    } finally {
      setBusy(false);
    }
  };

  const copy = async (link: string) => {
    try {
      await navigator.clipboard.writeText(link);
      toast({ body: "Link copied.", uniqueID: "dl-copy", autoHideDuration: 3500 });
    } catch {
      toast({ body: "Copying is blocked in this browser. Select the link and copy it.", type: "error", uniqueID: "dl-copy" });
    }
  };

  return (
    <VStack gap={5}>
      <VStack
        as="form"
        gap={4}
        onSubmit={(e) => {
          e.preventDefault();
          void create();
        }}
      >
        <FormError message={error} />
        <TextInput label="Their email" type="email" isRequired autoComplete="off" value={email} onChange={setEmail} />
        <AccessFields access={access} actorRole={actorRole} outlets={outlets} onChange={setAccess} />
        <Button type="submit" label="Create invitation link" variant="primary" isLoading={busy} isDisabled={!email.includes("@")} />
        <Text type="supporting" color="inherit">
          No email is sent. You share the link yourself, for example on WhatsApp. It works once, for that email, for {days} days.
        </Text>
      </VStack>
      <VStack aria-live="polite">
        {made ? (
          <VStack gap={3}>
            <Text weight="semibold">Link for {made.email}. It is shown only now.</Text>
            <p className={css.link}>{made.link}</p>
            <HStack gap={2} wrap="wrap">
              <Button label="Copy link" variant="primary" onClick={() => void copy(made.link)} />
              <Button label="Done" variant="ghost" onClick={() => setMade(undefined)} />
            </HStack>
          </VStack>
        ) : null}
      </VStack>
    </VStack>
  );
}
