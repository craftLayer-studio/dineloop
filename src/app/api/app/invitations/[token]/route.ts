import { homeFor } from "@/domain";
import { getEmailOtp } from "@/lib/auth/server";
import { handle, limitSubject, optStr, readBody } from "@/server/http";
import { openWorkspace, requireAccount } from "@/server/session";
import { acceptInvitation, invitationByToken, StoreError, type Account } from "@/server/store";

/** Prove the account's email with a code sent to it. Without a code, send one. */
async function confirmEmail(account: Account, code: string | undefined): Promise<boolean> {
  if (!code) {
    const { error } = await getEmailOtp().sendVerificationOtp({ email: account.email, type: "email-verification" });
    if (error) throw new StoreError(502, "The code could not be sent. Try again in a minute.");
    return false;
  }
  const { error } = await getEmailOtp().verifyEmail({ email: account.email, otp: code });
  if (error) throw new StoreError(400, "That code is wrong or has expired.");
  return true;
}

/** Accept an invitation. An unproven email gets a code first: the answer is then `needsCode` instead of `home`. */
export async function POST(request: Request, ctx: RouteContext<"/api/app/invitations/[token]">) {
  const { token } = await ctx.params;
  return handle(async () => {
    const account = await requireAccount();
    await limitSubject("account", account.id);
    const code = optStr(await readBody(request), "code", 12);
    const invitation = await invitationByToken(token);
    if (invitation.email !== account.email.trim().toLowerCase()) throw new StoreError(403, "This invitation is for another email.");
    const emailVerified = account.emailVerified === true || (await confirmEmail(account, code));
    if (!emailVerified) return { needsCode: true };
    const { restaurantId } = await acceptInvitation(token, { ...account, emailVerified });
    if (!restaurantId) return { home: "/app" };
    return { home: homeFor((await openWorkspace(restaurantId)).role) };
  });
}
