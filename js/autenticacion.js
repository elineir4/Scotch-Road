/* ===== Autenticación compartida (cuentas y sesión) =====
   Guarda las cuentas y la sesión en el navegador, sin servidor.
   Las contraseñas nunca se guardan en texto plano: se guarda una sal + su hash.
   Nota: al ser una demo sin backend, esto no reemplaza a una autenticación real de servidor. */
(function (global) {
    'use strict';

    const CLAVE_USUARIOS = 'user1234';
    const CLAVE_SESION = 'scotch-sesion';
    const MINIMO_CONTRASENA = 6;

    // Respaldo en memoria para navegadores que bloquean el almacenamiento (por ejemplo al abrir con file://).
    const respaldoMemoria = {};

    function obtenerAlmacenamiento(tipo) {
        try {
            const almacen = tipo === 'sesion' ? global.sessionStorage : global.localStorage;
            if (!almacen) return null;
            const clavePrueba = '__scotch_prueba__';
            almacen.setItem(clavePrueba, '1');
            almacen.removeItem(clavePrueba);
            return almacen;
        } catch (error) {
            return null;
        }
    }

    function leerTexto(clave) {
        const almacenLocal = obtenerAlmacenamiento('local');
        if (almacenLocal) {
            const valor = almacenLocal.getItem(clave);
            if (valor !== null) return valor;
        }

        const almacenSesion = obtenerAlmacenamiento('sesion');
        if (almacenSesion) {
            const valor = almacenSesion.getItem(clave);
            if (valor !== null) return valor;
        }

        return Object.prototype.hasOwnProperty.call(respaldoMemoria, clave) ? respaldoMemoria[clave] : null;
    }

    function escribirTexto(clave, valor, tipo) {
        respaldoMemoria[clave] = valor;

        const almacen = obtenerAlmacenamiento(tipo);
        if (almacen) almacen.setItem(clave, valor);

        // Evitar copias duplicadas y desactualizadas en el otro almacenamiento.
        const otroAlmacen = obtenerAlmacenamiento(tipo === 'sesion' ? 'local' : 'sesion');
        if (otroAlmacen) otroAlmacen.removeItem(clave);
    }

    function borrarTexto(clave) {
        delete respaldoMemoria[clave];
        ['local', 'sesion'].forEach((tipo) => {
            const almacen = obtenerAlmacenamiento(tipo);
            if (almacen) almacen.removeItem(clave);
        });
    }

    function leerJson(clave, valorPorDefecto) {
        const texto = leerTexto(clave);
        if (!texto) return valorPorDefecto;

        try {
            const valor = JSON.parse(texto);
            return valor === null || valor === undefined ? valorPorDefecto : valor;
        } catch (error) {
            return valorPorDefecto;
        }
    }

    function generarSal() {
        return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
    }

    // Hash determinista (mezcla FNV-1a + djb2) para no almacenar la contraseña tal cual.
    function calcularHash(texto) {
        let hashUno = 0x811c9dc5;
        let hashDos = 5381;

        for (let indice = 0; indice < texto.length; indice += 1) {
            const codigo = texto.charCodeAt(indice);
            hashUno ^= codigo;
            hashUno = Math.imul(hashUno, 0x01000193);
            hashDos = Math.imul(hashDos, 33) + codigo;
        }

        const parteUno = (hashUno >>> 0).toString(16).padStart(8, '0');
        const parteDos = (hashDos >>> 0).toString(16).padStart(8, '0');
        return `${parteUno}${parteDos}`;
    }

    function cifrarContrasena(contrasena, sal) {
        // Varias vueltas para encarecer un poco los intentos por fuerza bruta.
        let resultado = `${sal}::${contrasena}`;
        for (let vuelta = 0; vuelta < 1000; vuelta += 1) {
            resultado = calcularHash(`${sal}::${resultado}`);
        }
        return resultado;
    }

    function normalizarCorreo(correo) {
        return String(correo || '').trim().toLowerCase();
    }

    function validarCorreo(correo) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizarCorreo(correo));
    }

    function obtenerUsuarios() {
        const usuarios = leerJson(CLAVE_USUARIOS, []);
        return Array.isArray(usuarios) ? usuarios : [];
    }

    function guardarUsuarios(usuarios) {
        escribirTexto(CLAVE_USUARIOS, JSON.stringify(usuarios), 'local');
    }

    function buscarUsuario(correo) {
        const correoNormalizado = normalizarCorreo(correo);
        return obtenerUsuarios().find((usuario) => usuario.correo === correoNormalizado) || null;
    }

    function notificarCambio(sesion) {
        if (typeof global.dispatchEvent !== 'function' || typeof global.CustomEvent !== 'function') return;
        global.dispatchEvent(new global.CustomEvent('sesion-actualizada', { detail: sesion }));
    }

    function guardarSesion(usuario, recordar) {
        const sesion = {
            nombre: usuario.nombre,
            correo: usuario.correo,
            iniciada: new Date().toISOString(),
            recordar: Boolean(recordar)
        };

        escribirTexto(CLAVE_SESION, JSON.stringify(sesion), recordar ? 'local' : 'sesion');
        notificarCambio(sesion);
        return sesion;
    }

    function obtenerSesion() {
        const sesion = leerJson(CLAVE_SESION, null);
        if (!sesion || !sesion.correo) return null;
        return sesion;
    }

    function estaAutenticado() {
        return obtenerSesion() !== null;
    }

    function cerrarSesion() {
        borrarTexto(CLAVE_SESION);
        notificarCambio(null);
    }

    function registrar(datos) {
        const nombre = String(datos && datos.nombre ? datos.nombre : '').trim();
        const correo = normalizarCorreo(datos && datos.correo);
        const contrasena = String(datos && datos.contrasena ? datos.contrasena : '');
        const confirmarContrasena = String(datos && datos.confirmarContrasena !== undefined
            ? datos.confirmarContrasena
            : contrasena);

        if (!nombre || !correo || !contrasena || !confirmarContrasena) {
            return { ok: false, mensaje: 'Por favor completá todos los campos.' };
        }

        if (nombre.length < 3) {
            return { ok: false, mensaje: 'El nombre debe tener al menos 3 caracteres.' };
        }

        if (!validarCorreo(correo)) {
            return { ok: false, mensaje: 'El correo electrónico no es válido.' };
        }

        if (contrasena.length < MINIMO_CONTRASENA) {
            return { ok: false, mensaje: `La contraseña debe tener al menos ${MINIMO_CONTRASENA} caracteres.` };
        }

        if (contrasena !== confirmarContrasena) {
            return { ok: false, mensaje: 'Las contraseñas no coinciden.' };
        }

        if (buscarUsuario(correo)) {
            return { ok: false, mensaje: 'Ya existe una cuenta con ese correo. Iniciá sesión.' };
        }

        const sal = generarSal();
        const usuario = {
            nombre,
            correo,
            sal,
            contrasena: cifrarContrasena(contrasena, sal),
            creado: new Date().toISOString()
        };

        const usuarios = obtenerUsuarios();
        usuarios.push(usuario);
        guardarUsuarios(usuarios);

        return { ok: true, mensaje: 'Cuenta creada con éxito.', usuario: { nombre, correo } };
    }

    function iniciarSesion(datos) {
        const correo = normalizarCorreo(datos && datos.correo);
        const contrasena = String(datos && datos.contrasena ? datos.contrasena : '');
        const recordar = Boolean(datos && datos.recordar);

        if (!correo || !contrasena) {
            return { ok: false, mensaje: 'Por favor completá todos los campos.' };
        }

        if (!validarCorreo(correo)) {
            return { ok: false, mensaje: 'El correo electrónico no es válido.' };
        }

        const usuario = buscarUsuario(correo);

        if (!usuario || usuario.contrasena !== cifrarContrasena(contrasena, usuario.sal)) {
            return { ok: false, mensaje: 'Correo o contraseña incorrectos.' };
        }

        const sesion = guardarSesion(usuario, recordar);
        return { ok: true, mensaje: `¡Hola de nuevo, ${usuario.nombre}!`, usuario: sesion };
    }

    global.Autenticacion = {
        MINIMO_CONTRASENA,
        registrar,
        iniciarSesion,
        cerrarSesion,
        obtenerSesion,
        estaAutenticado,
        validarCorreo,
        obtenerUsuarios
    };
})(typeof window !== 'undefined' ? window : globalThis);
