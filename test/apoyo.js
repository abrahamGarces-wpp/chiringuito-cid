// Prepara la app para las pruebas sin MySQL: cambia la capa de datos por una lista en memoria
// y el almacen de sesiones por uno en memoria. Se carga antes que la app (require cache).

const path = require('path');
const bcrypt = require('bcryptjs');
const session = require('express-session');

const CONTRASENA = 'contrasena-de-prueba';
process.env.ADMIN_USUARIO = 'admin';
process.env.ADMIN_CONTRASENA_HASH = bcrypt.hashSync(CONTRASENA, 4);
process.env.SESSION_SECRET = 'secreto-de-prueba';
process.env.SESION_MINUTOS = '30';

// Conciertos en memoria, con las mismas funciones que datos/conciertos.js
const conciertos = new Map();
let siguienteId = 1;
const datosFalsos = {
    async listarConciertos() {
        return [...conciertos.values()].sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora));
    },
    async obtenerConciertoPorId(id) {
        return conciertos.get(Number(id)) ?? null;
    },
    async crearConcierto(concierto) {
        const id = siguienteId++;
        conciertos.set(id, {
            ...concierto,
            id,
            precio: concierto.precio ?? 0,
            destacado: concierto.destacado ?? false
        });
        return id;
    },
    async modificarConcierto(id, concierto) {
        if (!conciertos.has(Number(id))) return false;
        conciertos.set(Number(id), { ...concierto, id: Number(id) });
        return true;
    },
    async eliminarConcierto(id) {
        return conciertos.delete(Number(id));
    }
};

const sesionEnMemoria = session({
    name: 'chiringuito.sid',
    secret: process.env.SESSION_SECRET,
    store: new session.MemoryStore(),
    resave: false,
    saveUninitialized: false,
    rolling: true,
    cookie: { httpOnly: true, sameSite: 'lax', maxAge: 24 * 60 * 60 * 1000 }
});

function sustituir(modulo, exportado) {
    const ruta = require.resolve(path.join(__dirname, '..', modulo));
    require.cache[ruta] = { id: ruta, filename: ruta, loaded: true, exports: exportado };
}
sustituir('datos/conciertos', datosFalsos);
sustituir('config/sesion', sesionEnMemoria);

// Vacia la lista entre pruebas
function reiniciarDatos() {
    conciertos.clear();
    siguienteId = 1;
}

// Un concierto valido con fecha futura; se puede cambiar cualquier campo
function conciertoValido(cambios = {}) {
    return {
        artista: 'Banda de Prueba',
        fecha: '2099-07-15',
        hora: '22:00',
        descripcion: 'Concierto inventado para las pruebas',
        estilo: 'Rock',
        precio: 10,
        imagen_url: 'https://example.com/imagen.webp',
        instagram: '',
        facebook: '',
        youtube: '',
        destacado: false,
        ...cambios
    };
}

module.exports = { CONTRASENA, reiniciarDatos, conciertoValido };
