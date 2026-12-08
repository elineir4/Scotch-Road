const express = require("express");
const Pedido = require("../models/pedido");
const { requerirAuth, authOpcional } = require("../middlewares/auth");

const router = express.Router();

router.post("/", authOpcional, (req, res) => {
  const { nombre, apellido, email, direccion, localidad, codigoPostal, items } = req.body || {};
  if (!nombre || !email || !direccion || !localidad || !codigoPostal) {
    return res.status(400).json({ error: "Completá todos los datos de entrega" });
  }

  const pedido = Pedido.crearPedido({
    usuarioId: req.usuario?.id,
    datosEntrega: {
      nombre: `${nombre} ${apellido || ""}`.trim(),
      email: email.trim().toLowerCase(),
      direccion: direccion.trim(),
      localidad: localidad.trim(),
      codigoPostal: String(codigoPostal).trim(),
    },
    items,
  });

  res.status(201).json({ ok: true, pedido });
});

router.get("/mios", requerirAuth, (req, res) => {
  res.json(Pedido.listarDeUsuario(req.usuario.id));
});

router.get("/:id", requerirAuth, (req, res) => {
  const pedido = Pedido.buscarPorId(Number(req.params.id));
  if (!pedido) return res.status(404).json({ error: "Pedido no encontrado" });
  if (pedido.usuario_id !== req.usuario.id && req.usuario.rol !== "admin") {
    return res.status(403).json({ error: "No autorizado" });
  }
  res.json(pedido);
});

module.exports = router;