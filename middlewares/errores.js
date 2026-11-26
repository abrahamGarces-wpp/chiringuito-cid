// Middleware de manejo de errores: capturara los errores de la app
// y respondera con un mensaje y codigo HTTP adecuados.


function errores(error, req, res, next){
    console.error(error);
    // Algunos errores traen su codigo, como el 400 de un JSON mal escrito. Si no, es fallo nuestro: 500
    const codigo = error.status || 500;
    let mensaje = 'Error interno';
    if(codigo !== 500) mensaje = 'La petición no es válida';
    res.status(codigo).json({mensaje});
}

module.exports = errores;