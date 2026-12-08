const db = require("../db");

const ENVIO_GRATIS_DESDE = Number(process.env.ENVIO_GRATIS_DESDE || 50000);
const COSTO_ENVIO = Number(process.env.COSTO_ENVIO || 4500);

const crearPedido = db.transaction(({ usuarioId, datosEntrega, items }) => {
  let listaItems = items;
  if ((!Array.isArray(listaItems) || !listaItems.length) && usuarioId) {
    listaItems = db
      .prepare("SELECT producto_id AS productoId, cantidad FROM carrito_items WHERE usuario_id = ?")
      .all(usuarioId);
  }
  if (!Array.isArray(listaItems) || !listaItems.length) {
    throw Object.assign(new Error(), { status: 400, publicMessage: "El carrito está vacío" });
  }

  let subtotal = 0;
  const itemsValidados = [];

  for (const item of listaItems) {
    const cantidad = Number(item.cantidad);
    const productoId = Number(item.productoId ?? item.id);
    const prod = db.prepare("SELECT * FROM productos WHERE id = ? AND activo = 1").get(productoId);
    if (!prod || !Number.isInteger(cantidad) || cantidad <= 0) {
      throw Object.assign(new Error(), { status: 400, publicMessage: "Producto inválido en el carrito" });
    }

    const upd = db
      .prepare("UPDATE productos SET stock = stock - ? WHERE id = ? AND stock >= ?")
      .run(cantidad, prod.id, cantidad);

    if (upd.changes === 0) {
      throw Object.assign(new Error(), { status: 409, publicMessage: `Sin stock suficiente de ${prod.nombre}` });
    }

    subtotal += prod.precio * cantidad;
    itemsValidados.push({ prod, cantidad });
  }

  const costoEnvio = subtotal >= ENVIO_GRATIS_DESDE ? 0 : COSTO_ENVIO;
  const total = subtotal + costoEnvio;

  const info = db
    .prepare(`
      INSERT INTO pedidos
      (usuario_id, nombre_cliente, email_contacto, direccion, localidad, codigo_postal, subtotal, costo_envio, total)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      usuarioId || null,
      datosEntrega.nombre,
      datosEntrega.email,
      datosEntrega.direccion,
      datosEntrega.localidad,
      datosEntrega.codigoPostal,
      subtotal,
      costoEnvio,
      total
    );

  const pedidoId = Number(info.lastInsertRowid);
  const insItem = db.prepare(
    "INSERT INTO pedido_items (pedido_id, producto_id, nombre_producto, precio_unitario, cantidad) VALUES (?, ?, ?, ?, ?)"
  );

  for (const { prod, cantidad } of itemsValidados) {
    insItem.run(pedidoId, prod.id, prod.nombre, prod.precio, cantidad);
  }

  if (usuarioId) {
    db.prepare("DELETE FROM carrito_items WHERE usuario_id = ?").run(usuarioId);
  }

  return { id: pedidoId, subtotal, costoEnvio, total, estado: "pendiente" };
});

function listarDeUsuario(usuarioId) {
  const pedidos = db
    .prepare("SELECT * FROM pedidos WHERE usuario_id = ? ORDER BY id DESC")
    .all(usuarioId);

  const stmtItems = db.prepare("SELECT * FROM pedido_items WHERE pedido_id = ?");
  return pedidos.map((p) => ({ ...p, items: stmtItems.all(p.id) }));
}

function buscarPorId(id) {
  const pedido = db.prepare("SELECT * FROM pedidos WHERE id = ?").get(id);
  if (!pedido) return null;
  pedido.items = db.prepare("SELECT * FROM pedido_items WHERE pedido_id = ?").all(id);
  return pedido;
}

module.exports = { crearPedido, listarDeUsuario, buscarPorId };