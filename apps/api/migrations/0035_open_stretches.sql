-- ADR 0015: a venue's day runs from 04:00 to 04:00. Hours and Price Rules that started before 04:00
-- move to the day before, where those times now mean after midnight; a part after 04:00 stays.
UPDATE "venues" SET "opening_hours" = (
	SELECT coalesce(jsonb_agg("stretch" ORDER BY ("stretch"->>'weekday')::int, "stretch"->>'opens' < '04:00', "stretch"->>'opens'), '[]'::jsonb)
	FROM (
		SELECT "hours" AS "stretch" FROM jsonb_array_elements("venues"."opening_hours") "hours"
		WHERE "hours"->>'opens' >= '04:00'
		UNION ALL
		SELECT jsonb_build_object(
			'weekday', (("hours"->>'weekday')::int + 5) % 7 + 1,
			'opens', "hours"->>'opens',
			'closes', least("hours"->>'closes', '04:00'))
		FROM jsonb_array_elements("venues"."opening_hours") "hours"
		WHERE "hours"->>'opens' < '04:00'
		UNION ALL
		SELECT jsonb_build_object('weekday', ("hours"->>'weekday')::int, 'opens', '04:00', 'closes', "hours"->>'closes')
		FROM jsonb_array_elements("venues"."opening_hours") "hours"
		WHERE "hours"->>'opens' < '04:00' AND "hours"->>'closes' > '04:00'
	) "stretches"
)
WHERE EXISTS (SELECT 1 FROM jsonb_array_elements("venues"."opening_hours") "hours" WHERE "hours"->>'opens' < '04:00');--> statement-breakpoint
INSERT INTO "price_rules" ("tenant_id", "resource_id", "weekdays", "start_minute", "end_minute", "price_amount", "price_currency")
SELECT "tenant_id", "resource_id", ARRAY(SELECT ("day" + 5) % 7 + 1 FROM unnest("weekdays") "day" ORDER BY 1), "start_minute" + 1440, 1680, "price_amount", "price_currency"
FROM "price_rules" WHERE "start_minute" < 240 AND "end_minute" > 240;--> statement-breakpoint
UPDATE "price_rules" SET "start_minute" = 240, "updated_at" = now()
WHERE "start_minute" < 240 AND "end_minute" > 240;--> statement-breakpoint
UPDATE "price_rules" SET
	"weekdays" = ARRAY(SELECT ("day" + 5) % 7 + 1 FROM unnest("weekdays") "day" ORDER BY 1),
	"start_minute" = "start_minute" + 1440,
	"end_minute" = "end_minute" + 1440,
	"updated_at" = now()
WHERE "start_minute" < 240;--> statement-breakpoint
ALTER TABLE "price_rules" ADD CONSTRAINT "price_rules_within_day" CHECK ("price_rules"."start_minute" >= 240 AND "price_rules"."end_minute" > "price_rules"."start_minute" AND "price_rules"."end_minute" <= 1680);
