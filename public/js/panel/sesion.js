// Panel del admin (2/6): sesion del admin. Peticiones a la API, caducidad por inactividad y volver a entrar.

// ---------- Sesion ----------

// Programa el aviso de caducidad con el tiempo que dice el servidor (no con la hora del ordenador)
function programarCaducidad(restanteMs) {
    clearTimeout(temporizadorSesion);
    temporizadorSesion = setTimeout(comprobarCaducidad, restanteMs + 500);
}

// Antes de avisar se pregunta al servidor: la sesion puede seguir viva por actividad en otra pestaña
async function comprobarCaducidad() {
    const estado = await (await fetch('/api/sesion')).json();
    if (estado.estado === ESTADO_SESION.ACTIVA) return programarCaducidad(estado.restanteMs);
    sesionPerdida(estado.estado, false);
}

// Hace la peticion y, si la sesion ya no vale (401), avisa y devuelve null
async function peticion(url, opciones = {}) {
    if (!sesionActiva) {
        sesionPerdida(ESTADO_SESION.SESION_CADUCADA, true);
        return null;
    }
    const respuesta = await fetch(url, opciones);
    if (respuesta.status === 401) {
        const datos = await respuesta.json();
        sesionPerdida(datos.codigo, true);
        return null;
    }
    const restante = respuesta.headers.get('X-Sesion-Restante');
    if (restante) {
        ultimoAvisoActividad = Date.now();
        programarCaducidad(Number(restante));
    }
    return respuesta;
}

// Antes de abrir un formulario o confirmar un borrado: comprueba la sesion (y cuenta como actividad)
async function comprobarSesion() {
    return (await peticion('/api/sesion/actividad', { method: 'POST' })) !== null;
}

/* Sesion caducada o cerrada: se oculta "Cerrar sesion", se guarda en memoria lo escrito en el
   formulario y se ofrece volver a entrar. Si se cierra el aviso sin pulsar el enlace, lo escrito se pierde */
function sesionPerdida(codigo, alHacerAlgo) {
    sesionActiva = false;
    clearTimeout(temporizadorSesion);
    botonCerrarSesion.hidden = true;

    if (dialogoFormulario.open) {
        borradorPendiente = leerFormulario();
        dialogoFormulario.close();
    }
    if (dialogoEliminar.open) dialogoEliminar.close();

    const motivo = codigo === ESTADO_SESION.SIN_SESION ? 'No has iniciado sesión' : 'Sesión caducada';
    const mensaje = alHacerAlgo ? `${motivo}, no se pudo completar la acción.` : `${motivo}.`;
    mostrarAlerta(mensaje, 'error', {
        texto: codigo === ESTADO_SESION.SIN_SESION ? '¿Quieres iniciar sesión?' : '¿Quieres volver a iniciar sesión?',
        accion: volverAIniciarSesion
    });
}

// Si ya hay sesion (por ejemplo, iniciada en otra pestaña) se reabre el formulario; si no, al login
async function volverAIniciarSesion() {
    const borrador = borradorPendiente;
    const estado = await (await fetch('/api/sesion')).json();

    if (estado.estado === ESTADO_SESION.ACTIVA) {
        sesionActiva = true;
        botonCerrarSesion.hidden = false;
        programarCaducidad(estado.restanteMs);
        if (borrador) abrirFormulario(borrador);
        return;
    }
    if (borrador) sessionStorage.setItem(CLAVE_BORRADOR, JSON.stringify(borrador));
    location.href = `/login.html?volver=${encodeURIComponent('/admin.html')}&motivo=caducada`;
}

// Escribir o hacer clic cuenta como actividad: se avisa al servidor como mucho una vez por minuto
function avisarActividad() {
    if (!sesionActiva || Date.now() - ultimoAvisoActividad < AVISO_ACTIVIDAD_MS) return;
    ultimoAvisoActividad = Date.now();
    peticion('/api/sesion/actividad', { method: 'POST' });
}

for (const evento of ['input', 'click', 'keydown']) {
    document.addEventListener(evento, avisarActividad);
}

botonCerrarSesion.addEventListener('click', async () => {
    sesionActiva = false;
    const respuesta = await fetch('/api/sesion', { method: 'DELETE' });
    if (respuesta.status === 401) return sesionPerdida((await respuesta.json()).codigo, true);
    location.replace('/login.html?motivo=cerrada');
});

async function iniciarSesionPanel() {
    const estado = await (await fetch('/api/sesion')).json();
    if (estado.estado !== ESTADO_SESION.ACTIVA) return sesionPerdida(estado.estado, false);
    document.getElementById('usuario-sesion').textContent = estado.usuario;
    programarCaducidad(estado.restanteMs);

    // Borrador guardado antes de ir al login: se recupera una sola vez
    const borrador = sessionStorage.getItem(CLAVE_BORRADOR);
    if (borrador) {
        sessionStorage.removeItem(CLAVE_BORRADOR);
        abrirFormulario(JSON.parse(borrador));
    }
}
