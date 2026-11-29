CREATE TYPE "public"."channel" AS ENUM('PORTAL', 'ASSISTANT', 'CONSOLE');--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "channel" "channel";--> statement-breakpoint
-- SUM-05: older online bookings count as the Customer Portal, walk-ins as the Staff Console.
UPDATE "bookings" SET "channel" = (CASE "source" WHEN 'ONLINE' THEN 'PORTAL' WHEN 'WALK_IN' THEN 'CONSOLE' END)::"channel";--> statement-breakpoint
ALTER TABLE "bookings" ALTER COLUMN "channel" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "memberships" ADD COLUMN "channel" "channel";--> statement-breakpoint
-- Only memberships bought online had something to pay online; those sold at the desk had nothing.
UPDATE "memberships" SET "channel" = (CASE WHEN "amount_due" > 0 THEN 'PORTAL' ELSE 'CONSOLE' END)::"channel";--> statement-breakpoint
ALTER TABLE "memberships" ALTER COLUMN "channel" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "bookings" DROP COLUMN "source";--> statement-breakpoint
DROP TYPE "public"."booking_source";
