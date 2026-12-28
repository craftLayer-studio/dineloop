import { handle, limitSubject } from "@/server/http";
import { endSession, requireStaff } from "@/server/session";
import { resetDemo, StoreError } from "@/server/store";
import { DEMO_RESTAURANT } from "@/server/seed";

/** Wipe and re-seed the demo restaurant and campus, nothing else. Owner of the demo restaurant only. */
export async function POST() {
  return handle(async () => {
    const staff = await requireStaff("demo:reset");
    if (staff.restaurantId !== DEMO_RESTAURANT.id) throw new StoreError(403, "Only the demo can be reset.");
    await limitSubject("reset", staff.restaurantId);
    await resetDemo();
    await endSession();
    return { ok: true };
  });
}
