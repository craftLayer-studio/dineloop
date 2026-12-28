import type { OrderStatus, TableState } from "@/domain";

/** The soft tints only: Astryx's solid status colours are heavier than anything else on these screens. */
type BadgeVariant = "neutral" | "blue" | "green" | "orange" | "yellow" | "red";

/** One colour per order status, used on every screen. */
export const ORDER_BADGE: Record<OrderStatus, BadgeVariant> = {
  placed: "yellow",
  confirmed: "blue",
  cooking: "orange",
  ready: "green",
  served: "neutral",
  cancelled: "red",
};

/** One colour per table state on the floor map. */
export const TABLE_BADGE: Record<TableState, BadgeVariant> = {
  free: "neutral",
  ordering: "blue",
  eating: "green",
  needs_help: "red",
  bill_requested: "yellow",
};
