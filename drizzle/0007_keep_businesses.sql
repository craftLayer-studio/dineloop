-- Refuse `truncate` on the outlets table. Builds before the SaaS release reset the demo by truncating it with
-- `cascade`, which would delete every business if such a build ran again after a rollback. No later build
-- truncates anything. This adds one function and one trigger and changes no data.
CREATE OR REPLACE FUNCTION refuse_truncate() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'truncate is not allowed on %', TG_TABLE_NAME;
END $$;
--> statement-breakpoint
CREATE TRIGGER restaurants_no_truncate BEFORE TRUNCATE ON "restaurants"
  FOR EACH STATEMENT EXECUTE FUNCTION refuse_truncate();
