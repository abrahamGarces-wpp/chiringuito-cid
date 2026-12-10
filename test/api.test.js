// La API de punta a punta: peticiones HTTP de verdad contra la app, con los datos en memoria.

const { test, describe, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { CONTRASENA, reiniciarDatos, conciertoValido } = require('./apoyo');
const app = require('../app');
const { limpiarFallos } = require('../servicios/sesion');

// Una peticion hecha desde una pagina de esta web: el navegador la marca con Sec-Fetch-Site
function web() {
    return request.agent(app).set('Sec-Fetch-Site', 'same-origin');
}

// Un "navegador" que guarda la cookie de sesion entre peticiones, ya con el login hecho
async function adminConSesion() {
    const agente = web();
    await agente.post('/api/sesion').send({ usuario: 'admin', contrasena: CONTRASENA }).expect(200);
    return agente;
}

beforeEach(() => {
    reiniciarDatos();
    limpiarFallos('::ffff:127.0.0.1');
    limpiarFallos('127.0.0.1');
    limpiarFallos('::1');
});

describe('lectura publica de conciertos', () => {
    test('la lista empieza vacia', async () => {
        const res = await web().get('/api/conciertos').expect(200);
        assert.deepEqual(res.body, []);
    });
    test('un concierto que no existe da 404', async () => {
        const res = await web().get('/api/conciertos/999').expect(404);
        assert.equal(res.body.mensaje, 'Ese concierto no existe');
    });
    test('una ruta de la API que no existe da 404 en JSON', async () => {
        await web().get('/api/nada').expect(404).expect('Content-Type', /json/);
    });
});

describe('la API solo responde a esta web', () => {
    test('escribir la direccion en la barra del navegador da 403', async () => {
        const res = await request(app).get('/api/conciertos').set('Sec-Fetch-Site', 'none').expect(403);
        assert.equal(res.body.mensaje, 'Acceso no permitido');
    });
    test('otra web no puede usarla', async () => {
        await request(app)
            .get('/api/conciertos')
            .set('Sec-Fetch-Site', 'cross-site')
            .set('Origin', 'https://otra-web.com')
            .expect(403);
        await request(app).post('/api/sesion').set('Origin', 'https://otra-web.com').send({}).expect(403);
    });
    test('una peticion sin cabeceras de navegador (curl, Postman) da 403', async () => {
        await request(app).get('/api/conciertos').expect(403);
    });
    test('un navegador antiguo desde una pagina de esta web si puede', async () => {
        await request(app)
            .get('/api/conciertos')
            .set('Host', 'elcid.test')
            .set('Referer', 'https://elcid.test/conciertos.html')
            .expect(200);
    });
});

describe('paginas', () => {
    test('una direccion que no existe da la pagina 404 de la web', async () => {
        for (const ruta of ['/no-existe', '/a/b/c']) {
            const res = await request(app).get(ruta).expect(404).expect('Content-Type', /html/);
            assert.match(res.text, /Esta página no existe/, ruta);
        }
    });
    test('las paginas llevan las cabeceras de seguridad', async () => {
        const res = await request(app).get('/index.html').expect(200);
        const csp = res.headers['content-security-policy'];
        assert.match(csp, /script-src 'self' https:\/\/cdn\.jsdelivr\.net/);
        assert.match(csp, /img-src 'self' data: https:/);
        assert.equal(res.headers['x-content-type-options'], 'nosniff');
    });
});

describe('sin sesion no se puede modificar nada', () => {
    test('crear, editar y borrar piden sesion', async () => {
        for (const peticion of [
            web().post('/api/conciertos').send(conciertoValido()),
            web().put('/api/conciertos/1').send(conciertoValido()),
            web().delete('/api/conciertos/1')
        ]) {
            const res = await peticion.expect(401);
            assert.equal(res.body.codigo, 'SIN_SESION');
        }
    });
    test('el panel manda al login', async () => {
        const res = await request(app).get('/admin.html').expect(302);
        assert.equal(res.headers.location, '/login.html?volver=%2Fadmin.html');
    });
});

describe('inicio y cierre de sesion', () => {
    test('con credenciales malas da 401', async () => {
        const res = await web().post('/api/sesion').send({ usuario: 'admin', contrasena: 'mal' }).expect(401);
        assert.equal(res.body.codigo, 'CREDENCIALES_INCORRECTAS');
    });
    test('sin datos da 400', async () => {
        const res = await web().post('/api/sesion').send({ usuario: '  ' }).expect(400);
        assert.equal(res.body.codigo, 'DATOS_INCOMPLETOS');
    });
    test('un JSON mal escrito da 400 y no rompe el servidor', async () => {
        await web().post('/api/sesion').set('Content-Type', 'application/json').send('{mal').expect(400);
    });
    test('tras 5 fallos bloquea con 429', async () => {
        for (let i = 0; i < 5; i++) {
            await web().post('/api/sesion').send({ usuario: 'admin', contrasena: 'mal' }).expect(401);
        }
        const res = await web().post('/api/sesion').send({ usuario: 'admin', contrasena: CONTRASENA }).expect(429);
        assert.equal(res.body.codigo, 'DEMASIADOS_INTENTOS');
    });
    test('con sesion se ve el estado y el panel', async () => {
        const admin = await adminConSesion();
        const res = await admin.get('/api/sesion').expect(200);
        assert.equal(res.body.estado, 'ACTIVA');
        assert.equal(res.body.usuario, 'admin');
        await admin.get('/admin.html').expect(200);
    });
    test('no deja iniciar sesion dos veces', async () => {
        const admin = await adminConSesion();
        const res = await admin.post('/api/sesion').send({ usuario: 'admin', contrasena: CONTRASENA }).expect(409);
        assert.equal(res.body.codigo, 'SESION_YA_INICIADA');
    });
    test('al cerrar sesion se pierde el acceso', async () => {
        const admin = await adminConSesion();
        await admin.delete('/api/sesion').expect(200);
        await admin.post('/api/conciertos').send(conciertoValido()).expect(401);
    });
});

describe('CRUD con sesion', () => {
    test('crea un concierto y aparece en la lista', async () => {
        const admin = await adminConSesion();
        const res = await admin.post('/api/conciertos').send(conciertoValido()).expect(201);
        const lista = await web().get('/api/conciertos').expect(200);
        assert.equal(lista.body.length, 1);
        assert.equal(lista.body[0].id, res.body.creado);
        assert.equal(lista.body[0].instagram, null);
    });
    test('un concierto mal rellenado da 400 con la lista de errores', async () => {
        const admin = await adminConSesion();
        const res = await admin
            .post('/api/conciertos')
            .send(conciertoValido({ fecha: '2099-02-31', precio: -5 }))
            .expect(400);
        assert.deepEqual(
            res.body.errores.sort(),
            ['El precio tiene que ser entre 0 y 9999.99 (maximo 2 decimales)', 'La fecha no existe'].sort()
        );
    });
    test('edita un concierto', async () => {
        const admin = await adminConSesion();
        const { body } = await admin.post('/api/conciertos').send(conciertoValido()).expect(201);
        await admin
            .put(`/api/conciertos/${body.creado}`)
            .send(conciertoValido({ artista: 'Otra Banda' }))
            .expect(200);
        const res = await web().get(`/api/conciertos/${body.creado}`).expect(200);
        assert.equal(res.body.artista, 'Otra Banda');
    });
    test('editar o borrar uno que no existe da 404', async () => {
        const admin = await adminConSesion();
        await admin.put('/api/conciertos/999').send(conciertoValido()).expect(404);
        await admin.delete('/api/conciertos/999').expect(404);
    });
    test('borra un concierto', async () => {
        const admin = await adminConSesion();
        const { body } = await admin.post('/api/conciertos').send(conciertoValido()).expect(201);
        await admin.delete(`/api/conciertos/${body.creado}`).expect(200);
        await web().get(`/api/conciertos/${body.creado}`).expect(404);
    });
    test('cada peticion con sesion renueva el tiempo restante', async () => {
        const admin = await adminConSesion();
        const res = await admin.post('/api/sesion/actividad').expect(204);
        assert.equal(res.headers['x-sesion-restante'], String(30 * 60 * 1000));
    });
});
