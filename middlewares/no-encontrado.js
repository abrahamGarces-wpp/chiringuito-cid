// Rutas de la API que no existen: responde con un 404 en JSON.

function noEncontrado(req, res, next) {
    res.status(404).json({ mensaje: 'Error: no encontrado' });
}

module.exports = noEncontrado;
