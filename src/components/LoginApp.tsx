"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { ArrowUpRightIcon } from "@heroicons/react/24/outline";
import { postJson } from "@/lib/live";
import { withNext } from "@/lib/next-path";
import { FormError } from "./business/FormError";
import css from "./business/business.module.css";
import app from "./ui/app.module.css";

export interface DemoAccount {
  key: string;
  name: string;
  role: string;
  phone: string;
  /** What this person does in the demo. */
  sees: string;
}

const TONES = [app.butter, app.sky, app.mint, app.blush];

/** Pick a made-up member of the demo restaurant's staff and you are signed in as them. */
export function LoginApp({
  next,
  denied,
  as,
  demoAccounts,
}: {
  next?: string;
  denied: boolean;
  as?: string;
  demoAccounts: DemoAccount[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string>();
  const [error, setError] = useState<string>();
  const started = useRef(false);

  const enter = useCallback(
    async (demo: DemoAccount) => {
      setBusy(demo.key);
      setError(undefined);
      try {
        const { demoCode } = await postJson<{ demoCode?: string }>("/api/auth/otp", { phone: demo.phone });
        if (!demoCode) throw new Error("The demo sign-in is switched off here.");
        const { home } = await postJson<{ home: string }>("/api/auth/verify", { phone: demo.phone, code: demoCode });
        router.replace(next ?? home);
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not sign in. Try again.");
        setBusy(undefined);
      }
    },
    [next, router],
  );

  // `/login?as=owner` (from the public pages) signs in to that demo role straight away.
  useEffect(() => {
    const demo = demoAccounts.find((a) => a.key === as);
    if (!demo || started.current) return;
    const t = window.setTimeout(() => {
      started.current = true;
      void enter(demo);
    }, 0);
    return () => window.clearTimeout(t);
  }, [as, demoAccounts, enter]);

  return (
    <VStack gap={5}>
      {denied ? <Banner status="warning" title="That role cannot open the screen you asked for" description="Pick another role." /> : null}
      <FormError message={error} />
      <VStack className={css.choices}>
        {demoAccounts.map((a, i) => (
          <button
            key={a.key}
            type="button"
            className={`${css.choice} ${TONES[i % TONES.length]}`}
            disabled={busy !== undefined}
            aria-busy={busy === a.key}
            onClick={() => void enter(a)}
          >
            <HStack as="span" hAlign="between" vAlign="start" gap={3}>
              <VStack as="span" gap={0}>
                <Text as="span" type="large" weight="bold" color="inherit">
                  {a.role}
                </Text>
                <Text as="span" color="inherit">
                  {a.name}
                </Text>
              </VStack>
              <span className={css.choiceDisc}>
                <Icon icon={ArrowUpRightIcon} size="sm" color="inherit" />
              </span>
            </HStack>
            <Text as="span" color="inherit">
              {busy === a.key ? "Signing you in" : a.sees}
            </Text>
          </button>
        ))}
      </VStack>
      <VStack gap={3} className={`${app.panel} ${app.white}`}>
        <VStack gap={1}>
          <h2 className={app.panelTitle}>Work at a real restaurant?</h2>
          <Text color="secondary">Owners and staff sign in with their own email account. The roles above only open the demo.</Text>
        </VStack>
        <HStack gap={2} wrap="wrap">
          <Button label="Sign in with email" variant="primary" href={withNext("/auth/sign-in", next)} />
          <Button label="Start your restaurant" variant="secondary" href="/auth/sign-up" />
        </HStack>
      </VStack>
    </VStack>
  );
}
