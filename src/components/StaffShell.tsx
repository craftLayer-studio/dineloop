"use client";

import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@astryxdesign/core/AppShell";
import { TopNav, TopNavHeading } from "@astryxdesign/core/TopNav";
import { SideNav, SideNavHeading, SideNavItem, SideNavSection } from "@astryxdesign/core/SideNav";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Center } from "@astryxdesign/core/Center";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import {
  BookOpenIcon,
  BuildingLibraryIcon,
  ChartBarIcon,
  Cog6ToothIcon,
  FireIcon,
  GiftIcon,
  MapIcon,
  MegaphoneIcon,
  QrCodeIcon,
  QueueListIcon,
  UserGroupIcon,
} from "@heroicons/react/24/outline";
import { can, ROLE_LABELS, type Permission, type StaffRole } from "@/domain";
import { postJson } from "@/lib/live";
import styles from "./ui/dl.module.css";
import { LoopMark } from "./ui/marks";

type NavLink = {
  href: string;
  label: string;
  permission: Permission;
  icon: typeof MapIcon;
  group: "Service" | "Restaurant" | "Campus";
};

const LINKS: NavLink[] = [
  { href: "/staff", label: "Floor", permission: "floor:view", icon: MapIcon, group: "Service" },
  { href: "/kitchen", label: "Kitchen", permission: "kitchen:view", icon: FireIcon, group: "Service" },
  { href: "/cafeteria/queue", label: "Counter queue", permission: "kitchen:view", icon: QueueListIcon, group: "Service" },
  { href: "/owner", label: "Today", permission: "owner:view", icon: ChartBarIcon, group: "Restaurant" },
  { href: "/owner/menu", label: "Menu", permission: "menu:edit", icon: BookOpenIcon, group: "Restaurant" },
  { href: "/owner/customers", label: "Customers", permission: "customers:view", icon: UserGroupIcon, group: "Restaurant" },
  { href: "/owner/campaigns", label: "Campaigns", permission: "campaigns:send", icon: MegaphoneIcon, group: "Restaurant" },
  { href: "/owner/loyalty", label: "Loyalty and games", permission: "customers:view", icon: GiftIcon, group: "Restaurant" },
  { href: "/owner/qr", label: "Table QR codes", permission: "tables:manage", icon: QrCodeIcon, group: "Restaurant" },
  { href: "/owner/settings", label: "Settings", permission: "settings:edit", icon: Cog6ToothIcon, group: "Restaurant" },
  { href: "/institution", label: "Institution", permission: "owner:view", icon: BuildingLibraryIcon, group: "Campus" },
  { href: "/cafeteria/qr", label: "Cafeteria QR", permission: "owner:view", icon: QrCodeIcon, group: "Campus" },
];

const GROUPS = ["Service", "Restaurant", "Campus"] as const;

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

/** Staff and owner frame: grouped side navigation, who is signed in, then the page. */
export function StaffShell({ name, role, restaurant, isDemo, current, title, description, actions, children }: StaffShellProps) {
  const router = useRouter();
  const links = LINKS.filter((l) => can(role, l.permission));
  const home = links[0]?.href ?? "/";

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
              headingHref={home}
              headerEndContent={isDemo ? <Badge label="Demo" variant="warning" /> : undefined}
            />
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
      sideNav={
        <SideNav
          header={
            <SideNavHeading
              icon={<Icon icon={LoopMark} size="md" color="accent" />}
              heading="DineLoop"
              subheading={restaurant}
              headingHref={home}
            />
          }
        >
          {GROUPS.map((group) => {
            const items = links.filter((l) => l.group === group);
            if (items.length === 0) return null;
            return (
              <SideNavSection key={group} title={group}>
                {items.map((l) => (
                  <SideNavItem
                    key={l.href}
                    label={l.label}
                    href={l.href}
                    icon={l.icon}
                    isSelected={current === l.href}
                  />
                ))}
              </SideNavSection>
            );
          })}
        </SideNav>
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
