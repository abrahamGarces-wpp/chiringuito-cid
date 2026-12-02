// Servicio de sesion: comprueba las credenciales del admin y limita los intentos fallidos.

const bcrypt = require('bcryptjs');

const MAX_FALLOS = 5;
const BLOQUEO_MS = 15 * 60 * 1000;
const fallosPorIp = new Map();

// Siempre se compara la contraseña, aunque el usuario no coincida, para tardar lo mismo en los dos casos
async function comprobarCredenciales(usuario, contrasena) {
    const hash = process.env.ADMIN_CONTRASENA_HASH ?? '';
    const contrasenaCorrecta = await bcrypt.compare(contrasena, hash);
    return usuario === process.env.ADMIN_USUARIO && contrasenaCorrecta;
}

function tiempoBloqueo(ip) {
    const registro = fallosPorIp.get(ip);
    if (!registro) return 0;
    return Math.max(0, registro.bloqueadoHasta - Date.now());
}

// Una ip se olvida cuando ya no esta bloqueada y su ultimo fallo tiene mas de BLOQUEO_MS.
// Sin esto la lista guardaria para siempre cada ip que alguna vez fallo, y creceria sin parar.
function olvidarIpsAntiguas(ahora) {
    for (const [ip, registro] of fallosPorIp) {
        if (registro.bloqueadoHasta <= ahora && ahora - registro.ultimoFallo > BLOQUEO_MS) fallosPorIp.delete(ip);
    }
}

// Al llegar a MAX_FALLOS seguidos se bloquea esa ip durante BLOQUEO_MS
function registrarFallo(ip) {
    const ahora = Date.now();
    olvidarIpsAntiguas(ahora);
    const registro = fallosPorIp.get(ip) ?? { fallos: 0, bloqueadoHasta: 0, ultimoFallo: 0 };
    registro.ultimoFallo = ahora;
    registro.fallos++;
    if (registro.fallos >= MAX_FALLOS) {
        registro.fallos = 0;
        registro.bloqueadoHasta = Date.now() + BLOQUEO_MS;
    }
    fallosPorIp.set(ip, registro);
}

function limpiarFallos(ip) {
    fallosPorIp.delete(ip);
}

module.exports = { comprobarCredenciales, tiempoBloqueo, registrarFallo, limpiarFallos };
