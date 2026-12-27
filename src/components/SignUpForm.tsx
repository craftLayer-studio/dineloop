"use client";

import { useActionState, useState } from "react";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Link } from "@astryxdesign/core/Link";
import { VStack } from "@astryxdesign/core/Stack";
import { TextInput } from "@astryxdesign/core/TextInput";
import { signUpWithEmail } from "@/app/auth/sign-up/actions";

export function SignUpForm() {
  const [state, action, pending] = useActionState(signUpWithEmail, null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  return (
    <form action={action}>
      <VStack gap={3}>
        {state?.error ? <Banner status="error" title={state.error} /> : null}
        <TextInput label="Name" htmlName="name" autoComplete="name" size="lg" isRequired value={name} onChange={setName} />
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
          autoComplete="new-password"
          size="lg"
          isRequired
          value={password}
          onChange={setPassword}
        />
        <Button type="submit" label="Create account" variant="primary" size="lg" width="100%" isLoading={pending} />
        <Link href="/auth/sign-in" type="supporting">
          Already have an account? Sign in
        </Link>
      </VStack>
    </form>
  );
}
