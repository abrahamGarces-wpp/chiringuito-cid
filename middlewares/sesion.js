// Middlewares de sesion: comprueban si hay sesion de admin y si sigue activa.

const INACTIVIDAD_MS = (Number(process.env.SESION_MINUTOS) || 30) * 60 * 1000;

const MENSAJES = {
    SIN_SESION: 'No has iniciado sesión',
    SESION_CADUCADA: 'Tu sesión ha caducado'
};

// ACTIVA, SIN_SESION o SESION_CADUCADA (hay sesion pero lleva mas de INACTIVIDAD_MS sin actividad)
function estadoSesion(req){
    if(!req.session.usuario) return 'SIN_SESION';
    if(Date.now() - req.session.ultimaActividad > INACTIVIDAD_MS) return 'SESION_CADUCADA';
    return 'ACTIVA';
}

function tiempoRestante(req){
    return Math.max(0, INACTIVIDAD_MS - (Date.now() - req.session.ultimaActividad));
}

// Cuenta como actividad: vuelve a empezar la cuenta atras y se la dice al front en la cabecera
function renovarSesion(req, res){
    req.session.ultimaActividad = Date.now();
    res.set('X-Sesion-Restante', String(INACTIVIDAD_MS));
}

function requiereSesion(req, res, next){
    const estado = estadoSesion(req);
    if(estado !== 'ACTIVA') return res.status(401).json({codigo: estado, mensaje: MENSAJES[estado]});
    renovarSesion(req, res);
    next();
}

// Solo acepta rutas de esta web ("/admin.html"), no "//otra-web.com" ni "https://..."
function volverSeguro(volver){
    if(typeof volver !== 'string' || !volver.startsWith('/') || volver.startsWith('//') || volver.startsWith('/\\')) return '/admin.html';
    return volver;
}

// Sin sesion activa, /admin.html manda al login. Con no-store el navegador no la guarda para el boton "atras"
function protegerAdmin(req, res, next){
    const estado = estadoSesion(req);
    if(estado !== 'ACTIVA'){
        const motivo = estado === 'SESION_CADUCADA' ? '&motivo=caducada' : '';
        return res.redirect(`/login.html?volver=${encodeURIComponent(req.originalUrl)}${motivo}`);
    }
    renovarSesion(req, res);
    res.set('Cache-Control', 'no-store');
    next();
}

// Con sesion activa no tiene sentido ver el login: vuelve a donde estabas
function redirigirSiHaySesion(req, res, next){
    if(estadoSesion(req) === 'ACTIVA') return res.redirect(volverSeguro(req.query.volver));
    next();
}

module.exports = {INACTIVIDAD_MS, estadoSesion, tiempoRestante, renovarSesion, requiereSesion, volverSeguro, protegerAdmin, redirigirSiHaySesion};
