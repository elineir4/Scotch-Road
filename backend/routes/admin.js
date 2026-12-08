const express = require("express");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");
const db = require("../db");
const { requerirAuth, requerirAdmin } = require("../middlewares/auth");

const router = express.Router();
router.use(requerirAuth, requerirAdmin);

const UPLOADS_DIR = path.join(__dirname, "..", "uploads");
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const MIME_EXT = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/avif": ".avif",
};

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
    filename: (_req, file, cb) => {
      const ext = MIME_EXT[file.mimetype] || ".jpg";
      const nombre = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;
      cb(null, nombre);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 }, // Máximo 5 MB
  fileFilter: (_req, file, cb) => {
    if (!MIME_EXT[file.mimetype]) {
      return cb(Object.assign(new Error("Solo se permiten imágenes JPG, PNG, WEBP o AVIF"), { status: 400 }));
    }
    cb(null, true);
  },
});

// ---------- POST /api/admin/upload ----------
router.post("/upload", (req, res, next) => {
  upload.single("imagen")(req, res, (err) => {
    if (err) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({ error: "La imagen supera el máximo permitido de 5 MB" });
      }
      return res.status(err.status || 400).json({ error: err.message || "Error al subir la imagen" });
    }
    if (!req.file) {
      return res.status(400).json({ error: "No se recibió ninguna imagen" });
    }
    res.status(201).json({ ok: true, url: `/uploads/${req.file.filename}` });
  });
});

const ESTADOS_VALIDOS = ["pendiente", "pagado", "preparando", "enviado", "entregado", "cancelado"];

