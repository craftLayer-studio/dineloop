/**
 * Database commands. Uses DATABASE_URL when set, otherwise the PGlite file database in ./.data/pglite.
 *   pnpm db:migrate  apply migrations (and seed an empty database)
 *   pnpm db:seed     seed the demo restaurant if the database is empty
 *   pnpm db:reset    delete the demo restaurant and campus and seed them again; other organizations are kept
 * Stop the dev server first: a PGlite file database can be opened by one process at a time.
 */
import { closeDb, rootDb } from "../src/server/db/client";
import { demoCodes, seedDemo, seedIfEmpty, wipeDemo } from "../src/server/seed-db";

process.env.DINELOOP_MIGRATE = "1"; // the only place that may change a database's schema

async function main() {
  const cmd = process.argv[2];
  const db = await rootDb(); // connects, migrates and seeds an empty database
  if (cmd === "seed") {
    const seeded = await seedIfEmpty(db);
    console.info(seeded ? "Seeded." : "Database already has data; use db:reset to start over.");
  } else if (cmd === "reset") {
    await db.transaction(async (tx) => {
      const codes = await demoCodes(tx); // printed demo codes go on working
      await wipeDemo(tx);
      await seedDemo(tx, Date.now(), codes);
    });
    console.info("Re-seeded the demo restaurant and campus.");
  } else if (cmd !== "migrate") {
    throw new Error(`Unknown command ${cmd}`);
  }
  console.info("Migrations are up to date.");
  await closeDb();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
