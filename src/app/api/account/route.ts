import { getAuth } from "@/lib/auth/server";

export const dynamic = "force-dynamic";

/** Signed-in Neon Auth profile, or 401. Used to check the session without relying on a page redirect. */
export async function GET() {
  const { data: session } = await getAuth().getSession();
  if (!session?.user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  return Response.json({
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
  });
}
