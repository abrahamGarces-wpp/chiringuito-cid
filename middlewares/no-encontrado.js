// Middleware para rutas inexistentes: respondera con un 404.


function noEncontrado(req, res, next){
    res.status(404).json({mensaje: "Error: no encontrado"});
}

module.exports = noEncontrado;