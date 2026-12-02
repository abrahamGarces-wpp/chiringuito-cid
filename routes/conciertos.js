// Rutas de conciertos: el CRUD de la API. Leer es publico; crear, editar y borrar piden sesion.
const express = require('express');
const router = express.Router();
const {
    listarConciertos,
    obtenerConciertoPorId,
    crearConcierto,
    modificarConcierto,
    eliminarConcierto
} = require('../datos/conciertos');
const { limpiarConcierto, validarConcierto } = require('../servicios/conciertos');
const { requiereSesion } = require('../middlewares/sesion');

router.get('/', async (req, res, next) => {
    try {
        const conciertos = await listarConciertos();
        res.json(conciertos);
    } catch (error) {
        next(error);
    }
});

router.get('/:id', async (req, res, next) => {
    try {
        const concierto = await obtenerConciertoPorId(req.params.id);
        if (concierto != null) res.json(concierto);
        else {
            res.status(404).json({ mensaje: 'Ese concierto no existe' });
        }
    } catch (error) {
        next(error);
    }
});

router.post('/', requiereSesion, async (req, res, next) => {
    try {
        const concierto = limpiarConcierto(req.body);
        const listaErrores = validarConcierto(concierto);
        if (listaErrores.length != 0) return res.status(400).json({ errores: listaErrores });

        const creado = await crearConcierto(concierto);
        res.status(201).json({ mensaje: `Concierto creado con id: ${creado}`, creado });
    } catch (error) {
        next(error);
    }
});

router.put('/:id', requiereSesion, async (req, res, next) => {
    try {
        const anterior = await obtenerConciertoPorId(req.params.id);
        if (!anterior) return res.status(404).json({ mensaje: 'Error al modificar el concierto, no existe' });

        const concierto = limpiarConcierto(req.body);
        const listaErrores = validarConcierto(concierto, anterior.fecha);
        if (listaErrores.length != 0) return res.status(400).json({ errores: listaErrores });

        const modificado = await modificarConcierto(req.params.id, concierto);
        if (modificado) {
            res.json({ mensaje: 'Concierto modificado con exito ', modificado });
        } else {
            res.status(404).json({ mensaje: 'Error al modificar el concierto, no existe' });
        }
    } catch (error) {
        next(error);
    }
});

router.delete('/:id', requiereSesion, async (req, res, next) => {
    try {
        const borrado = await eliminarConcierto(req.params.id);
        if (borrado) {
            res.json({ mensaje: 'Concierto eliminado con exito ', borrado });
        } else {
            res.status(404).json({ mensaje: 'Error al eliminar el concierto, no existe' });
        }
    } catch (error) {
        next(error);
    }
});

module.exports = router;
