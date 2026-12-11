-- Barème des notes (sur 10 / sur 20) par pôle, niveau, classe et matière.
-- AlterTable
ALTER TABLE "lessons" ADD COLUMN     "max_grade" INTEGER NOT NULL DEFAULT 10;

-- CreateTable
CREATE TABLE "grading_scale_rules" (
    "id" TEXT NOT NULL,
    "pole_id" TEXT NOT NULL,
    "level_id" TEXT,
    "class_id" TEXT,
    "subject" TEXT,
    "max_grade" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "grading_scale_rules_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "grading_scale_rules_pole_id_idx" ON "grading_scale_rules"("pole_id");

-- AddForeignKey
ALTER TABLE "grading_scale_rules" ADD CONSTRAINT "grading_scale_rules_pole_id_fkey" FOREIGN KEY ("pole_id") REFERENCES "poles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "grading_scale_rules" ADD CONSTRAINT "grading_scale_rules_level_id_fkey" FOREIGN KEY ("level_id") REFERENCES "levels"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "grading_scale_rules" ADD CONSTRAINT "grading_scale_rules_class_id_fkey" FOREIGN KEY ("class_id") REFERENCES "classes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

