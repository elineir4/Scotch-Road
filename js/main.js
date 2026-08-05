/* ===== Carrusel (movimiento continuo con requestAnimationFrame) ===== */
(function () {
    const carrusel = document.querySelector('.carrusel');
    const pista = document.querySelector('.carrusel-pista');
    const diapositivas = document.querySelectorAll('.diapositiva');

    if (!pista || !diapositivas.length) return;

    const cantidadOriginal = diapositivas.length / 2;
    let posicion = 0;
    let velocidad = 5;
    let pausado = false;
    let anchoSlide = 0;

    function calcularAnchoSlide() {
        // Medir directamente el ancho de una diapositiva
        if (diapositivas[0]) {
            anchoSlide = diapositivas[0].offsetWidth;
        }
        // Fallback: calcular desde el ancho total de la pista
        if (!anchoSlide || anchoSlide <= 0) {
            anchoSlide = pista.offsetWidth / diapositivas.length;
        }
    }

    // Calcular inmediatamente, al cargar la página y al redimensionar
    calcularAnchoSlide();
    window.addEventListener('load', calcularAnchoSlide);
    window.addEventListener('resize', calcularAnchoSlide);
    // Recalcular después de un delay por si las imágenes tardan en cargar
    setTimeout(calcularAnchoSlide, 500);
    setTimeout(calcularAnchoSlide, 1500);

    if (carrusel) {
        carrusel.addEventListener('mouseenter', () => { pausado = true; });
        carrusel.addEventListener('mouseleave', () => { pausado = false; });
    }

    function animar() {
        if (!pausado && anchoSlide > 0) {
            posicion += velocidad;
            const puntoReset = anchoSlide * cantidadOriginal;

            if (posicion >= puntoReset) {
                posicion -= puntoReset;
            }

            pista.style.transform = `translateX(-${posicion}px)`;
        }
        requestAnimationFrame(animar);
    }

    requestAnimationFrame(animar);
})();

/* ===== Menú de usuario desplegable ===== */
(function () {
    const botonUsuario = document.getElementById('boton-usuario');
    const menuUsuario = document.getElementById('menu-usuario');

    if (!botonUsuario || !menuUsuario) return;

    botonUsuario.addEventListener('click', (evento) => {
        evento.stopPropagation();
        const estaActivo = menuUsuario.classList.toggle('activo');
        botonUsuario.setAttribute('aria-expanded', estaActivo ? 'true' : 'false');
    });

    // Cerrar el menú al hacer clic fuera
    document.addEventListener('click', (evento) => {
        if (!menuUsuario.contains(evento.target) && !botonUsuario.contains(evento.target)) {
            menuUsuario.classList.remove('activo');
            botonUsuario.setAttribute('aria-expanded', 'false');
        }
    });

    // Cerrar con tecla Escape
    document.addEventListener('keydown', (evento) => {
        if (evento.key === 'Escape') {
            menuUsuario.classList.remove('activo');
            botonUsuario.setAttribute('aria-expanded', 'false');
        }
    });
})();

/* ===== Búsqueda ===== */
(function () {
    const entradaBusqueda = document.getElementById('entrada-busqueda');
    const botonBuscar = document.querySelector('.boton-buscar');

    if (!entradaBusqueda || !botonBuscar) return;

    botonBuscar.addEventListener('click', () => {
        const termino = entradaBusqueda.value.trim().toLowerCase();
        if (termino) {
            alert(`Buscando: "${termino}"\nEsta funcionalidad estará disponible pronto.`);
            entradaBusqueda.value = '';
        }
    });

    entradaBusqueda.addEventListener('keypress', (evento) => {
        if (evento.key === 'Enter') {
            botonBuscar.click();
        }
    });
})();

