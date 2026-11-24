// Rutas de conciertos: definira los endpoints del CRUD y los conectara con el servicio.
const express = require('express');
const router = express.Router();
const {listarConciertos} = require('../datos/conciertos');


router.get('/', async (req, res) => {
    const conciertos = await listarConciertos();
    res.json(conciertos);
});

module.exports = router;