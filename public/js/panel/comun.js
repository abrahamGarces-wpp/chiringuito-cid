// Panel del admin (1/6): estado compartido por todas las piezas del panel y elementos de la pagina que usan varias.

let todosLosConciertos = [];
let filtroActivo = 'todos';
let idAEliminar = null;
const dialogoEliminar = document.getElementById('dialogo-eliminar');
const dialogoFormulario = document.getElementById('dialogo-formulario');
const formulario = document.getElementById('formulario-concierto');
const dialogoAlerta = document.getElementById('dialogo-alerta');
const enlaceAlerta = document.getElementById('alerta-enlace');
const botonCerrarSesion = document.getElementById('boton-cerrar-sesion');

const CLAVE_BORRADOR = 'borradorConcierto';
// Los estados de la sesion que manda la API (los mismos que ESTADO_SESION en middlewares/sesion.js)
const ESTADO_SESION = Object.freeze({
    ACTIVA: 'ACTIVA',
    SIN_SESION: 'SIN_SESION',
    SESION_CADUCADA: 'SESION_CADUCADA'
});
const AVISO_ACTIVIDAD_MS = 60 * 1000;
let sesionActiva = true;
let temporizadorSesion = null;
let ultimoAvisoActividad = Date.now();
let accionEnlaceAlerta = null;
let borradorPendiente = null;

function fechaDeHoy() {
    const hoy = new Date();
    const mes = String(hoy.getMonth() + 1).padStart(2, '0');
    const dia = String(hoy.getDate()).padStart(2, '0');
    return `${hoy.getFullYear()}-${mes}-${dia}`;
}
