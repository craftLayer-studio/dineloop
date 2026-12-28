"use client";

import NextLink from "next/link";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { ArrowRightIcon } from "@heroicons/react/24/outline";
import page from "./pages.module.css";
import { PageIntro, Section, StartButtons } from "./parts";
import { SiteShell } from "./SiteShell";
import css from "./site.module.css";

export interface DemoTable {
  label: string;
  seats: number;
  href: string;
}

const ROLES = [
  { title: "Waiter", text: "Confirm the order you just placed, answer calls, close the bill.", href: "/login?as=waiter&next=/staff" },
  { title: "Kitchen", text: "Your slip by station, with a timer. Start a dish, then mark it ready.", href: "/login?as=kitchen&next=/kitchen" },
  { title: "Owner", text: "Today's takings, the menu, customers and campaigns.", href: "/login?as=owner&next=/owner" },
];

const REAL = [
  "Orders, kitchen progress, calls and bills are saved, and reach the other screens within a few seconds.",
  "GST, tip, split and coupons are worked out on the server.",
  "Each sign-in sees only the screens of its role.",
];

const SIMULATED = [
  "Payments. A tap marks the share as paid. Please do not send real money.",
  "WhatsApp messages. They go to a list the owner can read, never to a phone.",
  "Staff sign-in. One tap opens a role here; a real team signs in with email and a password.",
  "The restaurant, its staff, its past guests and its figures.",
];

function List({ title, items }: { title: string; items: readonly string[] }) {
  return (
    <VStack gap={4}>
      <h3 className={css.h3}>{title}</h3>
      <ul className={page.ledgerList}>
        {items.map((item) => (
          <li key={item}>
            <Text>{item}</Text>
          </li>
        ))}
      </ul>
    </VStack>
  );
}

/** Every way into the shared demo: a table, a staff role, the campus. */
export function DemoHub({ tables }: { tables: readonly DemoTable[] }) {
  return (
    <SiteShell>
      <VStack as="section" className={css.stageWrap} style={{ paddingBlockStart: "var(--spacing-8)" }}>
        <VStack className={css.stage} gap={10}>
          <VStack gap={5} style={{ paddingBlockStart: "clamp(1rem, 4vw, 3rem)" }}>
            <h1 className={css.display}>Pick a table.</h1>
            <p className={css.lead}>
              Juniper Kitchen is made up. The ordering, the kitchen and the bill are the real product. Open a table on your phone and a staff screen on a
              laptop.
            </p>
          </VStack>
          <nav aria-label="Demo tables" className={css.tents}>
            {tables.map((t) => (
              <NextLink key={t.label} href={t.href} prefetch={false} className={css.tent} aria-label={`Table ${t.label}, ${t.seats} seats`}>
                <span className={css.tentLabel}>{t.label}</span>
                <Text className={css.onInkSoft}>{t.seats} seats</Text>
              </NextLink>
            ))}
          </nav>
          <Text className={`${css.onInkSoft} ${css.measure}`}>
            The demo is shared. Other visitors can read what you type, so please do not enter a real phone number.
          </Text>
        </VStack>
      </VStack>

      <Section id="staff" title="Then watch it from the other side" lead="Made-up staff, one tap each. No password.">
        <ul className={page.roles}>
          {ROLES.map((r) => (
            <li key={r.title}>
              <NextLink href={r.href} prefetch={false} className={page.role}>
                <span className={css.h2}>{r.title}</span>
                <Text type="large" className={page.roleText}>
                  {r.text}
                </Text>
                <span className={page.roleArrow}>
                  <Icon icon={ArrowRightIcon} color="inherit" />
                </span>
              </NextLink>
            </li>
          ))}
        </ul>
      </Section>

      <VStack className={css.wrap}>
        <VStack className={`${css.tile} ${css.lilac}`} gap={5}>
          <VStack gap={3}>
            <h2 className={css.h2}>There is a campus too</h2>
            <p className={css.lead}>Three counters, campus IDs with a meal benefit, and a pickup token for each order. You pay at the counter, and nothing is charged.</p>
          </VStack>
          <HStack>
            <Button label="Open North Campus Canteen" variant="primary" href="/cafeteria" className={css.cta} />
          </HStack>
        </VStack>
      </VStack>

      <Section id="real" title="What is real and what is not">
        <VStack className={page.ledger}>
          <List title="Real" items={REAL} />
          <List title="Simulated" items={SIMULATED} />
        </VStack>
        <StartButtons secondary={{ label: "See the prices", href: "/pricing" }} />
      </Section>
    </SiteShell>
  );
}

/** Shown when the demo's tables cannot be loaded. */
export function DemoUnavailable() {
  return (
    <SiteShell>
      <PageIntro title="The demo is not answering." lead="Its tables could not be loaded just now. Try again in a minute, or look at what each screen does.">
        <HStack gap={3} wrap="wrap">
          <Button label="Try again" variant="primary" href="/demo" className={css.cta} />
          <Button label="See what it does" variant="secondary" href="/features" className={css.cta} />
        </HStack>
      </PageIntro>
    </SiteShell>
  );
}
