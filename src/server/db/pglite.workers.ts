/**
 * Stand-in for `pglite.ts` in the Cloudflare Workers build (aliased in next.config.ts), so PGlite and
 * its WASM stay out of the Worker bundle. On Workers the database is always Postgres via Hyperdrive.
 */
import type { Connection } from "./client";

export async function connectPglite(): Promise<Connection> {
  throw new Error("PGlite is not available on Cloudflare Workers; use the HYPERDRIVE binding.");
}
