const fs = require('fs');
const path = require('path');
const { PrismaClient } = require('@prisma/client');
const { randomUUID } = require('crypto');
const { parseBase64DataUri } = require('../utils/fileUtils');
const { resolveUploadedFile, sniffMimeType } = require('../utils/fileDownload');
const { hasHomeworkAttachment } = require('./homeworkService');
const { getMaxGradeByClassIds } = require('./gradingScaleService');

const prisma = new PrismaClient();
const MAX_JUSTIFICATION_DOCUMENTS = 5;
const MAX_JUSTIFICATION_DOCUMENT_BYTES = 10 * 1024 * 1024;
// Le suivi pédagogique (absences, notes, devoirs) ne doit être visible en espace
// famille que pour les inscriptions confirmées administrativement — une inscription
// PENDING n'est pas encore validée et ne doit rien afficher côté famille.
const FAMILY_VISIBLE_ENROLLMENT_STATUSES = ['CONFIRMED'];

function formatClassLabel(cls) {
  if (!cls) return null;
  const poleName = cls.level?.pole?.name;
  const levelName = cls.level?.name;
  return [poleName, levelName].filter(Boolean).join(' - ');
}

async function fetchFamilyStudents({ familyUserId }) {
  const family = await prisma.family.findUnique({ where: { userId: familyUserId } });
  if (!family) throw new Error('Famille introuvable');

  const students = await prisma.student.findMany({
    where: { familyId: family.id },
    include: {
      enrollments: {
        where: { status: { in: FAMILY_VISIBLE_ENROLLMENT_STATUSES } },
        include: {
          class: {
            include: {
              level: { include: { pole: true } },
              schoolYear: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      },
    },
    orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
  });

  // Filtrer pour garder seulement les élèves qui ont au moins une inscription active
  const studentsWithVisibleEnrollments = students.filter(
    (student) => student.enrollments.length > 0
  );

  return studentsWithVisibleEnrollments.map((student) => ({
    id: student.id,
    firstName: student.firstName,
    lastName: student.lastName,
    fullName: `${student.firstName} ${student.lastName}`,
    enrollments: student.enrollments.map((enrollment) => ({
      id: enrollment.id,
      status: enrollment.status,
      classId: enrollment.classId,
      classLabel: formatClassLabel(enrollment.class),
      poleName: enrollment.class?.level?.pole?.name || null,
      period: enrollment.class?.level?.pole?.period || null,
      schoolYear: enrollment.schoolYear ? {
        id: enrollment.schoolYear.id,
        label: enrollment.schoolYear.label,
      } : null,
    })),
  }));
}

async function fetchStudentAbsences({ familyUserId, studentId }) {
  const student = await prisma.student.findFirst({
    where: {
      id: studentId,
      family: { userId: familyUserId },
    },
    include: {
      enrollments: {
        where: { status: { in: FAMILY_VISIBLE_ENROLLMENT_STATUSES } },
      },
    },
  });
  if (!student) throw new Error('Élève introuvable pour cette famille');

  const classIds = student.enrollments.map((enrollment) => enrollment.classId);
  if (classIds.length === 0) return [];

  const absences = await prisma.evaluation.findMany({
    where: {
      studentId,
      status: { in: ['missing', 'late'] },
      lesson: {
        classId: { in: classIds },
      },
    },
    include: {
      lesson: {
        include: {
          class: {
            include: {
              level: { include: { pole: true } },
            },
          },
        },
      },
      justificationDocuments: { orderBy: { createdAt: 'asc' } },
    },
    orderBy: [{ lesson: { date: 'desc' } }],
  });

  const ids = absences.map((e) => e.id);
  let rawFieldsMap = {};
  if (ids.length > 0) {
    const placeholders = ids.map((_, i) => `$${i + 1}`).join(', ');
    const rawRows = await prisma.$queryRawUnsafe(
      `SELECT id, family_justification as "familyJustification", justification_status as "justificationStatus", absence_reason as "absenceReason", rejection_comment as "rejectionComment" FROM evaluations WHERE id IN (${placeholders})`,
      ...ids,
    );
    rawFieldsMap = Object.fromEntries(rawRows.map((r) => [r.id, r]));
  }

  return absences.map((evaluation) => ({
    id: evaluation.id,
    grade: evaluation.grade,
    appreciation: evaluation.appreciation,
    justification: evaluation.justification,
    familyJustification: rawFieldsMap[evaluation.id]?.familyJustification || null,
    justificationStatus: rawFieldsMap[evaluation.id]?.justificationStatus || 'NONE',
    absenceReason: rawFieldsMap[evaluation.id]?.absenceReason || null,
    // Commentaire du responsable des absences, montré uniquement tant que le justificatif est refusé.
    rejectionComment: rawFieldsMap[evaluation.id]?.justificationStatus === 'REJECTED'
      ? (rawFieldsMap[evaluation.id]?.rejectionComment || null)
      : null,
    justificationDocuments: (evaluation.justificationDocuments || []).map((doc) => ({
      id: doc.id,
      fileName: doc.fileName,
      fileUrl: doc.fileUrl,
    })),
    date: evaluation.lesson?.date || null,
    lessonTitle: evaluation.lesson?.title || null,
    classLabel: formatClassLabel(evaluation.lesson?.class),
    poleName: evaluation.lesson?.class?.level?.pole?.name || null,
    status: evaluation.status,
  }));
}

const ABSENCE_REASONS = ['MALADE', 'VOYAGE', 'AUTRE'];
// Pôle où un document est exigé pour les motifs Malade/Voyage, avec justification
// automatique dès qu'un document est fourni.
const AUTO_VALIDATE_POLE = 'coran';
const AUTO_VALIDATE_REASONS = ['MALADE', 'VOYAGE'];
// Même correspondance que côté professeur (SuiviPedagogique.jsx, DAY_MAP) pour
// vérifier qu'une déclaration anticipée tombe bien sur le jour de cours de la classe.
const DAY_OF_WEEK_INDEX = { DIMANCHE: 0, LUNDI: 1, MARDI: 2, MERCREDI: 3, JEUDI: 4, VENDREDI: 5, SAMEDI: 6 };

// Déclaration d'absence future par la famille (avant que le cours n'ait eu lieu) :
// crée (ou réutilise) la leçon du jour visé puis l'Evaluation correspondante en
// statut 'missing' + justification déjà renseignée en attente de validation —
// elle apparaît alors immédiatement dans la feuille d'appel du professeur/
// responsable de pôle pour cette date, exactement comme une absence a posteriori.
// Justificatif d'absence stocké en base (AbsenceJustificationDocumentFile) et non dans
// uploads/, perdu à chaque redémarrage en production. fileUrl pointe vers la route
// authentifiée de téléchargement (/absence-documents/:id).
// Décode et contrôle tous les documents AVANT toute écriture : un fichier illisible
// ou trop lourd ne doit pas laisser une absence justifiée sans son document.
function prepareJustificationDocuments(documents) {
  const list = Array.isArray(documents) ? documents.filter((doc) => doc && doc.base64) : [];
  return list.map((doc) => {
    let parsed;
    try {
      parsed = parseBase64DataUri(doc.base64);
    } catch (error) {
      const err = new Error(`Document « ${doc.fileName || 'sans nom'} » illisible`);
      err.statusCode = 400;
      throw err;
    }
    if (parsed.buffer.length === 0) {
      const err = new Error(`Document « ${doc.fileName || 'sans nom'} » vide`);
      err.statusCode = 400;
      throw err;
    }
    if (parsed.buffer.length > MAX_JUSTIFICATION_DOCUMENT_BYTES) {
      const err = new Error(`Document « ${doc.fileName || 'sans nom'} » trop volumineux (10 Mo maximum)`);
      err.statusCode = 400;
      throw err;
    }
    // Type absent ou générique (fichier choisi depuis un téléphone) : déduit du nom,
    // sinon du contenu ; l'extension manquante est ajoutée pour que le fichier s'ouvre.
    const browserMime = parsed.mime !== 'application/octet-stream' ? parsed.mime : sniffMimeType(parsed.buffer);
    const { fileName, mimeType } = resolveUploadedFile(doc.fileName || 'justificatif', browserMime);
    const knownMime = browserMime || mimeType;
    return { fileName, mimeType: knownMime, buffer: parsed.buffer };
  });
}

async function storeJustificationDocument(db, evaluationId, doc) {
  const id = randomUUID();
  await db.absenceJustificationDocument.create({
    data: {
      id,
      evaluationId,
      fileUrl: `/absence-documents/${id}`,
      fileName: doc.fileName,
      file: { create: { mimeType: doc.mimeType, size: doc.buffer.length, data: doc.buffer } },
    },
  });
}

async function declareAbsence({ familyUserId, studentId, classId, date, reason, comment, documents }) {
  if (!classId) {
    const err = new Error('classId est requis');
    err.statusCode = 400;
    throw err;
  }
  if (!comment || !comment.trim()) {
    const err = new Error('Le commentaire est requis');
    err.statusCode = 400;
    throw err;
  }
  if (!ABSENCE_REASONS.includes(reason)) {
    const err = new Error('Le motif d\'absence est requis (Malade, Voyage ou Autre)');
    err.statusCode = 400;
    throw err;
  }

  const student = await prisma.student.findFirst({
    where: { id: studentId, family: { userId: familyUserId } },
    include: {
      enrollments: {
        where: { status: { in: FAMILY_VISIBLE_ENROLLMENT_STATUSES }, classId },
        include: { class: { include: { level: { include: { pole: true } } } } },
      },
    },
  });
  if (!student) {
    const err = new Error('Élève introuvable pour cette famille');
    err.statusCode = 404;
    throw err;
  }
  const enrollment = student.enrollments[0];
  if (!enrollment) {
    const err = new Error('Cet élève n\'est pas inscrit à ce cours');
    err.statusCode = 403;
    throw err;
  }

  const targetDate = new Date(date);
  targetDate.setHours(0, 0, 0, 0);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (Number.isNaN(targetDate.getTime()) || targetDate < today) {
    const err = new Error('La date doit être aujourd\'hui ou dans le futur');
    err.statusCode = 400;
    throw err;
  }

  const expectedDay = DAY_OF_WEEK_INDEX[enrollment.class?.dayOfWeek];
  if (expectedDay !== undefined && targetDate.getDay() !== expectedDay) {
    const dayLabel = enrollment.class.dayOfWeek.charAt(0) + enrollment.class.dayOfWeek.slice(1).toLowerCase();
    const err = new Error(`Ce cours a lieu le ${dayLabel} — veuillez choisir une date correspondante`);
    err.statusCode = 400;
    throw err;
  }

  const newDocuments = prepareJustificationDocuments(documents);

  const nextDate = new Date(targetDate);
  nextDate.setDate(nextDate.getDate() + 1);

  let lesson = await prisma.lesson.findFirst({
    where: { classId, date: { gte: targetDate, lt: nextDate } },
  });
  if (!lesson) {
    lesson = await prisma.lesson.create({
      data: {
        classId,
        title: `Absence déclarée (${targetDate.toLocaleDateString('fr-FR')})`,
        description: 'Séance créée automatiquement suite à une déclaration d\'absence anticipée par la famille',
        date: targetDate,
      },
    });
  }

  const existingEvaluation = await prisma.evaluation.findUnique({
    where: { studentId_lessonId: { studentId, lessonId: lesson.id } },
    include: { justificationDocuments: true },
  });
  const existingDocCount = existingEvaluation?.justificationDocuments.length || 0;
  if (existingDocCount + newDocuments.length > MAX_JUSTIFICATION_DOCUMENTS) {
    const err = new Error(`Vous ne pouvez pas joindre plus de ${MAX_JUSTIFICATION_DOCUMENTS} documents`);
    err.statusCode = 400;
    throw err;
  }

  // Même règle que pour la justification a posteriori : pôle Coran + motif
  // Malade/Voyage → document obligatoire ; motif Autre → document facultatif.
  const poleName = (enrollment.class?.level?.pole?.name || '').trim().toLowerCase();
  if (poleName === AUTO_VALIDATE_POLE && AUTO_VALIDATE_REASONS.includes(reason) && existingDocCount + newDocuments.length === 0) {
    const err = new Error('Un document justificatif est requis pour ce motif d\'absence');
    err.statusCode = 400;
    throw err;
  }

  const evaluation = await prisma.evaluation.upsert({
    where: { studentId_lessonId: { studentId, lessonId: lesson.id } },
    create: {
      studentId,
      lessonId: lesson.id,
      grade: 0,
      appreciation: '',
      submitted: false,
      status: 'missing',
      familyJustification: comment.trim(),
      justificationStatus: 'PENDING',
      absenceReason: reason,
      declaredInAdvance: true,
    },
    update: {
      status: 'missing',
      familyJustification: comment.trim(),
      justificationStatus: 'PENDING',
      absenceReason: reason,
      declaredInAdvance: true,
    },
  });

  for (const doc of newDocuments) {
    await storeJustificationDocument(prisma, evaluation.id, doc);
  }

  return { evaluationId: evaluation.id };
}

async function submitFamilyJustification({ familyUserId, evaluationId, comment, documents, reason }) {
  if (!comment || !comment.trim()) {
    const err = new Error('Le commentaire est requis');
    err.statusCode = 400;
    throw err;
  }
  if (!ABSENCE_REASONS.includes(reason)) {
    const err = new Error('Le motif d\'absence est requis (Malade, Voyage ou Autre)');
    err.statusCode = 400;
    throw err;
  }

  // Verify the evaluation belongs to a student of this family
  const evaluation = await prisma.evaluation.findUnique({
    where: { id: evaluationId },
    include: {
      student: { include: { family: true } },
      justificationDocuments: true,
      lesson: { include: { class: { include: { level: { include: { pole: true } } } } } },
    },
  });
  if (!evaluation || evaluation.student?.family?.userId !== familyUserId) {
    const err = new Error('Absence introuvable');
    err.statusCode = 404;
    throw err;
  }
  if (evaluation.status !== 'missing' && evaluation.status !== 'late') {
    const err = new Error('Ce relevé n\'est pas une absence');
    err.statusCode = 400;
    throw err;
  }

  const newDocuments = prepareJustificationDocuments(documents);
  if (evaluation.justificationDocuments.length + newDocuments.length > MAX_JUSTIFICATION_DOCUMENTS) {
    const err = new Error(`Vous ne pouvez pas joindre plus de ${MAX_JUSTIFICATION_DOCUMENTS} documents`);
    err.statusCode = 400;
    throw err;
  }

  const poleName = (evaluation.lesson?.class?.level?.pole?.name || '').trim().toLowerCase();
  const totalDocuments = evaluation.justificationDocuments.length + newDocuments.length;
  const requiresDocument = poleName === AUTO_VALIDATE_POLE && AUTO_VALIDATE_REASONS.includes(reason);

  if (requiresDocument && totalDocuments === 0) {
    const err = new Error('Un document justificatif est requis pour ce motif d\'absence');
    err.statusCode = 400;
    throw err;
  }

  // Coran + Malade/Voyage + document fourni → justification automatique, sauf si le
  // responsable des absences a déjà refusé ce justificatif : le nouveau justificatif
  // lui revient alors pour décision (une validation automatique contournerait le refus).
  // Tous les autres cas restent en attente de validation par le responsable de pôle / l'administration.
  const previouslyRejected = evaluation.justificationStatus === 'REJECTED';
  const justificationStatus = requiresDocument && totalDocuments > 0 && !previouslyRejected ? 'VALIDATED' : 'PENDING';

  // Statut et documents ensemble : sans document enregistré, l'absence ne passe pas justifiée.
  await prisma.$transaction(async (tx) => {
    await tx.$queryRawUnsafe(
      `UPDATE evaluations SET family_justification = $1, justification_status = $2, absence_reason = $3 WHERE id = $4`,
      comment.trim(),
      justificationStatus,
      reason,
      evaluationId,
    );
    for (const doc of newDocuments) {
      await storeJustificationDocument(tx, evaluationId, doc);
    }
  }, { timeout: 60000 });

  return { justificationStatus };
}

async function deleteJustificationDocument({ familyUserId, evaluationId, documentId }) {
  const evaluation = await prisma.evaluation.findUnique({
    where: { id: evaluationId },
    include: { student: { include: { family: true } } },
  });
  if (!evaluation || evaluation.student?.family?.userId !== familyUserId) {
    const err = new Error('Absence introuvable');
    err.statusCode = 404;
    throw err;
  }

  const document = await prisma.absenceJustificationDocument.findUnique({ where: { id: documentId } });
  if (!document || document.evaluationId !== evaluationId) {
    const err = new Error('Document introuvable');
    err.statusCode = 404;
    throw err;
  }

  await prisma.absenceJustificationDocument.delete({ where: { id: documentId } });

  // Anciens justificatifs écrits dans uploads/ (les nouveaux sont stockés en base et
  // supprimés en cascade avec le document).
  if (document.fileUrl.startsWith('/uploads/')) {
    const filePath = path.resolve(__dirname, '../../', document.fileUrl.replace(/^\//, ''));
    if (fs.existsSync(filePath)) {
      try { fs.unlinkSync(filePath); } catch { /* best-effort */ }
    }
  }

  return { success: true };
}

async function fetchStudentHomework({ familyUserId, studentId }) {
  const student = await prisma.student.findFirst({
    where: {
      id: studentId,
      family: { userId: familyUserId },
    },
    include: {
      enrollments: {
        where: { status: { in: FAMILY_VISIBLE_ENROLLMENT_STATUSES } },
      },
    },
  });
  if (!student) throw new Error('Élève introuvable pour cette famille');

  const classIds = student.enrollments.map((enrollment) => enrollment.classId);
  if (classIds.length === 0) return [];

  const homeworks = await prisma.homeworkMessage.findMany({
    where: { classId: { in: classIds } },
    // Sans attachmentData : le fichier n'est chargé que par la route de téléchargement.
    select: {
      id: true,
      date: true,
      body: true,
      attachmentUrl: true,
      attachmentFilename: true,
      attachmentMimeType: true,
      class: {
        include: {
          level: { include: { pole: true } },
        },
      },
      completions: {
        where: { studentId },
      },
    },
    orderBy: { date: 'desc' },
  });

  return homeworks.map((homework) => ({
    id: homework.id,
    date: homework.date,
    body: homework.body,
    hasAttachment: hasHomeworkAttachment(homework),
    attachmentFilename: homework.attachmentFilename,
    classLabel: formatClassLabel(homework.class),
    poleName: homework.class?.level?.pole?.name || null,
    done: homework.completions.length > 0,
    completedAt: homework.completions[0]?.completedAt || null,
  }));
}

async function setHomeworkCompletion({ familyUserId, studentId, homeworkId, done }) {
  const student = await prisma.student.findFirst({
    where: {
      id: studentId,
      family: { userId: familyUserId },
    },
    include: {
      enrollments: {
        where: { status: { in: FAMILY_VISIBLE_ENROLLMENT_STATUSES } },
      },
    },
  });
  if (!student) throw new Error('Élève introuvable pour cette famille');

  const classIds = student.enrollments.map((enrollment) => enrollment.classId);
  const homework = await prisma.homeworkMessage.findUnique({ where: { id: homeworkId }, select: { classId: true } });
  if (!homework || !classIds.includes(homework.classId)) {
    const err = new Error('Devoir introuvable');
    err.statusCode = 404;
    throw err;
  }

  if (done) {
    await prisma.homeworkCompletion.upsert({
      where: { homeworkId_studentId: { homeworkId, studentId } },
      create: { homeworkId, studentId },
      update: {},
    });
  } else {
    await prisma.homeworkCompletion.deleteMany({ where: { homeworkId, studentId } });
  }

  return { done };
}

async function fetchStudentNotes({ familyUserId, studentId }) {
  const student = await prisma.student.findFirst({
    where: {
      id: studentId,
      family: { userId: familyUserId },
    },
    include: {
      enrollments: {
        where: { status: { in: FAMILY_VISIBLE_ENROLLMENT_STATUSES } },
      },
    },
  });
  if (!student) throw new Error('Élève introuvable pour cette famille');

  const classIds = student.enrollments.map((enrollment) => enrollment.classId);
  if (classIds.length === 0) return [];

  // `grade` n'est jamais null (colonne Float non-nullable, défaut 0) : un ancien filtre
  // sur `grade !== null` ne pouvait donc rien exclure. Le seul signal fiable qu'une
  // évaluation est une vraie note saisie par le professeur (et pas une simple ligne
  // créée par la prise de présence, ex. leçon "Absences <date>") est `submitted: true`.
  const evaluations = await prisma.evaluation.findMany({
    where: {
      studentId,
      submitted: true,
      NOT: {
        status: { in: ['missing', 'late'] },
      },
      lesson: {
        classId: { in: classIds },
      },
    },
    include: {
      lesson: {
        include: {
          class: {
            include: {
              level: { include: { pole: true } },
            },
          },
        },
      },
    },
    orderBy: [{ lesson: { date: 'desc' } }],
  });

  const classMaxGrades = await getMaxGradeByClassIds(evaluations.map((evaluation) => evaluation.lesson?.classId));

  return evaluations.map((evaluation) => ({
    id: evaluation.id,
    // Note stockée sur 10 ; maxGrade = barème de l'évaluation (10 ou 20) pour
    // l'affichage, classMaxGrade = barème de la classe pour les moyennes.
    grade: evaluation.grade,
    maxGrade: evaluation.lesson?.maxGrade || 10,
    classMaxGrade: classMaxGrades.get(evaluation.lesson?.classId) || 10,
    appreciation: evaluation.appreciation,
    status: evaluation.status,
    date: evaluation.lesson?.date || null,
    lessonTitle: (evaluation.lesson?.title || '').replace(/^(TRIMESTRE_\d|SEMESTRE_\d|ANNUEL) - /, '') || null,
    classLabel: formatClassLabel(evaluation.lesson?.class),
  }));
}

module.exports = {
  fetchFamilyStudents,
  fetchStudentAbsences,
  fetchStudentHomework,
  fetchStudentNotes,
  declareAbsence,
  submitFamilyJustification,
  deleteJustificationDocument,
  setHomeworkCompletion,
};
