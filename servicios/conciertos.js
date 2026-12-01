// Servicio de conciertos: contendra la logica de negocio (validaciones, reglas)
// entre las rutas y la capa de datos.

const DESCRIPCION_MINIMA = 10;   // minimo de caracteres de la descripcion
const FORMATO_NOMBRE = /^[\p{L}\p{M}0-9 \-—&/'.,!()]+$/u;   // regex: letras (con tildes), numeros, espacios y esos signos
const PRECIO_MAXIMO = 9999.99;   // lo maximo que cabe en la columna DECIMAL(6, 2)
const DOMINIOS_REDES = {   // de que web tiene que ser cada red
    instagram: ['instagram.com'],   // instagram solo de instagram.com
    facebook: ['facebook.com', 'fb.com'],   // facebook de facebook.com o fb.com
    youtube: ['youtube.com', 'youtu.be']   // youtube de youtube.com o youtu.be
};

const camposTexto = ['artista', 'fecha', 'hora', 'descripcion', 'estilo', 'imagen_url', 'instagram', 'facebook', 'youtube'];   // campos que tienen que llegar como texto

// Comprueba que una fecha AAAA-MM-DD existe en el calendario (rechaza el 31 de febrero).
// JavaScript no da error con una fecha imposible: la pasa al mes siguiente.
// Si al crearla el dia o el mes cambian, es que no existia.
function fechaExiste(texto){   // la usa validarConcierto
    const [anio, mes, dia] = texto.split('-').map(Number);   // '2027-02-31' -> [2027, 2, 31] en numeros
    const fecha = new Date(Date.UTC(anio, mes - 1, dia));   // crea la fecha (en js los meses van de 0 a 11)
    return fecha.getUTCMonth() === mes - 1 && fecha.getUTCDate() === dia;   // true si el dia y el mes no se han movido
}

// Devuelve una copia de los datos lista para validar y guardar:
// quita los espacios de los extremos (asi '   ' cuenta como vacio)
// y convierte las redes vacias ('') en null, que es como se guarda "no tiene"
function limpiarConcierto(concierto){   // la usan las rutas post y put antes de validar
    const limpio = {...concierto};   // copia del objeto para no tocar el original

    for(const campo of camposTexto){   // recorre los campos de texto
        if(typeof limpio[campo] === 'string') limpio[campo] = limpio[campo].trim();   // si es texto le quita los espacios de los lados
    }
    for(const campo of ['instagram', 'facebook', 'youtube']){   // recorre las redes
        if(limpio[campo] === '') limpio[campo] = null;   // red vacia -> null
    }
    return limpio;   // devuelve la copia limpia
}

// Fecha de hoy en AAAA-MM-DD, en la hora local del servidor
function fechaDeHoy(){   // la usa validarConcierto para no aceptar fechas pasadas
    const hoy = new Date();   // fecha y hora de ahora
    const mes = String(hoy.getMonth() + 1).padStart(2, '0');   // mes con dos cifras (los meses van de 0 a 11)
    const dia = String(hoy.getDate()).padStart(2, '0');   // dia con dos cifras
    return `${hoy.getFullYear()}-${mes}-${dia}`;   // aaaa-mm-dd
}

// fechaAnterior: la que ya tenia el concierto al editar. Se puede dejar aunque sea pasada, pero no cambiar a otra pasada
function validarConcierto(concierto, fechaAnterior = null){   // devuelve un array con los errores (vacio si todo bien)
    // Si algun campo de texto no es texto (123, [], {}) se para aqui: el resto de comprobaciones
    // usan metodos de texto (split, trim, length) y fallarian
    const erroresTipo = validarTipos(concierto);   // errores de tipo
    if(erroresTipo.length != 0) return erroresTipo;   // si hay, devuelve solo esos

    const errores = [];   // aqui se van juntando los errores
    const obligatorios = ['artista', 'fecha', 'hora', 'descripcion', 'estilo', 'imagen_url'];   // campos que no pueden faltar
    const formatoFecha = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;   // regex: aaaa-mm-dd
    const formatoHora = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;   // regex: hh:mm o hh:mm:ss

    for(const campo of obligatorios){   // recorre los obligatorios
        if(concierto[campo] == null || concierto[campo] == ''){   // si no llega o esta vacio
             errores.push(`Falta el campo ${campo}`);   // anade el error
        }
    }
    const fecha = concierto.fecha;   // la fecha a comprobar
    // Si no ha llegado fecha, ya lo dice el error de "Falta el campo": aqui no se mira
    if(fecha){   // solo si ha llegado
        if(!formatoFecha.test(fecha)){   // test devuelve true si cumple la regex
            errores.push('Formato de fecha incorrecto (AAAA-MM-DD)');   // formato mal
        }else if(!fechaExiste(fecha)) errores.push('La fecha no existe');   // formato bien pero no existe en el calendario
        else if(fecha < fechaDeHoy() && fecha !== fechaAnterior) errores.push('La fecha no puede ser anterior a hoy');   // pasada y distinta de la que ya tenia: no vale
    }

    const hora = concierto.hora;   // la hora a comprobar
    if(hora){   // solo si ha llegado
        if(!formatoHora.test(hora)) errores.push('Formato de hora incorrecto (HH:MM)');   // formato mal
    }

    const longitudes = validarLongitudes(concierto);   // errores de longitud
    errores.push(...longitudes);   // los anade todos (... los separa uno a uno)

    // Letras, numeros, espacios y signos de nombres ("AC/DC", "Rock & Blues", "Blink-182"), con al menos una letra
    for(const campo of ['artista', 'estilo']){   // artista y estilo siguen la misma regla
        const valor = concierto[campo];   // lo que ha llegado
        if(valor && (!FORMATO_NOMBRE.test(valor) || !/\p{L}/u.test(valor))){   // tiene algun caracter raro o ninguna letra
            errores.push(`El campo ${campo} solo puede contener letras, numeros, espacios y - — & / ' . , ! ( )`);   // anade el error
        }
    }
    if(concierto.descripcion && concierto.descripcion.length < DESCRIPCION_MINIMA){   // descripcion demasiado corta
        errores.push(`La descripcion tiene que tener al menos ${DESCRIPCION_MINIMA} caracteres`);   // anade el error
    }

    if(!validarPrecio(concierto.precio)) errores.push(`El precio tiene que ser entre 0 y ${PRECIO_MAXIMO} (maximo 2 decimales)`);   // precio mal

    for(const campo of ['imagen_url', 'instagram', 'facebook', 'youtube']){   // recorre la imagen y las redes
        if(!validarEnlace(concierto[campo])) errores.push(`El campo ${campo} tiene que empezar por http:// o https://`);   // no empieza por http:// o https://
        else if(!validarRed(campo, concierto[campo])) errores.push(`El enlace de ${campo} tiene que ser de ${DOMINIOS_REDES[campo].join(' o ')}`);   // empieza bien pero no es de su web
    }

    if(!validarDestacado(concierto.destacado)) errores.push('El campo destacado tiene que ser true o false');   // destacado mal

    return errores;   // devuelve la lista de errores
}


// Si no llega precio vale: se guarda 0 (entrada libre). Si llega, tiene que ser un numero de verdad
// (no un texto como '5'), no negativo y que quepa en la columna DECIMAL(6, 2)
function validarPrecio(precio){   // la usa validarConcierto
    if(precio == null) return true;   // no ha llegado: vale
    return typeof precio === 'number' && precio >= 0 && precio <= PRECIO_MAXIMO && Number.isInteger(Math.round(precio * 100 * 1e6) / 1e6);   // numero, entre 0 y el maximo y sin mas de 2 decimales
}

// Cada red tiene que ser de su web (tambien con www. o m. delante)
function validarRed(campo, enlace){   // la usa validarConcierto
    if(!enlace || !DOMINIOS_REDES[campo]) return true;   // sin enlace o sin web fija (imagen_url): vale
    try{   // new URL falla si el enlace esta mal escrito
        const dominio = new URL(enlace).hostname.replace(/^(www|m)\./, '');   // dominio del enlace sin www. ni m. delante
        return DOMINIOS_REDES[campo].includes(dominio);   // true si es uno de los permitidos
    }catch{   // enlace imposible de leer
        return false;   // no vale
    }
}

// Si el enlace no llega vale: las redes son opcionales, y si falta la imagen ya lo dice "Falta el campo"
function validarEnlace(enlace){   // la usa validarConcierto
    if(!enlace) return true;   // no ha llegado: vale
    const formatoEnlace = /^https?:\/\/\S+$/;   // regex: http:// o https:// y sin espacios
    return formatoEnlace.test(enlace.trim());   // true si cumple
}
function validarLongitudes(concierto){   // comprueba que ningun texto pase del maximo de la bd
    const errores = [];   // errores de longitud
    const longitudes = {   // maximo de cada campo, igual que en schema.sql
        artista: 100,
        estilo: 50,
        descripcion: 250,
        imagen_url: 255,
        instagram: 255,
        facebook: 255,
        youtube: 255
    };

    // en cada vuelta, campo es el nombre y maximo su long max, un pair vaya
    for(const [campo, maximo] of Object.entries(longitudes)){   // en cada vuelta el nombre del campo y su maximo
        const valor = concierto[campo];   // el texto que ha llegado
        // si el campo no ha llegado no se mide, eso ya lo dice "Falta el campo" o es opcional
        if(valor && valor.length > maximo){   // se pasa del maximo
            errores.push(`Longitud maxima de ${campo} es ${maximo}`);   // anade el error
        }
    }
    return errores;   // devuelve los errores de longitud
}
// Si no llega vale: los que faltan ya los dice "Falta el campo" o son opcionales
function validarTipos(concierto){   // la usa validarConcierto lo primero
    const errores = [];   // errores de tipo
    for(const campo of camposTexto){   // recorre los campos de texto
        const valor = concierto[campo];   // lo que ha llegado
        if(valor != null && typeof valor !== 'string') errores.push(`El campo ${campo} tiene que ser texto`);   // ha llegado pero no es texto
    }
    return errores;   // devuelve los errores de tipo
}
// Si no llega vale: se guarda false. Si llega, solo true o false (no 1, 'si' ni 'true')
function validarDestacado(destacado){   // la usa validarConcierto
    if(destacado == null) return true;   // no ha llegado: vale
    return typeof destacado === 'boolean';   // solo true o false
}


module.exports = {limpiarConcierto, validarConcierto};   // las usa routes/conciertos.js