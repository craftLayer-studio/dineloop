-- Give every existing restaurant and campus an owning organization, then turn on row-level security.
-- Additive only: no existing column or row is dropped, and the previous Worker build keeps working.

INSERT INTO "organizations" ("id", "name", "is_demo", "created_at")
SELECT 'org-' || r."id", r."name", r."is_demo", r."created_at" FROM "restaurants" r
ON CONFLICT ("id") DO NOTHING;
--> statement-breakpoint
INSERT INTO "brands" ("id", "organization_id", "name", "created_at")
SELECT 'brand-' || r."id", 'org-' || r."id", r."name", r."created_at" FROM "restaurants" r
ON CONFLICT ("id") DO NOTHING;
--> statement-breakpoint
UPDATE "restaurants" SET "organization_id" = 'org-' || "id", "brand_id" = 'brand-' || "id" WHERE "organization_id" IS NULL;
--> statement-breakpoint
INSERT INTO "subscriptions" ("id", "organization_id", "plan", "status")
SELECT 'sub-' || o."id", o."id", 'pro', 'active' FROM "organizations" o WHERE o."is_demo"
ON CONFLICT ("organization_id") DO NOTHING;
--> statement-breakpoint
UPDATE "cafeteria_sites" SET "organization_id" = (SELECT o."id" FROM "organizations" o WHERE o."is_demo" ORDER BY o."created_at" LIMIT 1)
WHERE "is_demo" AND "organization_id" IS NULL;
--> statement-breakpoint
-- Tenant work runs as this role. The login role (Neon's neondb_owner) has BYPASSRLS, so the app switches to
-- dineloop_app inside each tenant transaction: set_config('role', 'dineloop_app', true).
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'dineloop_app') THEN
    CREATE ROLE dineloop_app NOLOGIN NOBYPASSRLS;
  END IF;
END $$;
--> statement-breakpoint
GRANT dineloop_app TO CURRENT_USER WITH INHERIT FALSE, SET TRUE;
--> statement-breakpoint
GRANT USAGE ON SCHEMA public TO dineloop_app;
--> statement-breakpoint
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO dineloop_app;
--> statement-breakpoint
DO $$
DECLARE
  t text;
  cur_restaurant constant text := '(SELECT nullif(current_setting(''app.restaurant_id'', true), ''''))';
  cur_org constant text := '(SELECT nullif(current_setting(''app.organization_id'', true), ''''))';
  cur_site constant text := '(SELECT nullif(current_setting(''app.site_id'', true), ''''))';
  rule text;
  child record;
BEGIN
  -- Every table is locked down first. A table without a policy below is invisible to dineloop_app.
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
  END LOOP;

  -- Rows that carry restaurant_id.
  FOREACH t IN ARRAY ARRAY[
    'staff_users', 'tables', 'table_sessions', 'menu_categories', 'menu_items', 'item_variants', 'orders',
    'service_requests', 'bills', 'payments', 'reviews', 'customers', 'consent_records', 'customer_visits',
    'loyalty_ledger', 'coupons', 'game_plays', 'owner_alerts', 'campaigns', 'outbox'
  ] LOOP
    rule := format('restaurant_id = %s', cur_restaurant);
    EXECUTE format('CREATE POLICY tenant_rows ON public.%I TO dineloop_app USING (%s) WITH CHECK (%s)', t, rule, rule);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO dineloop_app', t);
  END LOOP;

  -- Rows that carry organization_id.
  FOREACH t IN ARRAY ARRAY['brands', 'organization_members', 'invitations', 'subscriptions', 'audit_logs'] LOOP
    rule := format('organization_id = %s', cur_org);
    EXECUTE format('CREATE POLICY tenant_rows ON public.%I TO dineloop_app USING (%s) WITH CHECK (%s)', t, rule, rule);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO dineloop_app', t);
  END LOOP;

  -- Rows that carry site_id.
  FOREACH t IN ARRAY ARRAY[
    'cafeteria_outlets', 'cafeteria_menu_items', 'entitlement_groups', 'cafeteria_members', 'cafeteria_orders', 'subsidy_ledger'
  ] LOOP
    rule := format('site_id = %s', cur_site);
    EXECUTE format('CREATE POLICY tenant_rows ON public.%I TO dineloop_app USING (%s) WITH CHECK (%s)', t, rule, rule);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO dineloop_app', t);
  END LOOP;

  -- Child rows without a tenant column follow their parent, whose own policy applies inside the subquery.
  FOR child IN SELECT * FROM (VALUES
    ('item_allergens', 'menu_items', 'item_id'),
    ('order_items', 'orders', 'order_id'),
    ('order_status_events', 'orders', 'order_id'),
    ('bill_shares', 'bills', 'bill_id'),
    ('cafeteria_order_items', 'cafeteria_orders', 'order_id')
  ) AS c(name, parent, fk) LOOP
    rule := format('EXISTS (SELECT 1 FROM public.%I p WHERE p.id = %I.%I)', child.parent, child.name, child.fk);
    EXECUTE format('CREATE POLICY tenant_rows ON public.%I TO dineloop_app USING (%s) WITH CHECK (%s)', child.name, rule, rule);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO dineloop_app', child.name);
  END LOOP;

  EXECUTE format('CREATE POLICY tenant_rows ON public.organizations TO dineloop_app USING (id = %s) WITH CHECK (id = %s)', cur_org, cur_org);
  EXECUTE format('CREATE POLICY tenant_rows ON public.cafeteria_sites TO dineloop_app USING (id = %s) WITH CHECK (id = %s)', cur_site, cur_site);
  -- In an outlet scope only that outlet is visible; in an organization scope, all of its outlets.
  rule := format('CASE WHEN %s IS NULL THEN organization_id = %s ELSE id = %s END', cur_restaurant, cur_org, cur_restaurant);
  EXECUTE format('CREATE POLICY tenant_rows ON public.restaurants TO dineloop_app USING (%s) WITH CHECK (%s)', rule, rule);
  CREATE POLICY tenant_rows ON public.app_users FOR SELECT TO dineloop_app
    USING (EXISTS (SELECT 1 FROM public.organization_members m WHERE m.user_id = app_users.id));
END $$;
--> statement-breakpoint
GRANT SELECT, UPDATE ON "organizations", "cafeteria_sites" TO dineloop_app;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE ON "restaurants" TO dineloop_app;
--> statement-breakpoint
GRANT SELECT ON "app_users" TO dineloop_app;
--> statement-breakpoint
-- History is append-only for the application.
REVOKE UPDATE, DELETE ON "audit_logs", "consent_records", "loyalty_ledger", "order_status_events", "subsidy_ledger" FROM dineloop_app;
--> statement-breakpoint
REVOKE DELETE ON "payments", "orders", "customers", "subscriptions" FROM dineloop_app;
