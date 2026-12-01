// Logica del front: pedira los conciertos a la API y los mostrara en la pagina.

let todosLosConciertos = [];   // lista completa que llega de la api, sin filtrar
let filtroActivo = 'todos';   // filtro elegido: todos, proximos o pasados
let idAEliminar = null;   // id del concierto a borrar: lo apunta la tarjeta y lo usa el dialogo
const dialogoEliminar = document.getElementById('dialogo-eliminar');   // ventana de confirmar borrado
const dialogoFormulario = document.getElementById('dialogo-formulario');   // ventana del formulario
const formulario = document.getElementById('formulario-concierto');   // el form de dentro
const dialogoAlerta = document.getElementById('dialogo-alerta');   // ventana de errores
const enlaceAlerta = document.getElementById('alerta-enlace');   // enlace del aviso (volver a iniciar sesion)
const botonCerrarSesion = document.getElementById('boton-cerrar-sesion');   // boton de la cabecera

const CLAVE_BORRADOR = 'borradorConcierto';   // nombre con el que se guarda el borrador en sessionstorage
const AVISO_ACTIVIDAD_MS = 60 * 1000;   // como mucho un aviso de actividad por minuto
let sesionActiva = true;   // false cuando la sesion caduca o se cierra
let temporizadorSesion = null;   // el settimeout del contador de la sesion
let ultimoAvisoActividad = Date.now();   // cuando se aviso por ultima vez al servidor
let accionEnlaceAlerta = null;   // lo que hace el enlace del aviso al pulsarlo
let borradorPendiente = null;   // lo escrito en el formulario al caducar la sesion

function fechaDeHoy() {   // hoy en aaaa-mm-dd, el mismo formato que la api
    const hoy = new Date();   // fecha y hora de ahora
    const mes = String(hoy.getMonth() + 1).padStart(2, '0');   // mes con dos cifras (los meses van de 0 a 11)
    const dia = String(hoy.getDate()).padStart(2, '0');   // dia con dos cifras
    return `${hoy.getFullYear()}-${mes}-${dia}`;   // aaaa-mm-dd
}

// ---------- Sesion ----------

// Programa el aviso de caducidad con el tiempo que dice el servidor (no con la hora del ordenador)
function programarCaducidad(restanteMs) {   // la llaman peticion, comprobarCaducidad e iniciarSesionPanel
    clearTimeout(temporizadorSesion);   // cancela el contador anterior
    temporizadorSesion = setTimeout(comprobarCaducidad, restanteMs + 500);   // cuando se acabe el tiempo (+ medio segundo de margen) comprueba la sesion
}

// Antes de avisar se pregunta al servidor: la sesion puede seguir viva por actividad en otra pestaña
async function comprobarCaducidad() {   // la llama el contador al llegar a cero
    const estado = await (await fetch('/api/sesion')).json();   // get /api/sesion, que no cuenta como actividad
    if (estado.estado === 'ACTIVA') return programarCaducidad(estado.restanteMs);   // sigue viva: vuelve a programar el contador
    sesionPerdida(estado.estado, false);   // ha caducado: aviso sin accion pendiente
}

// Hace la peticion y, si la sesion ya no vale (401), avisa y devuelve null
async function peticion(url, opciones = {}) {   // todas las peticiones del panel que necesitan sesion pasan por aqui
    if (!sesionActiva) {   // si ya se sabe que no hay sesion
        sesionPerdida('SESION_CADUCADA', true);   // aviso de caducada
        return null;   // no hace la peticion
    }
    const respuesta = await fetch(url, opciones);   // hace la peticion de verdad
    if (respuesta.status === 401) {   // 401: sin sesion o caducada
        const datos = await respuesta.json();   // lee el codigo que manda el servidor
        sesionPerdida(datos.codigo, true);   // aviso con el motivo
        return null;   // null = no se ha podido hacer
    }
    const restante = respuesta.headers.get('X-Sesion-Restante');   // tiempo que le queda a la sesion segun el servidor
    if (restante) {   // si viene, la sesion se ha renovado
        ultimoAvisoActividad = Date.now();   // cuenta como aviso de actividad
        programarCaducidad(Number(restante));   // reinicia el contador
    }
    return respuesta;   // devuelve la respuesta para usarla
}

