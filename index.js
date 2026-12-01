// Punto de entrada: creara la app de Express, registrara middlewares y rutas
// y arrancara el servidor.

const express = require('express');
const path = require('path');
const pool = require('./config/database');
const rutasConciertos = require('./routes/conciertos');
const rutasSesion = require('./routes/sesion');
const sesion = require('./config/sesion');
const {protegerAdmin, redirigirSiHaySesion} = require('./middlewares/sesion');
const noEncontrado = require('./middlewares/no-encontrado');
const errores = require('./middlewares/errores');
const app = express();

app.use(express.json());
app.use(sesion);

// Antes de servir los archivos: el admin necesita sesion y el login no se ve si ya la tienes
app.get('/admin.html', protegerAdmin);
app.get('/login.html', redirigirSiHaySesion);
app.use(express.static(path.join(__dirname, 'public')));

//routes
app.use('/api/conciertos', rutasConciertos);
app.use('/api/sesion', rutasSesion);


//middlewares
app.use('/api', noEncontrado);
app.use('/api', errores);

app.listen(3000, ()=>console.log("Escuchando en puerto 3000"));
