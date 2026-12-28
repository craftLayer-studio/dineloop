import type { OrderStatus } from "./order";

export type StaffRole =
  | "owner"
  | "admin"
  | "manager"
  | "branch_manager"
  | "cashier"
  | "waiter"
  | "kitchen"
  | "marketing"
  | "accountant";

export const STAFF_ROLES: readonly StaffRole[] = [
  "owner",
  "admin",
  "manager",
  "branch_manager",
  "cashier",
  "waiter",
  "kitchen",
  "marketing",
  "accountant",
];

export const ROLE_LABELS: Record<StaffRole, string> = {
  owner: "Owner",
  admin: "Organization admin",
  manager: "Manager",
  branch_manager: "Branch manager",
  cashier: "Cashier",
  waiter: "Waiter",
  kitchen: "Kitchen",
  marketing: "Marketing",
  accountant: "Accountant",
};

/** One line per role for the team screen, so an owner knows what an invitation gives away. */
export const ROLE_SUMMARIES: Record<StaffRole, string> = {
  owner: "Everything, including the plan and other owners.",
  admin: "Everything except the plan and owners.",
  manager: "Service, menu, customers and campaigns.",
  branch_manager: "Service, menu and tables of the outlets they are given.",
  cashier: "Floor and collecting payments.",
  waiter: "Floor, orders and collecting payments.",
  kitchen: "Kitchen display only.",
  marketing: "Customers, loyalty and campaigns.",
  accountant: "Sales figures, read only.",
};

/** Things a signed-in staff member can do. Checked on the server for every staff and owner action. */
export type Permission =
  | "floor:view"
  | "kitchen:view"
  | "requests:resolve"
  | "feedback:resolve"
  | "payments:collect"
  | "owner:view"
  | "menu:edit"
  | "tables:manage"
  | "customers:view"
  | "campaigns:send"
  | "settings:edit"
  | "staff:manage"
  | "outlet:manage"
  | "subscription:manage"
  | "audit:view"
  | "campus:operate"
  | "campus:manage"
  | "demo:reset";

const SERVICE = ["floor:view", "kitchen:view", "requests:resolve", "payments:collect", "campus:operate"] as const;
const RUN_OUTLET = [...SERVICE, "feedback:resolve", "owner:view", "menu:edit", "tables:manage"] as const;
const GROWTH = ["customers:view", "campaigns:send"] as const;
const ADMIN = [...RUN_OUTLET, ...GROWTH, "campus:manage", "settings:edit", "staff:manage", "outlet:manage", "audit:view"] as const;

const PERMISSIONS: Record<StaffRole, readonly Permission[]> = {
  owner: [...ADMIN, "subscription:manage", "demo:reset"],
  admin: ADMIN,
  manager: [...RUN_OUTLET, ...GROWTH, "campus:manage"],
  branch_manager: RUN_OUTLET,
  cashier: ["floor:view", "requests:resolve", "payments:collect"],
  waiter: SERVICE,
  kitchen: ["kitchen:view", "campus:operate"],
  marketing: GROWTH,
  accountant: ["owner:view"],
};

export function can(role: StaffRole, permission: Permission): boolean {
  return PERMISSIONS[role]?.includes(permission) ?? false;
}

/** Permissions over the whole business. They need access to every outlet, whatever the role. */
const WHOLE_BUSINESS: readonly Permission[] = ["staff:manage", "outlet:manage", "subscription:manage", "audit:view"];

export interface Access {
  role: StaffRole;
  /** Limited to one outlet, so the role counts only there. */
  outletOnly?: boolean;
}

/** `can`, for a person: someone limited to one outlet cannot act on the business around it. */
export function allows(who: Access, permission: Permission): boolean {
  return can(who.role, permission) && !(who.outletOnly && WHOLE_BUSINESS.includes(permission));
}

export function isStaffRole(value: unknown): value is StaffRole {
  return typeof value === "string" && (STAFF_ROLES as readonly string[]).includes(value);
}

/**
 * Whether someone may give, change or remove a role. Only owners touch owners and admins, so an admin
 * cannot promote themselves or lock the owner out.
 */
export function canAssignRole(actor: StaffRole, target: StaffRole): boolean {
  if (actor === "owner") return true;
  if (actor === "admin") return target !== "owner" && target !== "admin";
  return false;
}

const FLOOR_ROLES: readonly StaffRole[] = ["owner", "admin", "manager", "branch_manager", "waiter"];

/**
 * Which roles may move an order into a status. Floor staff confirm, cancel and serve; the kitchen starts
 * cooking and marks ready. Owners and managers can do everything.
 */
const STATUS_ROLES: Record<Exclude<OrderStatus, "placed">, readonly StaffRole[]> = {
  confirmed: FLOOR_ROLES,
  cancelled: FLOOR_ROLES,
  served: FLOOR_ROLES,
  cooking: [...FLOOR_ROLES, "kitchen"],
  ready: [...FLOOR_ROLES, "kitchen"],
};

export function canSetStatus(role: StaffRole, to: OrderStatus): boolean {
  return to !== "placed" && STATUS_ROLES[to].includes(role);
}

/** Where a role lands after signing in. */
export function homeFor(role: StaffRole): string {
  if (role === "kitchen") return "/kitchen";
  if (role === "waiter" || role === "cashier") return "/staff";
  if (role === "marketing") return "/owner/customers";
  return "/owner";
}
