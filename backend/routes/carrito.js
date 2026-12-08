const express = require("express");
const Carrito = require("../models/carrito");
const { requerirAuth } = require("../middlewares/auth");

const router = express.Router();
router.use(requerirAuth);

router.get("/", (req, res) => res.json(Carrito.obtener(req.usuario.id)));

router.post("/items", (req, res) => {
  Carrito.agregar(req.usuario.id, Number(req.body.productoId), Number(req.body.cantidad || 1));
  res.json(Carrito.obtener(req.usuario.id));
});

router.patch("/items/:productoId", (req, res) => {
  Carrito.actualizarCantidad(req.usuario.id, Number(req.params.productoId), Number(req.body.cantidad));
  res.json(Carrito.obtener(req.usuario.id));
});

router.delete("/items/:productoId", (req, res) => {
  Carrito.eliminar(req.usuario.id, Number(req.params.productoId));
  res.json(Carrito.obtener(req.usuario.id));
});

router.post("/sync", (req, res) => {
  Carrito.sincronizar(req.usuario.id, req.body?.items);
  res.json(Carrito.obtener(req.usuario.id));
});

router.delete("/", (req, res) => {
  Carrito.vaciar(req.usuario.id);
  res.json(Carrito.obtener(req.usuario.id));
});

module.exports = router;