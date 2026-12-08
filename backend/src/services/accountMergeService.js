const { PrismaClient } = require('@prisma/client');
const { findBlockers } = require('./userDeletionService');

const prisma = new PrismaClient();

// Fusion de deux comptes Famille (espace Super Admin). Le compte « principal » est
// conservé avec son email, son mot de passe et ses coordonnées : toutes les
// inscriptions des deux comptes se retrouvent sous cet email. Les membres du compte
// « secondaire » (parents, enfants avec leurs inscriptions, présences, notes…), ses
// paiements, consentements, échéanciers et documents passent dans la famille
// principale. Un enfant (ou parent) présent dans les deux comptes n'est gardé qu'une
// fois, avec toutes ses inscriptions et son historique. L'email absorbé devient
// l'email secondaire de la famille, avec son mot de passe actuel, puis le compte
// secondaire, vidé, est supprimé.

const COUNTED_ENROLLMENT_STATUSES = ['PENDING', 'CONFIRMED'];
const ENROLLMENT_STATUS_RANK = { CONFIRMED: 3, PENDING: 2 };

// Données d'un élève à unicité (élève + clé) : en cas de doublon, la ligne de la fiche
// conservée l'emporte et celle de la fiche absorbée est supprimée.
const STUDENT_UNIQUE_TABLES = [
  { model: 'homeworkCompletion', key: 'homeworkId' },
  { model: 'evaluation', key: 'lessonId' },
  { model: 'coranRepetition', key: 'numeroPage' },
  { model: 'volunteerEventChildRegistration', key: 'eventId' },
];
const STUDENT_PLAIN_TABLES = [
  'liaisonMessage', 'appreciationReguliere', 'noteScolaire', 'bulletinScolaireUpload', 'bulletin',
  'studentHealthForm', 'enrollmentConsent', 'coranSeance', 'coranRevision', 'coranLecture', 'coranBulletinUpload',
];
// Champs de la fiche élève complétés depuis le doublon quand ils sont vides.
const STUDENT_FILL_FIELDS = [
  'photoUrl', 'allergies', 'currentTreatments', 'emergencyContactName', 'emergencyContactPhone',
  'phone', 'email', 'medicalCertUrl', 'schoolGrade',
];

function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

const sameEmail = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();

const normalizeName = (value) => String(value || '')
  .normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

const studentKey = (s) => `${normalizeName(s.firstName)}|${normalizeName(s.lastName)}|${new Date(s.dateOfBirth).toISOString().slice(0, 10)}`;
const parentKey = (p) => `${normalizeName(p.firstName)}|${normalizeName(p.lastName)}`;

async function loadFamilyAccount(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      additionalRoles: { select: { role: true } },
      teacherProfile: { select: { id: true } },
      employeeProfile: { select: { id: true } },
      family: {
        include: {
          parents: { orderBy: { sortOrder: 'asc' } },
          students: { include: { enrollments: { select: { classId: true, schoolYearId: true } } }, orderBy: { createdAt: 'asc' } },
          _count: { select: { payments: true, enrollmentConsents: true, paymentPlans: true, documents: true } },
        },
      },
    },
  });
  if (!user) throw httpError(404, 'Compte introuvable');
  return user;
}

const userRoles = (user) => [user.role, ...user.additionalRoles.map((r) => r.role)];

