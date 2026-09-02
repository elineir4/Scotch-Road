/* ===== Navegación debajo del cintillo ===== */
(function () {
    const encabezado = document.querySelector('.encabezado');
    const cintillo = document.querySelector('.banner-promociones');
    const enlaces = encabezado?.querySelector('.enlaces-navegacion');
    const enlaceInicio = enlaces?.querySelector('a[href="index.html"]');
    const enlaceColecciones = Array.from(enlaces?.querySelectorAll('a') || [])
        .find((enlace) => enlace.textContent.trim() === 'Colecciones');
    const acceso = encabezado?.querySelector('.contenedor-usuario-lateral');
    const botonTema = encabezado?.querySelector('.boton-tema');

    if (!encabezado) return;

    if (cintillo) cintillo.insertAdjacentElement('afterend', encabezado);
    if (enlaces && enlaceInicio && acceso) enlaces.insertBefore(acceso, enlaceInicio);
    if (enlaceColecciones && botonTema) enlaceColecciones.insertAdjacentElement('afterend', botonTema);
})();

/* ===== Tema claro / oscuro ===== */
(function () {
    const botonTema = document.querySelector('.boton-tema');
    if (!botonTema) return;

    const iconoSol = `
        <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="4"></circle>
            <path d="M12 2v2.5M12 19.5V22M4.93 4.93l1.77 1.77M17.3 17.3l1.77 1.77M2 12h2.5M19.5 12H22M4.93 19.07l1.77-1.77M17.3 6.7l1.77-1.77"></path>
        </svg>
    `;

    const iconoLuna = `
        <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M21 12.8A8.5 8.5 0 0 1 11.2 3a8.5 8.5 0 1 0 9.8 9.8Z"></path>
        </svg>
    `;

    const aplicarTema = (esClaro) => {
        document.body.classList.toggle('tema-claro', esClaro);
        botonTema.setAttribute('aria-pressed', String(esClaro));
        botonTema.innerHTML = esClaro ? iconoLuna : iconoSol;
        botonTema.setAttribute('aria-label', esClaro ? 'Activar tema oscuro' : 'Activar tema claro');
    };

    let temaGuardado = null;
    try {
        temaGuardado = localStorage.getItem('tema');
    } catch (error) {
        // El selector funciona aunque el navegador no permita almacenamiento local.
    }

    aplicarTema(temaGuardado === 'claro');

    botonTema.addEventListener('click', () => {
        const esClaro = !document.body.classList.contains('tema-claro');
        aplicarTema(esClaro);
        try {
            localStorage.setItem('tema', esClaro ? 'claro' : 'oscuro');
        } catch (error) {
            // No se requiere almacenamiento para aplicar el tema durante esta visita.
        }
    });
})();

/* ===== Cintillo de promociones continuo ===== */
(function () {
    const cintillo = document.querySelector('.cintillo-promocion');
    const textoPromocion = cintillo?.querySelector('.texto-promocion');

    if (!cintillo || !textoPromocion) return;

    const copiaPromocion = textoPromocion.cloneNode(true);
    copiaPromocion.setAttribute('aria-hidden', 'true');
    cintillo.appendChild(copiaPromocion);
})();

/* ===== Carrusel (movimiento continuo con requestAnimationFrame) ===== */
(function () {
    const carrusel = document.querySelector('.carrusel');
    const pista = document.querySelector('.carrusel-pista');
    const diapositivas = document.querySelectorAll('.diapositiva');

    if (!pista || !diapositivas.length || diapositivas.length < 2) return;

    const originales = Array.from(diapositivas);
    // Añadir overlay difuminado a los originales antes de clonar
    originales.forEach((diapositiva) => {
        const overlay = document.createElement('div');
        overlay.className = 'centro-difuminado';
        diapositiva.appendChild(overlay);
    });

    // Clonar las diapositivas para crear el loop contínuo
    originales.forEach((diapositiva) => {
        const clon = diapositiva.cloneNode(true);
        pista.appendChild(clon);
    });

    const slidesTotales = document.querySelectorAll('.diapositiva');
    let posicion = 0;
    let velocidad = 4;
    let pausado = false;
    let puntoReset = 0;

    function calcularPuntoReset() {
        const anchoCarrusel = carrusel ? carrusel.clientWidth : 0;

        if (anchoCarrusel > 0 && slidesTotales.length > 0) {
            puntoReset = pista.scrollWidth / 2;
        } else {
            puntoReset = pista.scrollWidth / 2;
        }

        if (!puntoReset || slidesTotales.length <= 0) {
            puntoReset = 0;
        }
    }

    calcularPuntoReset();
    window.addEventListener('load', calcularPuntoReset);
    window.addEventListener('resize', calcularPuntoReset);
    setTimeout(calcularPuntoReset, 500);
    setTimeout(calcularPuntoReset, 1500);

    function animar() {
        if (!pausado && puntoReset > 0) {
            posicion += velocidad;

            if (posicion >= puntoReset) {
                posicion = 0;
            }

            pista.style.transform = `translate3d(-${posicion}px, 0, 0)`;
        }
        requestAnimationFrame(animar);
    }

    requestAnimationFrame(animar);
})();

