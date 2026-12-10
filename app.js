// Monta la app de Express: middlewares, paginas y rutas de la API. No arranca el servidor:
// eso lo hace index.js. Separado para que las pruebas puedan usar la app sin abrir un puerto.

const express = require('express');
const helmet = require('helmet');
const path = require('path');
const rutasConciertos = require('./routes/conciertos');
const rutasSesion = require('./routes/sesion');
const sesion = require('./config/sesion');
const { protegerAdmin, redirigirSiHaySesion } = require('./middlewares/sesion');
const soloDesdeLaWeb = require('./middlewares/solo-web');
const noEncontrado = require('./middlewares/no-encontrado');
const errores = require('./middlewares/errores');
const app = express();
const CARPETA_PUBLICA = path.join(__dirname, 'public');

// En Render las peticiones llegan a traves de su intermediario (proxy). Sin esto Express cree que la
// conexion no es HTTPS y no manda la cookie segura del login
if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);

// Cabeceras de seguridad: le dicen al navegador de donde puede cargar cada cosa la pagina. Si alguien
// consiguiera colar codigo en la web, el navegador no lo ejecutaria ni lo dejaria cargar de otra web.
// Lo de fuera que usamos: las letras de Google Fonts, Swiper y GSAP de jsDelivr, y las fotos de los
// conciertos, que pueden estar en cualquier web https. Los estilos escritos dentro del HTML se permiten
// (el panel de accesibilidad los usa) y la letra de iconos de Swiper va incrustada (data:).
app.use(
    helmet({
        contentSecurityPolicy: {
            directives: {
                scriptSrc: ["'self'", 'https://cdn.jsdelivr.net'],
                styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com', 'https://cdn.jsdelivr.net'],
                fontSrc: ["'self'", 'data:', 'https://fonts.gstatic.com'],
                imgSrc: ["'self'", 'data:', 'https:']
            }
        },
        // Manda de que pagina viene la peticion (Referer) solo a esta misma web: lo usa solo-web.js
        // con los navegadores antiguos. A otras webs no se les manda nada
        referrerPolicy: { policy: 'same-origin' }
    })
);

app.use(express.json());
app.use(sesion);

// Antes de servir los archivos: el admin necesita sesion y el login no se ve si ya la tienes
app.get('/admin.html', protegerAdmin);
app.get('/login.html', redirigirSiHaySesion);
app.use(express.static(CARPETA_PUBLICA));

// La API solo responde a las paginas de esta web, no a la barra del navegador ni a otras webs
app.use('/api', soloDesdeLaWeb);
app.use('/api/conciertos', rutasConciertos);
app.use('/api/sesion', rutasSesion);

app.use('/api', noEncontrado);
app.use('/api', errores);

// Cualquier otra direccion que no existe: la pagina de "no existe" de la web, no el texto de Express
app.use((req, res) => {
    res.status(404).sendFile(path.join(CARPETA_PUBLICA, '404.html'));
});

module.exports = app;
