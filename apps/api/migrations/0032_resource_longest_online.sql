ALTER TABLE "resources" ADD COLUMN "longest_online_minutes" integer;--> statement-breakpoint
-- D-104: existing resources start where new ones do, 3 hours for courts and 2 hours for tables.
UPDATE "resources" SET "longest_online_minutes" = (CASE "type" WHEN 'FUTSAL_COURT' THEN 180 ELSE 120 END);--> statement-breakpoint
ALTER TABLE "resources" ALTER COLUMN "longest_online_minutes" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "resources" ADD CONSTRAINT "resources_longest_online_allowed" CHECK ("resources"."longest_online_minutes" % "resources"."slot_minutes" = 0 AND "resources"."longest_online_minutes" BETWEEN "resources"."slot_minutes" AND 360);
