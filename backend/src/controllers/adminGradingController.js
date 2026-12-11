const { listRules, createRule, updateRule, deleteRule } = require('../services/gradingScaleService');

function sendError(res, error, context) {
  if (error.statusCode) return res.status(error.statusCode).json({ error: error.message });
  console.error(`Erreur ${context}:`, error);
  return res.status(500).json({ error: 'Erreur serveur' });
}

// GET /api/admin/grading-scales — règles de barème des notes (sur 10 / sur 20)
async function getGradingScales(req, res) {
  try {
    return res.json({ rules: await listRules() });
  } catch (error) {
    return sendError(res, error, 'getGradingScales');
  }
}

// POST /api/admin/grading-scales — body { poleId, levelId?, classId?, subject?, maxGrade }
async function postGradingScale(req, res) {
  try {
    return res.status(201).json({ rule: await createRule(req.body || {}) });
  } catch (error) {
    return sendError(res, error, 'postGradingScale');
  }
}

async function putGradingScale(req, res) {
  try {
    return res.json({ rule: await updateRule(req.params.id, req.body || {}) });
  } catch (error) {
    return sendError(res, error, 'putGradingScale');
  }
}

async function deleteGradingScale(req, res) {
  try {
    await deleteRule(req.params.id);
    return res.json({ success: true });
  } catch (error) {
    return sendError(res, error, 'deleteGradingScale');
  }
}

module.exports = { getGradingScales, postGradingScale, putGradingScale, deleteGradingScale };
