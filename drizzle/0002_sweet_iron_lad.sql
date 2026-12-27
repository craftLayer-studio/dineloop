CREATE TABLE "cafeteria_members" (
	"id" text PRIMARY KEY NOT NULL,
	"site_id" text NOT NULL,
	"employee_code" text NOT NULL,
	"display_name" text NOT NULL,
	"group_id" text NOT NULL,
	"active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cafeteria_menu_items" (
	"id" text PRIMARY KEY NOT NULL,
	"site_id" text NOT NULL,
	"outlet_id" text NOT NULL,
	"name" text NOT NULL,
	"price_paise" integer NOT NULL,
	"veg" boolean NOT NULL,
	"available" boolean DEFAULT true NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cafeteria_order_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"order_id" text NOT NULL,
	"item_id" text NOT NULL,
	"name_snapshot" text NOT NULL,
	"unit_price_paise" integer NOT NULL,
	"qty" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cafeteria_orders" (
	"id" text PRIMARY KEY NOT NULL,
	"site_id" text NOT NULL,
	"outlet_id" text NOT NULL,
	"member_id" text NOT NULL,
	"pickup_token" text NOT NULL,
	"status" text NOT NULL,
	"gross_paise" integer NOT NULL,
	"subsidy_paise" integer NOT NULL,
	"diner_payable_paise" integer NOT NULL,
	"created_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cafeteria_outlets" (
	"id" text PRIMARY KEY NOT NULL,
	"site_id" text NOT NULL,
	"name" text NOT NULL,
	"vendor_name" text NOT NULL,
	"qr_token" text NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "cafeteria_outlets_qr_token_unique" UNIQUE("qr_token")
);
--> statement-breakpoint
CREATE TABLE "cafeteria_sites" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"city" text NOT NULL,
	"is_demo" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "entitlement_groups" (
	"id" text PRIMARY KEY NOT NULL,
	"site_id" text NOT NULL,
	"name" text NOT NULL,
	"kind" text NOT NULL,
	"percent_covered" integer NOT NULL,
	"daily_cap_paise" integer
);
--> statement-breakpoint
CREATE TABLE "subsidy_ledger" (
	"id" text PRIMARY KEY NOT NULL,
	"site_id" text NOT NULL,
	"order_id" text NOT NULL,
	"member_id" text NOT NULL,
	"group_id" text NOT NULL,
	"amount_paise" integer NOT NULL,
	"created_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "cafeteria_members" ADD CONSTRAINT "cafeteria_members_site_id_cafeteria_sites_id_fk" FOREIGN KEY ("site_id") REFERENCES "public"."cafeteria_sites"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cafeteria_members" ADD CONSTRAINT "cafeteria_members_group_id_entitlement_groups_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."entitlement_groups"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cafeteria_menu_items" ADD CONSTRAINT "cafeteria_menu_items_site_id_cafeteria_sites_id_fk" FOREIGN KEY ("site_id") REFERENCES "public"."cafeteria_sites"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cafeteria_menu_items" ADD CONSTRAINT "cafeteria_menu_items_outlet_id_cafeteria_outlets_id_fk" FOREIGN KEY ("outlet_id") REFERENCES "public"."cafeteria_outlets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cafeteria_order_items" ADD CONSTRAINT "cafeteria_order_items_order_id_cafeteria_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."cafeteria_orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cafeteria_orders" ADD CONSTRAINT "cafeteria_orders_site_id_cafeteria_sites_id_fk" FOREIGN KEY ("site_id") REFERENCES "public"."cafeteria_sites"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cafeteria_orders" ADD CONSTRAINT "cafeteria_orders_outlet_id_cafeteria_outlets_id_fk" FOREIGN KEY ("outlet_id") REFERENCES "public"."cafeteria_outlets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cafeteria_orders" ADD CONSTRAINT "cafeteria_orders_member_id_cafeteria_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."cafeteria_members"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cafeteria_outlets" ADD CONSTRAINT "cafeteria_outlets_site_id_cafeteria_sites_id_fk" FOREIGN KEY ("site_id") REFERENCES "public"."cafeteria_sites"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "entitlement_groups" ADD CONSTRAINT "entitlement_groups_site_id_cafeteria_sites_id_fk" FOREIGN KEY ("site_id") REFERENCES "public"."cafeteria_sites"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subsidy_ledger" ADD CONSTRAINT "subsidy_ledger_site_id_cafeteria_sites_id_fk" FOREIGN KEY ("site_id") REFERENCES "public"."cafeteria_sites"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subsidy_ledger" ADD CONSTRAINT "subsidy_ledger_order_id_cafeteria_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."cafeteria_orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subsidy_ledger" ADD CONSTRAINT "subsidy_ledger_member_id_cafeteria_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."cafeteria_members"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subsidy_ledger" ADD CONSTRAINT "subsidy_ledger_group_id_entitlement_groups_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."entitlement_groups"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "cafeteria_members_site_code" ON "cafeteria_members" USING btree ("site_id","employee_code");--> statement-breakpoint
CREATE INDEX "cafeteria_menu_items_outlet" ON "cafeteria_menu_items" USING btree ("outlet_id");--> statement-breakpoint
CREATE INDEX "cafeteria_order_items_order" ON "cafeteria_order_items" USING btree ("order_id");--> statement-breakpoint
CREATE INDEX "cafeteria_orders_outlet_status" ON "cafeteria_orders" USING btree ("outlet_id","status");--> statement-breakpoint
CREATE INDEX "cafeteria_orders_site_created" ON "cafeteria_orders" USING btree ("site_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "cafeteria_orders_site_token" ON "cafeteria_orders" USING btree ("site_id","pickup_token");--> statement-breakpoint
CREATE INDEX "cafeteria_outlets_site" ON "cafeteria_outlets" USING btree ("site_id");--> statement-breakpoint
CREATE INDEX "entitlement_groups_site" ON "entitlement_groups" USING btree ("site_id");--> statement-breakpoint
CREATE INDEX "subsidy_ledger_member_created" ON "subsidy_ledger" USING btree ("member_id","created_at");