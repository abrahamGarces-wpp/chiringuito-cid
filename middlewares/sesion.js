// Middlewares de sesion: comprueban si hay sesion de admin y si sigue activa.

const INACTIVIDAD_MS = (Number(process.env.SESION_MINUTOS) || 30) * 60 * 1000;   // minutos del .env (30 si no hay) pasados a milisegundos

const MENSAJES = {   // texto de cada error de sesion
    SIN_SESION: 'No has iniciado sesión',   // nunca entro o cerro sesion
    SESION_CADUCADA: 'Tu sesión ha caducado'   // entro pero lleva demasiado sin actividad
};

// ACTIVA, SIN_SESION o SESION_CADUCADA (hay sesion pero lleva mas de INACTIVIDAD_MS sin actividad)
function estadoSesion(req){   // la usan casi todas las funciones de este archivo y routes/sesion.js
    if(!req.session.usuario) return 'SIN_SESION';   // sin usuario guardado no hay sesion
    if(Date.now() - req.session.ultimaActividad > INACTIVIDAD_MS) return 'SESION_CADUCADA';   // ha pasado mas tiempo del permitido desde la ultima actividad
    return 'ACTIVA';   // todo bien
}

// milisegundos que le quedan a la sesion
function tiempoRestante(req){   // la usa get /api/sesion
    return Math.max(0, INACTIVIDAD_MS - (Date.now() - req.session.ultimaActividad));   // total menos lo que ha pasado, nunca menos de 0
}

// Cuenta como actividad: vuelve a empezar la cuenta atras y se la dice al front en la cabecera
function renovarSesion(req, res){   // se llama en cada peticion con sesion
    req.session.ultimaActividad = Date.now();   // guarda la hora de ahora como ultima actividad
    res.set('X-Sesion-Restante', String(INACTIVIDAD_MS));   // cabecera que lee el panel para reiniciar su contador
}

// middleware para las rutas que solo puede usar el admin (crear, editar, borrar, cerrar sesion)
function requiereSesion(req, res, next){   // next pasa a la siguiente funcion de la ruta
    const estado = estadoSesion(req);   // mira como esta la sesion
    if(estado !== 'ACTIVA') return res.status(401).json({codigo: estado, mensaje: MENSAJES[estado]});   // sin sesion o caducada: 401 con el codigo para que el front sepa cual es
    renovarSesion(req, res);   // es actividad: renueva la sesion
    next();   // deja pasar a la ruta
}

// Solo acepta rutas de esta web ("/admin.html"), no "//otra-web.com" ni "https://..."
function esRutaPropia(ruta){   // evita que el login te mande a otra web
    return typeof ruta === 'string' && ruta.startsWith('/') && !ruta.startsWith('//') && !ruta.startsWith('/\\');   // empieza por / pero no por // ni /\ (el navegador los toma como otra web)
}

// Pagina desde la que se llega al login: la de "volver", si no la anterior (Referer) y si no la home
function paginaDeOrigen(req){   // la usa redirigirSiHaySesion
    if(esRutaPropia(req.query.volver)) return req.query.volver;   // primero ?volver= de la url
    try{   // new URL falla si no hay referer, por eso el try
        const anterior = new URL(req.get('Referer'));   // la pagina de la que viene el navegador
        const ruta = anterior.pathname + anterior.search;   // solo la ruta, sin el dominio
        if(anterior.host === req.get('Host') && anterior.pathname !== '/login.html') return ruta;   // solo si es de esta web y no es el propio login
    }catch{}   // si no hay referer no pasa nada
    return '/';   // si no se sabe de donde viene, a la home
}

// Sin sesion activa, /admin.html manda al login. Con no-store el navegador no la guarda para el boton "atras"
function protegerAdmin(req, res, next){   // index.js la pone antes de servir /admin.html
    const estado = estadoSesion(req);   // mira como esta la sesion
    if(estado !== 'ACTIVA'){   // sin sesion o caducada
        const motivo = estado === 'SESION_CADUCADA' ? '&motivo=caducada' : '';   // si ha caducado, el login lo dira
        return res.redirect(`/login.html?volver=${encodeURIComponent(req.originalUrl)}${motivo}`);   // al login, con volver para regresar aqui despues
    }
    renovarSesion(req, res);   // entrar al panel cuenta como actividad
    res.set('Cache-Control', 'no-store');   // que el navegador no guarde la pagina
    next();   // deja pasar: express sirve admin.html
}

// Con sesion activa no tiene sentido ver el login: vuelve a la pagina de la que venias
function redirigirSiHaySesion(req, res, next){   // index.js la pone antes de servir /login.html
    if(estadoSesion(req) === 'ACTIVA') return res.redirect(paginaDeOrigen(req));   // con sesion, vuelve a la pagina de origen
    next();   // sin sesion, se ve el login
}

module.exports = {INACTIVIDAD_MS, estadoSesion, tiempoRestante, renovarSesion, requiereSesion, protegerAdmin, redirigirSiHaySesion};   // las usan index.js, routes/conciertos.js y routes/sesion.js
