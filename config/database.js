// Configuracion de la conexion a MySQL (pool de mysql2) usando las variables del .env.

const mysql = require('mysql2/promise');

const pool = mysql.createPool({host: process.env.DB_HOST, port: process.env.DB_PORT, user: process.env.DB_USER, password: process.env.DB_PASS,
    database: process.env.DB_NAME, dateStrings: true});
    
module.exports = pool;

