(async function () {
  const contenedor = document.querySelector(".contenedor-productos");
  const pagina = window.location.pathname.split("/").pop().toLowerCase() || "index.html";
  const params = new URLSearchParams(window.location.search);

  // Agregar filtros secundarios en productos.html
  const barraFiltros = document.querySelector(".filtros-laterales");
  if (barraFiltros) {
    const filtrosAdicionales = [
      ["jeans", "Jeans"],
      ["cargo", "Cargo"],
      ["camperas", "Camperas"],
      ["buzos", "Buzos"],
      ["gorras", "Gorras"],
    ];
    filtrosAdicionales.forEach(([valor, etiqueta]) => {
      if (!barraFiltros.querySelector(`[data-filtro="${valor}"]`)) {
        const boton = document.createElement("button");
        boton.type = "button";
        boton.className = "boton-filtro";
        boton.dataset.filtro = valor;
        boton.textContent = etiqueta;
        barraFiltros.appendChild(boton);
      }
    });
  }

  async function cargarProductos(filtros = {}) {
    if (!contenedor) return;

    const query = new URLSearchParams();
    if (filtros.q) query.set("q", filtros.q);
    if (filtros.categoria && filtros.categoria !== "todo") query.set("categoria", filtros.categoria);
    if (filtros.coleccion) query.set("coleccion", filtros.coleccion);
    if (pagina === "novedades.html") query.set("novedad", "1");
    if (pagina === "index.html") query.set("limite", "5");

    try {
      const res = await fetch(`/api/productos?${query.toString()}`);
      if (!res.ok) throw new Error("Error al cargar productos");
      const productos = await res.json();

      if (!productos.length) {
        contenedor.innerHTML = `<p style="padding:2rem;">No encontramos prendas con ese filtro.</p>`;
        return;
      }

      contenedor.innerHTML = productos
        .map((p) => `
          <article class="tarjeta-producto"
            data-id="${p.id}"
            data-categoria="${p.categoria} ${p.tags || ""}"
            data-nombre="${p.nombre}"
            data-precio="${p.precio}"
            data-stock="${p.stock}"
            data-imagen="${p.imagen}"
            data-imagen-hover="${p.imagen_hover || p.imagen}">
            ${p.es_novedad ? '<span class="etiqueta-nuevo">NUEVO</span>' : ""}
            <div class="producto-imagen"><img src="${p.imagen}" alt="${p.nombre}"></div>
            <div class="producto-info">
              <h3 class="producto-nombre">${p.nombre}</h3>
              <p class="producto-precio">$${p.precio.toLocaleString("es-AR")}</p>
              <button type="button" class="boton-agregar-carrito" ${p.stock <= 0 ? "disabled" : ""}>
                ${p.stock <= 0 ? "Sin stock" : "Agregar al carrito"}
              </button>
            </div>
          </article>
        `)
        .join("");
    } catch (err) {
      console.error(err);
    }
  }

  // Buscador real
  const input = document.getElementById("entrada-busqueda");
  const btn = document.querySelector(".boton-buscar");
  if (input && btn) {
    if (params.get("q")) input.value = params.get("q");

    const buscar = () => {
      const q = input.value.trim();
      if (pagina !== "productos.html") {
        window.location.href = q ? `productos.html?q=${encodeURIComponent(q)}` : "productos.html";
      } else {
        cargarProductos({ q });
      }
    };

    btn.addEventListener("click", buscar);
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        buscar();
      }
    });
  }

  // Filtros laterales en productos.html (delegación para incluir los agregados dinámicamente)
  if (barraFiltros) {
    barraFiltros.addEventListener("click", (e) => {
      const boton = e.target.closest("[data-filtro]");
      if (!boton) return;
      barraFiltros.querySelectorAll("[data-filtro]").forEach((b) => b.classList.toggle("activo", b === boton));
      cargarProductos({ categoria: boton.dataset.filtro });
    });
  }

  await cargarProductos({
    q: params.get("q"),
    coleccion: params.get("coleccion"),
    categoria: params.get("categoria"),
  });

  // Exponer para recargar stock después de una compra
  window.recargarCatalogo = () =>
    cargarProductos({
      q: input?.value.trim() || params.get("q"),
      coleccion: params.get("coleccion"),
    });
})();
