// Genera el hash de una contraseña para ADMIN_CONTRASENA_HASH del .env: npm run hash -- "mi contraseña"

const bcrypt = require('bcryptjs');

const contrasena = process.argv[2];
if (!contrasena) {
    console.error('Uso: npm run hash -- "mi contraseña"');
    process.exit(1);
}
console.log(bcrypt.hashSync(contrasena, 10));