// Antes de abrir un formulario o confirmar un borrado: comprueba la sesion (y cuenta como actividad)
async function comprobarSesion() {   // la usan nuevo, editar y eliminar antes de abrir nada
    return (await peticion('/api/sesion/actividad', { method: 'POST' })) !== null;   // true si la sesion sigue activa
}

/* Sesion caducada o cerrada: se oculta "Cerrar sesion", se guarda en memoria lo escrito en el
   formulario y se ofrece volver a entrar. Si se cierra el aviso sin pulsar el enlace, lo escrito se pierde */
function sesionPerdida(codigo, alHacerAlgo) {   // codigo: SIN_SESION o SESION_CADUCADA; alHacerAlgo: si se estaba intentando hacer algo
    sesionActiva = false;   // apunta que ya no hay sesion
    clearTimeout(temporizadorSesion);   // para el contador
    botonCerrarSesion.hidden = true;   // oculta cerrar sesion

    if (dialogoFormulario.open) {   // si el formulario estaba abierto
        borradorPendiente = leerFormulario();   // guarda lo escrito
        dialogoFormulario.close();   // y lo cierra
    }
    if (dialogoEliminar.open) dialogoEliminar.close();   // si estaba confirmando un borrado, lo cierra

    const motivo = codigo === 'SIN_SESION' ? 'No has iniciado sesión' : 'Sesión caducada';   // motivo segun el codigo
    const mensaje = alHacerAlgo ? `${motivo}, no se pudo completar la acción.` : `${motivo}.`;   // mensaje distinto si se estaba haciendo algo
    mostrarAlerta(mensaje, 'error', {   // aviso de error con enlace
        texto: codigo === 'SIN_SESION' ? '¿Quieres iniciar sesión?' : '¿Quieres volver a iniciar sesión?',   // texto del enlace
        accion: volverAIniciarSesion   // al pulsar el enlace
    });
}

// Si ya hay sesion (por ejemplo, iniciada en otra pestaña) se reabre el formulario; si no, al login
async function volverAIniciarSesion() {   // la llama el enlace del aviso
    const borrador = borradorPendiente;   // copia el borrador antes de que se borre al cerrar el aviso
    const estado = await (await fetch('/api/sesion')).json();   // pregunta al servidor como esta la sesion

    if (estado.estado === 'ACTIVA') {   // ya hay sesion (por ejemplo, de otra pestana)
        sesionActiva = true;   // vuelve a marcar la sesion como activa
        botonCerrarSesion.hidden = false;   // vuelve a ensenar cerrar sesion
        programarCaducidad(estado.restanteMs);   // reinicia el contador
        if (borrador) abrirFormulario(borrador);   // reabre el formulario con lo escrito
        return;   // no va al login
    }
    if (borrador) sessionStorage.setItem(CLAVE_BORRADOR, JSON.stringify(borrador));   // guarda el borrador para recuperarlo despues del login
    location.href = `/login.html?volver=${encodeURIComponent('/admin.html')}&motivo=caducada`;   // al login, que luego devuelve al panel
}

// Escribir o hacer clic cuenta como actividad: se avisa al servidor como mucho una vez por minuto
function avisarActividad() {   // la llaman los eventos de abajo
    if (!sesionActiva || Date.now() - ultimoAvisoActividad < AVISO_ACTIVIDAD_MS) return;   // sin sesion o avisado hace menos de un minuto: nada
    ultimoAvisoActividad = Date.now();   // apunta la hora del aviso
    peticion('/api/sesion/actividad', { method: 'POST' });   // post /api/sesion/actividad renueva la sesion
}

for (const evento of ['input', 'click', 'keydown']) {   // escribir, hacer clic o pulsar teclas
    document.addEventListener(evento, avisarActividad);   // en toda la pagina cuenta como actividad
}

botonCerrarSesion.addEventListener('click', async () => {   // boton cerrar sesion
    sesionActiva = false;   // evita que el clic cuente como actividad
    const respuesta = await fetch('/api/sesion', { method: 'DELETE' });   // delete /api/sesion
    if (respuesta.status === 401) return sesionPerdida((await respuesta.json()).codigo, true);   // sin sesion no se puede cerrar: aviso
    location.replace('/login.html?motivo=cerrada');   // al login con el aviso de sesion cerrada
});

