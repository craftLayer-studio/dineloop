import {
  BookOpenIcon,
  BuildingLibraryIcon,
  BuildingStorefrontIcon,
  ChartBarIcon,
  CheckCircleIcon,
  ClockIcon,
  Cog6ToothIcon,
  CreditCardIcon,
  DocumentChartBarIcon,
  FireIcon,
  GiftIcon,
  IdentificationIcon,
  MapIcon,
  MegaphoneIcon,
  QrCodeIcon,
  QueueListIcon,
  UserGroupIcon,
} from "@heroicons/react/24/outline";
import { allows, type Access, type Permission } from "@/domain";

export const NAV_GROUPS = ["Service", "Restaurant", "Guests", "Business", "Campus"] as const;

export interface NavLink {
  href: string;
  label: string;
  permission: Permission;
  icon: typeof MapIcon;
  group: (typeof NAV_GROUPS)[number];
  /** Shown only when the business runs a campus cafeteria. */
  campusOnly?: boolean;
  /** Not useful in the shared demo. */
  hiddenInDemo?: boolean;
}

const LINKS: readonly NavLink[] = [
  { href: "/staff", label: "Floor", permission: "floor:view", icon: MapIcon, group: "Service" },
  { href: "/kitchen", label: "Kitchen", permission: "kitchen:view", icon: FireIcon, group: "Service" },
  { href: "/cafeteria/queue", label: "Counter queue", permission: "campus:operate", icon: QueueListIcon, group: "Service", campusOnly: true },
  { href: "/owner", label: "Today", permission: "owner:view", icon: ChartBarIcon, group: "Restaurant" },
  { href: "/owner/reports", label: "Reports", permission: "owner:view", icon: DocumentChartBarIcon, group: "Restaurant" },
  { href: "/owner/menu", label: "Menu", permission: "menu:edit", icon: BookOpenIcon, group: "Restaurant" },
  { href: "/owner/qr", label: "Tables and codes", permission: "tables:manage", icon: QrCodeIcon, group: "Restaurant" },
  { href: "/owner/customers", label: "Customers", permission: "customers:view", icon: UserGroupIcon, group: "Guests" },
  { href: "/owner/campaigns", label: "Campaigns", permission: "campaigns:send", icon: MegaphoneIcon, group: "Guests" },
  { href: "/owner/loyalty", label: "Loyalty and games", permission: "customers:view", icon: GiftIcon, group: "Guests" },
  { href: "/owner/setup", label: "Setup", permission: "outlet:manage", icon: CheckCircleIcon, group: "Business", hiddenInDemo: true },
  { href: "/owner/settings", label: "Settings", permission: "settings:edit", icon: Cog6ToothIcon, group: "Business" },
  { href: "/owner/team", label: "Team", permission: "staff:manage", icon: IdentificationIcon, group: "Business" },
  { href: "/owner/outlets", label: "Outlets", permission: "outlet:manage", icon: BuildingStorefrontIcon, group: "Business" },
  { href: "/owner/plan", label: "Plan", permission: "subscription:manage", icon: CreditCardIcon, group: "Business" },
  { href: "/owner/activity", label: "Activity", permission: "audit:view", icon: ClockIcon, group: "Business" },
  { href: "/institution", label: "Institution", permission: "campus:manage", icon: BuildingLibraryIcon, group: "Campus", campusOnly: true },
  { href: "/cafeteria/qr", label: "Counter codes", permission: "campus:manage", icon: QrCodeIcon, group: "Campus", campusOnly: true },
];

/** The screens this person can open. The server checks the same permission again on every page and request. */
export function navLinks({ hasCampus, isDemo, ...who }: Access & { hasCampus: boolean; isDemo: boolean }): NavLink[] {
  return LINKS.filter((l) => allows(who, l.permission) && (!l.campusOnly || hasCampus) && !(l.hiddenInDemo && isDemo));
}
