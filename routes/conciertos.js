// Rutas de conciertos: definira los endpoints del CRUD y los conectara con el servicio.
const express = require('express');   // importa express
const router = express.Router();   // router: grupo de rutas que index.js monta en /api/conciertos
const {listarConciertos, obtenerConciertoPorId, crearConcierto, modificarConcierto, eliminarConcierto} = require('../datos/conciertos');   // consultas sql de datos/conciertos.js
const {limpiarConcierto, validarConcierto} = require('../servicios/conciertos')   // limpieza y validacion de servicios/conciertos.js
const {requiereSesion} = require('../middlewares/sesion');   // middleware que exige sesion de admin

// get /api/conciertos: lista todos (publica, la usan la web y el panel)
router.get('/', async (req, res, next) => {   // async porque espera a la base de datos
    try{   // si algo falla salta al catch
    const conciertos = await listarConciertos();   // pide los conciertos ya ordenados por fecha
    res.json(conciertos);   // los devuelve en json
    }catch(error){
        next(error);   // pasa el error a middlewares/errores.js
    }
});

// get /api/conciertos/5: devuelve uno solo
router.get('/:id', async (req, res, next) => {   // :id es lo que venga en la url
    try{   // si algo falla salta al catch
        const concierto = await obtenerConciertoPorId(req.params.id);   // req.params.id es el numero de la url
        if(concierto != null) res.json(concierto);   // si existe lo devuelve
        else {
            res.status(404).json({mensaje:'Ese concierto no existe'});   // si no, 404
        }
    }catch(error){
        next(error);   // al middleware de errores
    }
});

// post /api/conciertos: crea uno. primero requiereSesion comprueba que hay sesion de admin
router.post('/', requiereSesion, async (req, res, next) => {   // si no hay sesion, requiereSesion responde 401 y no llega aqui
    try{   // si algo falla salta al catch
    const concierto = limpiarConcierto(req.body);   // quita espacios y pasa las redes vacias a null
    const listaErrores = validarConcierto(concierto);   // array con los errores encontrados
    if(listaErrores.length != 0) return res.status(400).json({errores: listaErrores});   // si hay errores, 400 y no se guarda

    const creado = await crearConcierto(concierto);   // lo inserta y recibe el id nuevo
    res.status(201).json({mensaje: `Concierto creado con id: ${creado}`, creado});   // 201 = creado

    }catch(error){
        next(error);   // al middleware de errores
    }
});

// put /api/conciertos/5: modifica uno (tambien exige sesion)
router.put('/:id', requiereSesion, async (req, res, next) => {   // si no hay sesion, 401
    try{   // si algo falla salta al catch
    const anterior = await obtenerConciertoPorId(req.params.id);   // el concierto tal como esta ahora
    if(!anterior) return res.status(404).json({mensaje: 'Error al modificar el concierto, no existe'});   // si no existe, 404 antes de validar

    const concierto = limpiarConcierto(req.body);   // limpia los datos nuevos
    const listaErrores = validarConcierto(concierto, anterior.fecha);   // se pasa la fecha anterior para poder dejarla aunque ya haya pasado
    if(listaErrores.length != 0) return res.status(400).json({errores: listaErrores});   // si hay errores, 400

    const modificado = await modificarConcierto(req.params.id, concierto);   // true si se ha cambiado
    if(modificado){   // todo bien
        res.json({mensaje: 'Concierto modificado con exito ', modificado});   // respuesta de exito
    }else{
        res.status(404).json({mensaje: 'Error al modificar el concierto, no existe'});   // se ha borrado entre medias: 404
    }
    }catch(error){
        next(error);   // al middleware de errores
    }
});

// delete /api/conciertos/5: borra uno (tambien exige sesion)
router.delete('/:id', requiereSesion, async (req, res, next) => {   // si no hay sesion, 401
    try{   // si algo falla salta al catch
    const borrado = await eliminarConcierto(req.params.id);   // true si existia y se ha borrado
    if(borrado){   // todo bien
        res.json({mensaje: 'Concierto eliminado con exito ', borrado});   // respuesta de exito
    }else{
        res.status(404).json({mensaje: 'Error al eliminar el concierto, no existe'});   // ese id no existe
    }
    }catch(error){
        next(error);   // al middleware de errores
    }
});





module.exports = router;   // lo exporta para montarlo en index.js