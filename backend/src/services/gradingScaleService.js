const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// Barèmes proposés à l'administration. Les notes restent stockées sur 10
// (Evaluation.grade) : le barème ne sert qu'à la saisie et à l'affichage.
const ALLOWED_MAX_GRADES = [10, 20];
const DEFAULT_MAX_GRADE = 10;
const STORAGE_MAX_GRADE = 10;

function httpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function normalizeSubject(subject) {
  return String(subject || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim()
    .toLowerCase();
}

// Pôle effectif d'une classe : Class.poleId n'est pas toujours renseigné.
function classPoleId(classRecord) {
  return classRecord.poleId || classRecord.level?.poleId || null;
}

function ruleAppliesToClass(rule, classRecord) {
  if (rule.poleId !== classPoleId(classRecord)) return false;
  if (rule.levelId && rule.levelId !== classRecord.levelId) return false;
  if (rule.classId && rule.classId !== classRecord.id) return false;
  return true;
}

// Précision d'une règle : classe > niveau > pôle, puis matière > sans matière.
function ruleSpecificity(rule) {
  const scope = rule.classId ? 3 : rule.levelId ? 2 : 1;
  return scope * 2 + (rule.subject ? 1 : 0);
}

// Barème applicable à une classe (et à une matière si précisée) parmi `rules`.
function resolveMaxGrade(rules, classRecord, subject) {
  const wanted = normalizeSubject(subject);
  const candidates = rules
    .filter((rule) => ruleAppliesToClass(rule, classRecord))
    .filter((rule) => !rule.subject || (wanted && normalizeSubject(rule.subject) === wanted))
    .sort((a, b) => ruleSpecificity(b) - ruleSpecificity(a) || new Date(b.updatedAt) - new Date(a.updatedAt));
  return candidates[0]?.maxGrade || DEFAULT_MAX_GRADE;
}

async function loadClassForGrading(classId) {
  const classRecord = await prisma.class.findUnique({
    where: { id: classId },
    select: { id: true, poleId: true, levelId: true, level: { select: { poleId: true } } },
  });
  if (!classRecord) throw httpError(404, 'Classe introuvable');
  return classRecord;
}

async function loadPoleRules(poleId) {
  if (!poleId) return [];
  return prisma.gradingScaleRule.findMany({ where: { poleId } });
}

// Paramétrage des notes d'une classe pour l'espace professeur : barème par défaut
// et matières définies par l'administration (chacune avec son barème).
async function getClassGradingConfig(classId) {
  const classRecord = await loadClassForGrading(classId);
  const rules = await loadPoleRules(classPoleId(classRecord));
  const subjects = new Map();
  rules
    .filter((rule) => rule.subject && ruleAppliesToClass(rule, classRecord))
    .forEach((rule) => {
      const key = normalizeSubject(rule.subject);
      if (!subjects.has(key)) subjects.set(key, rule.subject.trim());
    });
  return {
    maxGrade: resolveMaxGrade(rules, classRecord, null),
    subjects: [...subjects.values()]
      .sort((a, b) => a.localeCompare(b, 'fr'))
      .map((subject) => ({ subject, maxGrade: resolveMaxGrade(rules, classRecord, subject) })),
  };
}

async function getMaxGradeForClass(classId, subject) {
  const classRecord = await loadClassForGrading(classId);
  const rules = await loadPoleRules(classPoleId(classRecord));
  return resolveMaxGrade(rules, classRecord, subject);
}

// Barème par défaut de plusieurs classes à la fois (affichage des moyennes).
async function getMaxGradeByClassIds(classIds) {
  const ids = [...new Set(classIds.filter(Boolean))];
  if (ids.length === 0) return new Map();
  const classes = await prisma.class.findMany({
    where: { id: { in: ids } },
    select: { id: true, poleId: true, levelId: true, level: { select: { poleId: true } } },
  });
  const poleIds = [...new Set(classes.map(classPoleId).filter(Boolean))];
  const rules = poleIds.length ? await prisma.gradingScaleRule.findMany({ where: { poleId: { in: poleIds } } }) : [];
  return new Map(classes.map((cls) => [cls.id, resolveMaxGrade(rules, cls, null)]));
}

// Conversions entre la note stockée (sur 10) et le barème affiché.
function toStoredGrade(grade, maxGrade) {
  return (Number(grade) * STORAGE_MAX_GRADE) / maxGrade;
}

function fromStoredGrade(storedGrade, maxGrade) {
  if (storedGrade == null) return null;
  return Math.round(((Number(storedGrade) * maxGrade) / STORAGE_MAX_GRADE) * 100) / 100;
}

/* ─── Administration ─────────────────────────────────────────────────────── */

const RULE_INCLUDE = {
  pole: { select: { id: true, name: true } },
  level: { select: { id: true, name: true } },
  class: {
    select: {
      id: true,
      dayOfWeek: true,
      startTime: true,
      endTime: true,
      schoolYear: { select: { label: true } },
      level: { select: { name: true } },
    },
  },
};

async function listRules() {
  return prisma.gradingScaleRule.findMany({
    include: RULE_INCLUDE,
    orderBy: [{ pole: { sortOrder: 'asc' } }, { createdAt: 'asc' }],
  });
}

// Contrôle et complète une règle saisie : le niveau d'une classe est déduit de la
// classe, et niveau/classe doivent appartenir au pôle choisi.
async function validateRuleInput({ poleId, levelId, classId, subject, maxGrade }) {
  const max = Number(maxGrade);
  if (!ALLOWED_MAX_GRADES.includes(max)) throw httpError(400, 'Le barème doit être sur 10 ou sur 20');
  if (!poleId) throw httpError(400, 'Le pôle est requis');
  const pole = await prisma.pole.findUnique({ where: { id: poleId }, select: { id: true } });
  if (!pole) throw httpError(400, 'Pôle introuvable');

  let effectiveLevelId = levelId || null;
  if (classId) {
    const cls = await prisma.class.findUnique({
      where: { id: classId },
      select: { id: true, poleId: true, levelId: true, level: { select: { poleId: true } } },
    });
    if (!cls) throw httpError(400, 'Classe introuvable');
    if (classPoleId(cls) !== poleId) throw httpError(400, 'Cette classe n\'appartient pas au pôle choisi');
    if (effectiveLevelId && effectiveLevelId !== cls.levelId) throw httpError(400, 'Cette classe n\'appartient pas au niveau choisi');
    effectiveLevelId = cls.levelId;
  }
  if (effectiveLevelId) {
    const level = await prisma.level.findUnique({ where: { id: effectiveLevelId }, select: { poleId: true } });
    if (!level || level.poleId !== poleId) throw httpError(400, 'Ce niveau n\'appartient pas au pôle choisi');
  }

  const cleanSubject = String(subject || '').trim().slice(0, 80) || null;
  return { poleId, levelId: effectiveLevelId, classId: classId || null, subject: cleanSubject, maxGrade: max };
}

async function ensureNoDuplicate(data, excludeId) {
  const sameScope = await prisma.gradingScaleRule.findMany({
    where: { poleId: data.poleId, levelId: data.levelId, classId: data.classId, ...(excludeId ? { id: { not: excludeId } } : {}) },
  });
  if (sameScope.some((rule) => normalizeSubject(rule.subject) === normalizeSubject(data.subject))) {
    throw httpError(409, 'Une règle existe déjà pour ce périmètre : modifiez-la plutôt que d\'en créer une seconde');
  }
}

async function createRule(input) {
  const data = await validateRuleInput(input);
  await ensureNoDuplicate(data);
  return prisma.gradingScaleRule.create({ data, include: RULE_INCLUDE });
}

async function updateRule(id, input) {
  const existing = await prisma.gradingScaleRule.findUnique({ where: { id } });
  if (!existing) throw httpError(404, 'Règle introuvable');
  const data = await validateRuleInput(input);
  await ensureNoDuplicate(data, id);
  return prisma.gradingScaleRule.update({ where: { id }, data, include: RULE_INCLUDE });
}

async function deleteRule(id) {
  const existing = await prisma.gradingScaleRule.findUnique({ where: { id } });
  if (!existing) throw httpError(404, 'Règle introuvable');
  await prisma.gradingScaleRule.delete({ where: { id } });
}

module.exports = {
  ALLOWED_MAX_GRADES,
  DEFAULT_MAX_GRADE,
  getClassGradingConfig,
  getMaxGradeForClass,
  getMaxGradeByClassIds,
  toStoredGrade,
  fromStoredGrade,
  listRules,
  createRule,
  updateRule,
  deleteRule,
};
