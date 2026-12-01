// Genera el hash de una contraseña para ADMIN_CONTRASENA_HASH del .env: npm run hash -- "mi contraseña"

const bcrypt = require('bcryptjs');   // libreria para crear hashes de contrasenas

// script de consola: se ejecuta a mano, no lo usa el servidor
const contrasena = process.argv[2];   // la contrasena es el primer argumento que se escribe tras el comando
if(!contrasena){   // si no se ha escrito ninguna
    console.error('Uso: npm run hash -- "mi contraseña"');   // explica como se usa
    process.exit(1);   // termina el programa con codigo de error
}
console.log(bcrypt.hashSync(contrasena, 12));   // crea el hash con 12 rondas (coste) y lo muestra para copiarlo al .env
