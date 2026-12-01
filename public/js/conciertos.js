// Logica del front: pedira los conciertos a la API y los mostrara en la pagina.

let todosLosConciertos = [];
let filtroActivo = 'todos';
let idAEliminar = null;
const dialogoEliminar = document.getElementById('dialogo-eliminar');
const dialogoFormulario = document.getElementById('dialogo-formulario');
const formulario = document.getElementById('formulario-concierto');
const dialogoAlerta = document.getElementById('dialogo-alerta');
const enlaceAlerta = document.getElementById('alerta-enlace');
const botonCerrarSesion = document.getElementById('boton-cerrar-sesion');

const CLAVE_BORRADOR = 'borradorConcierto';
const AVISO_ACTIVIDAD_MS = 60 * 1000;
let sesionActiva = true;
let temporizadorSesion = null;
let ultimoAvisoActividad = Date.now();
let accionEnlaceAlerta = null;
let borradorPendiente = null;

function fechaDeHoy() {
    const hoy = new Date();
    const mes = String(hoy.getMonth() + 1).padStart(2, '0');
    const dia = String(hoy.getDate()).padStart(2, '0');
    return `${hoy.getFullYear()}-${mes}-${dia}`;
}

// ---------- Sesion ----------

// Programa el aviso de caducidad con el tiempo que dice el servidor (no con la hora del ordenador)
function programarCaducidad(restanteMs) {
    clearTimeout(temporizadorSesion);
    temporizadorSesion = setTimeout(comprobarCaducidad, restanteMs + 500);
}

// Antes de avisar se pregunta al servidor: la sesion puede seguir viva por actividad en otra pestaña
async function comprobarCaducidad() {
    const estado = await (await fetch('/api/sesion')).json();
    if (estado.estado === 'ACTIVA') return programarCaducidad(estado.restanteMs);
    sesionPerdida(estado.estado, false);
}

