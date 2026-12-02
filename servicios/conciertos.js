// Reglas de los conciertos: limpia y valida los datos que llegan antes de guardarlos.

const DESCRIPCION_MINIMA = 10;
const FORMATO_NOMBRE = /^[\p{L}\p{M}0-9 \-—&/'.,!()]+$/u;
const PRECIO_MAXIMO = 9999.99;
const DOMINIOS_REDES = {
    instagram: ['instagram.com'],
    facebook: ['facebook.com', 'fb.com'],
    youtube: ['youtube.com', 'youtu.be']
};

const camposTexto = [
    'artista',
    'fecha',
    'hora',
    'descripcion',
    'estilo',
    'imagen_url',
    'instagram',
    'facebook',
    'youtube'
];

// Comprueba que una fecha AAAA-MM-DD existe en el calendario (rechaza el 31 de febrero).
// JavaScript no da error con una fecha imposible: la pasa al mes siguiente.
// Si al crearla el dia o el mes cambian, es que no existia.
function fechaExiste(texto) {
    const [anio, mes, dia] = texto.split('-').map(Number);
    const fecha = new Date(Date.UTC(anio, mes - 1, dia));
    return fecha.getUTCMonth() === mes - 1 && fecha.getUTCDate() === dia;
}

// Devuelve una copia de los datos lista para validar y guardar:
// quita los espacios de los extremos (asi '   ' cuenta como vacio)
// y convierte las redes vacias ('') en null, que es como se guarda "no tiene"
function limpiarConcierto(concierto) {
    const limpio = { ...concierto };

    for (const campo of camposTexto) {
        if (typeof limpio[campo] === 'string') limpio[campo] = limpio[campo].trim();
    }
    for (const campo of ['instagram', 'facebook', 'youtube']) {
        if (limpio[campo] === '') limpio[campo] = null;
    }
    return limpio;
}

// Fecha de hoy en AAAA-MM-DD en España, que es donde estan el chiringuito y el admin.
// Con la hora del servidor no vale: Render va con la hora de Londres, y entre las 00:00 y las 02:00
// de España seguiria creyendo que es ayer. El formato 'en-CA' es justo AAAA-MM-DD.
const FORMATO_HOY_ESPANA = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' });
function fechaDeHoy() {
    return FORMATO_HOY_ESPANA.format(new Date());
}

// fechaAnterior: la que ya tenia el concierto al editar. Se puede dejar aunque sea pasada, pero no cambiar a otra pasada
function validarConcierto(concierto, fechaAnterior = null) {
    // Si algun campo de texto no es texto (123, [], {}) se para aqui: el resto de comprobaciones
    // usan metodos de texto (split, trim, length) y fallarian
    const erroresTipo = validarTipos(concierto);
    if (erroresTipo.length != 0) return erroresTipo;

    const errores = [];
    const obligatorios = ['artista', 'fecha', 'hora', 'descripcion', 'estilo', 'imagen_url'];
    const formatoFecha = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
    const formatoHora = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;

    for (const campo of obligatorios) {
        if (concierto[campo] == null || concierto[campo] == '') {
            errores.push(`Falta el campo ${campo}`);
        }
    }
    const fecha = concierto.fecha;
    // Si no ha llegado fecha, ya lo dice el error de "Falta el campo": aqui no se mira
    if (fecha) {
        if (!formatoFecha.test(fecha)) {
            errores.push('Formato de fecha incorrecto (AAAA-MM-DD)');
        } else if (!fechaExiste(fecha)) errores.push('La fecha no existe');
        else if (fecha < fechaDeHoy() && fecha !== fechaAnterior) errores.push('La fecha no puede ser anterior a hoy');
    }

    const hora = concierto.hora;
    if (hora) {
        if (!formatoHora.test(hora)) errores.push('Formato de hora incorrecto (HH:MM)');
    }

    const longitudes = validarLongitudes(concierto);
    errores.push(...longitudes);

    // Letras, numeros, espacios y signos de nombres ("AC/DC", "Rock & Blues", "Blink-182"), con al menos una letra
    for (const campo of ['artista', 'estilo']) {
        const valor = concierto[campo];
        if (valor && (!FORMATO_NOMBRE.test(valor) || !/\p{L}/u.test(valor))) {
            errores.push(`El campo ${campo} solo puede contener letras, numeros, espacios y - — & / ' . , ! ( )`);
        }
    }
    if (concierto.descripcion && concierto.descripcion.length < DESCRIPCION_MINIMA) {
        errores.push(`La descripcion tiene que tener al menos ${DESCRIPCION_MINIMA} caracteres`);
    }

    if (!validarPrecio(concierto.precio))
        errores.push(`El precio tiene que ser entre 0 y ${PRECIO_MAXIMO} (maximo 2 decimales)`);

    for (const campo of ['imagen_url', 'instagram', 'facebook', 'youtube']) {
        if (!validarEnlace(concierto[campo]))
            errores.push(`El campo ${campo} tiene que empezar por http:// o https://`);
        else if (!validarRed(campo, concierto[campo]))
            errores.push(`El enlace de ${campo} tiene que ser de ${DOMINIOS_REDES[campo].join(' o ')}`);
    }

    if (!validarDestacado(concierto.destacado)) errores.push('El campo destacado tiene que ser true o false');

    return errores;
}

// Si no llega precio vale: se guarda 0 (entrada libre). Si llega, tiene que ser un numero de verdad
// (no un texto como '5'), no negativo y que quepa en la columna DECIMAL(6, 2)
function validarPrecio(precio) {
    if (precio == null) return true;
    return (
        typeof precio === 'number' &&
        precio >= 0 &&
        precio <= PRECIO_MAXIMO &&
        Number.isInteger(Math.round(precio * 100 * 1e6) / 1e6)
    );
}

// Cada red tiene que ser de su web (tambien con www. o m. delante)
function validarRed(campo, enlace) {
    if (!enlace || !DOMINIOS_REDES[campo]) return true;
    try {
        const dominio = new URL(enlace).hostname.replace(/^(www|m)\./, '');
        return DOMINIOS_REDES[campo].includes(dominio);
    } catch {
        return false;
    }
}

// Si el enlace no llega vale: las redes son opcionales, y si falta la imagen ya lo dice "Falta el campo"
function validarEnlace(enlace) {
    if (!enlace) return true;
    const formatoEnlace = /^https?:\/\/\S+$/;
    return formatoEnlace.test(enlace.trim());
}
function validarLongitudes(concierto) {
    const errores = [];
    const longitudes = {
        artista: 100,
        estilo: 50,
        descripcion: 250,
        imagen_url: 255,
        instagram: 255,
        facebook: 255,
        youtube: 255
    };

    // en cada vuelta, campo es el nombre y maximo su long max, un pair vaya
    for (const [campo, maximo] of Object.entries(longitudes)) {
        const valor = concierto[campo];
        // si el campo no ha llegado no se mide, eso ya lo dice "Falta el campo" o es opcional
        if (valor && valor.length > maximo) {
            errores.push(`Longitud maxima de ${campo} es ${maximo}`);
        }
    }
    return errores;
}
// Si no llega vale: los que faltan ya los dice "Falta el campo" o son opcionales
function validarTipos(concierto) {
    const errores = [];
    for (const campo of camposTexto) {
        const valor = concierto[campo];
        if (valor != null && typeof valor !== 'string') errores.push(`El campo ${campo} tiene que ser texto`);
    }
    return errores;
}
// Si no llega vale: se guarda false. Si llega, solo true o false (no 1, 'si' ni 'true')
function validarDestacado(destacado) {
    if (destacado == null) return true;
    return typeof destacado === 'boolean';
}

module.exports = { limpiarConcierto, validarConcierto };
