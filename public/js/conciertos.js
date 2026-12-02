// Panel del admin: lista, filtra y ordena los conciertos, y los crea, edita y borra con su formulario y sus avisos.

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

// Lo que se ve cuando no hay nada que ensenar: o no hay conciertos, o la busqueda/filtro no encuentra ninguno
function crearListaVacia() {
    const vacio = document.createElement('div');
    vacio.className = 'vacio';
    const titulo = document.createElement('p');
    titulo.className = 'playfair fs-xl mb-xs';
    const texto = document.createElement('p');
    texto.className = 'c-suave';
    if (todosLosConciertos.length === 0) {
        titulo.textContent = 'Todavía no hay conciertos';
        texto.textContent = 'Crea el primero con el botón «+ Nuevo concierto».';
    } else {
        titulo.textContent = 'Ningún concierto coincide';
        texto.textContent = 'Prueba con otra búsqueda o con el filtro «Todos».';
    }
    vacio.append(titulo, texto);
    return vacio;
}

function pintarConciertos(conciertos) {
    const listaConciertos = document.getElementById('lista-conciertos');
    listaConciertos.innerHTML = '';
    if (conciertos.length === 0) {
        listaConciertos.append(crearListaVacia());
        return;
    }
    for (const concierto of conciertos) {
        const tarjeta = document.createElement('article');
        tarjeta.classList.add('tarjeta-concierto');
        const [anio, mes, dia] = concierto.fecha.split('-');
        const fecha = `${dia}/${mes}/${anio}`;
        const precio = Number(concierto.precio) === 0 ? 'Entrada libre' : `${concierto.precio} €`;
        tarjeta.innerHTML = `
            ${concierto.destacado ? '<span class="tarjeta-concierto-destacado">★ Destacado</span>' : ''}
            <span class="tarjeta-concierto-estilo">${escapar(concierto.estilo)}</span>
            <h3>${escapar(concierto.artista)}</h3>
            <p>${escapar(fecha)} - ${escapar(concierto.hora.slice(0, 5))}</p>
            <p class="tarjeta-concierto-descripcion">${escapar(concierto.descripcion)}</p>
            <p>${precio}</p>
            <div class="flex gap-xs mt-s">
                <button type="button" class="boton boton-editar" data-id="${Number(concierto.id)}">Editar</button>
                <button type="button" class="boton boton-peligro boton-eliminar" data-id="${Number(concierto.id)}">Eliminar</button>
            </div>
        `;

        const botonEliminar = tarjeta.querySelector('.boton-eliminar');
        botonEliminar.addEventListener('click', async () => {
            if (!(await comprobarSesion())) return;
            idAEliminar = concierto.id;
            dialogoEliminar.showModal();
        });

        const botonEditar = tarjeta.querySelector('.boton-editar');
        botonEditar.addEventListener('click', async () => {
            if (!(await comprobarSesion())) return;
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
        const coincideTexto =
            concierto.artista.toLowerCase().includes(texto) || concierto.estilo.toLowerCase().includes(texto);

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

    pintarConciertos(ordenar(resultado));
}

const COMPARADORES = {
    fecha: (a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora),
    precio: (a, b) => Number(a.precio) - Number(b.precio),
    artista: (a, b) => a.artista.localeCompare(b.artista, 'es', { sensitivity: 'base' })
};

function ordenar(conciertos) {
    const [criterio, sentido] = document.getElementById('orden').value.split('-');
    const signo = sentido === 'desc' ? -1 : 1;
    return [...conciertos].sort(
        (a, b) =>
            Number(Boolean(b.destacado)) - Number(Boolean(a.destacado)) ||
            signo * COMPARADORES[criterio](a, b) ||
            COMPARADORES.fecha(a, b)
    );
}

document.getElementById('orden').addEventListener('change', aplicarFiltros);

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

const DURACION_AVISO_MS = 3000;

// Mensajito arriba que no bloquea la pagina y desaparece solo
function mostrarAviso(mensaje) {
    const aviso = document.createElement('div');
    aviso.className = 'aviso aviso-exito';
    aviso.setAttribute('role', 'status');
    aviso.textContent = mensaje;
    document.getElementById('avisos').append(aviso);
    setTimeout(() => {
        aviso.classList.add('aviso-saliendo');
        setTimeout(() => aviso.remove(), 400);
    }, DURACION_AVISO_MS);
}

// Los exitos van como aviso; los errores como ventana, porque hay que leerlos (y pueden llevar enlace)
// enlace (opcional): { texto, accion } se muestra como un enlace debajo del mensaje
function mostrarAlerta(mensaje, tipo = 'error', enlace = null) {
    if (tipo === 'exito' && !enlace) return mostrarAviso(mensaje);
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

const CAMPOS = [
    'artista',
    'fecha',
    'hora',
    'descripcion',
    'estilo',
    'precio',
    'imagen_url',
    'instagram',
    'facebook',
    'youtube'
];

const DESCRIPCION_MINIMA = 10;
const DOMINIOS_REDES = {
    instagram: ['instagram.com'],
    facebook: ['facebook.com', 'fb.com'],
    youtube: ['youtube.com', 'youtu.be']
};
// Fecha que tenia el concierto al abrir el formulario: al editar se puede dejar aunque ya haya pasado
let fechaOriginal = null;
const imagenesComprobadas = new Map();
const vistaPrevia = document.getElementById('vista-previa');

function esEnlace(valor) {
    return /^https?:\/\/\S+$/.test(valor);
}

function dominioDe(enlace) {
    try {
        return new URL(enlace).hostname.replace(/^(www|m)\./, '');
    } catch {
        return '';
    }
}

function validarRed(campo, valor) {
    if (!valor) return null;
    if (!esEnlace(valor)) return 'Tiene que empezar por http:// o https://';
    if (!DOMINIOS_REDES[campo].includes(dominioDe(valor)))
        return `Tiene que ser un enlace de ${DOMINIOS_REDES[campo].join(' o ')}`;
    return null;
}

// Letras, numeros, espacios y signos de nombres ("AC/DC", "Rock & Blues", "Blink-182"), con al menos una letra
const FORMATO_NOMBRE = /^[\p{L}\p{M}0-9 \-—&/'.,!()]+$/u;
function errorNombre(valor) {
    if (!FORMATO_NOMBRE.test(valor) || !/\p{L}/u.test(valor))
        return "Solo puede contener letras, números, espacios y - — & / ' . , ! ( )";
    return null;
}

// Contador de la descripcion: "X/250" debajo a la derecha
const descripcion = document.getElementById('descripcion');
const contadorDescripcion = document.getElementById('contador-descripcion');
function actualizarContador() {
    contadorDescripcion.textContent = `${descripcion.value.length}/${descripcion.maxLength}`;
}
descripcion.addEventListener('input', actualizarContador);

// Las mismas reglas que el servidor, para avisar al salir de cada campo y no al guardar
const REGLAS = {
    artista: valor => (!valor ? 'Escribe el nombre del artista o banda' : errorNombre(valor)),
    // badInput: el navegador tiene algo escrito que no es una fecha real (por ejemplo, 30/02)
    fecha: (valor, campo) =>
        campo.validity.badInput
            ? 'Esa fecha no existe, revisa el día y el mes'
            : !valor
              ? 'Elige una fecha'
              : valor < fechaDeHoy() && valor !== fechaOriginal
                ? 'La fecha no puede ser anterior a hoy'
                : null,
    hora: valor => (!valor ? 'Elige una hora' : null),
    descripcion: valor =>
        !valor
            ? 'Escribe una descripción'
            : valor.length < DESCRIPCION_MINIMA
              ? `Escribe al menos ${DESCRIPCION_MINIMA} caracteres`
              : null,
    estilo: valor => (!valor ? 'Escribe el estilo musical' : errorNombre(valor)),
    precio: (valor, campo) =>
        campo.validity.badInput
            ? 'Escribe un número'
            : valor === ''
              ? 'Escribe el precio (0 si es entrada libre)'
              : !/^\d{1,4}(\.\d{1,2})?$/.test(valor)
                ? 'Tiene que ser entre 0 y 9999,99 (máximo 2 decimales)'
                : null,
    imagen_url: valor =>
        !valor ? 'Pega la URL de la imagen' : !esEnlace(valor) ? 'Tiene que empezar por http:// o https://' : null,
    instagram: valor => validarRed('instagram', valor),
    facebook: valor => validarRed('facebook', valor),
    youtube: valor => validarRed('youtube', valor)
};

function marcarCampo(nombre, error) {
    const campo = document.getElementById(nombre);
    campo.classList.toggle('campo-error', Boolean(error));
    campo.setAttribute('aria-invalid', String(Boolean(error)));
    campo.setAttribute('aria-describedby', `error-${nombre}`);
    document.getElementById(`error-${nombre}`).textContent = error ?? '';
}

function validarCampo(nombre) {
    const campo = document.getElementById(nombre);
    const error = REGLAS[nombre](campo.value.trim(), campo);
    marcarCampo(nombre, error);
    return !error;
}

// Carga la imagen de verdad: una URL bien escrita puede no ser una imagen (por ejemplo, una web)
function comprobarImagen(url) {
    if (imagenesComprobadas.has(url)) return imagenesComprobadas.get(url);
    const promesa = new Promise(resolver => {
        const imagen = new Image();
        const limite = setTimeout(() => resolver(false), 8000);
        imagen.onload = () => {
            clearTimeout(limite);
            resolver(true);
        };
        imagen.onerror = () => {
            clearTimeout(limite);
            resolver(false);
        };
        imagen.src = url;
    });
    imagenesComprobadas.set(url, promesa);
    return promesa;
}

async function validarImagen() {
    if (!validarCampo('imagen_url')) {
        vistaPrevia.hidden = true;
        return false;
    }
    const url = document.getElementById('imagen_url').value.trim();
    const carga = await comprobarImagen(url);
    if (document.getElementById('imagen_url').value.trim() !== url) return false;
    marcarCampo('imagen_url', carga ? null : 'No se puede cargar ninguna imagen desde esa URL');
    vistaPrevia.hidden = !carga;
    if (carga) vistaPrevia.src = url;
    return carga;
}

function limpiarErrores() {
    for (const nombre of CAMPOS) marcarCampo(nombre, null);
    vistaPrevia.hidden = true;
}

// Al salir de un campo se comprueba. Si ya estaba en rojo, se vuelve a comprobar mientras se escribe
for (const nombre of CAMPOS) {
    const campo = document.getElementById(nombre);
    campo.addEventListener('blur', () => {
        if (!dialogoFormulario.open) return;
        if (nombre === 'imagen_url') validarImagen();
        else validarCampo(nombre);
    });
    campo.addEventListener('input', () => {
        if (campo.classList.contains('campo-error') && nombre !== 'imagen_url') validarCampo(nombre);
    });
}

// Valores tal cual estan escritos (para el borrador y para enviar)
function leerFormulario() {
    const datos = { id: document.getElementById('id').value, fechaOriginal };
    for (const campo of CAMPOS) datos[campo] = document.getElementById(campo).value;
    datos.destacado = document.getElementById('destacado').checked;
    return datos;
}

// Sin datos: nuevo. Con datos: los rellena (un concierto de la API o un borrador)
function abrirFormulario(concierto) {
    formulario.reset();
    limpiarErrores();
    const titulo = document.getElementById('titulo-formulario');
    titulo.textContent = concierto?.id ? 'Editar concierto' : 'Nuevo concierto';
    fechaOriginal = concierto?.fechaOriginal ?? (concierto?.id ? concierto.fecha : null);

    if (concierto) {
        document.getElementById('id').value = concierto.id ?? '';
        for (const campo of CAMPOS) document.getElementById(campo).value = concierto[campo] ?? '';
        document.getElementById('hora').value = (concierto.hora ?? '').slice(0, 5);
        document.getElementById('destacado').checked = Boolean(concierto.destacado);
        if (concierto.imagen_url) validarImagen();
    }
    actualizarContador();

    dialogoFormulario.showModal();
}

document.getElementById('boton-nuevo').addEventListener('click', async () => {
    if (!(await comprobarSesion())) return;
    abrirFormulario();
});

document.getElementById('boton-cancelar').addEventListener('click', () => {
    dialogoFormulario.close();
});

formulario.addEventListener('submit', async evento => {
    evento.preventDefault();

    // Se comprueban todos los campos; si alguno esta mal se marca y se va al primero, sin enviar nada
    const camposValidos = CAMPOS.filter(nombre => nombre !== 'imagen_url').map(validarCampo);
    const imagenValida = await validarImagen();
    const primeroMal = CAMPOS.find(nombre => document.getElementById(nombre).classList.contains('campo-error'));
    if (camposValidos.includes(false) || !imagenValida) {
        document.getElementById(primeroMal ?? 'imagen_url').focus();
        return;
    }

    const { id, fechaOriginal: _, ...concierto } = leerFormulario();
    for (const campo of CAMPOS) concierto[campo] = concierto[campo].trim();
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
