"use client";

import { useActionState, useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Link } from "@astryxdesign/core/Link";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { TextInput } from "@astryxdesign/core/TextInput";
import { signInWithEmail } from "@/app/auth/sign-in/actions";
import { withNext } from "@/lib/next-path";
import { FormError } from "./business/FormError";

export function SignInForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(signInWithEmail, null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  return (
    <form action={action}>
      <VStack gap={4}>
        <FormError message={state?.error} />
        {next ? <input type="hidden" name="next" value={next} /> : null}
        <TextInput label="Email" htmlName="email" type="email" autoComplete="email" size="lg" isRequired value={email} onChange={setEmail} />
        <TextInput
          label="Password"
          htmlName="password"
          type="password"
          autoComplete="current-password"
          size="lg"
          isRequired
          value={password}
          onChange={setPassword}
        />
        <Button type="submit" label="Sign in" variant="primary" size="lg" width="100%" isLoading={pending} />
        <HStack gap={4} wrap="wrap" hAlign="between">
          <Link href={withNext("/auth/sign-up", next)} color="primary">
            Create an account
          </Link>
          <Link href="/auth/forgot-password" color="primary">
            Forgot password
          </Link>
        </HStack>
      </VStack>
    </form>
  );
}