// Hace la peticion y, si la sesion ya no vale (401), avisa y devuelve null
async function peticion(url, opciones = {}) {
    if (!sesionActiva) {
        sesionPerdida('SESION_CADUCADA', true);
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

    const motivo = codigo === 'SIN_SESION' ? 'No has iniciado sesión' : 'Sesión caducada';
    const mensaje = alHacerAlgo ? `${motivo}, no se pudo completar la acción.` : `${motivo}.`;
    mostrarAlerta(mensaje, 'error', {
        texto: codigo === 'SIN_SESION' ? '¿Quieres iniciar sesión?' : '¿Quieres volver a iniciar sesión?',
        accion: volverAIniciarSesion
    });
}

// Si ya hay sesion (por ejemplo, iniciada en otra pestaña) se reabre el formulario; si no, al login
async function volverAIniciarSesion() {
    const borrador = borradorPendiente;
    const estado = await (await fetch('/api/sesion')).json();

    if (estado.estado === 'ACTIVA') {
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
    if (estado.estado !== 'ACTIVA') return sesionPerdida(estado.estado, false);
    document.getElementById('usuario-sesion').textContent = estado.usuario;
    programarCaducidad(estado.restanteMs);

    // Borrador guardado antes de ir al login: se recupera una sola vez
    const borrador = sessionStorage.getItem(CLAVE_BORRADOR);
    if (borrador) {
        sessionStorage.removeItem(CLAVE_BORRADOR);
        abrirFormulario(JSON.parse(borrador));
    }
}

// ---------- Conciertos ----------

function pintarConciertos(conciertos) {
    const listaConciertos = document.getElementById('lista-conciertos');
    listaConciertos.innerHTML = '';
    for (const concierto of conciertos) {
        const tarjeta = document.createElement('article');
        tarjeta.classList.add('tarjeta-concierto');
        const [anio, mes, dia] = concierto.fecha.split('-');
        const fecha = `${dia}/${mes}/${anio}`;
        const precio = Number(concierto.precio) === 0 ? 'Entrada libre' : `${concierto.precio} €`;
        tarjeta.innerHTML = `
            <h3>${concierto.artista}</h3>
            <p>${fecha} - ${concierto.hora.slice(0, 5)}</p>
            <p>${precio}</p>
            <button type="button" class="boton boton-editar" data-id="${concierto.id}">Editar</button>
            <button type="button" class="boton boton-peligro boton-eliminar" data-id="${concierto.id}">Eliminar</button>
        `;

        const botonEliminar = tarjeta.querySelector('.boton-eliminar');
        botonEliminar.addEventListener('click', async () => {
            if (!await comprobarSesion()) return;
            idAEliminar = concierto.id;
            dialogoEliminar.showModal();
        });

        const botonEditar = tarjeta.querySelector('.boton-editar');
        botonEditar.addEventListener('click', async () => {
            if (!await comprobarSesion()) return;
            abrirFormulario(concierto);
        });

        listaConciertos.append(tarjeta);
    }
}

function pintarContadores(conciertos) {
    const hoy = fechaDeHoy();

    const proximos = conciertos.filter(concierto => concierto.fecha >= hoy);

    document.getElementById('contador-total').textContent = conciertos.length;
    document.getElementById('contador-proximos').textContent = proximos.length;
    document.getElementById('contador-pasados').textContent = conciertos.length - proximos.length;
}

function aplicarFiltros() {
    const texto = document.getElementById('buscador').value.toLowerCase();
    const hoy = fechaDeHoy();

    const resultado = todosLosConciertos.filter(concierto => {
        const coincideTexto = concierto.artista.toLowerCase().includes(texto)
            || concierto.estilo.toLowerCase().includes(texto);

        const fecha = concierto.fecha;
        let coincideFiltro;
        switch (filtroActivo) {
            case 'proximos':
                coincideFiltro = fecha >= hoy;
                break;
            case 'pasados':
                coincideFiltro = fecha < hoy;
                break;
            default:
                coincideFiltro = true;
        }
        return coincideTexto && coincideFiltro;
    });

    pintarConciertos(resultado);
}

document.getElementById('buscador').addEventListener('input', aplicarFiltros);

const botonesFiltro = document.querySelectorAll('.filtro');
for (const boton of botonesFiltro) {
    boton.addEventListener('click', () => {
        filtroActivo = boton.dataset.filtro;

        for (const otro of botonesFiltro) {
            otro.classList.remove('filtro-activo');
        }
        boton.classList.add('filtro-activo');

        aplicarFiltros();
    });
}

document.getElementById('boton-cancelar-eliminar').addEventListener('click', () => {
    dialogoEliminar.close();
});

document.getElementById('boton-confirmar-eliminar').addEventListener('click', async () => {
    const respuesta = await peticion(`/api/conciertos/${idAEliminar}`, { method: 'DELETE' });
    if (!respuesta) return;
    dialogoEliminar.close();
    if (!respuesta.ok) {
        mostrarAlerta('No se pudo eliminar el concierto');
    } else {
        mostrarAlerta('Concierto eliminado', 'exito');
    }
    cargarConciertos();
});

// ---------- Avisos ----------

// enlace (opcional): { texto, accion } se muestra como un enlace debajo del mensaje
function mostrarAlerta(mensaje, tipo = 'error', enlace = null) {
    if (dialogoAlerta.open) dialogoAlerta.close();
    const contenedor = document.getElementById('alerta-mensaje');
    contenedor.innerHTML = '';
    const lineas = Array.isArray(mensaje) ? mensaje : [mensaje];
    for (const linea of lineas) {
        const parrafo = document.createElement('p');
        parrafo.textContent = linea;
        contenedor.append(parrafo);
    }
    enlaceAlerta.hidden = !enlace;
    enlaceAlerta.textContent = enlace?.texto ?? '';
    accionEnlaceAlerta = enlace?.accion ?? null;

    dialogoAlerta.classList.remove('alerta-error', 'alerta-exito');
    dialogoAlerta.classList.add(`alerta-${tipo}`);
    dialogoAlerta.showModal();
}

// La accion se lanza antes de cerrar, porque al cerrar el aviso se descarta el borrador
enlaceAlerta.addEventListener('click', () => {
    const accion = accionEnlaceAlerta;
    accion?.();
    dialogoAlerta.close();
});

document.getElementById('boton-alerta-aceptar').addEventListener('click', () => {
    dialogoAlerta.close();
});

// Se cierre con Aceptar, con Escape o tras el enlace: lo escrito que no se ha guardado se pierde
dialogoAlerta.addEventListener('close', () => {
    borradorPendiente = null;
    accionEnlaceAlerta = null;
});

// ---------- Formulario ----------

const CAMPOS = ['artista', 'fecha', 'hora', 'descripcion', 'estilo', 'precio', 'imagen_url', 'instagram', 'facebook', 'youtube'];

// Valores tal cual estan escritos (para el borrador y para enviar)
function leerFormulario() {
    const datos = { id: document.getElementById('id').value };
    for (const campo of CAMPOS) datos[campo] = document.getElementById(campo).value;
    datos.destacado = document.getElementById('destacado').checked;
    return datos;
}

// Sin datos: nuevo. Con datos: los rellena (un concierto de la API o un borrador)
function abrirFormulario(concierto) {
    formulario.reset();
    const titulo = document.getElementById('titulo-formulario');
    titulo.textContent = concierto?.id ? 'Editar concierto' : 'Nuevo concierto';

    if (concierto) {
        document.getElementById('id').value = concierto.id ?? '';
        for (const campo of CAMPOS) document.getElementById(campo).value = concierto[campo] ?? '';
        document.getElementById('hora').value = (concierto.hora ?? '').slice(0, 5);
        document.getElementById('destacado').checked = Boolean(concierto.destacado);
    }

    dialogoFormulario.showModal();
}

document.getElementById('boton-nuevo').addEventListener('click', async () => {
    if (!await comprobarSesion()) return;
    abrirFormulario();
});

document.getElementById('boton-cancelar').addEventListener('click', () => {
    dialogoFormulario.close();
});

formulario.addEventListener('submit', async (evento) => {
    evento.preventDefault();

    const { id, ...concierto } = leerFormulario();
    concierto.precio = Number(concierto.precio);

    const url = id ? `/api/conciertos/${id}` : '/api/conciertos';
    const metodo = id ? 'PUT' : 'POST';

    const respuesta = await peticion(url, {
        method: metodo,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(concierto)
    });
    if (!respuesta) return;

    if (!respuesta.ok) {
        const datos = await respuesta.json();
        mostrarAlerta(datos.errores ?? datos.mensaje);
        return;
    }

    dialogoFormulario.close();
    mostrarAlerta(id ? 'Concierto modificado' : 'Concierto creado', 'exito');
    cargarConciertos();
});

async function cargarConciertos() {
    const respuesta = await fetch('/api/conciertos');
    const conciertos = await respuesta.json();
    todosLosConciertos = conciertos;
    aplicarFiltros();
    pintarContadores(conciertos);
}

iniciarSesionPanel();
cargarConciertos();
