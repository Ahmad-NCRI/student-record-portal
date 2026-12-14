/**
 * Handles unknown API routes with a clean 404 response.
 */
function notFoundHandler(req, res) {
  res.status(404).json({
    error: `Route ${req.method} ${req.originalUrl} not found.`,
  });
}

/**
 * Central error middleware that sanitizes database and unexpected errors without leaking stack traces.
 */
function errorHandler(err, req, res, _next) {
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({
      error: "Malformed JSON in request body.",
    });
  }

  const isMongoError =
    err &&
    typeof err.name === "string" &&
    (err.name.startsWith("Mongo") ||
      err.code === "ECONNREFUSED" ||
      err.code === "ETIMEDOUT");

  console.error(`[API Error] ${req.method} ${req.originalUrl}:`, err?.message || err);

  if (isMongoError) {
    return res.status(500).json({
      error:
        "Database is temporarily unreachable. Please verify that the MongoDB cluster (mongos) is running.",
    });
  }

  return res.status(500).json({
    error: "An unexpected internal server error occurred.",
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
