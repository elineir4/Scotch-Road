require("dotenv").config();

const express = require("express");
const path = require("path");
const cookieParser = require("cookie-parser");
const helmet = require("helmet");

require("./db");

const authRoutes = require("./routes/auth");
const productosRoutes = require("./routes/productos");
const carritoRoutes = require("./routes/carrito");
const pedidosRoutes = require("./routes/pedidos");
const pagosRoutes = require("./routes/pagos");
const adminRoutes = require("./routes/admin");
const manejarErrores = require("./middlewares/errores");

const app = express();

app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

// API
app.use("/api", authRoutes);
app.use("/api", productosRoutes);
app.use("/api/carrito", carritoRoutes);
app.use("/api/pedidos", pedidosRoutes);
app.use("/api/pagos", pagosRoutes);
app.use("/api/admin", adminRoutes);

// Imágenes subidas desde el panel admin (guardadas en backend/uploads)
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Frontend estático
app.use(express.static(path.join(__dirname, "..", "Scotch-Road-master")));

// Errores globales (siempre al final)
app.use(manejarErrores);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Servidor en http://localhost:${PORT}`));