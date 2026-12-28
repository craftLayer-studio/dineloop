"use client";

import { useActionState, useState } from "react";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Link } from "@astryxdesign/core/Link";
import { VStack } from "@astryxdesign/core/Stack";
import { TextInput } from "@astryxdesign/core/TextInput";
import { requestPasswordReset } from "@/app/auth/forgot-password/actions";
import { FormError } from "./business/FormError";

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(requestPasswordReset, null);
  const [email, setEmail] = useState("");
  return (
    <form action={action}>
      <VStack gap={4}>
        <FormError message={state?.error} />
        <VStack aria-live="polite">
          {state?.sent ? (
            <Banner status="success" title="Check your email" description="If that address has an account, a reset link is on its way." />
          ) : null}
        </VStack>
        <TextInput
          label="Email"
          htmlName="email"
          type="email"
          autoComplete="email"
          size="lg"
          isRequired
          value={email}
          onChange={setEmail}
        />
        <Button type="submit" label="Send reset link" variant="primary" size="lg" width="100%" isLoading={pending} />
        <Link href="/auth/sign-in" color="primary">
          Back to sign in
        </Link>
      </VStack>
    </form>
  );
}
