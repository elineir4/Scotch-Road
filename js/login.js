/* ===== Autenticación (Iniciar Sesión / Registro) ===== */
(function () {
    const pestanas = document.querySelectorAll('.pestana-autenticacion');
    const formularios = document.querySelectorAll('.formulario-autenticacion');

    if (!pestanas.length || !formularios.length) return;

    // Detectar parámetro URL para activar la pestaña correcta
    const parametros = new URLSearchParams(window.location.search);
    const modo = parametros.get('modo');

    if (modo === 'registro') {
        activarPestana('registro');
    } else {
        activarPestana('iniciar-sesion');
    }

    function activarPestana(nombrePestana) {
        pestanas.forEach((pestana) => {
            const esActiva = pestana.getAttribute('data-pestana') === nombrePestana;
            pestana.classList.toggle('activa', esActiva);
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
        });
    });

    // Formulario de inicio de sesión
    const formularioIniciarSesion = document.getElementById('formulario-iniciar-sesion');
    const mensajeIniciarSesion = document.getElementById('mensaje-iniciar-sesion');

    if (formularioIniciarSesion) {
        formularioIniciarSesion.addEventListener('submit', (evento) => {
            evento.preventDefault();

            const correo = document.getElementById('correo-iniciar-sesion').value.trim();
            const contrasena = document.getElementById('contrasena-iniciar-sesion').value.trim();

            if (!correo || !contrasena) {
                mostrarMensaje(mensajeIniciarSesion, 'Por favor completá todos los campos.', 'error');
                return;
            }

            if (!validarCorreo(correo)) {
                mostrarMensaje(mensajeIniciarSesion, 'El correo electrónico no es válido.', 'error');
                return;
            }

            mostrarMensaje(mensajeIniciarSesion, 'Iniciando sesión...', 'exito');
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 1500);
        });
    }

    // Formulario de registro
    const formularioRegistro = document.getElementById('formulario-registro');
    const mensajeRegistro = document.getElementById('mensaje-registro');

    if (formularioRegistro) {
        formularioRegistro.addEventListener('submit', (evento) => {
            evento.preventDefault();

            const nombre = document.getElementById('nombre-registro').value.trim();
            const correo = document.getElementById('correo-registro').value.trim();
            const contrasena = document.getElementById('contrasena-registro').value.trim();
            const confirmarContrasena = document.getElementById('confirmar-contrasena').value.trim();

            if (!nombre || !correo || !contrasena || !confirmarContrasena) {
                mostrarMensaje(mensajeRegistro, 'Por favor completá todos los campos.', 'error');
                return;
            }

            if (!validarCorreo(correo)) {
                mostrarMensaje(mensajeRegistro, 'El correo electrónico no es válido.', 'error');
                return;
            }

            if (contrasena.length < 6) {
                mostrarMensaje(mensajeRegistro, 'La contraseña debe tener al menos 6 caracteres.', 'error');
                return;
            }

            if(contrasena !== confirmarContrasena) {
                mostrarMensaje(mensajeRegistro, 'Las contraseñas no coinciden.', 'error');
                return;
            }

            mostrarMensaje(mensajeRegistro, 'Cuenta creada con éxito. Redirigiendo...', 'exito');
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 1500);


        });
    }

    function validarCorreo(correo) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo);
    }

    function mostrarMensaje(elemento, texto, tipo) {
        elemento.textContent = texto;
        elemento.className = 'mensaje-autenticacion';
        if (tipo) {
            elemento.classList.add(tipo);
        }
    }
})();