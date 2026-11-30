-- Append-only refund ledger. The original payment is retained; refunds reduce
-- the effective amount paid for balance calculations.
ALTER TABLE "payment" ADD COLUMN "refundedAmount" INTEGER NOT NULL DEFAULT 0;

-- CreateEnum reuse: PaymentMethod already exists from the payments migration.
CREATE TABLE "refund" (
    "id" TEXT NOT NULL,
    "enrollmentId" TEXT NOT NULL,
    "paymentId" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "method" "PaymentMethod" NOT NULL DEFAULT 'cash',
    "reason" TEXT NOT NULL,
    "reference" TEXT,
    "refundedById" TEXT,
    "refundedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "refund_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "refund_enrollmentId_idx" ON "refund"("enrollmentId");
CREATE INDEX "refund_paymentId_idx" ON "refund"("paymentId");
CREATE INDEX "refund_refundedAt_idx" ON "refund"("refundedAt");

ALTER TABLE "refund" ADD CONSTRAINT "refund_enrollmentId_fkey"
  FOREIGN KEY ("enrollmentId") REFERENCES "enrollment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "refund" ADD CONSTRAINT "refund_paymentId_fkey"
  FOREIGN KEY ("paymentId") REFERENCES "payment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "refund" ADD CONSTRAINT "refund_refundedById_fkey"
  FOREIGN KEY ("refundedById") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
