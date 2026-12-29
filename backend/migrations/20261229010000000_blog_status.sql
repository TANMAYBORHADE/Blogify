-- Up Migration
ALTER TABLE blogs ADD COLUMN status TEXT NOT NULL DEFAULT 'published'
  CHECK (status IN ('draft', 'published'));

-- Down Migration
-- Never turn private posts into public posts during rollback.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM blogs WHERE status = 'draft') THEN
    RAISE EXCEPTION 'Resolve private drafts before removing blog status';
  END IF;
END $$;
ALTER TABLE blogs DROP COLUMN status;