async function iniciarSesionPanel() {   // se llama al cargar la pagina
    const estado = await (await fetch('/api/sesion')).json();   // pregunta como esta la sesion
    if (estado.estado !== 'ACTIVA') return sesionPerdida(estado.estado, false);   // si no hay sesion, aviso
    document.getElementById('usuario-sesion').textContent = estado.usuario;   // pone el usuario en la cabecera
    programarCaducidad(estado.restanteMs);   // empieza el contador

    // Borrador guardado antes de ir al login: se recupera una sola vez
    const borrador = sessionStorage.getItem(CLAVE_BORRADOR);   // busca un borrador guardado antes de ir al login
    if (borrador) {   // si lo hay
        sessionStorage.removeItem(CLAVE_BORRADOR);   // lo borra para que no vuelva a salir
        abrirFormulario(JSON.parse(borrador));   // abre el formulario con lo que habia escrito
    }
}

// ---------- Conciertos ----------

function pintarConciertos(conciertos) {   // pinta una tarjeta por concierto en #lista-conciertos (la llama aplicarFiltros)
    const listaConciertos = document.getElementById('lista-conciertos');   // la caja vacia del html
    listaConciertos.innerHTML = '';   // la vacia para no duplicar tarjetas
    for (const concierto of conciertos) {   // una vuelta por concierto
        const tarjeta = document.createElement('article');   // crea la tarjeta
        tarjeta.classList.add('tarjeta-concierto', 'col');   // clases para el css ('col' es de bootstrap)
        const [anio, mes, dia] = concierto.fecha.split('-');   // '2027-08-29' -> ['2027', '08', '29']
        const fecha = `${dia}/${mes}/${anio}`;   // 29/08/2027
        const precio = Number(concierto.precio) === 0 ? 'Entrada libre' : `${concierto.precio} €`;   // si es 0, entrada libre
        // html de la tarjeta: destacado, estilo, artista, fecha, descripcion, precio y botones
        tarjeta.innerHTML = `
            <div class="card h-100 shadow-sm">
                <div class="card-body">
                    ${concierto.destacado ? '<span class="tarjeta-concierto-destacado badge text-bg-warning mb-2 me-1">★ Destacado</span>' : ''}
                    <span class="tarjeta-concierto-estilo badge text-bg-secondary mb-2">${concierto.estilo}</span>
                    <h3 class="h5 card-title">${concierto.artista}</h3>
                    <p class="text-body-secondary mb-1">${fecha} - ${concierto.hora.slice(0, 5)}</p>
                    <p class="tarjeta-concierto-descripcion small mb-2">${concierto.descripcion}</p>
                    <p class="mb-0">${precio}</p>
                </div>
                <div class="card-footer bg-transparent d-flex gap-2 justify-content-end">
                    <button type="button" class="boton boton-editar btn btn-sm btn-outline-primary" data-id="${concierto.id}">Editar</button>
                    <button type="button" class="boton boton-peligro boton-eliminar btn btn-sm btn-outline-danger" data-id="${concierto.id}">Eliminar</button>
                </div>
            </div>
        `;

        const botonEliminar = tarjeta.querySelector('.boton-eliminar');   // el boton eliminar de esta tarjeta
        botonEliminar.addEventListener('click', async () => {   // al pulsarlo
            if (!await comprobarSesion()) return;   // primero comprueba la sesion
            idAEliminar = concierto.id;   // apunta que concierto se va a borrar
            dialogoEliminar.showModal();   // abre la ventana de confirmar
        });

        const botonEditar = tarjeta.querySelector('.boton-editar');   // el boton editar de esta tarjeta
        botonEditar.addEventListener('click', async () => {   // al pulsarlo
            if (!await comprobarSesion()) return;   // primero comprueba la sesion
            abrirFormulario(concierto);   // abre el formulario relleno con este concierto
        });

        listaConciertos.append(tarjeta);   // mete la tarjeta en la pagina
    }
}

function pintarContadores(conciertos) {   // rellena total, proximos y pasados (la llama cargarConciertos)
    const hoy = fechaDeHoy();   // hoy en aaaa-mm-dd

    const proximos = conciertos.filter(concierto => concierto.fecha >= hoy);   // los de hoy en adelante (comparando textos)

    document.getElementById('contador-total').textContent = conciertos.length;   // cuantos hay en total
    document.getElementById('contador-proximos').textContent = proximos.length;   // cuantos proximos
    document.getElementById('contador-pasados').textContent = conciertos.length - proximos.length;   // el resto son pasados
}

