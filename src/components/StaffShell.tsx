"use client";

// Scaffolded from the Astryx `shell-top-nav` template; frame kept, content replaced.
import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@astryxdesign/core/AppShell";
import { TopNav, TopNavHeading, TopNavItem } from "@astryxdesign/core/TopNav";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Center } from "@astryxdesign/core/Center";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { can, ROLE_LABELS, type Permission, type StaffRole } from "@/domain";
import { postJson } from "@/lib/live";
import styles from "./ui/dl.module.css";
import { LoopMark } from "./ui/marks";

const LINKS: { href: string; label: string; permission: Permission }[] = [
  { href: "/staff", label: "Floor", permission: "floor:view" },
  { href: "/kitchen", label: "Kitchen", permission: "kitchen:view" },
  { href: "/owner", label: "Today", permission: "owner:view" },
  { href: "/owner/menu", label: "Menu", permission: "menu:edit" },
  { href: "/owner/customers", label: "Customers", permission: "customers:view" },
  { href: "/owner/campaigns", label: "Campaigns", permission: "campaigns:send" },
  { href: "/owner/loyalty", label: "Loyalty & games", permission: "customers:view" },
  { href: "/owner/qr", label: "QR codes", permission: "tables:manage" },
  { href: "/owner/settings", label: "Settings", permission: "settings:edit" },
  { href: "/cafeteria/queue", label: "Queue", permission: "kitchen:view" },
  { href: "/cafeteria/qr", label: "Cafeteria QR", permission: "owner:view" },
  { href: "/institution", label: "Institution", permission: "owner:view" },
];

export interface StaffShellProps {
  name: string;
  role: StaffRole;
  restaurant: string;
  isDemo: boolean;
  current: string;
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}

/** Staff and owner frame: the screens this role may open, who is signed in, sign out, then the page. */
export function StaffShell({ name, role, restaurant, isDemo, current, title, description, actions, children }: StaffShellProps) {
  const router = useRouter();
  const links = LINKS.filter((l) => can(role, l.permission));
  return (
    <AppShell
      contentPadding={5}
      variant="surface"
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
              headerEndContent={isDemo ? <Badge label="Demo" variant="warning" /> : undefined}
            />
          }
          startContent={
            <>
              {links.map((l) => (
                <TopNavItem key={l.href} label={l.label} href={l.href} isSelected={current === l.href} />
              ))}
            </>
          }
          endContent={
            <HStack gap={3} vAlign="center">
              <VStack gap={0} className={styles.wideOnly}>
                <Text type="label">{name}</Text>
                <Text type="supporting">{ROLE_LABELS[role]}</Text>
              </VStack>
              <Button
                label="Sign out"
                variant="ghost"
                size="sm"
                clickAction={async () => {
                  await postJson("/api/auth/logout").catch(() => undefined);
                  router.push("/login");
                  router.refresh();
                }}
              />
            </HStack>
          }
        />
      }
    >
      <Center axis="horizontal">
        <VStack gap={5} width="100%" maxWidth={1280}>
          <HStack gap={3} hAlign="between" vAlign="end" wrap="wrap">
            <VStack gap={1}>
              <Heading level={1}>{title}</Heading>
              {description ? <Text color="secondary">{description}</Text> : null}
            </VStack>
            {actions ? <HStack gap={2} wrap="wrap">{actions}</HStack> : null}
          </HStack>
          {children}
        </VStack>
      </Center>
    </AppShell>
  );
}
