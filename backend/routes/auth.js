const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const rateLimit = require("express-rate-limit");
const Usuario = require("../models/usuario");
const { requerirAuth, obtenerSecret } = require("../middlewares/auth");

const router = express.Router();
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const limiteAuth = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { error: "Demasiados intentos, probá de nuevo en unos minutos" },
});

function opcionesCookie(recordar = true) {
  const opts = {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
  };
  if (recordar) opts.maxAge = 7 * 24 * 60 * 60 * 1000;
  return opts;
}

function crearSesion(res, usuario, recordar = true) {
  const token = jwt.sign({ id: usuario.id }, obtenerSecret(), {
    expiresIn: recordar ? "7d" : "1d",
  });
  res.cookie("token", token, opcionesCookie(recordar));
}

router.post("/register", limiteAuth, (req, res) => {
  const nombre = String(req.body?.nombre || "").trim();
  const email = String(req.body?.email || "").trim().toLowerCase();
  const password = String(req.body?.password || "");

  if (nombre.length < 3) return res.status(400).json({ error: "El nombre debe tener al menos 3 caracteres" });
  if (!EMAIL_REGEX.test(email)) return res.status(400).json({ error: "El correo electrónico no es válido" });
  if (password.length < 6) return res.status(400).json({ error: "La contraseña debe tener al menos 6 caracteres" });
  if (Usuario.buscarPorEmail(email)) return res.status(409).json({ error: "Ese email ya está registrado" });

  const hash = bcrypt.hashSync(password, 10);
  const id = Usuario.crear(nombre, email, hash);
  const usuario = Usuario.buscarPorId(id);

  crearSesion(res, usuario, true);
  res.status(201).json({ ok: true, usuario });
});

router.post("/login", limiteAuth, (req, res) => {
  const email = String(req.body?.email || "").trim().toLowerCase();
  const password = String(req.body?.password || "");
  const recordar = Boolean(req.body?.recordar ?? true);

  const usuario = Usuario.buscarPorEmail(email);
  if (!usuario || !bcrypt.compareSync(password, usuario.password)) {
    return res.status(401).json({ error: "Email o contraseña incorrectos" });
  }

  crearSesion(res, usuario, recordar);
  res.json({
    ok: true,
    usuario: { id: usuario.id, nombre: usuario.nombre, email: usuario.email, rol: usuario.rol },
  });
});

router.get("/me", requerirAuth, (req, res) => {
  res.json(req.usuario);
});

router.post("/logout", (_req, res) => {
  res.clearCookie("token", opcionesCookie(false));
  res.json({ ok: true });
});

module.exports = router;