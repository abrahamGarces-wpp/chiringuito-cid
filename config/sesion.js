// Configuracion de las sesiones del admin: se guardan en la tabla "sesiones" de MySQL.

const session = require('express-session');
const MySQLStore = require('express-mysql-session')(session);
const pool = require('./database');

const UN_DIA_MS = 24 * 60 * 60 * 1000;

if (!process.env.SESSION_SECRET) throw new Error('Falta SESSION_SECRET en el .env');

// La sesion caducada se guarda un dia para poder avisar de que ha caducado
const almacen = new MySQLStore({ expiration: UN_DIA_MS, schema: { tableName: 'sesiones' } }, pool);

const sesion = session({
    name: 'chiringuito.sid',
    secret: process.env.SESSION_SECRET,
    store: almacen,
    resave: false,
    saveUninitialized: false,
    rolling: true,
    cookie: { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: UN_DIA_MS }
});

module.exports = sesion;
