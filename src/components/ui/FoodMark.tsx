import { Icon } from "@astryxdesign/core/Icon";
import { NonVegSquare, VegSquare } from "./marks";

/** FSSAI-style veg or non-veg mark with its text label. */
export function FoodMark({ veg }: { veg: boolean }) {
  return <Icon icon={veg ? VegSquare : NonVegSquare} color={veg ? "success" : "error"} size="sm" label={veg ? "Vegetarian" : "Non-vegetarian"} />;
}
