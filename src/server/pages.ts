import type { Permission } from "@/domain";
import { pageStaff } from "./session";
import { getRestaurant, outletProfile, siteForOrganization, withTenant } from "./store";

/** For staff pages: the signed-in staff member (or a redirect to sign in), their outlet and the frame around it. */
export async function staffPage(permission: Permission, path: string) {
  const staff = await pageStaff(permission, path);
  const { restaurant, status } = await withTenant({ restaurantId: staff.restaurantId }, async () => ({
    restaurant: await getRestaurant(staff.restaurantId),
    status: (await outletProfile(staff.restaurantId)).status,
  }));
  return {
    staff,
    restaurant,
    shell: {
      name: staff.name,
      role: staff.role,
      restaurant: restaurant.name,
      isDemo: restaurant.isDemo,
      hasAccount: staff.account === true,
      outletOnly: staff.outletOnly === true,
      hasCampus: (await siteForOrganization(staff.organizationId)) !== undefined,
      isDraft: status === "draft",
      current: path,
    },
  };
}
