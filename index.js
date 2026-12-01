// Punto de entrada: creara la app de Express, registrara middlewares y rutas
// y arrancara el servidor.

// importamos las librerias y los archivos del proyecto que usa el servidor
const express = require('express');   // libreria express para crear el servidor web
const path = require('path');   // modulo de node para montar rutas de carpetas
const pool = require('./config/database');   // conexion a mysql (config/database.js)
const rutasConciertos = require('./routes/conciertos');   // rutas de la api de conciertos (routes/conciertos.js)
const rutasSesion = require('./routes/sesion');   // rutas de la api de sesion: login, logout... (routes/sesion.js)
const sesion = require('./config/sesion');   // middleware de sesiones ya configurado (config/sesion.js)
const {protegerAdmin, redirigirSiHaySesion} = require('./middlewares/sesion');   // sacamos dos middlewares de middlewares/sesion.js
const noEncontrado = require('./middlewares/no-encontrado');   // middleware que responde 404
const errores = require('./middlewares/errores');   // middleware que responde cuando hay un error
const app = express();   // creamos la app de express

// middlewares que se aplican a todas las peticiones
app.use(express.json());   // convierte el body json de las peticiones en req.body
app.use(sesion);   // activa las sesiones, asi existe req.session en todas las rutas

// Antes de servir los archivos: el admin necesita sesion y el login no se ve si ya la tienes
app.get('/admin.html', protegerAdmin);   // si no hay sesion activa manda al login
app.get('/login.html', redirigirSiHaySesion);   // si ya hay sesion te devuelve a la pagina de antes
app.use(express.static(path.join(__dirname, 'public')));   // sirve los archivos de la carpeta public (html, css, js)

//routes
app.use('/api/conciertos', rutasConciertos);   // todo lo que empiece por /api/conciertos lo lleva routes/conciertos.js
app.use('/api/sesion', rutasSesion);   // todo lo que empiece por /api/sesion lo lleva routes/sesion.js


//middlewares
app.use('/api', noEncontrado);   // si ninguna ruta de /api ha respondido, 404
app.use('/api', errores);   // si alguna ruta llama a next(error), responde aqui

app.listen(3000, ()=>console.log("Escuchando en puerto 3000"));   // arranca el servidor en el puerto 3000 y lo avisa por consola
