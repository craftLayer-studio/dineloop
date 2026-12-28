import { maskPhone } from "@/domain";
import { handle } from "@/server/http";
import { requireStaff } from "@/server/session";
import { listCustomers } from "@/server/store";

export const dynamic = "force-dynamic";

export async function GET() {
  return handle(async () => {
    const { restaurantId, account } = await requireStaff("customers:view");
    // Anyone can open the demo as its owner, so a number a visitor typed there is never shown in full.
    const shown = (phone: string) => (account ? phone : maskPhone(phone));
    // The opt-out token is a capability for the guest; it never leaves the server in owner views.
    const customers = (await listCustomers(restaurantId)).map((c) => ({ ...c, phone: shown(c.phone), optOutToken: undefined }));
    return { customers, now: Date.now() };
  });
}
