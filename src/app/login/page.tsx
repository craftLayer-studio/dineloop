import type { Metadata } from "next";
import { AuthShell } from "@/components/AuthShell";
import { LoginApp } from "@/components/LoginApp";
import { ROLE_LABELS } from "@/domain";
import { safeNext } from "@/lib/next-path";
import { DEMO_STAFF } from "@/server/seed";

export const metadata: Metadata = { title: "Demo restaurant", robots: { index: false } };

const SEES: Record<(typeof DEMO_STAFF)[number]["role"], string> = {
  owner: "Takings, menu, customers and settings.",
  manager: "The floor, the menu and campaigns.",
  waiter: "Tables, calls and open orders.",
  kitchen: "Tickets by station, with timers.",
};

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  return (
    <AuthShell
      wide
      title="Step into the demo"
      description="Juniper Kitchen and its staff are made up, but they run on the real product. Pick a role and you are signed in. Other visitors share the same demo."
    >
      <LoginApp
        next={safeNext(sp.next)}
        denied={typeof sp.denied === "string"}
        as={typeof sp.as === "string" ? sp.as : undefined}
        demoAccounts={DEMO_STAFF.map((u) => ({ key: u.role, name: u.name, role: ROLE_LABELS[u.role], phone: u.phone, sees: SEES[u.role] }))}
      />
    </AuthShell>
  );
}