async function validateMerge({ primaryUserId, secondaryUserId, actorId }) {
  if (!primaryUserId || !secondaryUserId) throw httpError(400, 'Deux comptes sont requis');
  if (primaryUserId === secondaryUserId) throw httpError(400, 'Choisissez deux comptes différents');

  const [primary, secondary] = await Promise.all([loadFamilyAccount(primaryUserId), loadFamilyAccount(secondaryUserId)]);

  if (!userRoles(primary).includes('FAMILLE') || !userRoles(secondary).includes('FAMILLE')) {
    throw httpError(400, 'La fusion ne concerne que des comptes Famille');
  }
  if (!primary.family && !secondary.family) {
    throw httpError(400, 'Aucun des deux comptes n\'a de fiche famille');
  }
  // Le compte secondaire est supprimé à la fin : il ne doit porter que le rôle Famille.
  const otherRoles = userRoles(secondary).filter((r) => r !== 'FAMILLE');
  if (otherRoles.length || secondary.teacherProfile || secondary.employeeProfile) {
    throw httpError(400, `Le compte ${secondary.email} a d'autres rôles que Famille (${otherRoles.join(', ') || 'profil professeur/salarié'}) : il ne peut pas être absorbé`);
  }
  if (secondary.id === actorId) throw httpError(400, 'Vous ne pouvez pas absorber votre propre compte');

  if (primary.family?.emailSecondary && !sameEmail(primary.family.emailSecondary, secondary.email)) {
    throw httpError(409, `La famille principale a déjà un email secondaire (${primary.family.emailSecondary}). Retirez-le de la fiche avant de fusionner.`);
  }

  const blockers = await findBlockers(secondary.id);
  if (blockers.length) {
    throw httpError(409, `Le compte ${secondary.email} est l'auteur de ${blockers.map((b) => `${b.count} ${b.label}`).join(', ')} : fusion impossible`);
  }

  return { primary, secondary };
}

// Ce qui sera fait : famille conservée, famille dont les membres sont déplacés, et
// paires d'enfants/parents présents dans les deux comptes.
function planMerge(primary, secondary) {
  const keepsOwnFamily = Boolean(primary.family);
  const targetFamily = primary.family || secondary.family;
  const sourceFamily = keepsOwnFamily ? secondary.family : null;

  const keptStudents = new Map(targetFamily.students.map((s) => [studentKey(s), s]));
  const duplicateStudents = (sourceFamily?.students || [])
    .filter((s) => keptStudents.has(studentKey(s)))
    .map((s) => ({ kept: keptStudents.get(studentKey(s)), duplicate: s }));

  const keptParents = new Map(targetFamily.parents.map((p) => [parentKey(p), p]));
  const duplicateParents = (sourceFamily?.parents || [])
    .filter((p) => keptParents.has(parentKey(p)))
    .map((p) => ({ kept: keptParents.get(parentKey(p)), duplicate: p }));

  return { keepsOwnFamily, targetFamily, sourceFamily, duplicateStudents, duplicateParents };
}

function describeAccount(user) {
  return {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    familyName: user.family?.familyName || null,
    parents: (user.family?.parents || []).map((p) => `${p.firstName} ${p.lastName}`),
    students: (user.family?.students || []).map((s) => `${s.firstName} ${s.lastName}`),
    enrollments: (user.family?.students || []).reduce((sum, s) => sum + s.enrollments.length, 0),
    payments: user.family?._count.payments || 0,
    documents: user.family?._count.documents || 0,
  };
}

// Aperçu affiché avant confirmation. Une fusion impossible renvoie `refusal` au lieu d'une erreur.
async function getMergePreview(params) {
  let accounts;
  try {
    accounts = await validateMerge(params);
  } catch (error) {
    if (error.status && error.status !== 404) return { canMerge: false, refusal: error.message };
    throw error;
  }
  const { primary, secondary } = accounts;
  const plan = planMerge(primary, secondary);

  const warnings = [];
  if (!secondary.passwordHash) {
    warnings.push(`${secondary.email} n'a pas de mot de passe (connexion Google) : il pourra se connecter avec Google, ou générer un mot de passe depuis la fiche d'inscription.`);
  }
  if (secondary.family?.emailSecondary && !sameEmail(secondary.family.emailSecondary, primary.email)) {
    warnings.push(`L'email secondaire du compte absorbé (${secondary.family.emailSecondary}) ne sera pas conservé.`);
  }
  if (!primary.family) {
    warnings.push(`${primary.email} n'a pas de fiche famille : il reprend celle de l'autre compte (« ${secondary.family.familyName} »).`);
  } else if (secondary.family) {
    warnings.push(`L'adresse et le nom de famille « ${secondary.family.familyName} » ne sont pas repris : la famille garde ceux du compte principal.`);
  }

  // Une inscription du doublon dans la même classe la même année est fusionnée avec celle de l'enfant conservé.
  const mergedEnrollments = plan.duplicateStudents.reduce((sum, { kept, duplicate }) => sum + duplicate.enrollments
    .filter((e) => kept.enrollments.some((k) => k.classId === e.classId && k.schoolYearId === e.schoolYearId)).length, 0);
  const totalEnrollments = describeAccount(primary).enrollments + describeAccount(secondary).enrollments - mergedEnrollments;
  return {
    canMerge: true,
    primary: describeAccount(primary),
    secondary: describeAccount(secondary),
    result: {
      email: primary.email,
      students: plan.targetFamily.students.length + (plan.sourceFamily?.students.length || 0) - plan.duplicateStudents.length,
      enrollments: totalEnrollments,
    },
    duplicateStudents: plan.duplicateStudents.map(({ kept }) => `${kept.firstName} ${kept.lastName}`),
    duplicateParents: plan.duplicateParents.map(({ kept }) => `${kept.firstName} ${kept.lastName}`),
    warnings,
  };
}

