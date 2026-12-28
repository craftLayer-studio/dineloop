"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@astryxdesign/core/AppShell";
import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Center } from "@astryxdesign/core/Center";
import { DropdownMenu } from "@astryxdesign/core/DropdownMenu";
import { Icon } from "@astryxdesign/core/Icon";
import { SideNav, SideNavItem, SideNavSection } from "@astryxdesign/core/SideNav";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TopNav, TopNavHeading } from "@astryxdesign/core/TopNav";
import { ROLE_LABELS, type StaffRole } from "@/domain";
import { postJson } from "@/lib/live";
import { NAV_GROUPS, navLinks } from "./nav";
import css from "./ui/app.module.css";
import { LoopMark } from "./ui/marks";

export interface StaffShellProps {
  name: string;
  role: StaffRole;
  restaurant: string;
  isDemo: boolean;
  /** Signed in with an email account, so there may be other outlets to switch to. */
  hasAccount: boolean;
  /** Access is limited to this outlet. */
  outletOnly: boolean;
  /** The business runs a campus cafeteria. */
  hasCampus: boolean;
  /** Not published yet: guests cannot order. */
  isDraft: boolean;
  current: string;
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}

function AccountMenu({ name, role, hasAccount }: { name: string; role: StaffRole; hasAccount: boolean }) {
  const router = useRouter();
  const [leaving, setLeaving] = useState(false);
  const signOut = async (everywhere: boolean) => {
    setLeaving(true);
    const { home } = await postJson<{ home: string }>("/api/auth/logout", { everywhere }).catch(() => ({ home: "/login" }));
    router.push(home);
    router.refresh();
  };
  return (
    <DropdownMenu
      button={{ label: name, variant: "ghost", isLoading: leaving, tooltip: `${name}, ${ROLE_LABELS[role]}` }}
      items={[
        ...(hasAccount ? [{ label: "Switch outlet", href: "/app" }, { label: "Your account", href: "/account" }, { type: "divider" as const }] : []),
        { label: "Sign out", onClick: () => void signOut(false) },
        ...(hasAccount ? [{ label: "Sign out on every device", onClick: () => void signOut(true) }] : []),
      ]}
    />
  );
}

/** Staff and owner frame: grouped side navigation, who is signed in, then the page. */
export function StaffShell(props: StaffShellProps) {
  const { name, role, restaurant, isDemo, hasAccount, outletOnly, hasCampus, isDraft, current, title, description, actions, children } = props;
  const links = navLinks({ role, outletOnly, hasCampus, isDemo });
  const canPublish = links.some((l) => l.href === "/owner/setup");
  return (
    <AppShell
      contentPadding={5}
      variant="wash"
      height="auto"
      topNav={
        <TopNav
          label="DineLoop staff screens"
          heading={
            <TopNavHeading
              logo={<Icon icon={LoopMark} size="md" color="accent" />}
              heading="DineLoop"
              subheading={restaurant}
              headingHref={links[0]?.href ?? "/"}
              headerEndContent={isDemo ? <Badge label="Demo" variant="yellow" /> : isDraft ? <Badge label="Draft" variant="neutral" /> : undefined}
            />
          }
          endContent={<AccountMenu name={name} role={role} hasAccount={hasAccount} />}
        />
      }
      sideNav={
        <SideNav className={css.nav}>
          {NAV_GROUPS.map((group) => {
            const items = links.filter((l) => l.group === group);
            if (items.length === 0) return null;
            return (
              <SideNavSection key={group} title={group}>
                {items.map((l) => (
                  <SideNavItem key={l.href} label={l.label} href={l.href} icon={l.icon} isSelected={current === l.href} />
                ))}
              </SideNavSection>
            );
          })}
        </SideNav>
      }
    >
      <Center axis="horizontal">
        <VStack gap={6} width="100%" maxWidth={1320}>
          {isDraft && current !== "/owner/setup" ? (
            <Banner
              status="info"
              title="This outlet is a draft. Guests cannot order yet."
              endContent={canPublish ? <Button label="Finish setup" size="sm" variant="secondary" href="/owner/setup" /> : undefined}
            />
          ) : null}
          <HStack gap={4} hAlign="between" vAlign="end" wrap="wrap">
            <VStack gap={2}>
              <h1 className={css.pageTitle}>{title}</h1>
              {description ? (
                <Text color="secondary" className={css.measure}>
                  {description}
                </Text>
              ) : null}
            </VStack>
            {actions ? (
              <HStack gap={2} wrap="wrap">
                {actions}
              </HStack>
            ) : null}
          </HStack>
          {children}
        </VStack>
      </Center>
    </AppShell>
  );
}
