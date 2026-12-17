// Checks on the incoming request. Field rules live in the Bug model.
const mongoose = require('mongoose');
const HttpError = require('./HttpError');
const { SEVERITIES, STATUSES } = require('../models/Bug');

// The :id in the URL must look like a MongoDB ObjectId
function validateId(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw new HttpError(400, 'Invalid bug id');
  }
  next();
}

// Create and update need a JSON object as the body
function validateBody(req, res, next) {
  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new HttpError(400, 'Request body must be a JSON object');
  }
  next();
}

// The list filters must be known values (this also rejects arrays and objects)
function validateFilters(req, res, next) {
  const { status, severity } = req.query;

  if (status !== undefined && !STATUSES.includes(status)) {
    throw new HttpError(400, `status filter must be one of: ${STATUSES.join(', ')}`);
  }
  if (severity !== undefined && !SEVERITIES.includes(severity)) {
    throw new HttpError(400, `severity filter must be one of: ${SEVERITIES.join(', ')}`);
  }
  next();
}

module.exports = { validateId, validateBody, validateFilters };
