/**
 * PGlite connection for local dev, demo and tests. Kept in its own module so the Cloudflare Workers
 * build can replace it with `pglite.workers.ts` (see next.config.ts): PGlite and its WASM must not be
 * bundled into the Worker.
 */
import path from "node:path";
import { mkdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import * as schema from "./schema";
import type { Connection } from "./client";

export async function connectPglite(mode: "memory" | "file", migrationsFolder: string): Promise<Connection> {
  let client: PGlite;
  if (mode === "file") {
    const dir = path.join(process.cwd(), ".data", "pglite");
    mkdirSync(dir, { recursive: true });
    client = new PGlite(dir);
  } else {
    client = new PGlite();
  }
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder });
  return { db, close: () => client.close() };
}
