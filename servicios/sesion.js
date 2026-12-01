// Servicio de sesion: comprueba las credenciales del admin y limita los intentos fallidos.

const bcrypt = require('bcryptjs');   // libreria para comparar contrasenas con su hash

// constantes y memoria para el limite de intentos de login
const MAX_FALLOS = 5;   // fallos seguidos permitidos antes de bloquear
const BLOQUEO_MS = 15 * 60 * 1000;   // tiempo de bloqueo: 15 minutos en milisegundos
const fallosPorIp = new Map();   // guarda por cada ip sus fallos y hasta cuando esta bloqueada (se pierde al reiniciar)

// Siempre se compara la contraseña, aunque el usuario no coincida, para tardar lo mismo en los dos casos
// la usa la ruta post /api/sesion (login) de routes/sesion.js
async function comprobarCredenciales(usuario, contrasena){   // recibe lo que ha escrito el admin
    const hash = process.env.ADMIN_CONTRASENA_HASH ?? '';   // hash de la contrasena buena del .env (vacio si no esta)
    const contrasenaCorrecta = await bcrypt.compare(contrasena, hash);   // compara la contrasena escrita con el hash
    return usuario === process.env.ADMIN_USUARIO && contrasenaCorrecta;   // true solo si coinciden usuario y contrasena
}

// dice cuantos ms le quedan de bloqueo a una ip (0 si no esta bloqueada). la usa el login antes de comprobar
function tiempoBloqueo(ip){   // recibe la ip del que intenta entrar
    const registro = fallosPorIp.get(ip);   // busca los datos de esa ip
    if(!registro) return 0;   // si no ha fallado nunca, no hay bloqueo
    return Math.max(0, registro.bloqueadoHasta - Date.now());   // lo que falta hasta el fin del bloqueo, nunca negativo
}

// Al llegar a MAX_FALLOS seguidos se bloquea esa ip durante BLOQUEO_MS
// la usa el login cuando la contrasena esta mal
function registrarFallo(ip){   // recibe la ip que ha fallado
    const registro = fallosPorIp.get(ip) ?? {fallos: 0, bloqueadoHasta: 0};   // datos de la ip o unos nuevos a cero
    registro.fallos++;   // suma un fallo
    if(registro.fallos >= MAX_FALLOS){   // si ya llega al maximo de fallos
        registro.fallos = 0;   // reinicia la cuenta de fallos
        registro.bloqueadoHasta = Date.now() + BLOQUEO_MS;   // bloquea desde ahora durante 15 minutos
    }
    fallosPorIp.set(ip, registro);   // guarda los datos actualizados en el map
}

// borra los fallos de una ip. la usa el login cuando entra bien
function limpiarFallos(ip){   // recibe la ip
    fallosPorIp.delete(ip);   // quita la ip del map
}

module.exports = {comprobarCredenciales, tiempoBloqueo, registrarFallo, limpiarFallos};   // exportamos para routes/sesion.js
