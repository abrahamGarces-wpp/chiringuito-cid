// Monta la app de Express: middlewares, paginas y rutas de la API. No arranca el servidor:
// eso lo hace index.js. Separado para que las pruebas puedan usar la app sin abrir un puerto.

const express = require('express');
const path = require('path');
const rutasConciertos = require('./routes/conciertos');
const rutasSesion = require('./routes/sesion');
const sesion = require('./config/sesion');
const { protegerAdmin, redirigirSiHaySesion } = require('./middlewares/sesion');
const noEncontrado = require('./middlewares/no-encontrado');
const errores = require('./middlewares/errores');
const app = express();

// En Render las peticiones llegan a traves de su intermediario (proxy). Sin esto Express cree que la
// conexion no es HTTPS y no manda la cookie segura del login
if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);

app.use(express.json());
app.use(sesion);

// Antes de servir los archivos: el admin necesita sesion y el login no se ve si ya la tienes
app.get('/admin.html', protegerAdmin);
app.get('/login.html', redirigirSiHaySesion);
app.use(express.static(path.join(__dirname, 'public')));

app.use('/api/conciertos', rutasConciertos);
app.use('/api/sesion', rutasSesion);

app.use('/api', noEncontrado);
app.use('/api', errores);

module.exports = app;
