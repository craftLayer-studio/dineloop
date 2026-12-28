import { getAuth } from "@/lib/auth/server";
import { bool, handle, readBody } from "@/server/http";
import { closeWorkspace, currentAccount, currentStaff, endSession } from "@/server/session";

/**
 * Sign out here, or with `everywhere` on every device of this account. The account is signed out even when it no
 * longer has an outlet. Demo sign-ins are shared by many visitors, so there `everywhere` means this device only.
 */
export async function POST(request: Request) {
  return handle(async () => {
    const everywhere = bool(await readBody(request), "everywhere");
    const inDemo = (await currentStaff())?.account === undefined;
    const account = await currentAccount();
    if (account) {
      if (everywhere) await getAuth().revokeOtherSessions();
      await getAuth().signOut();
    }
    await endSession();
    await closeWorkspace();
    return { ok: true, home: inDemo && !account ? "/login" : "/auth/sign-in" };
  });
}
