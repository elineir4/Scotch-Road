// Un middleware es una función que se ejecuta ANTES de llegar a la ruta final.
const jwt = require("jsonwebtoken");        // Librería para verificar que el token JWT sea válido
const Usuario = require("../models/usuario"); // Modelo para buscar al usuario en la base de datos

// Lee la clave secreta desde el archivo .env
// Si te olvidaste de crear JWT_SECRET en .env, tira error para evitar arrancar inseguro
function obtenerSecret() {
  if (!process.env.JWT_SECRET) throw new Error("Falta JWT_SECRET en .env");
  return process.env.JWT_SECRET;
}

// Función interna (helper): intenta leer la cookie "token" y devolver el usuario real de la base
function leerUsuarioDeCookie(req) {
  const token = req.cookies?.token; 
  if (!token) return null;          

  // Verifica que el token esté firmado con nuestra clave y no haya vencido
  const data = jwt.verify(token, obtenerSecret());

  return Usuario.buscarPorId(data.id) || null;
}

function requerirAuth(req, res, next) {
  try {
    const usuario = leerUsuarioDeCookie(req);

    if (!usuario) return res.status(401).json({ error: "No autenticado" });

    req.usuario = usuario;

    next();
  } catch {
    // Entra acá si jwt.verify falló (token vencido o falso)
    res.status(401).json({ error: "Sesión inválida o vencida" });
  }
}


function authOpcional(req, _res, next) {
  try {
    req.usuario = leerUsuarioDeCookie(req);
  } catch {
    req.usuario = null; // Si el token está vencido, simplemente sigue como visitante
  }
  next(); // Siempre deja pasar
}

function requerirAdmin(req, res, next) {
  if (req.usuario?.rol !== "admin") {
    return res.status(403).json({ error: "Acceso solo para administradores" });
  }
  next(); 
}

// Exporta los middlewares y obtenerSecret para reutilizarlos en las rutas
module.exports = { requerirAuth, authOpcional, requerirAdmin, obtenerSecret };