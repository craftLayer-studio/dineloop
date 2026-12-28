/**
 * Stop a deploy when the live database lacks a migration that this build needs. Migrations are run by hand first
 * (docs/DEPLOYMENT.md), so this only reads the running site's health check.
 * Usage: node scripts/check-migrations.mjs https://dineloop.craftlayer.store
 */
import { readFileSync } from "node:fs";

const [base] = process.argv.slice(2);
if (!base) throw new Error("Usage: node scripts/check-migrations.mjs BASE_URL");
const needed = JSON.parse(readFileSync(new URL("../drizzle/meta/_journal.json", import.meta.url), "utf8")).entries.length;

const res = await fetch(new URL("/api/health", base), { signal: AbortSignal.timeout(30_000) });
if (res.status === 404) {
  console.warn("::warning::The running version has no health check yet. Confirm by hand that the migrations are applied.");
  process.exit(0);
}
const { migrations } = await res.json().catch(() => ({}));
if (!(migrations >= needed)) {
  console.error(`::error::The database has ${migrations ?? "an unknown number of"} migrations and this build needs ${needed}. Run the migration first: docs/DEPLOYMENT.md.`);
  process.exit(1);
}
console.log(`The database has ${migrations} migrations; this build needs ${needed}.`);
