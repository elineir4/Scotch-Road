(function (global) {
  "use strict";

  let sesionActual = null;

  function notificar() {
    global.dispatchEvent(new CustomEvent("sesion-actualizada", { detail: sesionActual }));
  }

  function normalizarUsuario(u) {
    if (!u) return null;
    return { id: u.id, nombre: u.nombre, correo: u.email, rol: u.rol };
  }

  async function cargarSesion() {
    try {
      const res = await fetch("/api/me", { credentials: "same-origin" });
      sesionActual = res.ok ? normalizarUsuario(await res.json()) : null;
    } catch {
      sesionActual = null;
    }
    notificar();
    return sesionActual;
  }

  async function parsearJson(res) {
    const texto = await res.text();
    try {
      return texto ? JSON.parse(texto) : {};
    } catch {
      return {};
    }
  }

  async function registrar({ nombre, correo, contrasena, confirmarContrasena }) {
    if (confirmarContrasena !== undefined && contrasena !== confirmarContrasena) {
      return { ok: false, mensaje: "Las contraseñas no coinciden." };
    }
    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ nombre, email: correo, password: contrasena }),
      });
      const data = await parsearJson(res);
      if (!res.ok) {
        if (res.status === 404 || res.status === 405) {
          return { ok: false, mensaje: "Backend no disponible en esta URL. Abrí el sitio desde http://localhost:3000." };
        }
        return { ok: false, mensaje: data.error || "No se pudo registrar." };
      }

      sesionActual = normalizarUsuario(data.usuario);
      notificar();
      return { ok: true, mensaje: "Cuenta creada con éxito.", usuario: sesionActual };
    } catch {
      return { ok: false, mensaje: "No se pudo conectar con el servidor. Verificá que corra 'npm run dev' en backend y entrá a http://localhost:3000." };
    }
  }

  async function iniciarSesion({ correo, contrasena, recordar = true }) {
    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ email: correo, password: contrasena, recordar }),
      });
      const data = await parsearJson(res);
      if (!res.ok) {
        if (res.status === 404 || res.status === 405) {
          return { ok: false, mensaje: "Backend no disponible en esta URL. Abrí el sitio desde http://localhost:3000." };
        }
        return { ok: false, mensaje: data.error || "Credenciales incorrectas." };
      }

      sesionActual = normalizarUsuario(data.usuario);
      notificar();
      return { ok: true, mensaje: `¡Hola de nuevo, ${sesionActual.nombre}!`, usuario: sesionActual };
    } catch {
      return { ok: false, mensaje: "No se pudo conectar con el servidor. Verificá que corra 'npm run dev' en backend y entrá a http://localhost:3000." };
    }
  }

  async function cerrarSesion() {
    try {
      await fetch("/api/logout", { method: "POST", credentials: "same-origin" });
    } catch {
      // Ignorar si no responde el servidor
    }
    sesionActual = null;
    notificar();
  }

  global.Autenticacion = {
    cargarSesion,
    registrar,
    iniciarSesion,
    cerrarSesion,
    obtenerSesion: () => sesionActual,
    estaAutenticado: () => sesionActual !== null,
  };

  cargarSesion();
})(window);