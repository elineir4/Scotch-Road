function manejarErrores(err, _req, res, _next) {
  console.error("[ERROR]", err);
  res.status(err.status || 500).json({
    error: err.publicMessage || "Error interno del servidor",
  });
}

module.exports = manejarErrores;