function generarSlug(texto) {
  return String(texto || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function nullable(val) {
  return val === undefined ? null : val;
}

// ---------- GET /api/admin/resumen ----------
router.get("/resumen", (_req, res) => {
  const prodStats = db
    .prepare(`
      SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN activo = 1 THEN 1 ELSE 0 END) AS activos,
        SUM(CASE WHEN activo = 1 AND stock <= 3 THEN 1 ELSE 0 END) AS stockBajo
      FROM productos
    `)
    .get();

  const pedStats = db
    .prepare(`
      SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN estado = 'pendiente' THEN 1 ELSE 0 END) AS pendientes,
        COALESCE(SUM(CASE WHEN estado != 'cancelado' THEN total ELSE 0 END), 0) AS ingresos
      FROM pedidos
    `)
    .get();

  const usuStats = db.prepare("SELECT COUNT(*) AS total FROM usuarios").get();

  res.json({
    productosTotal: prodStats.total || 0,
    productosActivos: prodStats.activos || 0,
    stockBajo: prodStats.stockBajo || 0,
    pedidosTotal: pedStats.total || 0,
    pedidosPendientes: pedStats.pendientes || 0,
    ingresosTotales: pedStats.ingresos || 0,
    usuariosTotal: usuStats.total || 0,
  });
});

// ---------- GET /api/admin/productos ----------
router.get("/productos", (_req, res) => {
  const productos = db
    .prepare(`
      SELECT p.*, c.nombre AS coleccion_nombre, c.slug AS coleccion_slug
      FROM productos p
      LEFT JOIN colecciones c ON c.id = p.coleccion_id
      ORDER BY p.id DESC
    `)
    .all();
  res.json(productos);
});

// ---------- POST /api/admin/productos ----------
router.post("/productos", (req, res) => {
  const body = req.body || {};
  const nombre = String(body.nombre || "").trim();
  const categoria = String(body.categoria || "").trim().toLowerCase();
  const imagen = String(body.imagen || "").trim();
  const precio = Number(body.precio);
  const stock = Number(body.stock ?? 0);

  if (!nombre || !categoria || !imagen) {
    return res.status(400).json({ error: "Completá nombre, categoría e imagen" });
  }
  if (!Number.isFinite(precio) || precio < 0) {
    return res.status(400).json({ error: "El precio debe ser un número válido" });
  }
  if (!Number.isInteger(stock) || stock < 0) {
    return res.status(400).json({ error: "El stock debe ser un entero mayor o igual a 0" });
  }

  let slug = generarSlug(body.slug || nombre);
  if (!slug) slug = `producto-${Date.now()}`;
  const existeSlug = db.prepare("SELECT id FROM productos WHERE slug = ?").get(slug);
  if (existeSlug) slug = `${slug}-${Date.now().toString().slice(-4)}`;

  const coleccionId = body.coleccion_id ? Number(body.coleccion_id) : null;

  const info = db
    .prepare(`
      INSERT INTO productos
      (nombre, slug, descripcion, precio, stock, categoria, tags, imagen, imagen_hover, es_novedad, activo, coleccion_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      nombre,
      slug,
      String(body.descripcion || "").trim(),
      Math.round(precio),
      stock,
      categoria,
      String(body.tags || "").trim(),
      imagen,
      String(body.imagen_hover || "").trim() || imagen,
      body.es_novedad ? 1 : 0,
      body.activo === false || body.activo === 0 ? 0 : 1,
      coleccionId
    );

  const creado = db.prepare("SELECT * FROM productos WHERE id = ?").get(Number(info.lastInsertRowid));
  res.status(201).json(creado);
});

// ---------- PUT /api/admin/productos/:id ----------
router.put("/productos/:id", (req, res) => {
  const id = Number(req.params.id);
  const actual = db.prepare("SELECT * FROM productos WHERE id = ?").get(id);
  if (!actual) return res.status(404).json({ error: "Producto no encontrado" });

  const body = req.body || {};
  const precio = body.precio !== undefined ? Math.round(Number(body.precio)) : null;
  const stock = body.stock !== undefined ? Number(body.stock) : null;

  if (precio !== null && (!Number.isFinite(precio) || precio < 0)) {
    return res.status(400).json({ error: "Precio inválido" });
  }
  if (stock !== null && (!Number.isInteger(stock) || stock < 0)) {
    return res.status(400).json({ error: "Stock inválido" });
  }

  const coleccionId =
    body.coleccion_id === undefined
      ? actual.coleccion_id
      : body.coleccion_id === "" || body.coleccion_id === null
        ? null
        : Number(body.coleccion_id);

  db.prepare(`
    UPDATE productos
    SET nombre = COALESCE(?, nombre),
        descripcion = COALESCE(?, descripcion),
        precio = COALESCE(?, precio),
        stock = COALESCE(?, stock),
        categoria = COALESCE(?, categoria),
        tags = COALESCE(?, tags),
        imagen = COALESCE(?, imagen),
        imagen_hover = COALESCE(?, imagen_hover),
        es_novedad = COALESCE(?, es_novedad),
        activo = COALESCE(?, activo),
        coleccion_id = ?
    WHERE id = ?
  `).run(
    body.nombre !== undefined ? String(body.nombre).trim() : null,
    nullable(body.descripcion !== undefined ? String(body.descripcion).trim() : undefined),
    precio,
    stock,
    body.categoria !== undefined ? String(body.categoria).trim().toLowerCase() : null,
    body.tags !== undefined ? String(body.tags).trim() : null,
    body.imagen !== undefined ? String(body.imagen).trim() : null,
    body.imagen_hover !== undefined ? String(body.imagen_hover).trim() : null,
    body.es_novedad !== undefined ? (body.es_novedad ? 1 : 0) : null,
    body.activo !== undefined ? (body.activo ? 1 : 0) : null,
    coleccionId,
    id
  );

  const actualizado = db.prepare("SELECT * FROM productos WHERE id = ?").get(id);
  res.json({ ok: true, producto: actualizado });
});

// ---------- GET /api/admin/pedidos ----------
router.get("/pedidos", (req, res) => {
  const estado = req.query.estado;
  const pedidos =
    estado && ESTADOS_VALIDOS.includes(estado)
      ? db.prepare("SELECT * FROM pedidos WHERE estado = ? ORDER BY id DESC").all(estado)
      : db.prepare("SELECT * FROM pedidos ORDER BY id DESC").all();

  const stmtItems = db.prepare("SELECT * FROM pedido_items WHERE pedido_id = ?");
  res.json(pedidos.map((p) => ({ ...p, items: stmtItems.all(p.id) })));
});

// ---------- PATCH /api/admin/pedidos/:id/estado ----------
const cambiarEstadoPedido = db.transaction((id, nuevoEstado) => {
  const pedido = db.prepare("SELECT * FROM pedidos WHERE id = ?").get(id);
  if (!pedido) throw Object.assign(new Error(), { status: 404, publicMessage: "Pedido no encontrado" });

  // Si pasa a cancelado desde otro estado, devuelve el stock de sus items
  if (nuevoEstado === "cancelado" && pedido.estado !== "cancelado") {
    const items = db.prepare("SELECT producto_id, cantidad FROM pedido_items WHERE pedido_id = ?").all(id);
    const restaurar = db.prepare("UPDATE productos SET stock = stock + ? WHERE id = ?");
    for (const it of items) {
      if (it.producto_id) restaurar.run(it.cantidad, it.producto_id);
    }
  }

  db.prepare("UPDATE pedidos SET estado = ? WHERE id = ?").run(nuevoEstado, id);
  return db.prepare("SELECT * FROM pedidos WHERE id = ?").get(id);
});

router.patch("/pedidos/:id/estado", (req, res) => {
  const estado = req.body?.estado;
  if (!ESTADOS_VALIDOS.includes(estado)) {
    return res.status(400).json({ error: "Estado inválido" });
  }
  const pedido = cambiarEstadoPedido(Number(req.params.id), estado);
  res.json({ ok: true, pedido });
});

// ---------- GET /api/admin/usuarios ----------
router.get("/usuarios", (_req, res) => {
  const usuarios = db
    .prepare("SELECT id, nombre, email, rol, creado FROM usuarios ORDER BY id DESC")
    .all();
  res.json(usuarios);
});

// ---------- PATCH /api/admin/usuarios/:id/rol ----------
router.patch("/usuarios/:id/rol", (req, res) => {
  const id = Number(req.params.id);
  const rol = req.body?.rol;
  if (!["cliente", "admin"].includes(rol)) {
    return res.status(400).json({ error: "Rol inválido" });
  }
  if (id === req.usuario.id && rol !== "admin") {
    return res.status(400).json({ error: "No podés quitarte tu propio rol de administrador" });
  }
  const upd = db.prepare("UPDATE usuarios SET rol = ? WHERE id = ?").run(rol, id);
  if (upd.changes === 0) return res.status(404).json({ error: "Usuario no encontrado" });
  res.json({ ok: true });
});

module.exports = router;
