"use client";

import { useActionState, useState } from "react";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Link } from "@astryxdesign/core/Link";
import { VStack } from "@astryxdesign/core/Stack";
import { TextInput } from "@astryxdesign/core/TextInput";
import { resetPassword } from "@/app/auth/reset-password/actions";

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(resetPassword, null);
  const [password, setPassword] = useState("");
  return (
    <form action={action}>
      <VStack gap={3}>
        {state?.error ? <Banner status="error" title={state.error} /> : null}
        <input type="hidden" name="token" value={token} />
        <TextInput
          label="New password"
          htmlName="password"
          type="password"
          autoComplete="new-password"
          size="lg"
          isRequired
          value={password}
          onChange={setPassword}
        />
        <Button type="submit" label="Save password" variant="primary" size="lg" width="100%" isLoading={pending} />
        <Link href="/auth/sign-in" type="supporting">
          Back to sign in
        </Link>
      </VStack>
    </form>
  );
}
