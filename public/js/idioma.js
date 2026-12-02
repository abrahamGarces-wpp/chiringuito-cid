// Idioma de la web: espanol o ingles. Todos los textos viven en i18n/es.json e i18n/en.json.
// En el HTML, cada texto lleva la clave de su traduccion:
//   data-i18n="clave"                       cambia el texto
//   data-i18n-html="clave"                  cambia el texto respetando su <em> (solo textos nuestros, nunca datos de la base)
//   data-i18n-attr="aria-label:clave;alt:otra"  cambia atributos (aria-label, alt, placeholder, content...)
// El idioma elegido se guarda con el resto de preferencias (preferencias.js).

const IDIOMAS = {
    es: { locale: 'es-ES' },
    en: { locale: 'en-GB' }
};

let idiomaActual = leerPreferencias().idioma in IDIOMAS ? leerPreferencias().idioma : 'es';
let textos = {};

async function cargarTextos(codigo) {
    const respuesta = await fetch(`i18n/${codigo}.json`);
    if (!respuesta.ok) throw new Error(`No se ha podido cargar el idioma ${codigo}`);
    return respuesta.json();
}

// Devuelve el texto de una clave. Los huecos {nombre} se rellenan con datos: t('tema.actual', { tema: 'Claro' })
function t(clave, datos = {}) {
    const texto = textos[clave] ?? clave;
    return texto.replace(/\{(\w+)\}/g, (hueco, nombre) => (nombre in datos ? datos[nombre] : hueco));
}

// Para fechas y numeros: 'es-ES' o 'en-GB'
function localeActual() {
    return IDIOMAS[idiomaActual].locale;
}

// Pone los textos del idioma actual en todo lo que cuelga de "raiz"
function traducir(raiz = document) {
    raiz.querySelectorAll('[data-i18n]').forEach(elemento => {
        if (elemento.dataset.i18n in textos) elemento.textContent = t(elemento.dataset.i18n);
    });
    raiz.querySelectorAll('[data-i18n-html]').forEach(elemento => {
        if (elemento.dataset.i18nHtml in textos) elemento.innerHTML = t(elemento.dataset.i18nHtml);
    });
    raiz.querySelectorAll('[data-i18n-attr]').forEach(elemento => {
        for (const par of elemento.dataset.i18nAttr.split(';')) {
            const [atributo, clave] = par.split(':').map(parte => parte.trim());
            if (atributo && clave in textos) elemento.setAttribute(atributo, t(clave));
        }
    });
}

function aplicarIdioma() {
    document.documentElement.lang = idiomaActual;
    traducir(document);
}

// Promesa que se cumple cuando ya estan los textos: el resto de scripts la esperan antes de pintar
const idiomaListo = cargarTextos(idiomaActual)
    .then(datos => {
        textos = datos;
        aplicarIdioma();
    })
    .catch(() => {
        // Si el fichero no llega, la pagina se queda con el espanol que ya trae el HTML
        idiomaActual = 'es';
    })
    .finally(() => document.documentElement.classList.remove('traduciendo'));

async function cambiarIdioma(codigo) {
    if (!(codigo in IDIOMAS) || codigo === idiomaActual) return;
    textos = await cargarTextos(codigo);
    idiomaActual = codigo;
    guardarPreferencia('idioma', codigo);
    aplicarIdioma();
    // Las partes que pinta el JS (fechas, tarjetas, carrusel) escuchan esto para repintarse
    document.dispatchEvent(new CustomEvent('cambio-idioma'));
}

// Selector de la navbar: un boton con la bandera del idioma actual que despliega Espanol / English
function conectarSelectorIdioma() {
    const contenedor = document.getElementById('selector-idioma');
    const boton = contenedor.querySelector('.selector-boton');

    const marcarOpcion = conectarDesplegable(contenedor, async codigo => {
        await cambiarIdioma(codigo);
        marcar(codigo);
    });

    function marcar(codigo) {
        marcarOpcion(codigo);
        boton.querySelector('use').setAttribute('href', `img/iconos.svg#bandera-${codigo}`);
    }

    marcar(idiomaActual);
}
