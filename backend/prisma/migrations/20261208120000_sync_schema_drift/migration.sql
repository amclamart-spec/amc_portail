-- Rattrapage d'écarts entre schema.prisma et l'historique des migrations : ces éléments
-- avaient été créés en local sans migration (prisma db push) et manquaient en production
-- (ex. erreur P2021 « volunteer_event_child_registrations does not exist »).
-- Écrite pour être rejouable sur une base qui les possède déjà.

-- Événements bénévoles : affiche et ouverture des inscriptions.
ALTER TABLE "volunteer_events" ADD COLUMN IF NOT EXISTS "poster_url" TEXT;
ALTER TABLE "volunteer_events" ADD COLUMN IF NOT EXISTS "registration_open" BOOLEAN NOT NULL DEFAULT true;

-- Inscriptions des enfants aux événements.
CREATE TABLE IF NOT EXISTS "volunteer_event_child_registrations" (
    "id" TEXT NOT NULL,
    "event_id" TEXT NOT NULL,
    "student_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "volunteer_event_child_registrations_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "volunteer_event_child_registrations_event_id_student_id_key"
    ON "volunteer_event_child_registrations"("event_id", "student_id");

ALTER TABLE "volunteer_event_child_registrations" DROP CONSTRAINT IF EXISTS "volunteer_event_child_registrations_event_id_fkey";
ALTER TABLE "volunteer_event_child_registrations" ADD CONSTRAINT "volunteer_event_child_registrations_event_id_fkey"
    FOREIGN KEY ("event_id") REFERENCES "volunteer_events"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "volunteer_event_child_registrations" DROP CONSTRAINT IF EXISTS "volunteer_event_child_registrations_student_id_fkey";
ALTER TABLE "volunteer_event_child_registrations" ADD CONSTRAINT "volunteer_event_child_registrations_student_id_fkey"
    FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Suivi Coran : la suppression d'une sourate vide la référence (SET NULL) au lieu d'être bloquée.
ALTER TABLE "coran_revisions" DROP CONSTRAINT IF EXISTS "coran_revisions_sourate_id_fkey";
ALTER TABLE "coran_revisions" ADD CONSTRAINT "coran_revisions_sourate_id_fkey"
    FOREIGN KEY ("sourate_id") REFERENCES "sourates_coran"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "coran_lectures" DROP CONSTRAINT IF EXISTS "coran_lectures_sourate_id_fkey";
ALTER TABLE "coran_lectures" ADD CONSTRAINT "coran_lectures_sourate_id_fkey"
    FOREIGN KEY ("sourate_id") REFERENCES "sourates_coran"("id") ON DELETE SET NULL ON UPDATE CASCADE;
