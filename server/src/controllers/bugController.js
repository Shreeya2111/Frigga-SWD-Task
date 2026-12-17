// Express 5 passes errors thrown in async functions to the error handler,
// so no try/catch is needed here.
const { Bug, STATUSES } = require('../models/Bug');
const HttpError = require('../middleware/HttpError');
const { findSimilar } = require('../utils/similarity');

// The only fields a client may set. fixedAt and timestamps are set by the server.
const EDITABLE_FIELDS = [
  'title',
  'description',
  'errorMessage',
  'severity',
  'status',
  'rootCause',
  'fixNote',
  'testNote',
];

// Copy just the editable fields from the request body
function pickFields(body) {
  const data = {};
  for (const field of EDITABLE_FIELDS) {
    if (body[field] !== undefined) data[field] = body[field];
  }
  return data;
}

// Load a bug or answer with 404
async function findBugOr404(id) {
  const bug = await Bug.findById(id);
  if (!bug) throw new HttpError(404, 'Bug not found');
  return bug;
}

// POST /api/bugs
async function createBug(req, res) {
  const data = pickFields(req.body);

  if (data.status !== undefined && data.status !== 'Open') {
    throw new HttpError(400, 'A new bug must start with status Open');
  }

  const bug = await Bug.create(data);
  res.status(201).json(bug);
}

// GET /api/bugs?status=Open&severity=high
async function listBugs(req, res) {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.severity) filter.severity = req.query.severity;

  const bugs = await Bug.find(filter).sort({ createdAt: -1 }); // newest first
  res.json(bugs);
}

// GET /api/bugs/:id
async function getBug(req, res) {
  const bug = await findBugOr404(req.params.id);
  res.json(bug);
}

// GET /api/bugs/:id/similar
async function similarBugs(req, res) {
  const bug = await findBugOr404(req.params.id);
  if (!bug.errorMessage) return res.json([]);

  // Only bugs that already have a solution, not counting this one
  const candidates = await Bug.find({ _id: { $ne: bug._id }, status: { $in: ['Fixed', 'Verified'] } })
    .sort({ createdAt: -1 }) // equal scores then show the newest first
    .select('title errorMessage rootCause fixNote');

  res.json(findSimilar(bug, candidates));
}

// PATCH /api/bugs/:id
async function updateBug(req, res) {
  const data = pickFields(req.body);
  const bug = await findBugOr404(req.params.id);

  // Status may stay the same or move exactly one step forward
  if (data.status !== undefined && data.status !== bug.status) {
    const nextStatus = STATUSES[STATUSES.indexOf(bug.status) + 1];

    if (data.status !== nextStatus) {
      const hint = nextStatus ? `the next status is ${nextStatus}` : 'it is already final';
      throw new HttpError(400, `Cannot change status from ${bug.status} to ${data.status}: ${hint}`);
    }
    if (data.status === 'Fixed') bug.fixedAt = new Date();
  }

  bug.set(data);
  await bug.save(); // runs the schema validation, including the required notes
  res.json(bug);
}

// DELETE /api/bugs/:id
async function deleteBug(req, res) {
  const bug = await findBugOr404(req.params.id);
  await bug.deleteOne();
  res.status(204).end();
}

module.exports = { createBug, listBugs, getBug, similarBugs, updateBug, deleteBug };
