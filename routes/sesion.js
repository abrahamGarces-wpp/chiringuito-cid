// Rutas de sesion: iniciar, consultar, renovar y cerrar la sesion del admin.

const express = require('express');
const router = express.Router();
const {
    ESTADO_SESION,
    INACTIVIDAD_MS,
    estadoSesion,
    tiempoRestante,
    renovarSesion,
    requiereSesion
} = require('../middlewares/sesion');
const { comprobarCredenciales, tiempoBloqueo, registrarFallo, limpiarFallos } = require('../servicios/sesion');

// Los unicos codigos de error del login. Viajan tal cual en la API ("codigo")
const ERROR_LOGIN = Object.freeze({
    SESION_YA_INICIADA: 'SESION_YA_INICIADA',
    DEMASIADOS_INTENTOS: 'DEMASIADOS_INTENTOS',
    DATOS_INCOMPLETOS: 'DATOS_INCOMPLETOS',
    CREDENCIALES_INCORRECTAS: 'CREDENCIALES_INCORRECTAS'
});

// Consulta el estado sin contar como actividad, para que el panel pueda preguntar sin alargar la sesion
router.get('/', (req, res) => {
    const estado = estadoSesion(req);
    if (estado !== ESTADO_SESION.ACTIVA) return res.json({ estado });
    res.json({ estado, usuario: req.session.usuario, restanteMs: tiempoRestante(req) });
});

router.post('/', async (req, res, next) => {
    try {
        if (estadoSesion(req) === ESTADO_SESION.ACTIVA)
            return res.status(409).json({ codigo: ERROR_LOGIN.SESION_YA_INICIADA, mensaje: 'Ya has iniciado sesión' });

        const espera = tiempoBloqueo(req.ip);
        if (espera > 0) {
            const minutos = Math.ceil(espera / 60000);
            return res.status(429).json({
                codigo: ERROR_LOGIN.DEMASIADOS_INTENTOS,
                mensaje: `Demasiados intentos fallidos. Prueba de nuevo en ${minutos} min`,
                reintentarEnMs: espera
            });
        }

        const { usuario, contrasena } = req.body ?? {};
        if (typeof usuario !== 'string' || typeof contrasena !== 'string' || !usuario.trim() || !contrasena) {
            return res
                .status(400)
                .json({ codigo: ERROR_LOGIN.DATOS_INCOMPLETOS, mensaje: 'Escribe el usuario y la contraseña' });
        }

        if (!(await comprobarCredenciales(usuario.trim(), contrasena))) {
            registrarFallo(req.ip);
            return res
                .status(401)
                .json({ codigo: ERROR_LOGIN.CREDENCIALES_INCORRECTAS, mensaje: 'Usuario o contraseña incorrectos' });
        }
        limpiarFallos(req.ip);

        // Sesion nueva (con id nuevo) para que nadie pueda reutilizar un id de antes del login
        req.session.regenerate(error => {
            if (error) return next(error);
            req.session.usuario = usuario.trim();
            renovarSesion(req, res);
            // Se espera a que la sesion este guardada en MySQL antes de contestar: si no, el navegador
            // salta al panel antes de que exista y el panel lo devuelve al login
            req.session.save(errorGuardado => {
                if (errorGuardado) return next(errorGuardado);
                res.json({ usuario: req.session.usuario, restanteMs: INACTIVIDAD_MS });
            });
        });
    } catch (error) {
        next(error);
    }
});

// Avisa de que el admin sigue usando el panel (escribiendo, haciendo clic...)
router.post('/actividad', requiereSesion, (req, res) => {
    res.status(204).end();
});

router.delete('/', requiereSesion, (req, res, next) => {
    req.session.destroy(error => {
        if (error) return next(error);
        res.clearCookie('chiringuito.sid');
        res.json({ mensaje: 'Has cerrado sesión' });
    });
});

module.exports = router;