async function releaseClassSeat(tx, enrollment) {
  if (!COUNTED_ENROLLMENT_STATUSES.includes(enrollment.status) || enrollment.isWaitlist) return;
  const cls = await tx.class.findUnique({ where: { id: enrollment.classId }, select: { enrolledCount: true, status: true } });
  if (!cls) return;
  await tx.class.update({
    where: { id: enrollment.classId },
    data: {
      enrolledCount: Math.max(0, cls.enrolledCount - 1),
      ...(cls.status === 'FULL' ? { status: 'OPEN' } : {}),
    },
  });
}

const enrollmentRank = (e) => (ENROLLMENT_STATUS_RANK[e.status] || 0) * 2 + (e.isWaitlist ? 0 : 1);

// Un même enfant présent dans les deux comptes : toutes ses données passent sur la
// fiche conservée. Deux inscriptions dans la même classe la même année n'en font qu'une
// (la plus avancée : confirmée > en attente, hors liste d'attente de préférence).
async function mergeDuplicateStudent(tx, kept, duplicate) {
  const keptEnrollments = await tx.enrollment.findMany({ where: { studentId: kept.id } });
  const duplicateEnrollments = await tx.enrollment.findMany({ where: { studentId: duplicate.id } });
  for (const enrollment of duplicateEnrollments) {
    const twin = keptEnrollments.find((e) => e.classId === enrollment.classId && e.schoolYearId === enrollment.schoolYearId);
    if (!twin) {
      await tx.enrollment.update({ where: { id: enrollment.id }, data: { studentId: kept.id } });
    } else if (enrollmentRank(enrollment) > enrollmentRank(twin)) {
      await releaseClassSeat(tx, twin);
      await tx.enrollment.delete({ where: { id: twin.id } });
      await tx.enrollment.update({ where: { id: enrollment.id }, data: { studentId: kept.id } });
    } else {
      await releaseClassSeat(tx, enrollment);
      await tx.enrollment.delete({ where: { id: enrollment.id } });
    }
  }

  for (const { model, key } of STUDENT_UNIQUE_TABLES) {
    const keptRows = await tx[model].findMany({ where: { studentId: kept.id }, select: { [key]: true } });
    const takenKeys = keptRows.map((row) => row[key]).filter((value) => value !== null);
    if (takenKeys.length) await tx[model].deleteMany({ where: { studentId: duplicate.id, [key]: { in: takenKeys } } });
    await tx[model].updateMany({ where: { studentId: duplicate.id }, data: { studentId: kept.id } });
  }
  for (const model of STUDENT_PLAIN_TABLES) {
    await tx[model].updateMany({ where: { studentId: duplicate.id }, data: { studentId: kept.id } });
  }

  const missing = Object.fromEntries(STUDENT_FILL_FIELDS.filter((f) => !kept[f] && duplicate[f]).map((f) => [f, duplicate[f]]));
  if (Object.keys(missing).length) await tx.student.update({ where: { id: kept.id }, data: missing });
  await tx.student.delete({ where: { id: duplicate.id } });
}

