// Logica del login: envia usuario y contraseña a la API y, si son correctos, vuelve a la pagina de la que venia.

const parametros = new URLSearchParams(location.search);
const aviso = document.getElementById('login-aviso');

const MOTIVOS = {
    caducada: 'Tu sesión ha caducado. Vuelve a iniciar sesión.',
    cerrada: 'Has cerrado sesión.'
};

// Solo rutas de esta web, igual que en el servidor
function volverSeguro() {
    const volver = parametros.get('volver');
    if (!volver || !volver.startsWith('/') || volver.startsWith('//') || volver.startsWith('/\\')) return '/admin.html';
    return volver;
}

function mostrarAviso(texto, tipo) {
    aviso.textContent = texto;
    aviso.className = `login-aviso login-aviso-${tipo}`;
    aviso.hidden = false;
}

// replace: asi el boton "atras" no vuelve al login
function irAVolver() {
    location.replace(volverSeguro());
}

const motivo = MOTIVOS[parametros.get('motivo')];
if (motivo) mostrarAviso(motivo, parametros.get('motivo') === 'cerrada' ? 'exito' : 'error');

document.getElementById('formulario-login').addEventListener('submit', async (evento) => {
    evento.preventDefault();
    const boton = evento.submitter;
    boton.disabled = true;

    try {
        const respuesta = await fetch('/api/sesion', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                usuario: document.getElementById('usuario').value,
                contrasena: document.getElementById('contrasena').value
            })
        });

        // 409: ya habia sesion (por ejemplo, iniciada en otra pestaña)
        if (respuesta.ok || respuesta.status === 409) return irAVolver();

        const datos = await respuesta.json();
        mostrarAviso(datos.mensaje, 'error');
        document.getElementById('contrasena').value = '';
    } catch {
        mostrarAviso('No se pudo conectar con el servidor', 'error');
    } finally {
        boton.disabled = false;
    }
});
