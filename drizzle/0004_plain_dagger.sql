ALTER TABLE "order_items" ADD COLUMN "kitchen_status" text DEFAULT 'queued' NOT NULL;--> statement-breakpoint
UPDATE "order_items" AS oi
SET "kitchen_status" = CASE
  WHEN o.status IN ('ready', 'served') THEN 'ready'
  WHEN o.status = 'cooking' THEN 'cooking'
  ELSE 'queued'
END
FROM "orders" AS o
WHERE o.id = oi.order_id;
