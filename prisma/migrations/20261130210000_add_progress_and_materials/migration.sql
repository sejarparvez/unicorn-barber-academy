CREATE TYPE "ProgressStatus" AS ENUM ('not_started', 'in_progress', 'completed');
CREATE TYPE "MaterialType" AS ENUM ('link', 'pdf', 'video', 'other');

CREATE TABLE "module_progress" (
    "id" TEXT NOT NULL,
    "enrollmentId" TEXT NOT NULL,
    "moduleId" TEXT NOT NULL,
    "status" "ProgressStatus" NOT NULL DEFAULT 'not_started',
    "score" INTEGER,
    "completedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "module_progress_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "course_material" (
    "id" TEXT NOT NULL,
    "programId" TEXT NOT NULL,
    "moduleId" TEXT,
    "title" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "type" "MaterialType" NOT NULL DEFAULT 'link',
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "course_material_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "module_progress_enrollmentId_moduleId_key" ON "module_progress"("enrollmentId", "moduleId");
CREATE INDEX "module_progress_enrollmentId_idx" ON "module_progress"("enrollmentId");
CREATE INDEX "course_material_programId_idx" ON "course_material"("programId");

ALTER TABLE "module_progress" ADD CONSTRAINT "module_progress_enrollmentId_fkey"
  FOREIGN KEY ("enrollmentId") REFERENCES "enrollment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "module_progress" ADD CONSTRAINT "module_progress_moduleId_fkey"
  FOREIGN KEY ("moduleId") REFERENCES "program_module"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "course_material" ADD CONSTRAINT "course_material_programId_fkey"
  FOREIGN KEY ("programId") REFERENCES "program"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "course_material" ADD CONSTRAINT "course_material_moduleId_fkey"
  FOREIGN KEY ("moduleId") REFERENCES "program_module"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "course_material" ADD CONSTRAINT "course_material_createdById_fkey"
  FOREIGN KEY ("createdById") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
