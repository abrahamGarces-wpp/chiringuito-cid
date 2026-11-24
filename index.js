// Punto de entrada: creara la app de Express, registrara middlewares y rutas
// y arrancara el servidor.

const express = require('express');
const path = require('path');
const pool = require('./config/database');
const rutasConciertos = require('./routes/conciertos');
const noEncontrado = require('./middlewares/no-encontrado');
const errores = require('./middlewares/errores');
const app = express();

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

//routes
app.use('/api/conciertos', rutasConciertos);


//middlewares
app.use('/api', noEncontrado);
app.use('/api', errores);

app.listen(3000, ()=>console.log("Escuchando en puerto 3000"));