function aplicarFiltros() {   // aplica buscador y filtro y vuelve a pintar
    const texto = document.getElementById('buscador').value.toLowerCase();   // lo escrito en el buscador, en minusculas
    const hoy = fechaDeHoy();   // hoy en aaaa-mm-dd

    const resultado = todosLosConciertos.filter(concierto => {   // se queda con los que devuelvan true
        const coincideTexto = concierto.artista.toLowerCase().includes(texto)   // el texto esta en el artista
            || concierto.estilo.toLowerCase().includes(texto);   // o en el estilo (no se busca en la descripcion)

        const fecha = concierto.fecha;   // fecha del concierto en texto
        let coincideFiltro;   // se le da valor en el switch
        switch (filtroActivo) {   // segun el filtro elegido
            case 'proximos':
                coincideFiltro = fecha >= hoy;   // de hoy en adelante
                break;   // sale del switch
            case 'pasados':
                coincideFiltro = fecha < hoy;   // anteriores a hoy
                break;   // sale del switch
            default:
                coincideFiltro = true;   // todos: valen todos
        }
        return coincideTexto && coincideFiltro;   // tiene que cumplir las dos cosas
    });

    pintarConciertos(ordenar(resultado));   // ordena y pinta
}

const COMPARADORES = {   // como comparar dos conciertos segun el criterio
    fecha: (a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora),   // por fecha y hora (como texto)
    precio: (a, b) => Number(a.precio) - Number(b.precio),   // por precio (como numero)
    artista: (a, b) => a.artista.localeCompare(b.artista, 'es', { sensitivity: 'base' })   // por nombre, sin distinguir mayusculas ni tildes
};

function ordenar(conciertos) {   // destacados primero y luego el resto, cada grupo ordenado
    const [criterio, sentido] = document.getElementById('orden').value.split('-');   // 'precio-desc' -> ['precio', 'desc']
    const signo = sentido === 'desc' ? -1 : 1;   // -1 da la vuelta al orden
    return [...conciertos].sort((a, b) =>   // copia y ordena (sort cambia el array original)
        Number(Boolean(b.destacado)) - Number(Boolean(a.destacado))   // primero los destacados
        || signo * COMPARADORES[criterio](a, b)   // luego el criterio elegido
        || COMPARADORES.fecha(a, b));   // si empatan, por fecha
}

document.getElementById('orden').addEventListener('change', aplicarFiltros);   // al cambiar el orden se vuelve a pintar

document.getElementById('buscador').addEventListener('input', aplicarFiltros);   // filtra con cada letra que escribes

const botonesFiltro = document.querySelectorAll('.filtro');   // los 3 botones de filtro
for (const boton of botonesFiltro) {   // a cada uno le pone su listener
    boton.addEventListener('click', () => {   // al pulsar ese boton
        filtroActivo = boton.dataset.filtro;   // lee su data-filtro

        for (const otro of botonesFiltro) {   // recorre los 3 botones
            otro.classList.remove('filtro-activo', 'active');   // y les quita el marcado
        }
        boton.classList.add('filtro-activo', 'active');   // marca solo el pulsado

        aplicarFiltros();   // vuelve a filtrar
    });
}

document.getElementById('boton-cancelar-eliminar').addEventListener('click', () => {   // cancelar del dialogo de borrar
    dialogoEliminar.close();   // cierra sin borrar
});

document.getElementById('boton-confirmar-eliminar').addEventListener('click', async () => {   // confirmar borrado
    const respuesta = await peticion(`/api/conciertos/${idAEliminar}`, { method: 'DELETE' });   // delete /api/conciertos/5 (pasa por peticion para comprobar la sesion)
    if (!respuesta) return;   // sin sesion: ya ha salido el aviso
    dialogoEliminar.close();   // cierra la ventana
    if (!respuesta.ok) {   // el servidor devolvio error
        mostrarAlerta('No se pudo eliminar el concierto');   // aviso de error
    } else {
        mostrarAlerta('Concierto eliminado', 'exito');   // mensajito de exito
    }
    cargarConciertos();   // recarga lista y contadores
});

// ---------- Avisos ----------

