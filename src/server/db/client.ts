import path from "node:path";
import type { PgliteDatabase } from "drizzle-orm/pglite";
import * as schema from "./schema";
import { scopedDb, withScope, type Scope } from "./scope";

/**
 * Database connection. Four modes:
 * - Cloudflare Workers: node-postgres through the `HYPERDRIVE` binding, a new pool per request
 *   (Hyperdrive does the pooling; a client is never shared across requests). No migrations or seeding
 *   at runtime there: run `pnpm db:migrate` and `pnpm db:seed` against the database before deploying.
 *   Query caching must stay off on the Hyperdrive config: sign-in and access checks need current rows.
 * - `DATABASE_URL` set: node-postgres pool against a real Postgres. The app never migrates or seeds it: only
 *   `pnpm db:migrate` does (it sets `DINELOOP_MIGRATE=1`), so a dev server cannot change a shared database.
 * - tests (`VITEST`): in-memory PGlite, fresh per test worker.
 * - otherwise (dev, demo): PGlite file database at `./.data/pglite`.
 *
 * PGlite databases get the migrations from `./drizzle` on first use, and an empty one is seeded with the demo
 * restaurant. Both drivers share Drizzle's Postgres query API, so the store is written once against `Db`.
 */
export type Db = PgliteDatabase<typeof schema>;
/** A database handle or an open transaction; store helpers accept either. */
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
export type DbOrTx = Db | Tx;
export interface Connection {
  db: Db;
  close: () => Promise<void>;
}

export const MIGRATIONS_FOLDER = path.join(process.cwd(), "drizzle");

type Mode = "workers" | "postgres" | "memory" | "file";

/** True inside the Cloudflare Workers runtime. */
export function onWorkers(): boolean {
  return typeof navigator !== "undefined" && navigator.userAgent === "Cloudflare-Workers";
}

export function dbMode(): Mode {
  if (onWorkers()) return "workers";
  // Tests keep an in-memory PGlite even when a real DATABASE_URL is present in the shell.
  if (process.env.VITEST || process.env.PGLITE_MEMORY === "1") return "memory";
  if (process.env.DATABASE_URL) return "postgres";
  return "file";
}

/** Direct (non-pooler) URL for migrations; pooled URL is for app queries. */
function migrationUrl(): string {
  return process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL_DIRECT || process.env.DATABASE_URL!;
}

async function postgres(connectionString: string, max: number) {
  const { Pool } = await import("pg");
  const { drizzle } = await import("drizzle-orm/node-postgres");
  const pool = new Pool({ connectionString, max });
  return { pool, db: drizzle(pool, { schema }) as unknown as Db };
}

const mayMigrate = () => process.env.DINELOOP_MIGRATE === "1";

async function connect(mode: Exclude<Mode, "workers">): Promise<Connection> {
  if (mode === "postgres") {
    const appUrl = process.env.DATABASE_URL!;
    if (!mayMigrate()) {
      const { pool, db } = await postgres(appUrl, 10);
      return { db, close: () => pool.end() };
    }
    const migrateUrl = migrationUrl();
    const { migrate } = await import("drizzle-orm/node-postgres/migrator");
    if (migrateUrl !== appUrl) {
      const migrator = await postgres(migrateUrl, 1);
      try {
        await migrate(migrator.db as never, { migrationsFolder: MIGRATIONS_FOLDER });
      } finally {
        await migrator.pool.end();
      }
    }
    const { pool, db } = await postgres(appUrl, 10);
    if (migrateUrl === appUrl) {
      await migrate(db as never, { migrationsFolder: MIGRATIONS_FOLDER });
    }
    return { db, close: () => pool.end() };
  }
  const { connectPglite } = await import("./pglite");
  return connectPglite(mode, MIGRATIONS_FOLDER);
}

declare global {
  // Binding from wrangler.jsonc. The full generated types (`pnpm cf-typegen`, cloudflare-env.d.ts) are
  // kept out of tsconfig because the Workers runtime globals clash with the DOM types used by the UI.
  interface CloudflareEnv {
    HYPERDRIVE: { connectionString: string };
  }
}

// One database per request on Workers, keyed by the request's execution context.
const perRequest = new WeakMap<object, Promise<Db>>();

async function workersDb(): Promise<Db> {
  const { getCloudflareContext } = await import("@opennextjs/cloudflare");
  const { env, ctx } = await getCloudflareContext({ async: true });
  let db = perRequest.get(ctx);
  if (!db) {
    db = postgres(env.HYPERDRIVE.connectionString, 5).then((p) => p.db);
    perRequest.set(ctx, db);
  }
  return db;
}

interface Holder {
  promise?: Promise<Connection>;
}

// Keep one connection per process, surviving hot reloads in dev.
const holder = globalThis as unknown as { __tabletapDb?: Holder };
holder.__tabletapDb ??= {};

/**
 * The unscoped connection: per request on Workers; elsewhere one shared connection. It is not limited to a tenant, so only sign-in, token lookups and provisioning may use it.
 */
export async function rootDb(): Promise<Db> {
  const mode = dbMode();
  if (mode === "workers") return workersDb();
  const h = holder.__tabletapDb!;
  if (!h.promise) {
    h.promise = (async () => {
      const conn = await connect(mode);
      if (mode === "file" || (mode === "postgres" && mayMigrate())) {
        const { seedIfEmpty } = await import("../seed-db");
        await seedIfEmpty(conn.db);
      }
      return conn;
    })();
    h.promise.catch(() => {
      h.promise = undefined;
    });
  }
  return (await h.promise).db;
}

/** The running tenant's transaction, or the unscoped connection when no scope is open. */
export async function getDb(): Promise<Db> {
  return scopedDb() ?? rootDb();
}

/** Run `fn` with row-level security limiting every query to one outlet, organization or campus. */
export function withTenant<T>(scope: Scope, fn: () => Promise<T>): Promise<T> {
  return withScope(rootDb, scope, fn);
}

/** Close the shared connection (scripts and tests). */
export async function closeDb(): Promise<void> {
  const h = holder.__tabletapDb!;
  if (!h.promise) return;
  const conn = await h.promise;
  h.promise = undefined;
  await conn.close();
}

export { schema };
