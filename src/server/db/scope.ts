/**
 * Tenant scope. `withScope` opens one transaction, drops to the `dineloop_app` role (which row-level security
 * applies to) and sets the current outlet, organization or campus for that transaction only. Both settings end
 * with the transaction, so a pooled connection never carries a tenant into the next request.
 *
 * `getDb()` returns the scoped transaction while a scope is running, so store functions need no extra argument.
 */
import { AsyncLocalStorage } from "node:async_hooks";
import { sql } from "drizzle-orm";
import type { Db } from "./client";

export type Scope = { restaurantId: string } | { organizationId: string } | { siteId: string };

interface Active {
  key: string;
  scope: Scope;
  db: Db;
}

// One storage per process even if the bundler loads this module twice.
const holder = globalThis as unknown as { __dineloopScope?: AsyncLocalStorage<Active> };
const active = (holder.__dineloopScope ??= new AsyncLocalStorage<Active>());

const keyOf = (scope: Scope) => Object.entries(scope).flat().join(":");

export function scopedDb(): Db | undefined {
  return active.getStore()?.db;
}

/** The campus of the running scope, if there is one. */
export function currentSiteId(): string | undefined {
  const scope = active.getStore()?.scope;
  return scope && "siteId" in scope ? scope.siteId : undefined;
}

/** Statement that enters a scope. An outlet scope also names its organization, for audit rows and the plan. */
function enter(scope: Scope) {
  const restaurantId = "restaurantId" in scope ? scope.restaurantId : "";
  const siteId = "siteId" in scope ? scope.siteId : "";
  const organizationId = "organizationId" in scope ? sql`${scope.organizationId}::text` : sql`o.id`;
  return sql`
    select set_config('app.restaurant_id', ${restaurantId}, true),
           set_config('app.site_id', ${siteId}, true),
           set_config('app.organization_id', coalesce(${organizationId}, ''), true),
           set_config('role', 'dineloop_app', true)
    from (select (select organization_id from restaurants where id = ${restaurantId}) as id) o`;
}

/** Run `fn` for one tenant. A nested call for the same tenant joins the open transaction. */
export async function withScope<T>(root: () => Promise<Db>, scope: Scope, fn: () => Promise<T>): Promise<T> {
  const key = keyOf(scope);
  const current = active.getStore();
  if (current) {
    if (current.key === key) return fn();
    // Reaching for another tenant from inside a tenant's transaction is always a bug.
    throw new Error("A tenant scope is already open for another tenant");
  }
  const db = await root();
  return db.transaction(async (tx) => {
    await tx.execute(enter(scope));
    return active.run({ key, scope, db: tx as unknown as Db }, fn);
  });
}