const DURACION_AVISO_MS = 3000;   // 3 segundos

// Mensajito arriba que no bloquea la pagina y desaparece solo
function mostrarAviso(mensaje) {   // la usa mostrarAlerta con los exitos
    const aviso = document.createElement('div');   // crea el mensaje
    aviso.className = 'aviso alert alert-success shadow mb-2';   // clases para el css (alert, shadow y mb-2 son de bootstrap)
    aviso.setAttribute('role', 'status');   // para lectores de pantalla
    aviso.textContent = mensaje;   // pone el texto
    document.getElementById('avisos').append(aviso);   // lo mete en la caja de arriba
    setTimeout(() => {   // a los 3 segundos
        aviso.classList.add('aviso-saliendo');   // clase que lo desvanece
        aviso.addEventListener('transitionend', () => aviso.remove(), { once: true });   // cuando acaba el desvanecido lo quita
    }, DURACION_AVISO_MS);
}

// Los exitos van como aviso; los errores como ventana, porque hay que leerlos (y pueden llevar enlace)
// enlace (opcional): { texto, accion } se muestra como un enlace debajo del mensaje
function mostrarAlerta(mensaje, tipo = 'error', enlace = null) {   // la usan casi todas las acciones del panel
    if (tipo === 'exito' && !enlace) return mostrarAviso(mensaje);   // exito sin enlace: mensajito y no sigue
    if (dialogoAlerta.open) dialogoAlerta.close();   // si ya habia un aviso abierto lo cierra
    const contenedor = document.getElementById('alerta-mensaje');   // donde va el texto
    contenedor.innerHTML = '';   // borra el mensaje anterior
    const lineas = Array.isArray(mensaje) ? mensaje : [mensaje];   // si es un texto suelto lo mete en un array
    for (const linea of lineas) {   // un parrafo por linea
        const parrafo = document.createElement('p');   // crea el parrafo
        parrafo.textContent = linea;   // pone el texto
        contenedor.append(parrafo);   // lo mete
    }
    enlaceAlerta.hidden = !enlace;   // sin enlace lo oculta
    enlaceAlerta.textContent = enlace?.texto ?? '';   // texto del enlace
    accionEnlaceAlerta = enlace?.accion ?? null;   // lo que hara al pulsarlo

    dialogoAlerta.classList.remove('alerta-error', 'alerta-exito');   // quita el color anterior
    dialogoAlerta.classList.add(`alerta-${tipo}`);   // pone el nuevo
    dialogoAlerta.showModal();   // abre el aviso encima de todo
}

// La accion se lanza antes de cerrar, porque al cerrar el aviso se descarta el borrador
enlaceAlerta.addEventListener('click', () => {   // al pulsar el enlace del aviso
    const accion = accionEnlaceAlerta;   // copia la accion
    accion?.();   // la ejecuta si hay
    dialogoAlerta.close();   // cierra el aviso
});

document.getElementById('boton-alerta-aceptar').addEventListener('click', () => {   // boton aceptar
    dialogoAlerta.close();   // cierra el aviso
});

// Se cierre con Aceptar, con Escape o tras el enlace: lo escrito que no se ha guardado se pierde
dialogoAlerta.addEventListener('close', () => {   // al cerrarse el aviso por lo que sea
    borradorPendiente = null;   // se pierde lo escrito
    accionEnlaceAlerta = null;   // y la accion
});

// ---------- Formulario ----------

const CAMPOS = ['artista', 'fecha', 'hora', 'descripcion', 'estilo', 'precio', 'imagen_url', 'instagram', 'facebook', 'youtube'];   // ids de los campos del formulario

const DESCRIPCION_MINIMA = 10;   // igual que en el servidor
const DOMINIOS_REDES = {   // de que web tiene que ser cada red
    instagram: ['instagram.com'],   // instagram solo de instagram.com
    facebook: ['facebook.com', 'fb.com'],   // facebook de facebook.com o fb.com
    youtube: ['youtube.com', 'youtu.be']   // youtube de youtube.com o youtu.be
};
// Fecha que tenia el concierto al abrir el formulario: al editar se puede dejar aunque ya haya pasado
let fechaOriginal = null;   // la pone abrirFormulario
const imagenesComprobadas = new Map();   // url -> resultado, para no cargar dos veces la misma imagen
const vistaPrevia = document.getElementById('vista-previa');   // la imagen de vista previa

