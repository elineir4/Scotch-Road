const express = require("express");
const { MercadoPagoConfig, Preference, Payment } = require("mercadopago");
const db = require("../db");
const Pedido = require("../models/pedido");

const router = express.Router();
const mp = new MercadoPagoConfig({ accessToken: process.env.MP_ACCESS_TOKEN || "" });

router.post("/preferencia", async (req, res) => {
  const token = process.env.MP_ACCESS_TOKEN || "";
  if (!token || token.includes("tu-token-de-mercado-pago")) {
    return res.status(503).json({ error: "Mercado Pago todavía no está configurado en .env" });
  }
  const pedido = Pedido.buscarPorId(Number(req.body.pedidoId));
  if (!pedido) return res.status(404).json({ error: "Pedido no encontrado" });

  const items = pedido.items.map((it) => ({
    title: it.nombre_producto,
    quantity: it.cantidad,
    unit_price: it.precio_unitario,
    currency_id: "ARS",
  }));

  if (pedido.costo_envio > 0) {
    items.push({ title: "Envío", quantity: 1, unit_price: pedido.costo_envio, currency_id: "ARS" });
  }

  const pref = await new Preference(mp).create({
    body: {
      items,
      external_reference: String(pedido.id),
      back_urls: {
        success: `${process.env.APP_URL}/index.html?pago=ok`,
        failure: `${process.env.APP_URL}/index.html?pago=error`,
        pending: `${process.env.APP_URL}/index.html?pago=pendiente`,
      },
      auto_return: "approved",
    },
  });

  res.json({ init_point: pref.init_point });
});

router.post("/webhook", async (req, res) => {
  const paymentId = req.body?.data?.id;
  if (req.body?.type === "payment" && paymentId) {
    const pago = await new Payment(mp).get({ id: paymentId });
    if (pago.status === "approved" && pago.external_reference) {
      db.prepare("UPDATE pedidos SET estado = 'pagado', mp_payment_id = ? WHERE id = ?")
        .run(String(paymentId), Number(pago.external_reference));
    }
  }
  res.sendStatus(200);
});

module.exports = router;