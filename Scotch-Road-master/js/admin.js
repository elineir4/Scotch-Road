(function () {
  "use strict";

  const ESTADOS = ["pendiente", "pagado", "preparando", "enviado", "entregado", "cancelado"];

  const gate = document.getElementById("admin-gate");
  const gateTitulo = document.getElementById("admin-gate-titulo");
  const gateTexto = document.getElementById("admin-gate-texto");
  const gateAcciones = document.getElementById("admin-gate-acciones");
  const contenido = document.getElementById("admin-contenido");

  const tablaProductos = document.getElementById("tabla-productos");
  const listaPedidos = document.getElementById("lista-pedidos");
  const tablaUsuarios = document.getElementById("tabla-usuarios");

  const filtroProductos = document.getElementById("filtro-productos-admin");
  const filtroEstadoProductos = document.getElementById("filtro-estado-productos");
  const filtroEstadoPedidos = document.getElementById("filtro-estado-pedidos");

  const modal = document.getElementById("modal-producto");
  const modalTitulo = document.getElementById("modal-producto-titulo");
  const formProducto = document.getElementById("form-producto");
  const formError = document.getElementById("form-producto-error");
  const previewImg = document.getElementById("prod-preview");
  const previewVacio = document.getElementById("prod-preview-vacio");
  const previewHover = document.getElementById("prod-preview-hover");
  const previewHoverVacio = document.getElementById("prod-preview-hover-vacio");
  const inputFileImagen = document.getElementById("prod-file-imagen");
  const inputFileHover = document.getElementById("prod-file-hover");
  const estadoUploadImagen = document.getElementById("estado-upload-imagen");
  const estadoUploadHover = document.getElementById("estado-upload-hover");
  const btnQuitarHover = document.getElementById("btn-quitar-hover");
  const toastEl = document.getElementById("admin-toast");

  let productosCache = [];
  let pedidosCache = [];
  let usuariosCache = [];
  let coleccionesCache = [];
  let adminActual = null;
  let toastTimer = null;
  let subidasEnCurso = 0;

  function pesos(n) {
    return `$${Number(n || 0).toLocaleString("es-AR")}`;
  }

  function escapar(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function toast(mensaje, esError = false) {
    toastEl.textContent = mensaje;
    toastEl.className = `admin-toast visible${esError ? " error" : ""}`;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("visible"), 3000);
  }

  async function api(url, opciones = {}) {
    const res = await fetch(url, {
      credentials: "same-origin",
      headers: { "Content-Type": "application/json", ...(opciones.headers || {}) },
      ...opciones,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `Error ${res.status}`);
    return data;
  }

  function mostrarBloqueo(titulo, texto, botonesHtml) {
    gate.hidden = false;
    contenido.hidden = true;
    gateTitulo.textContent = titulo;
    gateTexto.textContent = texto;
    gateAcciones.innerHTML = botonesHtml;
  }

  async function cargarResumen() {
    const r = await api("/api/admin/resumen");
    document.getElementById("kpi-ingresos").textContent = pesos(r.ingresosTotales);
    document.getElementById("kpi-pedidos").textContent = r.pedidosTotal;
    document.getElementById("kpi-pendientes").textContent = `${r.pedidosPendientes} pendiente(s)`;
    document.getElementById("kpi-productos").textContent = `${r.productosActivos} / ${r.productosTotal}`;
    document.getElementById("kpi-stock-bajo").textContent = `${r.stockBajo} con stock bajo (≤ 3)`;
    document.getElementById("kpi-usuarios").textContent = r.usuariosTotal;
  }

  async function cargarColecciones() {
    coleccionesCache = await api("/api/colecciones");
    const select = document.getElementById("prod-coleccion");
    select.innerHTML =
      '<option value="">Sin colección</option>' +
      coleccionesCache.map((c) => `<option value="${c.id}">${escapar(c.nombre)}</option>`).join("");
  }

  function renderProductos() {
    const q = (filtroProductos.value || "").trim().toLowerCase();
    const estado = filtroEstadoProductos.value;

    const filtrados = productosCache.filter((p) => {
      if (estado === "activos" && !p.activo) return false;
      if (estado === "ocultos" && p.activo) return false;
      if (estado === "stock-bajo" && p.stock > 3) return false;
      if (q) {
        const texto = `${p.nombre} ${p.categoria} ${p.tags || ""} ${p.coleccion_nombre || ""}`.toLowerCase();
        if (!texto.includes(q)) return false;
      }
      return true;
    });

    if (!filtrados.length) {
      tablaProductos.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:28px;">No hay prendas que coincidan con el filtro.</td></tr>`;
      return;
    }

    tablaProductos.innerHTML = filtrados
      .map((p) => {
        const stockClase = p.stock === 0 ? "badge-danger" : p.stock <= 3 ? "badge-warn" : "badge-ok";
        return `
          <tr>
            <td>
              <div class="admin-prod-celda">
                <img class="admin-prod-thumb" src="${escapar(p.imagen)}" alt="${escapar(p.nombre)}">
                <div>
                  <div class="admin-prod-nombre">
                    ${escapar(p.nombre)}
                    ${p.es_novedad ? '<span class="admin-badge badge-nuevo">NUEVO</span>' : ""}
                  </div>
                  <div class="admin-prod-tags">#${p.id}${p.tags ? ` · ${escapar(p.tags)}` : ""}</div>
                </div>
              </div>
            </td>
            <td>${escapar(p.categoria)}</td>
            <td>${escapar(p.coleccion_nombre || "—")}</td>
            <td><strong>${pesos(p.precio)}</strong></td>
            <td><span class="admin-badge ${stockClase}">${p.stock} u.</span></td>
            <td>
              <span class="admin-badge ${p.activo ? "badge-ok" : "badge-muted"}">
                ${p.activo ? "Visible" : "Oculto"}
              </span>
            </td>
            <td>
              <div class="admin-acciones-celda">
                <button type="button" class="admin-btn admin-btn-chico" data-editar-prod="${p.id}">Editar</button>
                <button type="button" class="admin-btn admin-btn-chico" data-toggle-prod="${p.id}">
                  ${p.activo ? "Ocultar" : "Activar"}
                </button>
              </div>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  async function cargarProductos() {
    productosCache = await api("/api/admin/productos");
    renderProductos();
  }

  function renderPedidos() {
    if (!pedidosCache.length) {
      listaPedidos.innerHTML = `<div class="admin-vacio">Todavía no hay pedidos registrados.</div>`;
      return;
    }

    listaPedidos.innerHTML = pedidosCache
      .map((p) => {
        const opcionesEstado = ESTADOS.map(
          (e) => `<option value="${e}" ${p.estado === e ? "selected" : ""}>${e.toUpperCase()}</option>`
        ).join("");

        const itemsHtml = (p.items || [])
          .map(
            (it) =>
              `<li>${it.cantidad} × ${escapar(it.nombre_producto)} (${pesos(it.precio_unitario)})</li>`
          )
          .join("");

        return `
          <article class="pedido-card">
            <div class="pedido-top">
              <div>
                <span class="pedido-id">Pedido #${p.id}</span>
                <span class="pedido-fecha">${escapar(p.creado || "")}</span>
              </div>
              <select class="admin-select" data-estado-pedido="${p.id}" aria-label="Estado del pedido ${p.id}">
                ${opcionesEstado}
              </select>
            </div>
            <div class="pedido-grid">
              <div>
                <strong>${escapar(p.nombre_cliente)}</strong><br>
                <span>${escapar(p.email_contacto)}</span><br>
                <span style="opacity:.8;">${escapar(p.direccion)}, ${escapar(p.localidad)} (CP ${escapar(p.codigo_postal)})</span>
              </div>
              <ul class="pedido-items-lista">${itemsHtml}</ul>
              <div class="pedido-total">
                <div>${pesos(p.total)}</div>
                <div style="font-size:0.78rem;opacity:.75;font-family:var(--font-body);">
                  Envío: ${p.costo_envio === 0 ? "Gratis" : pesos(p.costo_envio)}
                </div>
              </div>
            </div>
          </article>
        `;
      })
      .join("");
  }

  async function cargarPedidos() {
    const estado = filtroEstadoPedidos.value;
    const qs = estado ? `?estado=${encodeURIComponent(estado)}` : "";
    pedidosCache = await api(`/api/admin/pedidos${qs}`);
    renderPedidos();
  }

  function renderUsuarios() {
    tablaUsuarios.innerHTML = usuariosCache
      .map((u) => {
        const esYo = adminActual && u.id === adminActual.id;
        const nuevoRol = u.rol === "admin" ? "cliente" : "admin";
        return `
          <tr>
            <td>#${u.id}</td>
            <td><strong>${escapar(u.nombre)}</strong>${esYo ? " (vos)" : ""}</td>
            <td>${escapar(u.email)}</td>
            <td>${escapar(u.creado || "")}</td>
            <td><span class="admin-badge ${u.rol === "admin" ? "badge-warn" : "badge-muted"}">${escapar(u.rol)}</span></td>
            <td>
              <button type="button" class="admin-btn admin-btn-chico" data-rol-usuario="${u.id}" data-nuevo-rol="${nuevoRol}" ${esYo ? "disabled" : ""}>
                ${u.rol === "admin" ? "Pasar a cliente" : "Hacer admin"}
              </button>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  async function cargarUsuarios() {
    usuariosCache = await api("/api/admin/usuarios");
    renderUsuarios();
  }

  async function cargarTodo() {
    await Promise.all([cargarResumen(), cargarColecciones(), cargarProductos(), cargarPedidos(), cargarUsuarios()]);
  }

  function actualizarPreview(tipo, url) {
    const esPrincipal = tipo === "principal";
    const imgEl = esPrincipal ? previewImg : previewHover;
    const vacioEl = esPrincipal ? previewVacio : previewHoverVacio;
    const hiddenEl = document.getElementById(esPrincipal ? "prod-imagen" : "prod-imagen-hover");

    hiddenEl.value = url || "";
    if (url) {
      imgEl.src = url;
      imgEl.hidden = false;
      vacioEl.hidden = true;
    } else {
      imgEl.src = "";
      imgEl.hidden = true;
      vacioEl.hidden = false;
    }

    if (!esPrincipal) {
      btnQuitarHover.hidden = !url;
    }
  }

  async function subirImagenAlServidor(archivo, tipo) {
    const estadoEl = tipo === "principal" ? estadoUploadImagen : estadoUploadHover;
    const botonGuardar = formProducto.querySelector('button[type="submit"]');

    subidasEnCurso += 1;
    if (botonGuardar) botonGuardar.disabled = true;
    estadoEl.textContent = "Subiendo imagen...";
    formError.textContent = "";

    try {
      const formData = new FormData();
      formData.append("imagen", archivo);

      const res = await fetch("/api/admin/upload", {
        method: "POST",
        credentials: "same-origin",
        body: formData,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "No se pudo subir la imagen");

      actualizarPreview(tipo, data.url);
      estadoEl.textContent = "Guardada en servidor";
      toast("Imagen subida correctamente");
    } catch (err) {
      estadoEl.textContent = err.message;
      toast(err.message, true);
    } finally {
      subidasEnCurso = Math.max(0, subidasEnCurso - 1);
      if (botonGuardar && subidasEnCurso === 0) botonGuardar.disabled = false;
    }
  }

  // Modal de producto
  function abrirModalProducto(producto = null) {
    formError.textContent = "";
    formProducto.reset();
    document.getElementById("prod-id").value = producto ? producto.id : "";
    modalTitulo.textContent = producto ? `Editar prenda #${producto.id}` : "Nueva prenda";

    if (producto) {
      document.getElementById("prod-nombre").value = producto.nombre || "";
      document.getElementById("prod-precio").value = producto.precio ?? 0;
      document.getElementById("prod-stock").value = producto.stock ?? 0;
      document.getElementById("prod-categoria").value = producto.categoria || "remeras";
      document.getElementById("prod-coleccion").value = producto.coleccion_id || "";
      document.getElementById("prod-tags").value = producto.tags || "";
      document.getElementById("prod-novedad").checked = Boolean(producto.es_novedad);
      document.getElementById("prod-activo").checked = Boolean(producto.activo);
      document.getElementById("prod-descripcion").value = producto.descripcion || "";
      actualizarPreview("principal", producto.imagen || "");
      actualizarPreview("hover", producto.imagen_hover && producto.imagen_hover !== producto.imagen ? producto.imagen_hover : "");
      estadoUploadImagen.textContent = producto.imagen ? "Foto actual cargada" : "JPG, PNG, WEBP o AVIF (máx. 5 MB)";
      estadoUploadHover.textContent = producto.imagen_hover && producto.imagen_hover !== producto.imagen ? "Foto hover cargada" : "Si no subís, usa la foto principal";
    } else {
      document.getElementById("prod-activo").checked = true;
      actualizarPreview("principal", "");
      actualizarPreview("hover", "");
      estadoUploadImagen.textContent = "JPG, PNG, WEBP o AVIF (máx. 5 MB)";
      estadoUploadHover.textContent = "Si no subís, usa la foto principal";
    }

    modal.classList.add("activo");
    modal.setAttribute("aria-hidden", "false");
  }

  function cerrarModalProducto() {
    modal.classList.remove("activo");
    modal.setAttribute("aria-hidden", "true");
  }

  // Eventos de pestañas
  document.querySelectorAll(".admin-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      const target = tab.dataset.tab;
      document.querySelectorAll(".admin-tab").forEach((t) => {
        const activa = t === tab;
        t.classList.toggle("activa", activa);
        t.setAttribute("aria-selected", String(activa));
      });
      document.querySelectorAll(".admin-seccion").forEach((sec) => {
        sec.classList.toggle("activa", sec.id === `tab-${target}`);
      });
    });
  });

  // Eventos de botones y filtros
  document.getElementById("btn-nuevo-producto").addEventListener("click", () => abrirModalProducto(null));
  document.getElementById("btn-refrescar").addEventListener("click", async () => {
    await cargarTodo();
    toast("Datos actualizados");
  });
  document.getElementById("cerrar-modal-producto").addEventListener("click", cerrarModalProducto);
  document.getElementById("cancelar-modal-producto").addEventListener("click", cerrarModalProducto);
  modal.addEventListener("click", (e) => { if (e.target === modal) cerrarModalProducto(); });

  inputFileImagen.addEventListener("change", () => {
    const archivo = inputFileImagen.files?.[0];
    if (archivo) subirImagenAlServidor(archivo, "principal");
  });

  inputFileHover.addEventListener("change", () => {
    const archivo = inputFileHover.files?.[0];
    if (archivo) subirImagenAlServidor(archivo, "hover");
  });

  btnQuitarHover.addEventListener("click", () => {
    inputFileHover.value = "";
    actualizarPreview("hover", "");
    estadoUploadHover.textContent = "Si no subís, usa la foto principal";
  });

  filtroProductos.addEventListener("input", renderProductos);
  filtroEstadoProductos.addEventListener("change", renderProductos);
  filtroEstadoPedidos.addEventListener("change", cargarPedidos);

  // Guardar producto (crear o editar)
  formProducto.addEventListener("submit", async (e) => {
    e.preventDefault();
    formError.textContent = "";

    if (subidasEnCurso > 0) {
      formError.textContent = "Esperá a que termine de subir la imagen.";
      return;
    }

    const imagenUrl = document.getElementById("prod-imagen").value.trim();
    if (!imagenUrl) {
      formError.textContent = "Subí una foto principal para la prenda.";
      return;
    }

    const id = document.getElementById("prod-id").value;
    const payload = {
      nombre: document.getElementById("prod-nombre").value.trim(),
      precio: Number(document.getElementById("prod-precio").value),
      stock: Number(document.getElementById("prod-stock").value),
      categoria: document.getElementById("prod-categoria").value,
      coleccion_id: document.getElementById("prod-coleccion").value || null,
      tags: document.getElementById("prod-tags").value.trim(),
      imagen: imagenUrl,
      imagen_hover: document.getElementById("prod-imagen-hover").value.trim() || imagenUrl,
      es_novedad: document.getElementById("prod-novedad").checked,
      activo: document.getElementById("prod-activo").checked,
      descripcion: document.getElementById("prod-descripcion").value.trim(),
    };

    try {
      if (id) {
        await api(`/api/admin/productos/${id}`, { method: "PUT", body: JSON.stringify(payload) });
        toast("Prenda actualizada");
      } else {
        await api("/api/admin/productos", { method: "POST", body: JSON.stringify(payload) });
        toast("Prenda creada");
      }
      cerrarModalProducto();
      await Promise.all([cargarResumen(), cargarProductos()]);
    } catch (err) {
      formError.textContent = err.message;
    }
  });

  // Acciones en tabla de productos
  tablaProductos.addEventListener("click", async (e) => {
    const btnEditar = e.target.closest("[data-editar-prod]");
    if (btnEditar) {
      const prod = productosCache.find((p) => p.id === Number(btnEditar.dataset.editarProd));
      if (prod) abrirModalProducto(prod);
      return;
    }

    const btnToggle = e.target.closest("[data-toggle-prod]");
    if (btnToggle) {
      const prod = productosCache.find((p) => p.id === Number(btnToggle.dataset.toggleProd));
      if (!prod) return;
      try {
        await api(`/api/admin/productos/${prod.id}`, {
          method: "PUT",
          body: JSON.stringify({ activo: prod.activo ? 0 : 1 }),
        });
        toast(prod.activo ? "Prenda ocultada de la tienda" : "Prenda activada en la tienda");
        await Promise.all([cargarResumen(), cargarProductos()]);
      } catch (err) {
        toast(err.message, true);
      }
    }
  });

  // Cambiar estado de pedido
  listaPedidos.addEventListener("change", async (e) => {
    const select = e.target.closest("[data-estado-pedido]");
    if (!select) return;
    const id = select.dataset.estadoPedido;
    try {
      await api(`/api/admin/pedidos/${id}/estado`, {
        method: "PATCH",
        body: JSON.stringify({ estado: select.value }),
      });
      toast(`Pedido #${id} actualizado a ${select.value.toUpperCase()}`);
      await Promise.all([cargarResumen(), cargarProductos(), cargarPedidos()]);
    } catch (err) {
      toast(err.message, true);
      cargarPedidos();
    }
  });

  // Cambiar rol de usuario
  tablaUsuarios.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-rol-usuario]");
    if (!btn || btn.disabled) return;
    const id = btn.dataset.rolUsuario;
    const rol = btn.dataset.nuevoRol;
    try {
      await api(`/api/admin/usuarios/${id}/rol`, {
        method: "PATCH",
        body: JSON.stringify({ rol }),
      });
      toast(`Rol actualizado a ${rol}`);
      await cargarUsuarios();
    } catch (err) {
      toast(err.message, true);
    }
  });

  // Verificación de acceso inicial
  async function iniciar() {
    const sesion = window.Autenticacion ? await window.Autenticacion.cargarSesion() : null;

    if (!sesion) {
      mostrarBloqueo(
        "Iniciá sesión como administrador",
        "Necesitás una cuenta con rol admin para acceder al panel de Scotch & Road.",
        `<a class="admin-btn admin-btn-primario" href="login.html?redirigir=admin.html">Ir al login</a>
         <a class="admin-btn" href="index.html">Volver a la tienda</a>`
      );
      return;
    }

    if (sesion.rol !== "admin") {
      mostrarBloqueo(
        "Acceso restringido",
        `Tu cuenta (${sesion.correo}) no tiene permisos de administrador.`,
        `<a class="admin-btn admin-btn-primario" href="index.html">Volver a la tienda</a>`
      );
      return;
    }

    adminActual = sesion;
    gate.hidden = true;
    contenido.hidden = false;

    try {
      await cargarTodo();
    } catch (err) {
      toast(err.message, true);
    }
  }

  iniciar();
})();
