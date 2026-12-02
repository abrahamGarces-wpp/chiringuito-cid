// Manejo de errores de la API: registra el error y responde con un codigo y un mensaje sin detalles internos.

function errores(error, req, res, next) {
    console.error(error);
    // Algunos errores traen su codigo, como el 400 de un JSON mal escrito. Si no, es fallo nuestro: 500
    const codigo = error.status || 500;
    let mensaje = 'Error interno';
    if (codigo !== 500) mensaje = 'La petición no es válida';
    res.status(codigo).json({ mensaje });
}

module.exports = errores;
