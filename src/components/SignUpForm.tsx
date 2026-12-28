"use client";

import { useActionState, useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Link } from "@astryxdesign/core/Link";
import { VStack } from "@astryxdesign/core/Stack";
import { TextInput } from "@astryxdesign/core/TextInput";
import { signUpWithEmail } from "@/app/auth/sign-up/actions";
import { withNext } from "@/lib/next-path";
import { FormError } from "./business/FormError";

export function SignUpForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(signUpWithEmail, null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  return (
    <form action={action}>
      <VStack gap={4}>
        <FormError message={state?.error} />
        {next ? <input type="hidden" name="next" value={next} /> : null}
        <TextInput label="Your name" htmlName="name" autoComplete="name" size="lg" isRequired value={name} onChange={setName} />
        <TextInput label="Email" htmlName="email" type="email" autoComplete="email" size="lg" isRequired value={email} onChange={setEmail} />
        <TextInput
          label="Password"
          description="At least 8 characters."
          htmlName="password"
          type="password"
          autoComplete="new-password"
          size="lg"
          isRequired
          value={password}
          onChange={setPassword}
        />
        <Button type="submit" label="Create account" variant="primary" size="lg" width="100%" isLoading={pending} />
        <Link href={withNext("/auth/sign-in", next)} color="primary">
          Already have an account? Sign in
        </Link>
      </VStack>
    </form>
  );
}
