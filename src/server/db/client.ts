import path from "node:path";
import type { PgliteDatabase } from "drizzle-orm/pglite";
import * as schema from "./schema";

/**
 * Database connection. Four modes:
 * - Cloudflare Workers: node-postgres through the `HYPERDRIVE` binding, a new pool per request
 *   (Hyperdrive does the pooling; a client is never shared across requests). No migrations or seeding
 *   at runtime there: run `pnpm db:migrate` and `pnpm db:seed` against the database before deploying.
 * - `DATABASE_URL` set: node-postgres pool against a real Postgres.
 * - tests (`VITEST`): in-memory PGlite, fresh per test worker.
 * - otherwise (dev, demo): PGlite file database at `./.data/pglite`.
 *
 * Off Workers, migrations from `./drizzle` run on first use, and an empty database is seeded with the
 * demo restaurant. Both drivers share Drizzle's Postgres query API, so the store is written once against `Db`.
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
function onWorkers(): boolean {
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

async function connect(mode: Exclude<Mode, "workers">): Promise<Connection> {
  if (mode === "postgres") {
    const appUrl = process.env.DATABASE_URL!;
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

/** The database: per request on Workers; elsewhere shared, connected, migrated and (if empty) seeded on first call. */
export async function getDb(): Promise<Db> {
  const mode = dbMode();
  if (mode === "workers") return workersDb();
  const h = holder.__tabletapDb!;
  if (!h.promise) {
    h.promise = (async () => {
      const conn = await connect(mode);
      if (mode !== "memory") {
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

/**
 * Run a read for a live screen so it sees the latest writes. On Workers, Hyperdrive caches plain read
 * queries for up to a minute, so a polling screen kept showing old orders after a write. Queries inside a
 * transaction are never cached, so on Workers the read runs in one; elsewhere it runs as is.
 */
export async function freshRead<T>(fn: () => Promise<T>): Promise<T> {
  if (dbMode() !== "workers") return fn();
  const { getCloudflareContext } = await import("@opennextjs/cloudflare");
  const { ctx } = await getCloudflareContext({ async: true });
  const db = await workersDb();
  return db.transaction(async (tx) => {
    perRequest.set(ctx, Promise.resolve(tx as unknown as Db));
    try {
      return await fn();
    } finally {
      perRequest.set(ctx, Promise.resolve(db));
    }
  });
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
