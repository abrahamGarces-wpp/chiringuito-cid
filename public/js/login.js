// Logica del login: envia usuario y contraseña a la API y, si son correctos, vuelve a la pagina de la que venia.

const parametros = new URLSearchParams(location.search);   // lee los parametros de la url (?volver=...&motivo=...)
const aviso = document.getElementById('login-aviso');   // el parrafo donde salen los avisos

const MOTIVOS = {   // texto de cada motivo por el que se llega al login
    caducada: 'Tu sesión ha caducado. Vuelve a iniciar sesión.',   // viene del panel con la sesion caducada
    cerrada: 'Has cerrado sesión.'   // viene de cerrar sesion
};

// Solo rutas de esta web, igual que en el servidor
function esRutaPropia(ruta) {   // misma regla que middlewares/sesion.js
    return typeof ruta === 'string' && ruta.startsWith('/') && !ruta.startsWith('//') && !ruta.startsWith('/\\');   // empieza por / pero no por // ni /\
}

// Pagina de la que se viene: la de "volver", si no la anterior y si no la home
function volverSeguro() {   // la usa irAVolver
    const volver = parametros.get('volver');   // lo que venga en ?volver=
    if (esRutaPropia(volver)) return volver;   // si es de esta web, esa
    if (document.referrer) {   // si no, la pagina anterior (si la hay)
        const anterior = new URL(document.referrer);   // convierte la direccion anterior en un objeto url
        if (anterior.origin === location.origin && anterior.pathname !== '/login.html') return anterior.pathname + anterior.search;   // solo si es de esta web y no es el propio login
    }
    return '/';   // si no se sabe de donde viene, a la home
}

function mostrarAviso(texto, tipo) {   // pinta un aviso de error o de exito encima del formulario
    aviso.textContent = texto;   // pone el texto
    aviso.className = `login-aviso login-aviso-${tipo} alert ${tipo === 'exito' ? 'alert-success' : 'alert-danger'}`;   // clases para el color (las de alert son de bootstrap)
    aviso.hidden = false;   // lo hace visible
}

// replace: asi el boton "atras" no vuelve al login
function irAVolver() {   // despues de entrar
    location.replace(volverSeguro());   // va a la pagina de origen sin dejar el login en el historial
}

const motivo = MOTIVOS[parametros.get('motivo')];   // busca el texto del motivo de la url (undefined si no hay)
if (motivo) mostrarAviso(motivo, parametros.get('motivo') === 'cerrada' ? 'exito' : 'error');   // cerrada en verde, caducada en rojo

document.getElementById('formulario-login').addEventListener('submit', async (evento) => {   // al pulsar entrar
    evento.preventDefault();   // evita que el form recargue la pagina
    const boton = evento.submitter;   // el boton que se ha pulsado
    boton.disabled = true;   // lo desactiva para no enviar dos veces

    try {   // si no hay conexion salta al catch
        const respuesta = await fetch('/api/sesion', {   // post /api/sesion de routes/sesion.js
            method: 'POST',   // iniciar sesion
            headers: { 'Content-Type': 'application/json' },   // el body va en json
            body: JSON.stringify({   // convierte el objeto en texto json
                usuario: document.getElementById('usuario').value,   // lo escrito en usuario
                contrasena: document.getElementById('contrasena').value   // lo escrito en contrasena
            })
        });

        // 409: ya habia sesion (por ejemplo, iniciada en otra pestaña)
        if (respuesta.ok || respuesta.status === 409) return irAVolver();   // entra bien, o ya tenia sesion: a la pagina de origen

        const datos = await respuesta.json();   // lee el error que manda el servidor
        mostrarAviso(datos.mensaje, 'error');   // lo muestra
        document.getElementById('contrasena').value = '';   // vacia la contrasena para volver a escribirla
    } catch {   // el servidor no responde
        mostrarAviso('No se pudo conectar con el servidor', 'error');   // aviso de conexion
    } finally {   // pase lo que pase
        boton.disabled = false;   // vuelve a activar el boton
    }
});
