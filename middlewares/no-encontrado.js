// Middleware para rutas inexistentes: respondera con un 404.


// se usa en index.js al final de las rutas de /api: si llega aqui es que ninguna ruta ha respondido
function noEncontrado(req, res, next){   // middleware normal con req, res y next
    res.status(404).json({mensaje: "Error: no encontrado"});   // responde 404 con un mensaje en json
}

module.exports = noEncontrado;   // lo exportamos para usarlo en index.js