const db = require("../db");

function buscarPorEmail(email) {
  return db.prepare("SELECT * FROM usuarios WHERE email = ?").get(email.trim().toLowerCase());
}

function buscarPorId(id) {
  return db
    .prepare("SELECT id, nombre, email, rol, creado FROM usuarios WHERE id = ?")
    .get(id);
}

function crear(nombre, email, passwordHash, rol = "cliente") {
  const info = db
    .prepare("INSERT INTO usuarios (nombre, email, password, rol) VALUES (?, ?, ?, ?)")
    .run(nombre.trim(), email.trim().toLowerCase(), passwordHash, rol);
  return Number(info.lastInsertRowid);
}

module.exports = { buscarPorEmail, buscarPorId, crear };