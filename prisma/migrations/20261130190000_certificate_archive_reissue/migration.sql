-- Allow multiple historical certificates per enrolment while keeping every
-- printed number reserved forever. The unique certificateNo constraint remains.
DROP INDEX "certificate_enrollmentId_key";

ALTER TABLE "certificate" ADD COLUMN "isCurrent" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "certificate" ADD COLUMN "reissueOfId" TEXT;
ALTER TABLE "certificate" ADD COLUMN "reissueCount" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "certificate" ADD COLUMN "reissueReason" TEXT;
ALTER TABLE "certificate" ADD COLUMN "archivedAt" TIMESTAMP(3);
ALTER TABLE "certificate" ADD COLUMN "archivedReason" TEXT;

UPDATE "certificate" SET "isCurrent" = true WHERE "isCurrent" IS NULL;

CREATE INDEX "certificate_enrollmentId_idx" ON "certificate"("enrollmentId");
