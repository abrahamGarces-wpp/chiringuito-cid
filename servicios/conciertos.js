// Servicio de conciertos: contendra la logica de negocio (validaciones, reglas)
// entre las rutas y la capa de datos.

const camposTexto = ['artista', 'fecha', 'hora', 'descripcion', 'estilo', 'imagen_url', 'instagram', 'facebook', 'youtube'];

// Comprueba que una fecha AAAA-MM-DD existe en el calendario (rechaza el 31 de febrero).
// JavaScript no da error con una fecha imposible: la pasa al mes siguiente.
// Si al crearla el dia o el mes cambian, es que no existia.
function fechaExiste(texto){
    const [anio, mes, dia] = texto.split('-').map(Number);
    const fecha = new Date(Date.UTC(anio, mes - 1, dia));
    return fecha.getUTCMonth() === mes - 1 && fecha.getUTCDate() === dia;
}

// Devuelve una copia de los datos lista para validar y guardar:
// quita los espacios de los extremos (asi '   ' cuenta como vacio)
// y convierte las redes vacias ('') en null, que es como se guarda "no tiene"
function limpiarConcierto(concierto){
    const limpio = {...concierto};

    for(const campo of camposTexto){
        if(typeof limpio[campo] === 'string') limpio[campo] = limpio[campo].trim();
    }
    for(const campo of ['instagram', 'facebook', 'youtube']){
        if(limpio[campo] === '') limpio[campo] = null;
    }
    return limpio;
}

function validarConcierto(concierto){
    // Si algun campo de texto no es texto (123, [], {}) se para aqui: el resto de comprobaciones
    // usan metodos de texto (split, trim, length) y fallarian
    const erroresTipo = validarTipos(concierto);
    if(erroresTipo.length != 0) return erroresTipo;

    const errores = [];
    const obligatorios = ['artista', 'fecha', 'hora', 'descripcion', 'estilo', 'imagen_url'];
    const formatoFecha = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
    const formatoHora = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;

    for(const campo of obligatorios){
        if(concierto[campo] == null || concierto[campo] == ''){
             errores.push(`Falta el campo ${campo}`);
        }
    }
    const fecha = concierto.fecha;
    // Si no ha llegado fecha, ya lo dice el error de "Falta el campo": aqui no se mira
    if(fecha){
        if(!formatoFecha.test(fecha)){
            errores.push('Formato de fecha incorrecto (AAAA-MM-DD)');
        }else if(!fechaExiste(fecha)) errores.push('La fecha no existe');
    }

    const hora = concierto.hora;
    if(hora){
        if(!formatoHora.test(hora)) errores.push('Formato de hora incorrecto (HH:MM)');
    }

    const longitudes = validarLongitudes(concierto);
    errores.push(...longitudes);

    if(!validarPrecio(concierto.precio)) errores.push('El precio tiene que ser un numero mayor o igual que 0');

    for(const campo of ['imagen_url', 'instagram', 'facebook', 'youtube']){
        if(!validarEnlace(concierto[campo])) errores.push(`El campo ${campo} tiene que empezar por http:// o https://`);
    }

    if(!validarDestacado(concierto.destacado)) errores.push('El campo destacado tiene que ser true o false');

    return errores;
}


// Si no llega precio vale: se guarda 0 (entrada libre). Si llega, tiene que ser un numero de verdad
// (no un texto como '5') y no negativo
function validarPrecio(precio){
    if(precio == null) return true;
    return typeof precio === 'number' && precio >= 0;
}

// Si el enlace no llega vale: las redes son opcionales, y si falta la imagen ya lo dice "Falta el campo"
function validarEnlace(enlace){
    if(!enlace) return true;
    const formatoEnlace = /^https?:\/\/\S+$/;
    return formatoEnlace.test(enlace.trim());
}
function validarLongitudes(concierto){
    const errores = [];
    const longitudes = {
        artista: 100,
        estilo: 50,
        descripcion: 255,
        imagen_url: 255,
        instagram: 255,
        facebook: 255,
        youtube: 255
    };

    // en cada vuelta, campo es el nombre y maximo su long max, un pair vaya
    for(const [campo, maximo] of Object.entries(longitudes)){
        const valor = concierto[campo];
        // si el campo no ha llegado no se mide, eso ya lo dice "Falta el campo" o es opcional
        if(valor && valor.length > maximo){
            errores.push(`Longitud maxima de ${campo} es ${maximo}`);
        }
    }
    return errores;
}
// Si no llega vale: los que faltan ya los dice "Falta el campo" o son opcionales
function validarTipos(concierto){
    const errores = [];
    for(const campo of camposTexto){
        const valor = concierto[campo];
        if(valor != null && typeof valor !== 'string') errores.push(`El campo ${campo} tiene que ser texto`);
    }
    return errores;
}
// Si no llega vale: se guarda false. Si llega, solo true o false (no 1, 'si' ni 'true')
function validarDestacado(destacado){
    if(destacado == null) return true;
    return typeof destacado === 'boolean';
}


module.exports = {limpiarConcierto, validarConcierto};