/* ===== Carrito de compras ===== */
(function () {
    const botonCarrito = document.querySelector('.boton-carrito');
    const botonCerrarCarrito = document.getElementById('boton-cerrar-carrito');
    const sobreposicionCarrito = document.getElementById('sobreposicion-carrito');
    const panelCarrito = document.getElementById('panel-carrito');
    const contenidoCarrito = document.getElementById('contenido-carrito');
    const contadorCarrito = document.getElementById('contador-carrito');
    const subtotalCarrito = document.getElementById('subtotal-carrito');
    const envioCarrito = document.getElementById('envio-carrito');
    const totalCarrito = document.getElementById('total-carrito');

    let articulos = [];

    function formatearPrecio(precio) {
        return `$${precio.toLocaleString('es-AR')}`;
    }

    function calcularTotales() {
        let subtotal = 0;
        articulos.forEach((articulo) => {
            subtotal += articulo.precio * articulo.cantidad;
        });

        const envio = subtotal === 0 || subtotal >= 50000 ? 0 : 4500;

        subtotalCarrito.textContent = formatearPrecio(subtotal);
        envioCarrito.textContent = envio === 0 ? 'Gratis' : formatearPrecio(envio);
        totalCarrito.textContent = formatearPrecio(subtotal + envio);
    }

    function actualizarContador() {
        const totalArticulos = articulos.reduce((suma, articulo) => suma + articulo.cantidad, 0);
        contadorCarrito.textContent = totalArticulos;
    }

    function mostrarCarritoVacio() {
        contenidoCarrito.innerHTML = `
            <div class="carrito-vacio">
                <div class="icono-carrito-vacio">🛒</div>
                <p>Tu carrito está vacío</p>
                <p style="font-size:0.85rem; margin-top:8px;">Agregá productos para verlos acá.</p>
            </div>
        `;
    }

    function renderizarCarrito() {
        if (articulos.length === 0) {
            mostrarCarritoVacio();
            calcularTotales();
            actualizarContador();
            return;
        }

        contenidoCarrito.innerHTML = '';

        articulos.forEach((articulo, indice) => {
            const articuloElemento = document.createElement('div');
            articuloElemento.classList.add('articulo-carrito');
            articuloElemento.innerHTML = `
                <div class="articulo-imagen">
                    <img src="${articulo.imagen}" alt="${articulo.nombre}">
                </div>
                <div class="articulo-detalles">
                    <div>
                        <h4 class="articulo-nombre">${articulo.nombre}</h4>
                        <p class="articulo-precio">${formatearPrecio(articulo.precio)}</p>
                    </div>
                    <div class="articulo-controles">
                        <button type="button" class="boton-cantidad" data-accion="disminuir" data-indice="${indice}" aria-label="Disminuir cantidad">−</button>
                        <span class="cantidad-producto">${articulo.cantidad}</span>
                        <button type="button" class="boton-cantidad" data-accion="aumentar" data-indice="${indice}" aria-label="Aumentar cantidad">+</button>
                        <button type="button" class="boton-eliminar-articulo" data-accion="eliminar" data-indice="${indice}">Eliminar</button>
                    </div>
                </div>
            `;
            contenidoCarrito.appendChild(articuloElemento);
        });

        calcularTotales();
        actualizarContador();
    }

    function agregarArticulo(producto) {
        const articuloExistente = articulos.find((articulo) => articulo.id === producto.id);

        if (articuloExistente) {
            articuloExistente.cantidad += 1;
        } else {
            articulos.push({
                id: producto.id,
                nombre: producto.nombre,
                precio: producto.precio,
                imagen: producto.imagen,
                cantidad: 1
            });
        }

        renderizarCarrito();
        abrirCarrito();
    }

    function abrirCarrito() {
        panelCarrito.classList.add('activo');
        sobreposicionCarrito.classList.add('activo');
        document.body.style.overflow = 'hidden';
    }

    function cerrarCarrito() {
        panelCarrito.classList.remove('activo');
        sobreposicionCarrito.classList.remove('activo');
        document.body.style.overflow = '';
    }

    // Abrir carrito
    if (botonCarrito) {
        botonCarrito.addEventListener('click', abrirCarrito);
    }

    // Cerrar carrito
    if (botonCerrarCarrito) {
        botonCerrarCarrito.addEventListener('click', cerrarCarrito);
    }

    if (sobreposicionCarrito) {
        sobreposicionCarrito.addEventListener('click', cerrarCarrito);
    }

    // Cerrar con tecla Escape
    document.addEventListener('keydown', (evento) => {
        if (evento.key === 'Escape' && panelCarrito.classList.contains('activo')) {
            cerrarCarrito();
        }
    });

    // Botones de agregar al carrito
    document.querySelectorAll('.boton-agregar-carrito').forEach((boton) => {
        boton.addEventListener('click', (evento) => {
            evento.stopPropagation();
            const tarjeta = boton.closest('.tarjeta-producto');
            const producto = {
                id: tarjeta.getAttribute('data-id'),
                nombre: tarjeta.getAttribute('data-nombre'),
                precio: parseInt(tarjeta.getAttribute('data-precio'), 10),
                imagen: tarjeta.getAttribute('data-imagen')
            };
            agregarArticulo(producto);
        });
    });

    // Control de cantidades y eliminación
    contenidoCarrito.addEventListener('click', (evento) => {
        const boton = evento.target.closest('[data-accion]');
        if (!boton) return;

        const accion = boton.getAttribute('data-accion');
        const indice = parseInt(boton.getAttribute('data-indice'), 10);

        if (accion === 'aumentar') {
            articulos[indice].cantidad += 1;
        } else if (accion === 'disminuir') {
            articulos[indice].cantidad -= 1;
            if (articulos[indice].cantidad <= 0) {
                articulos.splice(indice, 1);
            }
        } else if (accion === 'eliminar') {
            articulos.splice(indice, 1);
        }

        renderizarCarrito();
    });

    // Finalizar compra
    const botonFinalizarCompra = document.querySelector('.boton-finalizar-compra');
    if (botonFinalizarCompra) {
        botonFinalizarCompra.addEventListener('click', () => {
            if (articulos.length === 0) {
                alert('Tu carrito está vacío. Agregá productos antes de finalizar la compra.');
                return;
            }
            alert('¡Gracias por tu compra! Esta funcionalidad estará disponible pronto.');
        });
    }

    // Inicializar
    renderizarCarrito();
})();