// Middleware que solo deja usar la API desde las paginas de esta web.
// El navegador marca cada peticion con la cabecera Sec-Fetch-Site:
//   - "same-origin": la hace una pagina de esta web (el fetch de publico.js, del panel...) -> pasa
//   - "none": alguien ha escrito la direccion de la API en la barra del navegador -> 403
//   - "cross-site" / "same-site": la hace otra web -> 403
// Los navegadores antiguos no mandan esa cabecera: entonces se mira de que pagina viene (Origin o Referer).
// Una peticion sin ninguna de las tres (curl, Postman, un programa) tambien se rechaza.

function vieneDeEstaWeb(req) {
    const procedencia = req.get('Origin') || req.get('Referer');
    try {
        return new URL(procedencia).host === req.get('Host');
    } catch {
        return false;
    }
}

function soloDesdeLaWeb(req, res, next) {
    const sitio = req.get('Sec-Fetch-Site');
    if (sitio === 'same-origin' || (!sitio && vieneDeEstaWeb(req))) return next();
    res.status(403).json({ mensaje: 'Acceso no permitido' });
}

module.exports = soloDesdeLaWeb;
