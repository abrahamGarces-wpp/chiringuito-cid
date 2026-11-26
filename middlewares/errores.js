// Middleware de manejo de errores: capturara los errores de la app
// y respondera con un mensaje y codigo HTTP adecuados.


function errores(error, req, res, next){
    console.error(error);
    res.status(error.status || 500).json({mensaje: "Error interno"});
}

module.exports = errores;