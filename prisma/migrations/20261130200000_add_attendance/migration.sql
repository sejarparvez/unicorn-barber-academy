CREATE TYPE "AttendanceStatus" AS ENUM ('present', 'absent', 'late', 'excused');

CREATE TABLE "batch_session" (
    "id" TEXT NOT NULL,
    "batchId" TEXT NOT NULL,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3),
    "topic" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "batch_session_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "attendance_record" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "enrollmentId" TEXT NOT NULL,
    "status" "AttendanceStatus" NOT NULL DEFAULT 'present',
    "note" TEXT,
    "markedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "attendance_record_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "batch_session_batchId_startsAt_idx" ON "batch_session"("batchId", "startsAt");
CREATE INDEX "attendance_record_sessionId_enrollmentId_idx" ON "attendance_record"("sessionId", "enrollmentId");
CREATE UNIQUE INDEX "attendance_record_sessionId_enrollmentId_key" ON "attendance_record"("sessionId", "enrollmentId");
CREATE INDEX "attendance_record_enrollmentId_idx" ON "attendance_record"("enrollmentId");

ALTER TABLE "batch_session" ADD CONSTRAINT "batch_session_batchId_fkey"
  FOREIGN KEY ("batchId") REFERENCES "batch"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "attendance_record" ADD CONSTRAINT "attendance_record_sessionId_fkey"
  FOREIGN KEY ("sessionId") REFERENCES "batch_session"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "attendance_record" ADD CONSTRAINT "attendance_record_enrollmentId_fkey"
  FOREIGN KEY ("enrollmentId") REFERENCES "enrollment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "attendance_record" ADD CONSTRAINT "attendance_record_markedById_fkey"
  FOREIGN KEY ("markedById") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
