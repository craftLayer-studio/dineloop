import { BUSINESS_CATEGORIES, type BusinessCategory } from "@/domain";
import { handle, limitSubject, oneOf, readBody, str } from "@/server/http";
import { openWorkspace, requireAccount } from "@/server/session";
import { createOrganization } from "@/server/store";

const CATEGORIES = Object.keys(BUSINESS_CATEGORIES) as BusinessCategory[];

/** Create a business with its first outlet and open it. */
export async function POST(request: Request) {
  return handle(async () => {
    const account = await requireAccount();
    await limitSubject("account", account.id);
    const body = await readBody(request);
    const { restaurantId } = await createOrganization(account, {
      businessName: str(body, "businessName", 120),
      category: oneOf(body, "category", CATEGORIES),
      outletName: str(body, "outletName", 120),
      city: str(body, "city", 120),
    });
    await openWorkspace(restaurantId);
    return { home: "/owner/setup" };
  });
}
