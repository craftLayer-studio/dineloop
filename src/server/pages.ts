import type { Permission } from "@/domain";
import { pageStaff } from "./session";
import { getRestaurant } from "./store";

/** For staff pages: the signed-in staff member (or a redirect to sign in) and their restaurant. */
export async function staffPage(permission: Permission, path: string) {
  const staff = await pageStaff(permission, path);
  const restaurant = await getRestaurant(staff.restaurantId);
  return {
    staff,
    restaurant,
    shell: {
      name: staff.name,
      role: staff.role,
      restaurant: restaurant.name,
      isDemo: restaurant.isDemo,
      current: path,
    },
  };
}
