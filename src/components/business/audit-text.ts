import { formatINR, isStaffRole, PAYMENT_METHOD_LABELS, ROLE_LABELS, type PaymentMethod } from "@/domain";
import type { AuditRow } from "@/server/store";

type Entry = Pick<AuditRow, "action"> & Partial<Pick<AuditRow, "target" | "detail">>;
type Detail = NonNullable<AuditRow["detail"]>;

const SETTINGS: Record<string, string> = { googleReviewUrl: "the Google review link", taxPercent: "the GST percent", upiVpa: "the UPI ID" };

const role = (d: Detail) => (isStaffRole(d.role) ? ROLE_LABELS[d.role].toLowerCase() : "a team member");
const plural = (n: unknown, one: string, many: string) => `${Number(n) || 0} ${Number(n) === 1 ? one : many}`;
const method = (d: Detail) => PAYMENT_METHOD_LABELS[d.method as PaymentMethod] ?? "another method";

function list(words: string[]): string {
  return words.length < 2 ? (words[0] ?? "") : `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`;
}

/** What happened, to follow the person's name: "marked Dal Makhani sold out". `names` turns saved ids into names. */
export function auditText({ action, target, detail }: Entry, names: Readonly<Record<string, string>> = {}): string {
  const d = detail ?? {};
  const known = (fallback: string) => (target ? (names[target] ?? fallback) : fallback);
  const table = names[target ?? ""] ? `table ${names[target ?? ""]}` : "a table";
  switch (action) {
    case "business.created":
      return `created the business ${target ?? ""}`.trim();
    case "business.changed":
      return "changed the business details";
    case "outlet.added":
      return `added the outlet ${target ?? ""}`.trim();
    case "outlet.changed":
      return "changed the outlet details";
    case "outlet.published":
      return "opened the outlet to guests";
    case "outlet.unpublished":
      return "took the outlet back to draft";
    case "settings.changed": {
      const fields = String(d.fields ?? "").split(", ").map((f) => SETTINGS[f]).filter(Boolean);
      return `changed ${list(fields) || "the bill settings"}`;
    }
    case "team.invited":
      return `invited someone as ${role(d)}`;
    case "team.invitation_cancelled":
      return "cancelled an invitation";
    case "team.joined":
      return `joined as ${role(d)}`;
    case "team.role_changed":
      return `changed ${names[target ?? ""] ? `${names[target ?? ""]}'s access` : "someone's access"} to ${role(d)}`;
    case "team.removed":
      return `removed ${known("someone")} from the team`;
    case "menu.dish_added":
      return `added ${target ?? "a dish"} to the menu`;
    case "menu.dish_changed":
      return `changed ${target ?? "a dish"}${typeof d.price === "number" ? `, first price ${formatINR(d.price)}` : ""}`;
    case "menu.dish_deleted":
      return `deleted ${known("a dish")} from the menu`;
    case "menu.dish_available":
      return `put ${known("a dish")} back on the menu`;
    case "menu.dish_sold_out":
      return `marked ${known("a dish")} sold out`;
    case "menu.imported":
      return `added ${plural(d.dishes, "dish", "dishes")} from a price list`;
    case "menu.category_added":
      return `added the category ${target ?? ""}`.trim();
    case "menu.category_changed":
      return "changed a menu category";
    case "menu.category_deleted":
      return "deleted a menu category";
    case "table.added":
      return `added table ${target ?? ""}`.trim();
    case "table.removed":
      return `removed table ${target ?? ""}`.trim();
    case "table.code_replaced":
      return `replaced the code of ${table}`;
    case "table.closed": {
      const unpaid = typeof d.unpaid === "number" && d.unpaid > 0 ? `${formatINR(d.unpaid)} unpaid` : "nothing owed";
      return `freed table ${target ?? ""} with ${unpaid}`;
    }
    case "payment.confirmed":
      return `confirmed ${typeof d.amount === "number" ? formatINR(d.amount) : "a payment"} by ${method(d)} at ${table}`;
    case "payment.rejected":
      return `marked a payment at ${table} as not received`;
    case "campaign.sent":
      return `sent a campaign to ${typeof d.audience === "string" ? `${d.audience.replaceAll("_", " ")} customers` : "customers"}`;
    case "customer.consent_withdrawn":
      return `recorded that a customer stopped ${d.purpose === "marketing" ? "offers" : "bill messages"}`;
    default:
      return action.replace(/[._]/g, " ");
  }
}
