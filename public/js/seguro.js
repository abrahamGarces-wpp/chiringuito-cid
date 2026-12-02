// Limpia los datos que vienen de la base de datos antes de meterlos en el HTML con innerHTML.
// Sin esto, si alguien escribe codigo en un campo del panel (por ejemplo <img src=x onerror="...">),
// ese codigo se ejecutaria en el navegador de cada persona que vea la pagina (ataque XSS).

// Convierte & < > " ' en su version de texto: el navegador los ensena, pero nunca los ejecuta
function escapar(texto) {
    return String(texto ?? '').replace(
        /[&<>"']/g,
        letra => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[letra]
    );
}

// Solo deja pasar enlaces http:// o https:// (asi no cuela un "javascript:..."); si no, devuelve ''
function enlaceSeguro(enlace) {
    try {
        const url = new URL(enlace);
        return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : '';
    } catch (error) {
        return '';
    }
}

// Copia del concierto con todos los textos escapados y los enlaces comprobados, lista para pintar
function conciertoSeguro(concierto) {
    const seguro = { ...concierto };
    for (const campo of ['artista', 'descripcion', 'estilo', 'hora', 'fecha']) {
        seguro[campo] = escapar(concierto[campo]);
    }
    for (const campo of ['imagen_url', 'instagram', 'facebook', 'youtube']) {
        seguro[campo] = escapar(enlaceSeguro(concierto[campo]));
    }
    seguro.id = Number(concierto.id);
    return seguro;
}
