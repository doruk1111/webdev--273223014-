function notFound(req, res) {
  return res.status(404).json({ error: 'Not found' });
}

function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  console.error(err);

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: 'Invalid JSON request body',
    });
  }

  return res.status(500).json({
    error: 'Something went wrong. Please try again.',
  });
}

module.exports = { notFound, errorHandler };
