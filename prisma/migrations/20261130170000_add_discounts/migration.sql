-- Per-enrollment discount snapshot. Existing students are unaffected (0).
ALTER TABLE "enrollment" ADD COLUMN "discountAmount" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "enrollment" ADD COLUMN "currentGrantId" TEXT;

CREATE TYPE "DiscountType" AS ENUM ('fixed', 'percent');

CREATE TABLE "discount_template" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "DiscountType" NOT NULL,
    "value" INTEGER NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "discount_template_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "discount_grant" (
    "id" TEXT NOT NULL,
    "enrollmentId" TEXT NOT NULL,
    "type" "DiscountType" NOT NULL,
    "value" INTEGER NOT NULL,
    "amount" INTEGER NOT NULL,
    "reason" TEXT NOT NULL,
    "templateId" TEXT,
    "grantedById" TEXT,
    "grantedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "supersededById" TEXT,
    "revokedAt" TIMESTAMP(3),
    "revokedById" TEXT,

    CONSTRAINT "discount_grant_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "discount_template_active_idx" ON "discount_template"("active");
CREATE INDEX "discount_grant_enrollmentId_grantedAt_idx" ON "discount_grant"("enrollmentId", "grantedAt");

ALTER TABLE "discount_grant" ADD CONSTRAINT "discount_grant_enrollmentId_fkey"
  FOREIGN KEY ("enrollmentId") REFERENCES "enrollment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "discount_grant" ADD CONSTRAINT "discount_grant_grantedById_fkey"
  FOREIGN KEY ("grantedById") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
