// Configuracion de la conexion a MySQL (pool de mysql2) usando las variables del .env.

const mysql = require('mysql2/promise');

// DB_SSL_CA: el certificado que da Aiven. Si esta, la conexion va cifrada y se comprueba que el servidor es Aiven.
// En local no se pone y se conecta sin cifrar, como siempre.
const pool = mysql.createPool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
    dateStrings: true,
    ssl: process.env.DB_SSL_CA ? { ca: process.env.DB_SSL_CA } : undefined
});

module.exports = pool;
