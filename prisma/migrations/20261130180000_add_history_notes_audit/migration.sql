-- Immutable status history for enrolments.
CREATE TABLE "enrollment_event" (
    "id" TEXT NOT NULL,
    "enrollmentId" TEXT NOT NULL,
    "fromStatus" "EnrollmentStatus",
    "toStatus" "EnrollmentStatus" NOT NULL,
    "reason" TEXT,
    "actorId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enrollment_event_pkey" PRIMARY KEY ("id")
);

-- Timestamped, attributable admin notes on applications.
CREATE TABLE "enrollment_note" (
    "id" TEXT NOT NULL,
    "enrollmentId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "authorId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enrollment_note_pkey" PRIMARY KEY ("id")
);

-- Append-only admin audit trail.
CREATE TABLE "audit_log" (
    "id" TEXT NOT NULL,
    "actorId" TEXT,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT,
    "metadata" JSONB,
    "ip" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_log_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "certificate" ADD COLUMN "revokedReason" TEXT;
ALTER TABLE "certificate" ADD COLUMN "revokedById" TEXT;

CREATE INDEX "enrollment_event_enrollmentId_createdAt_idx" ON "enrollment_event"("enrollmentId", "createdAt");
CREATE INDEX "enrollment_note_enrollmentId_createdAt_idx" ON "enrollment_note"("enrollmentId", "createdAt");
CREATE INDEX "audit_log_createdAt_idx" ON "audit_log"("createdAt");
CREATE INDEX "audit_log_entityType_entityId_idx" ON "audit_log"("entityType", "entityId");
CREATE INDEX "audit_log_actorId_idx" ON "audit_log"("actorId");

ALTER TABLE "enrollment_event" ADD CONSTRAINT "enrollment_event_enrollmentId_fkey"
  FOREIGN KEY ("enrollmentId") REFERENCES "enrollment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "enrollment_event" ADD CONSTRAINT "enrollment_event_actorId_fkey"
  FOREIGN KEY ("actorId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "enrollment_note" ADD CONSTRAINT "enrollment_note_enrollmentId_fkey"
  FOREIGN KEY ("enrollmentId") REFERENCES "enrollment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "enrollment_note" ADD CONSTRAINT "enrollment_note_authorId_fkey"
  FOREIGN KEY ("authorId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_actorId_fkey"
  FOREIGN KEY ("actorId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "certificate" ADD CONSTRAINT "certificate_revokedById_fkey"
  FOREIGN KEY ("revokedById") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
