// Aplica las preferencias guardadas (tema, contraste, tamano de letra, animaciones, idioma) ANTES de pintar la pagina.
// Va en el <head> sin defer a proposito: si esperara, la pagina saldria un instante en claro y luego saltaria a oscuro.
// Las preferencias viven en localStorage: son de este navegador, no hace falta cuenta ni base de datos.

(function () {
    const CLAVE = 'cid-preferencias';
    let preferencias = {};
    try {
        preferencias = JSON.parse(localStorage.getItem(CLAVE)) || {};
    } catch (error) {
        preferencias = {};
    }

    const raiz = document.documentElement;
    const tema = preferencias.tema || 'sistema';
    const sistemaOscuro = window.matchMedia('(prefers-color-scheme: dark)').matches;
    raiz.dataset.tema = tema === 'sistema' ? (sistemaOscuro ? 'oscuro' : 'claro') : tema;

    if (preferencias.contraste === 'alto') raiz.dataset.contraste = 'alto';
    if (preferencias.letra) raiz.dataset.letra = preferencias.letra;
    if (preferencias.movimiento === 'reducido') raiz.dataset.movimiento = 'reducido';

    // Idioma: si es ingles, la pagina se queda invisible hasta que idioma.js pone los textos (asi no se ve el espanol un instante).
    // Por si el fichero de textos no llegara, a los 2 segundos se ensena igualmente.
    if (preferencias.idioma === 'en') {
        raiz.lang = 'en';
        raiz.classList.add('traduciendo');
        setTimeout(() => raiz.classList.remove('traduciendo'), 2000);
    }
})();