function esEnlace(valor) {   // true si empieza por http:// o https:// y no tiene espacios
    return /^https?:\/\/\S+$/.test(valor);   // regex
}

function dominioDe(enlace) {   // dominio sin www. ni m. delante
    try {   // new URL falla si esta mal escrito
        return new URL(enlace).hostname.replace(/^(www|m)\./, '');   // hostname es el dominio
    } catch {   // no se puede leer
        return '';   // sin dominio
    }
}

function validarRed(campo, valor) {   // error de una red o null si esta bien
    if (!valor) return null;   // vacia: vale (son opcionales)
    if (!esEnlace(valor)) return 'Tiene que empezar por http:// o https://';   // no es un enlace
    if (!DOMINIOS_REDES[campo].includes(dominioDe(valor))) return `Tiene que ser un enlace de ${DOMINIOS_REDES[campo].join(' o ')}`;   // no es de su web
    return null;   // todo bien
}

// Letras, numeros, espacios y signos de nombres ("AC/DC", "Rock & Blues", "Blink-182"), con al menos una letra
const FORMATO_NOMBRE = /^[\p{L}\p{M}0-9 \-—&/'.,!()]+$/u;   // regex: letras (con tildes), numeros, espacios y esos signos
function errorNombre(valor) {   // la usan artista y estilo
    if (!FORMATO_NOMBRE.test(valor) || !/\p{L}/u.test(valor)) return "Solo puede contener letras, números, espacios y - — & / ' . , ! ( )";   // algun caracter raro o ninguna letra
    return null;   // todo bien
}

// Contador de la descripcion: "X/250" debajo a la derecha
const descripcion = document.getElementById('descripcion');   // el textarea
const contadorDescripcion = document.getElementById('contador-descripcion');   // el texto de debajo
function actualizarContador() {   // pone cuantos caracteres van de cuantos se permiten
    contadorDescripcion.textContent = `${descripcion.value.length}/${descripcion.maxLength}`;   // maxLength sale del maxlength="250" del html
}
descripcion.addEventListener('input', actualizarContador);   // se actualiza al escribir

// Las mismas reglas que el servidor, para avisar al salir de cada campo y no al guardar
const REGLAS = {   // cada campo: funcion que devuelve el error o null
    artista: valor => !valor ? 'Escribe el nombre del artista o banda' : errorNombre(valor),   // vacio o con caracteres raros
    fecha: valor => !valor ? 'Elige una fecha'   // vacia
        : valor < fechaDeHoy() && valor !== fechaOriginal ? 'La fecha no puede ser anterior a hoy' : null,   // pasada (salvo la que ya tenia al editar)
    hora: valor => !valor ? 'Elige una hora' : null,   // vacia
    descripcion: valor => !valor ? 'Escribe una descripción'   // vacia
        : valor.length < DESCRIPCION_MINIMA ? `Escribe al menos ${DESCRIPCION_MINIMA} caracteres` : null,   // demasiado corta
    estilo: valor => !valor ? 'Escribe el estilo musical' : errorNombre(valor),   // vacio o con caracteres raros
    precio: (valor, campo) => campo.validity.badInput ? 'Escribe un número'   // badInput: lo escrito no es un numero
        : valor === '' ? 'Escribe el precio (0 si es entrada libre)'   // vacio
        : !/^\d{1,4}(\.\d{1,2})?$/.test(valor) ? 'Tiene que ser entre 0 y 9999,99 (máximo 2 decimales)' : null,   // hasta 4 cifras y 2 decimales
    imagen_url: valor => !valor ? 'Pega la URL de la imagen'   // vacia
        : !esEnlace(valor) ? 'Tiene que empezar por http:// o https://' : null,   // no es un enlace
    instagram: valor => validarRed('instagram', valor),   // opcional, pero de instagram.com
    facebook: valor => validarRed('facebook', valor),   // opcional, pero de facebook
    youtube: valor => validarRed('youtube', valor)   // opcional, pero de youtube
};

function marcarCampo(nombre, error) {   // pinta o quita el error de un campo
    const campo = document.getElementById(nombre);   // el input
    campo.classList.toggle('is-invalid', Boolean(error));   // is-invalid es la clase de bootstrap que lo pone en rojo
    campo.classList.toggle('campo-error', Boolean(error));   // la nuestra para el css
    campo.setAttribute('aria-invalid', String(Boolean(error)));   // para lectores de pantalla
    campo.setAttribute('aria-describedby', `error-${nombre}`);   // une el campo con su mensaje
    document.getElementById(`error-${nombre}`).textContent = error ?? '';   // escribe el error debajo (o lo vacia)
}

function validarCampo(nombre) {   // comprueba un campo con su regla
    const campo = document.getElementById(nombre);   // el input
    const error = REGLAS[nombre](campo.value.trim(), campo);   // busca su regla y la aplica al valor sin espacios
    marcarCampo(nombre, error);   // pinta el resultado
    return !error;   // true si esta bien
}

// Carga la imagen de verdad: una URL bien escrita puede no ser una imagen (por ejemplo, una web)
function comprobarImagen(url) {   // devuelve una promesa que dice si la imagen carga
    if (imagenesComprobadas.has(url)) return imagenesComprobadas.get(url);   // si ya se comprobo, el mismo resultado
    const promesa = new Promise(resolver => {   // promesa: termina cuando la imagen carga o falla
        const imagen = new Image();   // imagen invisible solo para probar
        const limite = setTimeout(() => resolver(false), 8000);   // si en 8 segundos no carga, se da por mala
        imagen.onload = () => { clearTimeout(limite); resolver(true); };   // ha cargado
        imagen.onerror = () => { clearTimeout(limite); resolver(false); };   // ha fallado
        imagen.src = url;   // empieza a cargarla
    });
    imagenesComprobadas.set(url, promesa);   // la guarda
    return promesa;   // devuelve la promesa
}

async function validarImagen() {   // valida la url y luego que cargue
    if (!validarCampo('imagen_url')) {   // primero la regla normal
        vistaPrevia.hidden = true;   // oculta la vista previa
        return false;   // mal
    }
    const url = document.getElementById('imagen_url').value.trim();   // la url escrita
    const carga = await comprobarImagen(url);   // espera a ver si carga
    if (document.getElementById('imagen_url').value.trim() !== url) return false;   // si mientras tanto la han cambiado, este resultado ya no vale
    marcarCampo('imagen_url', carga ? null : 'No se puede cargar ninguna imagen desde esa URL');   // error si no carga
    vistaPrevia.hidden = !carga;   // vista previa solo si carga
    if (carga) vistaPrevia.src = url;   // la ensena
    return carga;   // true si carga
}

function limpiarErrores() {   // quita todos los errores (al abrir el formulario)
    for (const nombre of CAMPOS) marcarCampo(nombre, null);   // cada campo sin error
    vistaPrevia.hidden = true;   // sin vista previa
}

// Al salir de un campo se comprueba. Si ya estaba en rojo, se vuelve a comprobar mientras se escribe
for (const nombre of CAMPOS) {   // a cada campo le pone sus listeners
    const campo = document.getElementById(nombre);   // el input
    campo.addEventListener('blur', () => {   // al salir del campo
        if (!dialogoFormulario.open) return;   // si el formulario se esta cerrando no valida
        if (nombre === 'imagen_url') validarImagen();   // la imagen tiene su propia comprobacion
        else validarCampo(nombre);   // el resto con su regla
    });
    campo.addEventListener('input', () => {   // al escribir
        if (campo.classList.contains('is-invalid') && nombre !== 'imagen_url') validarCampo(nombre);   // si ya estaba en rojo, se comprueba para quitar el error en cuanto este bien
    });
}

// Valores tal cual estan escritos (para el borrador y para enviar)
function leerFormulario() {   // lo usan el submit y el borrador
    const datos = { id: document.getElementById('id').value, fechaOriginal };   // id oculto y fecha original
    for (const campo of CAMPOS) datos[campo] = document.getElementById(campo).value;   // cada campo tal cual
    datos.destacado = document.getElementById('destacado').checked;   // true o false
    return datos;   // devuelve el objeto
}

// Sin datos: nuevo. Con datos: los rellena (un concierto de la API o un borrador)
function abrirFormulario(concierto) {   // sin datos: nuevo; con datos: los rellena (concierto de la api o borrador)
    formulario.reset();   // vacia el formulario
    limpiarErrores();   // y los errores
    const titulo = document.getElementById('titulo-formulario');   // el h2
    titulo.textContent = concierto?.id ? 'Editar concierto' : 'Nuevo concierto';   // editar si tiene id
    fechaOriginal = concierto?.fechaOriginal ?? (concierto?.id ? concierto.fecha : null);   // fecha que se puede mantener aunque sea pasada

    if (concierto) {   // si hay datos
        document.getElementById('id').value = concierto.id ?? '';   // id en el campo oculto
        for (const campo of CAMPOS) document.getElementById(campo).value = concierto[campo] ?? '';   // rellena cada campo
        document.getElementById('hora').value = (concierto.hora ?? '').slice(0, 5);   // 21:30:00 -> 21:30
        document.getElementById('destacado').checked = Boolean(concierto.destacado);   // marca el checkbox (mysql da 1 o 0)
        if (concierto.imagen_url) validarImagen();   // comprueba la imagen y ensena la vista previa
    }
    actualizarContador();   // pone el X/250

    dialogoFormulario.showModal();   // abre la ventana
}

document.getElementById('boton-nuevo').addEventListener('click', async () => {   // boton + nuevo concierto
    if (!await comprobarSesion()) return;   // primero comprueba la sesion
    abrirFormulario();   // formulario vacio
});

document.getElementById('boton-cancelar').addEventListener('click', () => {   // cancelar del formulario
    dialogoFormulario.close();   // cierra sin guardar
});

formulario.addEventListener('submit', async (evento) => {   // guardar (novalidate en el html quita la burbuja del navegador)
    evento.preventDefault();   // evita que el form recargue la pagina

    // Se comprueban todos los campos; si alguno esta mal se marca y se va al primero, sin enviar nada
    const camposValidos = CAMPOS.filter(nombre => nombre !== 'imagen_url').map(validarCampo);   // valida todos menos la imagen
    const imagenValida = await validarImagen();   // y la imagen (espera a que cargue)
    const primeroMal = CAMPOS.find(nombre => document.getElementById(nombre).classList.contains('is-invalid'));   // el primero que esta en rojo
    if (camposValidos.includes(false) || !imagenValida) {   // si alguno esta mal
        document.getElementById(primeroMal ?? 'imagen_url').focus();   // lleva el cursor al primero mal
        return;   // no envia nada
    }

    const { id, fechaOriginal: _, ...concierto } = leerFormulario();   // saca el id y quita fechaOriginal, que no se envia
    for (const campo of CAMPOS) concierto[campo] = concierto[campo].trim();   // quita espacios de los lados
    concierto.precio = Number(concierto.precio);   // la api quiere el precio como numero

    const url = id ? `/api/conciertos/${id}` : '/api/conciertos';   // con id: /api/conciertos/5
    const metodo = id ? 'PUT' : 'POST';   // con id modifica, sin id crea

    const respuesta = await peticion(url, {   // envia los datos (pasa por peticion para comprobar la sesion)
        method: metodo,   // put o post
        headers: { 'Content-Type': 'application/json' },   // el body va en json
        body: JSON.stringify(concierto)   // convierte el objeto en texto json
    });
    if (!respuesta) return;   // sin sesion: ya ha salido el aviso

    if (!respuesta.ok) {   // el servidor ha rechazado algo
        const datos = await respuesta.json();   // lee la respuesta
        mostrarAlerta(datos.errores ?? datos.mensaje);   // lista de errores o mensaje suelto
        return;   // no cierra el formulario para poder corregir
    }

    dialogoFormulario.close();   // todo bien: cierra la ventana
    mostrarAlerta(id ? 'Concierto modificado' : 'Concierto creado', 'exito');   // mensajito de exito
    cargarConciertos();   // recarga lista y contadores
});

async function cargarConciertos() {   // pide los conciertos y pinta todo
    const respuesta = await fetch('/api/conciertos');   // get /api/conciertos
    const conciertos = await respuesta.json();   // convierte la respuesta en array
    todosLosConciertos = conciertos;   // la guarda para filtrar y ordenar
    aplicarFiltros();   // pinta las tarjetas
    pintarContadores(conciertos);   // actualiza los contadores
}

iniciarSesionPanel();   // comprueba la sesion al cargar la pagina
cargarConciertos();   // y pinta los conciertos
