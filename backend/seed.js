require("dotenv").config();
const bcrypt = require("bcryptjs");
const db = require("./db");

const colecciones = [
  ["street-core", "Street Core", "Prendas urbanas para todos los días.", "assets/headerremplazo1.jpg"],
  ["essentials", "Essentials", "Las bases que siempre combinan.", "assets/headerremplazo2.jpg"],
  ["club-y2k", "Club Y2K", "Texturas, contraste y actitud.", "assets/headerremplazo3.jpg"],
];

const insCol = db.prepare(
  "INSERT OR IGNORE INTO colecciones (slug, nombre, descripcion, imagen) VALUES (?, ?, ?, ?)"
);
colecciones.forEach((c) => insCol.run(...c));

const colId = (slug) => db.prepare("SELECT id FROM colecciones WHERE slug = ?").get(slug)?.id;

const productos = [
  ["Pantalón Cargo Negro", "pantalon-cargo-negro", 45000, 15, "pantalones", "cargo", "assets/model2.jpg", "assets/ropa2.jpg", 0, colId("street-core")],
  ["Chaqueta Biker Negra", "chaqueta-biker-negra", 85000, 10, "abrigos", "camperas", "assets/model3.jpg", "assets/ropa3.jpg", 0, colId("club-y2k")],
  ["Gorra Básica Negra", "gorra-basica-negra", 18000, 25, "accesorios", "gorras", "assets/model4.jpg", "assets/model4plus.jpg", 0, colId("essentials")],
  ["Remera Estampada Negra", "remera-estampada-negra", 32000, 20, "remeras", "", "assets/model5.jpg", "assets/ropa5.jpg", 0, colId("street-core")],
  ["Jeans Negro Skinny", "jeans-negro-skinny", 55000, 12, "pantalones", "jeans", "assets/model6.jpg", "assets/ropa6.jpg", 0, colId("essentials")],
  ["Campera Urbana", "campera-urbana", 78000, 8, "abrigos", "camperas", "assets/model1.jpg", "assets/ropa1.jpg", 0, colId("street-core")],
  ["Remera Oversize", "remera-oversize", 36000, 18, "remeras", "", "assets/model5.jpg", "assets/model5plus.jpg", 0, colId("essentials")],
  ["Pantalón Wide Leg", "pantalon-wide-leg", 52000, 14, "pantalones", "", "assets/model2.jpg", "assets/ropa2.jpg", 1, colId("club-y2k")],
  ["Buzo Canguro", "buzo-canguro", 64000, 16, "abrigos", "buzos", "assets/model1.jpg", "assets/img1model.jpg", 0, colId("essentials")],
  ["Riñonera Street", "rinonera-street", 29000, 20, "accesorios", "", "assets/model4.jpg", "assets/model4plus.jpg", 1, colId("street-core")],
  ["Top Manga Larga", "top-manga-larga", 34000, 15, "remeras", "", "assets/model5.jpg", "assets/model5plus.jpg", 1, colId("club-y2k")],
  ["Campera Puffer", "campera-puffer", 98000, 6, "abrigos", "camperas", "assets/model1.jpg", "assets/ropa1.jpg", 1, colId("club-y2k")],
];

const insProd = db.prepare(`
  INSERT OR IGNORE INTO productos
  (nombre, slug, precio, stock, categoria, tags, imagen, imagen_hover, es_novedad, coleccion_id)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);
productos.forEach((p) => insProd.run(...p));

// Usuario admin inicial
if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
  const hash = bcrypt.hashSync(process.env.ADMIN_PASSWORD, 10);
  db.prepare(
    "INSERT OR IGNORE INTO usuarios (nombre, email, password, rol) VALUES (?, ?, ?, 'admin')"
  ).run("Admin", process.env.ADMIN_EMAIL.toLowerCase(), hash);
}

console.log("Seed completado.");