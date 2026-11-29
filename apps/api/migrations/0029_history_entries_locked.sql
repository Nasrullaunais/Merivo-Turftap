-- History can't be changed or deleted, even by our own code (HIS-01, ADR 0013). TRUNCATE still works, for test clean-up.
CREATE FUNCTION "history_entries_refuse_change"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
	RAISE EXCEPTION 'History entries can''t be changed or deleted' USING ERRCODE = 'restrict_violation';
END;
$$;--> statement-breakpoint
CREATE TRIGGER "history_entries_locked" BEFORE UPDATE OR DELETE ON "history_entries"
	FOR EACH STATEMENT EXECUTE FUNCTION "history_entries_refuse_change"();
