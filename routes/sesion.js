// Rutas de sesion: iniciar, consultar, renovar y cerrar la sesion del admin.

const express = require('express');   // importa express
const router = express.Router();   // grupo de rutas que index.js monta en /api/sesion
const {INACTIVIDAD_MS, estadoSesion, tiempoRestante, renovarSesion, requiereSesion} = require('../middlewares/sesion');   // funciones de sesion de middlewares/sesion.js
const {comprobarCredenciales, tiempoBloqueo, registrarFallo, limpiarFallos} = require('../servicios/sesion');   // contrasena e intentos fallidos de servicios/sesion.js

// Consulta el estado sin contar como actividad, para que el panel pueda preguntar sin alargar la sesion
router.get('/', (req, res) => {   // get /api/sesion: lo usan el panel y el login
    const estado = estadoSesion(req);   // ACTIVA, SIN_SESION o SESION_CADUCADA
    if(estado !== 'ACTIVA') return res.json({estado});   // sin sesion solo dice el estado
    res.json({estado, usuario: req.session.usuario, restanteMs: tiempoRestante(req)});   // con sesion tambien el usuario y lo que le queda
});

// post /api/sesion: iniciar sesion (lo llama public/js/login.js)
router.post('/', async (req, res, next) => {   // async porque compara la contrasena con bcrypt
    try{   // si algo falla salta al catch
    if(estadoSesion(req) === 'ACTIVA') return res.status(409).json({codigo: 'SESION_YA_INICIADA', mensaje: 'Ya has iniciado sesión'});   // si ya hay sesion no se abre otra: 409

    const espera = tiempoBloqueo(req.ip);   // milisegundos que le quedan de bloqueo a esa ip (0 si ninguno)
    if(espera > 0){   // si esta bloqueada por demasiados fallos
        const minutos = Math.ceil(espera / 60000);   // pasa los milisegundos a minutos redondeando hacia arriba
        return res.status(429).json({codigo: 'DEMASIADOS_INTENTOS', mensaje: `Demasiados intentos fallidos. Prueba de nuevo en ${minutos} min`, reintentarEnMs: espera});   // 429 = demasiadas peticiones
    }

    const {usuario, contrasena} = req.body ?? {};   // saca usuario y contrasena del body (si no hay body, de un objeto vacio)
    if(typeof usuario !== 'string' || typeof contrasena !== 'string' || !usuario.trim() || !contrasena){   // faltan datos o no son texto
        return res.status(400).json({codigo: 'DATOS_INCOMPLETOS', mensaje: 'Escribe el usuario y la contraseña'});   // 400 = peticion incompleta
    }

    if(!await comprobarCredenciales(usuario.trim(), contrasena)){   // usuario o contrasena incorrectos
        registrarFallo(req.ip);   // suma un fallo a esa ip
        return res.status(401).json({codigo: 'CREDENCIALES_INCORRECTAS', mensaje: 'Usuario o contraseña incorrectos'});   // no dice cual de los dos esta mal para no dar pistas
    }
    limpiarFallos(req.ip);   // login bueno: se borran los fallos de esa ip

    // Sesion nueva (con id nuevo) para que nadie pueda reutilizar un id de antes del login
    req.session.regenerate(error => {   // crea una sesion nueva con otro id
        if(error) return next(error);   // si falla, al middleware de errores
        req.session.usuario = usuario.trim();   // guarda quien ha entrado: esto es lo que marca que hay sesion
        renovarSesion(req, res);   // empieza la cuenta atras de inactividad
        res.json({usuario: req.session.usuario, restanteMs: INACTIVIDAD_MS});   // responde con el usuario y el tiempo de sesion
    });
    }catch(error){
        next(error);   // al middleware de errores
    }
});

// Avisa de que el admin sigue usando el panel (escribiendo, haciendo clic...)
router.post('/actividad', requiereSesion, (req, res) => {   // requiereSesion ya renueva la sesion, aqui no hay que hacer nada mas
    res.status(204).end();   // 204 = todo bien, sin contenido
});

// delete /api/sesion: cerrar sesion. sin sesion da 401
router.delete('/', requiereSesion, (req, res, next) => {   // solo se puede cerrar si hay sesion activa
    req.session.destroy(error => {   // borra la sesion de la tabla sesiones
        if(error) return next(error);   // si falla, al middleware de errores
        res.clearCookie('chiringuito.sid');   // borra la cookie del navegador
        res.json({mensaje: 'Has cerrado sesión'});   // respuesta de exito
    });
});

module.exports = router;   // lo exporta para index.js
