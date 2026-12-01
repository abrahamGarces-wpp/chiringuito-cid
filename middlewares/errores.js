// Middleware de manejo de errores: capturara los errores de la app
// y respondera con un mensaje y codigo HTTP adecuados.


// express sabe que es de errores porque tiene 4 parametros. llega aqui cuando una ruta hace next(error)
function errores(error, req, res, next){   // recibe el error, la peticion, la respuesta y next
    console.error(error);   // saca el error por la consola del servidor para poder verlo
    // Algunos errores traen su codigo, como el 400 de un JSON mal escrito. Si no, es fallo nuestro: 500
    const codigo = error.status || 500;   // usa el codigo del error y si no tiene, 500
    let mensaje = 'Error interno';   // mensaje por defecto para errores del servidor
    if(codigo !== 500) mensaje = 'La petición no es válida';   // si no es 500 el fallo es de la peticion
    res.status(codigo).json({mensaje});   // responde con el codigo y el mensaje en json
}

module.exports = errores;   // lo exportamos para usarlo en index.js