async function mergeFamilyAccounts(params) {
  const { primary, secondary } = await validateMerge(params);
  if (!sameEmail(params.confirmEmail, secondary.email)) {
    throw httpError(400, 'L\'email de confirmation ne correspond pas au compte absorbé');
  }

  // Email principal sans fiche famille : il reprend directement celle du compte absorbé.
  const { keepsOwnFamily, targetFamily, sourceFamily, duplicateStudents, duplicateParents } = planMerge(primary, secondary);
  const targetFamilyId = targetFamily.id;
  const duplicateParentIds = new Set(duplicateParents.map(({ duplicate }) => duplicate.id));
  const nextSortOrder = Math.max(0, ...targetFamily.parents.map((p) => p.sortOrder || 0)) + 1;

  await prisma.$transaction(async (tx) => {
    if (!keepsOwnFamily) {
      await tx.family.update({ where: { id: targetFamilyId }, data: { userId: primary.id } });
    }
    if (sourceFamily) {
      const where = { familyId: sourceFamily.id };
      const data = { familyId: targetFamilyId };

      // Parent déjà présent : on complète email/téléphone manquants et on n'en garde qu'un.
      for (const { kept, duplicate } of duplicateParents) {
        const missing = Object.fromEntries(['email', 'phone'].filter((f) => !kept[f] && duplicate[f]).map((f) => [f, duplicate[f]]));
        if (Object.keys(missing).length) await tx.parent.update({ where: { id: kept.id }, data: missing });
        await tx.parent.delete({ where: { id: duplicate.id } });
      }
      // Autres parents ajoutés après ceux de la famille principale.
      const movedParents = sourceFamily.parents.filter((p) => !duplicateParentIds.has(p.id));
      for (const [index, parent] of movedParents.entries()) {
        await tx.parent.update({ where: { id: parent.id }, data: { ...data, sortOrder: nextSortOrder + index } });
      }

      for (const { kept, duplicate } of duplicateStudents) {
        await mergeDuplicateStudent(tx, kept, duplicate);
      }
      await tx.student.updateMany({ where, data });
      await tx.payment.updateMany({ where, data });
      await tx.enrollmentConsent.updateMany({ where, data });
      await tx.paymentPlan.updateMany({ where, data });
      await tx.familyDocument.updateMany({ where, data });
    }

    // Échanges du compte absorbé (messagerie, cahier de liaison) rattachés au compte principal.
    await tx.chatMessage.updateMany({ where: { senderId: secondary.id }, data: { senderId: primary.id } });
    await tx.chatMessage.updateMany({ where: { recipientId: secondary.id }, data: { recipientId: primary.id } });
    await tx.liaisonMessage.updateMany({ where: { senderUserId: secondary.id }, data: { senderUserId: primary.id } });
    const primaryReads = await tx.liaisonMessageRead.findMany({ where: { userId: primary.id }, select: { messageId: true } });
    await tx.liaisonMessageRead.deleteMany({ where: { userId: secondary.id, messageId: { in: primaryReads.map((r) => r.messageId) } } });
    await tx.liaisonMessageRead.updateMany({ where: { userId: secondary.id }, data: { userId: primary.id } });

    // Inscriptions en cours de saisie (brouillons, rattachés à un email) : reprises sous l'email principal.
    await tx.enrollmentDraft.updateMany({ where: { email: { equals: secondary.email, mode: 'insensitive' } }, data: { email: primary.email } });

    // L'email absorbé devient l'email secondaire, avec le mot de passe qu'il avait déjà.
    await tx.family.update({
      where: { id: targetFamilyId },
      data: {
        emailSecondary: secondary.email,
        emailSecondaryPasswordHash: secondary.passwordHash || null,
        ...(!targetFamily.phoneSecondary && sourceFamily?.phonePrimary ? { phoneSecondary: sourceFamily.phonePrimary } : {}),
      },
    });

    // Compte vidé : sa fiche famille (sans membres) part en cascade.
    await tx.user.delete({ where: { id: secondary.id } });
  }, { maxWait: 15000, timeout: 120000 });

  // Pas de table de journal d'activité en base : trace dans les logs serveur.
  console.info('[SUPER_ADMIN] Comptes famille fusionnés', {
    primaryUserId: primary.id,
    primaryEmail: primary.email,
    absorbedUserId: secondary.id,
    absorbedEmail: secondary.email,
    movedStudents: (sourceFamily?.students.length || 0) - duplicateStudents.length,
    mergedDuplicateStudents: duplicateStudents.length,
    mergedDuplicateParents: duplicateParents.length,
    actorId: params.actorId,
    at: new Date().toISOString(),
  });

  return { merged: true, primaryUserId: primary.id, familyId: targetFamilyId };
}

module.exports = { getMergePreview, mergeFamilyAccounts };
