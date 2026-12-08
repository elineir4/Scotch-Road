const db = require("../db");

function listar({ q, categoria, coleccion, novedad, orden, limite } = {}) {
  const where = ["p.activo = 1"];
  const params = [];

  if (q) {
    where.push("(p.nombre LIKE ? OR p.descripcion LIKE ? OR p.categoria LIKE ? OR p.tags LIKE ?)");
    const like = `%${q.trim()}%`;
    params.push(like, like, like, like);
  }
  if (categoria && categoria !== "todo") {
    where.push("(p.categoria = ? OR p.tags LIKE ?)");
    params.push(categoria, `%${categoria}%`);
  }
  if (coleccion) {
    where.push("c.slug = ?");
    params.push(coleccion);
  }
  if (novedad === "1") {
    where.push("p.es_novedad = 1");
  }

  const ordenes = {
    precio_asc: "p.precio ASC",
    precio_desc: "p.precio DESC",
    recientes: "p.id DESC",
  };
  const orderBy = ordenes[orden] || "p.id ASC";
  const limitSql = limite ? `LIMIT ${Math.min(Number(limite) || 50, 100)}` : "";

  return db
    .prepare(`
      SELECT p.*, c.slug AS coleccion_slug, c.nombre AS coleccion_nombre
      FROM productos p
      LEFT JOIN colecciones c ON c.id = p.coleccion_id
      WHERE ${where.join(" AND ")}
      ORDER BY ${orderBy}
      ${limitSql}
    `)
    .all(...params);
}

function buscarPorId(id) {
  return db.prepare("SELECT * FROM productos WHERE id = ? AND activo = 1").get(id);
}

function listarColecciones() {
  return db.prepare("SELECT * FROM colecciones ORDER BY id ASC").all();
}

module.exports = { listar, buscarPorId, listarColecciones };