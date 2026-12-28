"use client";

// Scaffolded from the Astryx `login-card` template; frame kept, content replaced.
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Center } from "@astryxdesign/core/Center";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { postJson } from "@/lib/live";
import { Brand } from "./ui/Brand";
import styles from "./ui/dl.module.css";

export interface DemoAccount {
  key: string;
  name: string;
  role: string;
  phone: string;
  home: string;
}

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
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [demoCode, setDemoCode] = useState<string>();
  const [account, setAccount] = useState<DemoAccount>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const started = useRef(false);

  const sendCode = async (value: string, demo?: DemoAccount) => {
    setBusy(true);
    setError(undefined);
    try {
      const res = await postJson<{ demoCode?: string }>("/api/auth/otp", { phone: value });
      setPhone(value);
      setAccount(demo);
      setDemoCode(res.demoCode);
      // Demo only: the code is shown on screen, so fill it in for a one-tap sign-in.
      setCode(res.demoCode ?? "");
      setStep("code");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send a code");
    } finally {
      setBusy(false);
    }
  };

  const verify = async () => {
    setBusy(true);
    setError(undefined);
    try {
      const res = await postJson<{ home: string }>("/api/auth/verify", { phone, code });
      router.replace(next ?? res.home);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in");
      setBusy(false);
    }
  };

  // `/login?as=owner` (from the landing page) asks for that demo account's code straight away.
  useEffect(() => {
    if (started.current || !as) return;
    const demo = demoAccounts.find((a) => a.key === as);
    if (!demo) return;
    const t = window.setTimeout(() => {
      started.current = true;
      void sendCode(demo.phone, demo);
    }, 0);
    return () => window.clearTimeout(t);
  }, [as, demoAccounts]);

  return (
    <VStack minHeight="100dvh">
      <VStack as="header" className={styles.field} paddingInline={4} paddingBlock={3}>
        <HStack hAlign="center">
          <Link href="/" color="inherit">
            <Brand />
          </Link>
        </HStack>
      </VStack>
    <Center role="main" id="main" axis="both" padding={4}>
      <VStack gap={4} width="100%" maxWidth={440}>
        <Card padding={6} width="100%" elevation="low">
          <VStack gap={4}>
            <VStack gap={1}>
              <Heading level={1}>Staff sign in</Heading>
              <Text color="secondary">Waiters, kitchen, managers and owners sign in with their phone.</Text>
            </VStack>
            {denied ? (
              <Banner status="warning" title="Your role cannot open that screen" description="Sign in with another account." />
            ) : null}
            {error ? <Banner status="error" title={error} /> : null}
            {step === "phone" ? (
              <VStack
                as="form"
                gap={3}
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendCode(phone);
                }}
              >
                <TextInput
                  label="Mobile number"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="98000 00001"
                  value={phone}
                  onChange={setPhone}
                  size="lg"
                  isRequired
                />
                <Button
                  type="submit"
                  label="Send code"
                  variant="primary"
                  size="lg"
                  width="100%"
                  isLoading={busy}
                  isDisabled={phone.trim().length < 10}
                />
              </VStack>
            ) : (
              <VStack
                as="form"
                gap={3}
                onSubmit={(e) => {
                  e.preventDefault();
                  void verify();
                }}
              >
                <Text>
                  {account ? `${account.role}: ${account.name}, ` : "Code sent to "}
                  <Text weight="semibold">{phone}</Text>
                </Text>
                {demoCode ? (
                  <Banner
                    status="success"
                    title={`Demo code ${demoCode}`}
                    description="Shown and filled in because this is a demo. No SMS is sent."
                  />
                ) : (
                  <Text type="supporting">If this number belongs to a staff account, a code is on its way.</Text>
                )}
                <TextInput
                  label="6-digit code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  value={code}
                  onChange={(v) => setCode(v.replace(/\D/g, "").slice(0, 6))}
                  size="lg"
                  isRequired
                />
                <Button
                  type="submit"
                  label={account ? `Sign in as ${account.role.toLowerCase()}` : "Sign in"}
                  variant="primary"
                  size="lg"
                  width="100%"
                  isLoading={busy}
                  isDisabled={code.length !== 6}
                />
                <Button
                  label="Use another number"
                  variant="ghost"
                  onClick={() => {
                    setStep("phone");
                    setAccount(undefined);
                    setDemoCode(undefined);
                    setCode("");
                  }}
                />
              </VStack>
            )}
          </VStack>
        </Card>

        <Card padding={4} width="100%">
          <VStack gap={2}>
            <Heading level={2}>Demo accounts</Heading>
            <Text type="supporting">Made-up staff of the demo restaurant. Tap one: the code is filled in for you.</Text>
            <List hasDividers density="balanced" edge="flush">
              {demoAccounts.map((a) => (
                <ListItem
                  key={a.phone}
                  label={`${a.role}, ${a.name}`}
                  description={`${a.phone}, opens ${a.home}`}
                  endContent={
                    <Button
                      label={`Use ${a.role.toLowerCase()}`}
                      size="sm"
                      variant={a.key === "owner" ? "primary" : "secondary"}
                      isDisabled={busy}
                      onClick={() => void sendCode(a.phone, a)}
                    />
                  }
                />
              ))}
            </List>
          </VStack>
        </Card>
        <HStack hAlign="center" gap={3}>
          <Link href="/auth/sign-in" type="supporting">
            Email account
          </Link>
          <Link href="/" type="supporting">
            Back to DineLoop
          </Link>
        </HStack>
      </VStack>
    </Center>
    </VStack>
  );
}
