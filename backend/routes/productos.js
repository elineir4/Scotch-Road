const express = require("express");
const Producto = require("../models/producto");

const router = express.Router();

router.get("/productos", (req, res) => {
  const productos = Producto.listar(req.query);
  res.json(productos);
});

router.get("/productos/:id", (req, res) => {
  const producto = Producto.buscarPorId(Number(req.params.id));
  if (!producto) return res.status(404).json({ error: "Producto no encontrado" });
  res.json(producto);
});

router.get("/colecciones", (_req, res) => {
  res.json(Producto.listarColecciones());
});

module.exports = router;