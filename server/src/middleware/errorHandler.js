// One place that turns errors into JSON responses: { error, details? }

// Used when no route matched
function notFound(req, res) {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
}

// Express knows this is an error handler because it takes four arguments
function errorHandler(err, req, res, next) {
  // Schema validation failed: list the problem for each field
  if (err.name === 'ValidationError') {
    const details = {};
    for (const [field, fieldError] of Object.entries(err.errors)) {
      details[field] = fieldError.message;
    }
    return res.status(400).json({ error: 'Validation failed', details });
  }

  // A value could not be converted to the schema type
  if (err.name === 'CastError') {
    return res.status(400).json({ error: `Invalid value for ${err.path}` });
  }

  // Someone else saved the same bug in between
  if (err.name === 'VersionError') {
    return res.status(409).json({ error: 'The bug was changed by someone else. Reload and try again.' });
  }

  // Our own HttpError, or a client error from Express (such as malformed JSON)
  if (err.status >= 400 && err.status < 500) {
    return res.status(err.status).json({ error: err.message });
  }

  // Anything else: log it, but do not leak details to the client
  console.error(err);
  res.status(500).json({ error: 'Something went wrong' });
}

module.exports = { notFound, errorHandler };
