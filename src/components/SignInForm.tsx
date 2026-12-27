"use client";

import { useActionState, useState } from "react";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Link } from "@astryxdesign/core/Link";
import { VStack } from "@astryxdesign/core/Stack";
import { TextInput } from "@astryxdesign/core/TextInput";
import { signInWithEmail } from "@/app/auth/sign-in/actions";

export function SignInForm() {
  const [state, action, pending] = useActionState(signInWithEmail, null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  return (
    <form action={action}>
      <VStack gap={3}>
        {state?.error ? <Banner status="error" title={state.error} /> : null}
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
        <Link href="/auth/forgot-password" type="supporting">
          Forgot password
        </Link>
        <Link href="/auth/sign-up" type="supporting">
          Create an account
        </Link>
      </VStack>
    </form>
  );
}
