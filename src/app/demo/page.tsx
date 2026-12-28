import { DemoHub, DemoUnavailable } from "@/components/site/DemoHub";
import { pageMeta } from "@/components/site/meta";
import { logError } from "@/server/log";
import { DEMO_RESTAURANT } from "@/server/seed";
import { listTablesWithTokens } from "@/server/store";

export const dynamic = "force-dynamic";
export const metadata = pageMeta("/demo");

async function demoTables() {
  try {
    return await listTablesWithTokens(DEMO_RESTAURANT.id);
  } catch (err) {
    logError("demo page could not load its tables", err);
    return [];
  }
}

export default async function DemoPage() {
  const tables = await demoTables();
  if (tables.length === 0) return <DemoUnavailable />;
  return <DemoHub tables={tables.map((t) => ({ label: t.label, seats: t.seats, href: `/t/${t.qrToken}` }))} />;
}
