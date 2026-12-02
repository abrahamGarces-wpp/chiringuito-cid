// Credenciales del admin, bloqueo por intentos fallidos y redirecciones del login.

const { test, describe, beforeEach, mock } = require('node:test');
const assert = require('node:assert/strict');
const { CONTRASENA } = require('./apoyo');
const { comprobarCredenciales, tiempoBloqueo, registrarFallo, limpiarFallos } = require('../servicios/sesion');
const { estadoSesion, protegerAdmin, redirigirSiHaySesion, INACTIVIDAD_MS } = require('../middlewares/sesion');

describe('comprobarCredenciales', () => {
    test('acepta el usuario y la contraseña correctos', async () => {
        assert.equal(await comprobarCredenciales('admin', CONTRASENA), true);
    });
    test('rechaza una contraseña incorrecta', async () => {
        assert.equal(await comprobarCredenciales('admin', 'otra'), false);
    });
    test('rechaza un usuario incorrecto aunque la contraseña sea buena', async () => {
        assert.equal(await comprobarCredenciales('otro', CONTRASENA), false);
    });
});

describe('bloqueo por intentos fallidos', () => {
    const IP = '10.0.0.1';
    beforeEach(() => limpiarFallos(IP));

    test('con 4 fallos todavia no bloquea', () => {
        for (let i = 0; i < 4; i++) registrarFallo(IP);
        assert.equal(tiempoBloqueo(IP), 0);
    });
    test('al quinto fallo bloquea unos 15 minutos', () => {
        for (let i = 0; i < 5; i++) registrarFallo(IP);
        const espera = tiempoBloqueo(IP);
        assert.ok(espera > 14 * 60 * 1000 && espera <= 15 * 60 * 1000, String(espera));
    });
    test('el bloqueo de una ip no afecta a otra', () => {
        for (let i = 0; i < 5; i++) registrarFallo(IP);
        assert.equal(tiempoBloqueo('10.0.0.2'), 0);
    });
    test('los fallos de hace mas de 15 minutos se olvidan', t => {
        mock.timers.enable({ apis: ['Date'], now: Date.parse('2099-01-01T10:00:00Z') });
        t.after(() => mock.timers.reset());
        for (let i = 0; i < 4; i++) registrarFallo(IP);
        mock.timers.tick(16 * 60 * 1000);
        registrarFallo('10.0.0.9'); // cualquier fallo nuevo hace limpieza
        registrarFallo(IP);
        assert.equal(tiempoBloqueo(IP), 0);
    });
    test('un login correcto borra los fallos', () => {
        for (let i = 0; i < 4; i++) registrarFallo(IP);
        limpiarFallos(IP);
        registrarFallo(IP);
        assert.equal(tiempoBloqueo(IP), 0);
    });
});

// Peticion y respuesta de mentira, con lo justo para los middlewares
function peticion({
    usuario,
    ultimaActividad,
    query = {},
    referer,
    host = 'localhost:3000',
    url = '/admin.html'
} = {}) {
    return {
        session: { usuario, ultimaActividad },
        query,
        originalUrl: url,
        get: cabecera => ({ Referer: referer, Host: host })[cabecera]
    };
}
function respuesta() {
    return {
        redirigidoA: null,
        cabeceras: {},
        redirect(ruta) {
            this.redirigidoA = ruta;
        },
        set(nombre, valor) {
            this.cabeceras[nombre] = valor;
        }
    };
}

describe('estadoSesion', () => {
    test('sin usuario no hay sesion', () => {
        assert.equal(estadoSesion(peticion()), 'SIN_SESION');
    });
    test('con actividad reciente esta activa', () => {
        assert.equal(estadoSesion(peticion({ usuario: 'admin', ultimaActividad: Date.now() })), 'ACTIVA');
    });
    test('pasado el tiempo de inactividad caduca', () => {
        const ultimaActividad = Date.now() - INACTIVIDAD_MS - 1000;
        assert.equal(estadoSesion(peticion({ usuario: 'admin', ultimaActividad })), 'SESION_CADUCADA');
    });
});

describe('protegerAdmin', () => {
    test('sin sesion manda al login recordando a donde volver', () => {
        const res = respuesta();
        protegerAdmin(peticion(), res, () => assert.fail('no deberia pasar'));
        assert.equal(res.redirigidoA, '/login.html?volver=%2Fadmin.html');
    });
    test('con la sesion caducada avisa del motivo', () => {
        const res = respuesta();
        const req = peticion({ usuario: 'admin', ultimaActividad: Date.now() - INACTIVIDAD_MS - 1000 });
        protegerAdmin(req, res, () => assert.fail('no deberia pasar'));
        assert.equal(res.redirigidoA, '/login.html?volver=%2Fadmin.html&motivo=caducada');
    });
    test('con sesion deja pasar y pide no guardar la pagina en cache', () => {
        const res = respuesta();
        let paso = false;
        protegerAdmin(peticion({ usuario: 'admin', ultimaActividad: Date.now() }), res, () => (paso = true));
        assert.equal(paso, true);
        assert.equal(res.cabeceras['Cache-Control'], 'no-store');
    });
});

describe('redirigirSiHaySesion', () => {
    const conSesion = extra => peticion({ usuario: 'admin', ultimaActividad: Date.now(), ...extra });

    test('sin sesion enseña el login', () => {
        let paso = false;
        redirigirSiHaySesion(peticion(), respuesta(), () => (paso = true));
        assert.equal(paso, true);
    });
    test('con sesion vuelve a la pagina indicada en "volver"', () => {
        const res = respuesta();
        redirigirSiHaySesion(conSesion({ query: { volver: '/admin.html' } }), res, () => {});
        assert.equal(res.redirigidoA, '/admin.html');
    });
    test('no deja que "volver" mande a otra web', () => {
        for (const volver of ['//otra-web.com', 'https://otra-web.com', '/\\otra-web.com']) {
            const res = respuesta();
            redirigirSiHaySesion(conSesion({ query: { volver } }), res, () => {});
            assert.equal(res.redirigidoA, '/', volver);
        }
    });
    test('sin "volver" usa la pagina anterior si es de esta web', () => {
        const res = respuesta();
        redirigirSiHaySesion(conSesion({ referer: 'http://localhost:3000/conciertos.html?x=1' }), res, () => {});
        assert.equal(res.redirigidoA, '/conciertos.html?x=1');
    });
    test('si la pagina anterior es de otra web, a la home', () => {
        const res = respuesta();
        redirigirSiHaySesion(conSesion({ referer: 'https://otra-web.com/' }), res, () => {});
        assert.equal(res.redirigidoA, '/');
    });
});
