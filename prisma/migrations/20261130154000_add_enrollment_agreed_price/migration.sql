-- Snapshot the program fee on each enrollment. Existing rows are backfilled
-- from the program that owned their batch at the time of this migration.
ALTER TABLE "enrollment" ADD COLUMN "agreedPrice" INTEGER NOT NULL DEFAULT 0;

UPDATE "enrollment" e
SET "agreedPrice" = p."price"
FROM "batch" b, "program" p
WHERE e."batchId" = b."id"
  AND b."programId" = p."id"
  AND e."agreedPrice" = 0;

-- Safety check: no enrollment should remain without a snapshotted price.
-- If this assertion fails, investigate rows whose batch/program was deleted.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM "enrollment" WHERE "agreedPrice" = 0) THEN
    RAISE EXCEPTION 'Some enrollments have no agreedPrice after backfill';
  END IF;
END $$;
