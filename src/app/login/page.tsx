import type { Metadata } from "next";
import { formatIndianMobile, homeFor, ROLE_LABELS } from "@/domain";
import { LoginApp } from "@/components/LoginApp";
import { DEMO_STAFF } from "@/server/seed";

export const metadata: Metadata = { title: "Staff sign in", robots: { index: false } };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" && sp.next.startsWith("/") && !sp.next.startsWith("//") ? sp.next : undefined;
  const denied = typeof sp.denied === "string";
  const as = typeof sp.as === "string" ? sp.as : undefined;
  return (
    <LoginApp
      next={next}
      denied={denied}
      as={as}
      demoAccounts={DEMO_STAFF.map((u) => ({
        key: u.role,
        name: u.name,
        role: ROLE_LABELS[u.role],
        phone: formatIndianMobile(u.phone),
        home: homeFor(u.role),
      }))}
    />
  );
}
