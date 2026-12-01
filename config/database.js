// Configuracion de la conexion a MySQL (pool de mysql2) usando las variables del .env.

const mysql = require('mysql2/promise');   // libreria mysql2 en su version con promesas (para usar await)

/* creamos un pool: un grupo de conexiones que se reutilizan.
   los datos salen del .env y las fechas llegan como texto 'aaaa-mm-dd' y no como objeto date */
const pool = mysql.createPool({host: process.env.DB_HOST, port: process.env.DB_PORT, user: process.env.DB_USER, password: process.env.DB_PASS,   // servidor, puerto, usuario y contrasena de mysql
    database: process.env.DB_NAME, dateStrings: true});   // nombre de la base de datos y fechas como texto
    
module.exports = pool;   // lo exportamos para usarlo en datos/conciertos.js y config/sesion.js

