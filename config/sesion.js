// Configuracion de las sesiones del admin: se guardan en la tabla "sesiones" de MySQL.

const session = require('express-session');   // libreria de sesiones para express
const MySQLStore = require('express-mysql-session')(session);   // almacen para guardar las sesiones en mysql
const pool = require('./database');   // la conexion a mysql de config/database.js

const UN_DIA_MS = 24 * 60 * 60 * 1000;   // un dia en milisegundos (horas * minutos * segundos * 1000)

if(!process.env.SESSION_SECRET) throw new Error('Falta SESSION_SECRET en el .env');   // sin secreto no se puede firmar la cookie, asi que paramos el servidor

// La sesion caducada se guarda un dia para poder avisar de que ha caducado
const almacen = new MySQLStore({expiration: UN_DIA_MS, schema: {tableName: 'sesiones'}}, pool);   // guarda las sesiones en la tabla sesiones y las borra al dia

// middleware de sesion que se usa en index.js con app.use(sesion)
const sesion = session({   // creamos el middleware con estas opciones
    name: 'chiringuito.sid',   // nombre de la cookie en el navegador
    secret: process.env.SESSION_SECRET,   // clave para firmar la cookie y que no se pueda falsificar
    store: almacen,   // donde se guardan las sesiones (mysql)
    resave: false,   // no vuelve a guardar la sesion si no ha cambiado
    saveUninitialized: false,   // no crea sesion hasta que se guarde algo (hasta el login)
    rolling: true,   // en cada respuesta se renueva la caducidad de la cookie
    cookie: {httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: UN_DIA_MS}   // cookie no accesible desde js, no se manda desde otras webs, solo https en produccion y dura un dia
});

module.exports = sesion;   // lo exportamos para index.js
