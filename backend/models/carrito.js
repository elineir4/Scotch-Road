const db = require("../db");

const ENVIO_GRATIS_DESDE = Number(process.env.ENVIO_GRATIS_DESDE || 50000);
const COSTO_ENVIO = Number(process.env.COSTO_ENVIO || 4500);

function obtener(usuarioId) {
  const items = db
    .prepare(`
      SELECT ci.producto_id AS id, p.nombre, p.precio, p.imagen, p.stock, ci.cantidad
      FROM carrito_items ci
      JOIN productos p ON p.id = ci.producto_id
      WHERE ci.usuario_id = ? AND p.activo = 1
    `)
    .all(usuarioId);

  const subtotal = items.reduce((acc, it) => acc + it.precio * it.cantidad, 0);
  const envio = subtotal === 0 || subtotal >= ENVIO_GRATIS_DESDE ? 0 : COSTO_ENVIO;
  return { items, subtotal, envio, total: subtotal + envio };
}

function agregar(usuarioId, productoId, cantidad = 1) {
  if (!Number.isInteger(productoId) || !Number.isInteger(cantidad) || cantidad <= 0) {
    throw Object.assign(new Error(), { status: 400, publicMessage: "Datos de producto inválidos" });
  }
  const prod = db.prepare("SELECT stock FROM productos WHERE id = ? AND activo = 1").get(productoId);
  if (!prod) throw Object.assign(new Error(), { status: 404, publicMessage: "Producto no encontrado" });

  const actual = db
    .prepare("SELECT cantidad FROM carrito_items WHERE usuario_id = ? AND producto_id = ?")
    .get(usuarioId, productoId);

  const nuevaCantidad = (actual?.cantidad || 0) + cantidad;
  if (nuevaCantidad > prod.stock) {
    throw Object.assign(new Error(), { status: 409, publicMessage: "No hay stock suficiente" });
  }

  db.prepare(`
    INSERT INTO carrito_items (usuario_id, producto_id, cantidad)
    VALUES (?, ?, ?)
    ON CONFLICT(usuario_id, producto_id) DO UPDATE SET cantidad = excluded.cantidad
  `).run(usuarioId, productoId, nuevaCantidad);
}

function actualizarCantidad(usuarioId, productoId, cantidad) {
  if (!Number.isInteger(productoId) || !Number.isInteger(cantidad)) {
    throw Object.assign(new Error(), { status: 400, publicMessage: "Cantidad inválida" });
  }
  if (cantidad <= 0) return eliminar(usuarioId, productoId);
  const prod = db.prepare("SELECT stock FROM productos WHERE id = ? AND activo = 1").get(productoId);
  if (!prod || cantidad > prod.stock) {
    throw Object.assign(new Error(), { status: 409, publicMessage: "Stock insuficiente" });
  }
  db.prepare("UPDATE carrito_items SET cantidad = ? WHERE usuario_id = ? AND producto_id = ?")
    .run(cantidad, usuarioId, productoId);
}

function sincronizar(usuarioId, items = []) {
  if (!Array.isArray(items)) return;
  for (const item of items) {
    const productoId = Number(item.productoId ?? item.id);
    const cantidad = Number(item.cantidad || 1);
    if (!Number.isInteger(productoId) || !Number.isInteger(cantidad) || cantidad <= 0) continue;
    const prod = db.prepare("SELECT stock FROM productos WHERE id = ? AND activo = 1").get(productoId);
    if (!prod || prod.stock <= 0) continue;

    const actual = db
      .prepare("SELECT cantidad FROM carrito_items WHERE usuario_id = ? AND producto_id = ?")
      .get(usuarioId, productoId);
    const nuevaCantidad = Math.min((actual?.cantidad || 0) + cantidad, prod.stock);

    db.prepare(`
      INSERT INTO carrito_items (usuario_id, producto_id, cantidad)
      VALUES (?, ?, ?)
      ON CONFLICT(usuario_id, producto_id) DO UPDATE SET cantidad = excluded.cantidad
    `).run(usuarioId, productoId, nuevaCantidad);
  }
}

function eliminar(usuarioId, productoId) {
  db.prepare("DELETE FROM carrito_items WHERE usuario_id = ? AND producto_id = ?").run(usuarioId, productoId);
}

function vaciar(usuarioId) {
  db.prepare("DELETE FROM carrito_items WHERE usuario_id = ?").run(usuarioId);
}

module.exports = { obtener, agregar, actualizarCantidad, sincronizar, eliminar, vaciar };