import type { OrderStatus, TableState } from "@/domain";

type BadgeVariant = "neutral" | "info" | "success" | "warning" | "error" | "orange" | "yellow";

/** One colour per order status, used on every screen. */
export const ORDER_BADGE: Record<OrderStatus, BadgeVariant> = {
  placed: "warning",
  confirmed: "info",
  cooking: "orange",
  ready: "success",
  served: "neutral",
  cancelled: "error",
};

/** One colour per table state on the floor map. */
export const TABLE_BADGE: Record<TableState, BadgeVariant> = {
  free: "neutral",
  ordering: "info",
  eating: "success",
  needs_help: "error",
  bill_requested: "yellow",
};