/* ===== Acceso / sesión del icono de usuario ===== */
(function () {
    const botonUsuario = document.getElementById('boton-usuario-lateral');
    const contenedorUsuario = botonUsuario?.closest('.contenedor-usuario-lateral');

    if (!botonUsuario || !contenedorUsuario) return;

    const autenticacion = window.Autenticacion;
    const paginaActual = window.location.pathname.split('/').pop().toLowerCase() || 'index.html';
    const esPaginaAcceso = paginaActual === 'login.html' || paginaActual === 'register.html';

    // Sin el módulo de autenticación el icono mantiene el comportamiento simple de ir al acceso.
    if (!autenticacion) {
        botonUsuario.addEventListener('click', () => {
            window.location.href = 'login.html?modo=iniciar-sesion';
        });
        return;
    }

    const menu = document.createElement('div');
    menu.className = 'menu-usuario-lateral';
    menu.id = 'menu-usuario-lateral';
    menu.hidden = true;
    menu.innerHTML = `
        <p class="menu-usuario-nombre"></p>
        <p class="menu-usuario-correo"></p>
        <button type="button" class="menu-usuario-accion" id="boton-cerrar-sesion">Cerrar sesión</button>
    `;
    contenedorUsuario.appendChild(menu);

    const nombreMenu = menu.querySelector('.menu-usuario-nombre');
    const correoMenu = menu.querySelector('.menu-usuario-correo');
    const botonCerrarSesion = menu.querySelector('#boton-cerrar-sesion');

    function cerrarMenu() {
        menu.classList.remove('activo');
        menu.hidden = true;
        botonUsuario.setAttribute('aria-expanded', 'false');
    }

    function abrirMenu() {
        menu.hidden = false;
        menu.classList.add('activo');
        botonUsuario.setAttribute('aria-expanded', 'true');
    }

    function irAlAcceso() {
        const redireccion = esPaginaAcceso ? '' : `&redirigir=${encodeURIComponent(paginaActual)}`;
        window.location.href = `login.html?modo=iniciar-sesion${redireccion}`;
    }

    function actualizarEstado() {
        const sesion = autenticacion.obtenerSesion();

        if (sesion) {
            const nombre = sesion.nombre || sesion.correo;
            botonUsuario.classList.add('con-sesion');
            botonUsuario.setAttribute('aria-label', `Cuenta de ${nombre}`);
            botonUsuario.title = `Sesión iniciada como ${nombre}`;
            nombreMenu.textContent = nombre;
            correoMenu.textContent = sesion.correo;
        } else {
            botonUsuario.classList.remove('con-sesion');
            botonUsuario.setAttribute('aria-label', 'Ir al acceso');
            botonUsuario.title = 'Iniciar sesión';
            nombreMenu.textContent = '';
            correoMenu.textContent = '';
            cerrarMenu();
        }
    }

    botonUsuario.addEventListener('click', (evento) => {
        evento.stopPropagation();

        if (!autenticacion.estaAutenticado()) {
            irAlAcceso();
            return;
        }

        if (menu.classList.contains('activo')) {
            cerrarMenu();
        } else {
            abrirMenu();
        }
    });

    botonCerrarSesion.addEventListener('click', () => {
        autenticacion.cerrarSesion();
        cerrarMenu();
        if (esPaginaAcceso) {
            window.location.reload();
        }
    });

    document.addEventListener('click', (evento) => {
        if (!contenedorUsuario.contains(evento.target)) cerrarMenu();
    });

    document.addEventListener('keydown', (evento) => {
        if (evento.key === 'Escape') cerrarMenu();
    });

    window.addEventListener('sesion-actualizada', actualizarEstado);

    actualizarEstado();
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

/* ===== Filtros del catálogo ===== */
(function () {
    const barraFiltros = document.querySelector('.filtros-laterales');
    const filtrosAdicionales = [
        ['jeans', 'Jeans'],
        ['cargo', 'Cargo'],
        ['camperas', 'Camperas'],
        ['buzos', 'Buzos'],
        ['gorras', 'Gorras']
    ];

    if (barraFiltros) {
        filtrosAdicionales.forEach(([valor, etiqueta]) => {
            const boton = document.createElement('button');
            boton.type = 'button';
            boton.className = 'boton-filtro';
            boton.dataset.filtro = valor;
            boton.textContent = etiqueta;
            barraFiltros.appendChild(boton);
        });
    }

    const filtros = document.querySelectorAll('[data-filtro]');
    const productos = document.querySelectorAll('.tarjeta-producto[data-categoria]');

    if (!filtros.length || !productos.length) return;

    const categoriasExtra = {
        1: 'cargo',
        2: 'camperas',
        3: 'gorras',
        5: 'jeans',
        6: 'camperas',
        9: 'buzos',
        12: 'camperas'
    };

    productos.forEach((producto) => {
        const categoria = categoriasExtra[producto.dataset.id];
        if (categoria) producto.dataset.categoria += ` ${categoria}`;
    });

    filtros.forEach((filtro) => {
        filtro.addEventListener('click', () => {
            const categoria = filtro.dataset.filtro;

            filtros.forEach((boton) => boton.classList.toggle('activo', boton === filtro));
            productos.forEach((producto) => {
                producto.hidden = categoria !== 'todo' && !producto.dataset.categoria.split(' ').includes(categoria);
            });
        });
    });
})();

/* ===== Hover de imagen en tarjetas ===== */
(function () {
    const tarjetas = document.querySelectorAll('.tarjeta-producto');

    tarjetas.forEach((tarjeta) => {
        const imagen = tarjeta.querySelector('.producto-imagen img');
        const imagenBase = imagen ? imagen.getAttribute('src') : '';
        const imagenHover = tarjeta.getAttribute('data-imagen-hover');

        if (!imagen || !imagenBase || !imagenHover) return;

        tarjeta.addEventListener('mouseenter', () => {
            imagen.setAttribute('src', imagenHover);
        });

        tarjeta.addEventListener('mouseleave', () => {
            imagen.setAttribute('src', imagenBase);
        });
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
            if (botonCarrito) {
                botonCarrito.classList.remove('visible');
            }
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
        if (botonCarrito) {
            botonCarrito.classList.add('visible');
        }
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

    // Checkout
    let checkoutModal = document.body.querySelector('.checkout-modal');

    if (!checkoutModal) {
        checkoutModal = document.createElement('div');
        checkoutModal.className = 'checkout-modal';
        checkoutModal.setAttribute('aria-hidden', 'true');
        checkoutModal.innerHTML = `
            <div class="checkout-panel" role="dialog" aria-modal="true" aria-labelledby="checkout-title">
                <div class="checkout-header">
                    <h2 class="checkout-title" id="checkout-title">Checkout</h2>
                    <button type="button" class="checkout-cerrar" aria-label="Cerrar checkout">&times;</button>
                </div>
                <div class="checkout-body">
                    <form class="checkout-formulario" id="form-checkout" novalidate>
                        <div class="checkout-grupo">
                            <h3>Datos personales</h3>
                            <div class="checkout-grid">
                                <div class="checkout-field">
                                    <label for="checkout-nombre">Nombre</label>
                                    <input id="checkout-nombre" name="nombre" type="text" placeholder="Tu nombre" required>
                                </div>
                                <div class="checkout-field">
                                    <label for="checkout-apellido">Apellido</label>
                                    <input id="checkout-apellido" name="apellido" type="text" placeholder="Tu apellido" required>
                                </div>
                                <div class="checkout-field full">
                                    <label for="checkout-email">Email</label>
                                    <input id="checkout-email" name="email" type="email" placeholder="mail@ejemplo.com" required>
                                </div>
                            </div>
                        </div>

                        <div class="checkout-grupo">
                            <h3>Entrega</h3>
                            <div class="checkout-grid">
                                <div class="checkout-field full">
                                    <label for="checkout-direccion">Dirección</label>
                                    <input id="checkout-direccion" name="direccion" type="text" placeholder="Calle, número, barrio" required>
                                </div>
                                <div class="checkout-field">
                                    <label for="checkout-localidad">Localidad</label>
                                    <input id="checkout-localidad" name="localidad" type="text" placeholder="Córdoba" required>
                                </div>
                                <div class="checkout-field">
                                    <label for="checkout-cp">Código postal</label>
                                    <input id="checkout-cp" name="codigoPostal" type="text" placeholder="5000" required>
                                </div>
                            </div>
                        </div>

                        <div class="checkout-grupo">
                            <h3>Pago</h3>
                            <div class="checkout-grid">
                                <div class="checkout-field full">
                                    <label for="checkout-tarjeta">Número de tarjeta</label>
                                    <input id="checkout-tarjeta" name="tarjeta" type="text" inputmode="numeric" placeholder="1234 5678 9012 3456" required>
                                </div>
                                <div class="checkout-field">
                                    <label for="checkout-vencimiento">Vencimiento</label>
                                    <input id="checkout-vencimiento" name="vencimiento" type="text" placeholder="MM/AA" required>
                                </div>
                                <div class="checkout-field">
                                    <label for="checkout-cvv">CVV</label>
                                    <input id="checkout-cvv" name="cvv" type="password" inputmode="numeric" placeholder="123" required>
                                </div>
                            </div>
                        </div>
                    </form>

                    <aside class="checkout-resumen" aria-label="Resumen del pedido">
                        <h3 class="checkout-title" style="font-size:0.8rem;">Resumen</h3>
                        <div class="checkout-lista" id="checkout-lista"></div>
                        <div class="checkout-totales">
                            <div class="checkout-linea"><span>Subtotal</span><span id="checkout-subtotal">$0</span></div>
                            <div class="checkout-linea"><span>Envío</span><span id="checkout-envio">$0</span></div>
                            <div class="checkout-linea total"><span>Total</span><span id="checkout-total">$0</span></div>
                        </div>
                        <button type="submit" form="form-checkout" class="checkout-submit">Confirmar pedido</button>
                        <div class="checkout-message" id="checkout-message" aria-live="polite"></div>
                    </aside>
                </div>
            </div>
        `;
        document.body.appendChild(checkoutModal);
    }

    const checkoutLista = document.getElementById('checkout-lista');
    const checkoutSubtotal = document.getElementById('checkout-subtotal');
    const checkoutEnvio = document.getElementById('checkout-envio');
    const checkoutTotal = document.getElementById('checkout-total');
    const checkoutMessage = document.getElementById('checkout-message');
    const checkoutForm = document.getElementById('form-checkout');
    const cerrarCheckoutButton = checkoutModal.querySelector('.checkout-cerrar');

    function renderizarCheckout() {
        if (!checkoutLista) return;

        checkoutLista.innerHTML = articulos.map((articulo) => `
            <div class="checkout-item">
                <div class="checkout-item-imagen">
                    <img src="${articulo.imagen}" alt="${articulo.nombre}">
                </div>
                <div class="checkout-item-info">
                    <p class="checkout-item-nombre">${articulo.nombre}</p>
                    <p class="checkout-item-meta">Cantidad: ${articulo.cantidad} · ${formatearPrecio(articulo.precio)}</p>
                </div>
                <strong>${formatearPrecio(articulo.precio * articulo.cantidad)}</strong>
            </div>
        `).join('');

        const subtotal = articulos.reduce((sum, articulo) => sum + articulo.precio * articulo.cantidad, 0);
        const envio = subtotal === 0 || subtotal >= 50000 ? 0 : 4500;
        const total = subtotal + envio;

        checkoutSubtotal.textContent = formatearPrecio(subtotal);
        checkoutEnvio.textContent = envio === 0 ? 'Gratis' : formatearPrecio(envio);
        checkoutTotal.textContent = formatearPrecio(total);
    }

    function abrirCheckout() {
        if (!articulos.length) {
            alert('Tu carrito está vacío. Agregá productos antes de finalizar la compra.');
            return;
        }

        renderizarCheckout();
        checkoutModal.classList.add('activo');
        checkoutModal.setAttribute('aria-hidden', 'false');
        cerrarCarrito();
        document.body.style.overflow = 'hidden';
        checkoutMessage.textContent = '';
        checkoutMessage.className = 'checkout-message';
    }

    function cerrarCheckout() {
        checkoutModal.classList.remove('activo');
        checkoutModal.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
    }

    if (cerrarCheckoutButton) {
        cerrarCheckoutButton.addEventListener('click', cerrarCheckout);
    }

    checkoutModal.addEventListener('click', (evento) => {
        if (evento.target === checkoutModal) {
            cerrarCheckout();
        }
    });

    if (checkoutForm) {
        checkoutForm.addEventListener('submit', (evento) => {
            evento.preventDefault();

            const campos = checkoutForm.querySelectorAll('input[required]');
            let tieneErrores = false;

            campos.forEach((campo) => {
                if (!campo.value.trim()) {
                    campo.focus();
                    tieneErrores = true;
                }
            });

            if (tieneErrores) {
                checkoutMessage.textContent = 'Completá todos los campos para continuar.';
                checkoutMessage.className = 'checkout-message error';
                return;
            }

            checkoutMessage.textContent = '¡Pedido confirmado! Te enviaremos la factura y la confirmación a tu email.';
            checkoutMessage.className = 'checkout-message success';

            setTimeout(() => {
                articulos = [];
                renderizarCarrito();
                cerrarCheckout();
            }, 1800);
        });
    }

    document.addEventListener('keydown', (evento) => {
        if (evento.key === 'Escape') {
            if (checkoutModal.classList.contains('activo')) {
                cerrarCheckout();
            } else if (panelCarrito.classList.contains('activo')) {
                cerrarCarrito();
            }
        }
    });

    // Finalizar compra
    const botonFinalizarCompra = document.querySelector('.boton-finalizar-compra');
    if (botonFinalizarCompra) {
        botonFinalizarCompra.addEventListener('click', abrirCheckout);
    }

    // Inicializar
    renderizarCarrito();
})();
