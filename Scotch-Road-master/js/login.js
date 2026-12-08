/* ===== Autenticación (Iniciar Sesión / Registro) ===== */
(function () {
    const pestanas = document.querySelectorAll('.pestana-autenticacion');
    const formularios = document.querySelectorAll('.formulario-autenticacion');

    if (!pestanas.length || !formularios.length) return;

    if (!window.Autenticacion) {
        console.error('No se pudo cargar js/autenticacion.js: el acceso no funcionará.');
        return;
    }

    const autenticacion = window.Autenticacion;
    const RETARDO_REDIRECCION = 900;

    // Detectar parámetro URL para activar la pestaña correcta
    const parametros = new URLSearchParams(window.location.search);
    const modo = parametros.get('modo');
    const paginaActual = window.location.pathname.split('/').pop().toLowerCase();
    const destino = obtenerDestino();

    if (modo === 'registro' || (!modo && paginaActual === 'register.html')) {
        activarPestana('registro');
    } else {
        activarPestana('iniciar-sesion');
    }

    // Si ya hay una sesión abierta (o cuando termina de cargarse desde /api/me), mostrar aviso.
    function verificarSesionActiva() {
        const sesionActiva = autenticacion.obtenerSesion();
        if (sesionActiva) {
            mostrarAvisoSesionActiva(sesionActiva);
        }
    }
    verificarSesionActiva();
    window.addEventListener('sesion-actualizada', verificarSesionActiva);

    function obtenerDestino() {
        const solicitado = parametros.get('redirigir');
        // Sólo se aceptan páginas internas del sitio para evitar redirecciones externas.
        if (solicitado && /^[a-z0-9_-]+\.html$/i.test(solicitado)) {
            return solicitado;
        }
        return 'index.html';
    }

    function activarPestana(nombrePestana) {
        pestanas.forEach((pestana) => {
            const esActiva = pestana.getAttribute('data-pestana') === nombrePestana;
            pestana.classList.toggle('activa', esActiva);
            pestana.setAttribute('aria-selected', String(esActiva));
        });

        formularios.forEach((formulario) => {
            const esActivo = formulario.id === `formulario-${nombrePestana}`;
            formulario.classList.toggle('activo', esActivo);
        });
    }

    // Eventos de las pestañas
    pestanas.forEach((pestana) => {
        pestana.addEventListener('click', () => {
            activarPestana(pestana.getAttribute('data-pestana'));
            limpiarMensajes();
        });
    });

    // Enlaces internos para cambiar de formulario ("Crear una cuenta" / "Ya tengo una cuenta")
    document.querySelectorAll('.enlace-cambiar-pestana').forEach((enlace) => {
        enlace.addEventListener('click', () => {
            activarPestana(enlace.getAttribute('data-pestana'));
            limpiarMensajes();
        });
    });

    // Formulario de inicio de sesión
    const formularioIniciarSesion = document.getElementById('formulario-iniciar-sesion');
    const mensajeIniciarSesion = document.getElementById('mensaje-iniciar-sesion');

    if (formularioIniciarSesion) {
        formularioIniciarSesion.addEventListener('submit', async (evento) => {
            evento.preventDefault();

            const correo = document.getElementById('correo-iniciar-sesion').value;
            const contrasena = document.getElementById('contrasena-iniciar-sesion').value;
            const casillaRecordar = document.getElementById('recordarme');

            const resultado = await autenticacion.iniciarSesion({
                correo,
                contrasena,
                recordar: casillaRecordar ? casillaRecordar.checked : false
            });

            if (!resultado.ok) {
                mostrarMensaje(mensajeIniciarSesion, resultado.mensaje, 'error');
                return;
            }

            mostrarMensaje(mensajeIniciarSesion, `${resultado.mensaje} Redirigiendo...`, 'exito');
            bloquearFormulario(formularioIniciarSesion);
            redirigir();
        });
    }

    // Formulario de registro
    const formularioRegistro = document.getElementById('formulario-registro');
    const mensajeRegistro = document.getElementById('mensaje-registro');

    if (formularioRegistro) {
        formularioRegistro.addEventListener('submit', async (evento) => {
            evento.preventDefault();

            const nombre = document.getElementById('nombre-registro').value;
            const correo = document.getElementById('correo-registro').value;
            const contrasena = document.getElementById('contrasena-registro').value;
            const confirmarContrasena = document.getElementById('confirmar-contrasena').value;

            const resultado = await autenticacion.registrar({
                nombre,
                correo,
                contrasena,
                confirmarContrasena
            });

            if (!resultado.ok) {
                mostrarMensaje(mensajeRegistro, resultado.mensaje, 'error');
                return;
            }

            mostrarMensaje(mensajeRegistro, `${resultado.mensaje} Redirigiendo...`, 'exito');
            bloquearFormulario(formularioRegistro);
            redirigir();
        });
    }

    function redirigir() {
        setTimeout(() => {
            window.location.href = destino;
        }, RETARDO_REDIRECCION);
    }

    function bloquearFormulario(formulario) {
        formulario.querySelectorAll('input, button').forEach((campo) => {
            campo.disabled = true;
        });
    }

    function limpiarMensajes() {
        [mensajeIniciarSesion, mensajeRegistro].forEach((elemento) => {
            mostrarMensaje(elemento, '', null);
        });
    }

    function mostrarAvisoSesionActiva(sesion) {
        const contenedor = document.querySelector('.contenedor-autenticacion');
        if (!contenedor || document.getElementById('aviso-sesion-activa')) return;

        const aviso = document.createElement('div');
        aviso.className = 'aviso-sesion-activa';
        aviso.id = 'aviso-sesion-activa';
        aviso.innerHTML = `
            <p class="texto-sesion-activa">Ya iniciaste sesión como <strong></strong>.</p>
            <div class="acciones-sesion-activa">
                <a class="boton-sesion-activa" href="${destino}">Continuar</a>
                <button type="button" class="boton-sesion-activa secundario" id="boton-cerrar-sesion-acceso">Cerrar sesión</button>
            </div>
        `;
        // El nombre se asigna como texto para no interpretarlo como HTML.
        aviso.querySelector('strong').textContent = sesion.nombre || sesion.correo;
        contenedor.prepend(aviso);

        document.getElementById('boton-cerrar-sesion-acceso').addEventListener('click', async () => {
            await autenticacion.cerrarSesion();
            aviso.remove();
        });
    }

    function mostrarMensaje(elemento, texto, tipo) {
        if (!elemento) return;
        elemento.textContent = texto;
        elemento.className = 'mensaje-autenticacion';
        if (tipo) {
            elemento.classList.add(tipo);
        }
    }
})();