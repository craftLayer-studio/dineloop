"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { FormError } from "./FormError";
import { send } from "./send";

type Answer = { home?: string; needsCode?: boolean };

/** Join the team. A new account first proves its email with a code. */
export function AcceptInvitation({ token, business, email }: { token: string; business: string; email: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [asksCode, setAsksCode] = useState(false);
  const [code, setCode] = useState("");

  const accept = async (typed?: string) => {
    setBusy(true);
    setError(undefined);
    try {
      const { home, needsCode } = await send<Answer>("POST", `/api/app/invitations/${token}`, { code: typed });
      if (needsCode) {
        setAsksCode(true);
        setBusy(false);
        return;
      }
      router.push(home ?? "/app");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not join the team.");
      setBusy(false);
    }
  };

  if (!asksCode) {
    return (
      <VStack gap={4}>
        <FormError message={error} />
        <Button label={`Join ${business}`} variant="primary" size="lg" width="100%" isLoading={busy} onClick={() => void accept()} />
      </VStack>
    );
  }
  return (
    <VStack
      as="form"
      gap={4}
      onSubmit={(e) => {
        e.preventDefault();
        void accept(code);
      }}
    >
      <Text role="status">We sent a code to {email}. Type it here to show the address is yours.</Text>
      <FormError message={error} />
      <TextInput
        label="Code from the email"
        inputMode="numeric"
        autoComplete="one-time-code"
        size="lg"
        value={code}
        onChange={(v) => setCode(v.replace(/\D/g, "").slice(0, 8))}
        isRequired
      />
      <Button type="submit" label={`Confirm and join ${business}`} variant="primary" size="lg" width="100%" isLoading={busy} isDisabled={code.length < 4} />
      <Button label="Send a new code" variant="ghost" isDisabled={busy} onClick={() => void accept()} />
    </VStack>
  );
}
