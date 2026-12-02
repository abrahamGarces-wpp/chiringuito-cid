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

// En Render las peticiones llegan a traves de su intermediario (proxy). Sin esto Express cree que la
// conexion no es HTTPS y no manda la cookie segura del login
if(process.env.NODE_ENV === 'production') app.set('trust proxy', 1);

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

// El puerto viene del .env en local y de Render en produccion (Render elige el suyo)
app.listen(process.env.PORT, ()=>console.log(`Escuchando en puerto ${process.env.PORT}`));
