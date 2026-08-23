/* Prueba manual del módulo de autenticación (no forma parte del sitio). */
const fs = require('fs');
const vm = require('vm');

function crearAlmacen() {
    const datos = new Map();
    return {
        getItem: (clave) => (datos.has(clave) ? datos.get(clave) : null),
        setItem: (clave, valor) => datos.set(clave, String(valor)),
        removeItem: (clave) => datos.delete(clave),
        _datos: datos
    };
}

const eventos = [];
const contexto = {
    localStorage: crearAlmacen(),
    sessionStorage: crearAlmacen(),
    console,
    dispatchEvent: (evento) => eventos.push(evento),
    CustomEvent: class CustomEvent {
        constructor(tipo, opciones) {
            this.type = tipo;
            this.detail = opciones && opciones.detail;
        }
    }
};
contexto.window = contexto;
vm.createContext(contexto);
vm.runInContext(fs.readFileSync('js/autenticacion.js', 'utf8'), contexto);

const auth = contexto.Autenticacion;
let fallos = 0;

function verificar(descripcion, condicion) {
    if (condicion) {
        console.log(`  OK   ${descripcion}`);
    } else {
        fallos += 1;
        console.log(`  FALLA ${descripcion}`);
    }
}

console.log('Registro:');
verificar('rechaza campos vacíos', auth.registrar({}).mensaje === 'Por favor completá todos los campos.');
verificar('rechaza correo inválido', !auth.registrar({ nombre: 'Ana Pérez', correo: 'ana', contrasena: '123456', confirmarContrasena: '123456' }).ok);
verificar('rechaza contraseña corta', !auth.registrar({ nombre: 'Ana Pérez', correo: 'ana@mail.com', contrasena: '123', confirmarContrasena: '123' }).ok);
verificar('rechaza contraseñas distintas', !auth.registrar({ nombre: 'Ana Pérez', correo: 'ana@mail.com', contrasena: '123456', confirmarContrasena: '654321' }).ok);

const alta = auth.registrar({ nombre: 'Ana Pérez', correo: ' Ana@Mail.com ', contrasena: 'secreta123', confirmarContrasena: 'secreta123' });
verificar('crea la cuenta', alta.ok === true);
verificar('normaliza el correo', auth.obtenerUsuarios()[0].correo === 'ana@mail.com');
verificar('no guarda la contraseña en texto plano', auth.obtenerUsuarios()[0].contrasena !== 'secreta123');
verificar('rechaza correo duplicado', !auth.registrar({ nombre: 'Otra Ana', correo: 'ana@mail.com', contrasena: 'secreta123', confirmarContrasena: 'secreta123' }).ok);

console.log('Inicio de sesión:');
verificar('rechaza contraseña incorrecta', auth.iniciarSesion({ correo: 'ana@mail.com', contrasena: 'mala' }).mensaje === 'Correo o contraseña incorrectos.');
verificar('rechaza usuario inexistente', !auth.iniciarSesion({ correo: 'nadie@mail.com', contrasena: 'secreta123' }).ok);
verificar('sin sesión antes de entrar', auth.estaAutenticado() === false);

const acceso = auth.iniciarSesion({ correo: 'ANA@mail.com', contrasena: 'secreta123', recordar: true });
verificar('acepta credenciales válidas', acceso.ok === true);
verificar('deja la sesión activa', auth.estaAutenticado() === true);
verificar('guarda el nombre en la sesión', auth.obtenerSesion().nombre === 'Ana Pérez');
verificar('con recordar usa localStorage', contexto.localStorage.getItem('scotch-sesion') !== null);
verificar('con recordar no usa sessionStorage', contexto.sessionStorage.getItem('scotch-sesion') === null);
verificar('emite evento sesion-actualizada', eventos.some((evento) => evento.type === 'sesion-actualizada' && evento.detail));

auth.cerrarSesion();
verificar('cierra la sesión', auth.estaAutenticado() === false);

auth.iniciarSesion({ correo: 'ana@mail.com', contrasena: 'secreta123', recordar: false });
verificar('sin recordar usa sessionStorage', contexto.sessionStorage.getItem('scotch-sesion') !== null);
verificar('sin recordar no usa localStorage', contexto.localStorage.getItem('scotch-sesion') === null);
verificar('las cuentas siguen en localStorage', contexto.localStorage.getItem('scotch-usuarios') !== null);

console.log('Persistencia entre páginas (recarga del script):');
const eventos2 = [];
const contexto2 = {
    localStorage: contexto.localStorage,
    sessionStorage: contexto.sessionStorage,
    console,
    dispatchEvent: (evento) => eventos2.push(evento),
    CustomEvent: contexto.CustomEvent
};
contexto2.window = contexto2;
vm.createContext(contexto2);
vm.runInContext(fs.readFileSync('js/autenticacion.js', 'utf8'), contexto2);
verificar('mantiene la sesión al cambiar de página', contexto2.Autenticacion.estaAutenticado() === true);
verificar('mantiene las cuentas al cambiar de página', contexto2.Autenticacion.obtenerUsuarios().length === 1);
verificar('permite iniciar sesión en otra página', contexto2.Autenticacion.iniciarSesion({ correo: 'ana@mail.com', contrasena: 'secreta123' }).ok === true);

console.log(fallos === 0 ? '\nTODAS LAS PRUEBAS PASARON' : `\n${fallos} PRUEBA(S) FALLARON`);
process.exit(fallos === 0 ? 0 : 1);
