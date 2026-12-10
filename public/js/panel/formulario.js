// Panel del admin (5/6): formulario de crear y editar. Reglas de cada campo, vista previa de la imagen y borrador.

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
    titulo.textContent = concierto?.id ? 'Modificar Concierto' : 'Nuevo Concierto';
    document.getElementById('boton-guardar').textContent = concierto?.id ? 'Actualizar Concierto' : 'Crear Concierto';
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
