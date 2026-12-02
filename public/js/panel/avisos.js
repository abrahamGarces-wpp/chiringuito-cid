// Panel del admin (4/6): avisos. El mensajito que desaparece solo y el dialogo de alerta.

// ---------- Avisos ----------

const DURACION_AVISO_MS = 3000;

// Mensajito arriba que no bloquea la pagina y desaparece solo
function mostrarAviso(mensaje) {
    const aviso = document.createElement('div');
    aviso.className = 'aviso aviso-exito';
    aviso.setAttribute('role', 'status');
    aviso.textContent = mensaje;
    document.getElementById('avisos').append(aviso);
    setTimeout(() => {
        aviso.classList.add('aviso-saliendo');
        setTimeout(() => aviso.remove(), 400);
    }, DURACION_AVISO_MS);
}

// Los exitos van como aviso; los errores como ventana, porque hay que leerlos (y pueden llevar enlace)
// enlace (opcional): { texto, accion } se muestra como un enlace debajo del mensaje
function mostrarAlerta(mensaje, tipo = 'error', enlace = null) {
    if (tipo === 'exito' && !enlace) return mostrarAviso(mensaje);
    if (dialogoAlerta.open) dialogoAlerta.close();
    const contenedor = document.getElementById('alerta-mensaje');
    contenedor.innerHTML = '';
    const lineas = Array.isArray(mensaje) ? mensaje : [mensaje];
    for (const linea of lineas) {
        const parrafo = document.createElement('p');
        parrafo.textContent = linea;
        contenedor.append(parrafo);
    }
    enlaceAlerta.hidden = !enlace;
    enlaceAlerta.textContent = enlace?.texto ?? '';
    accionEnlaceAlerta = enlace?.accion ?? null;

    dialogoAlerta.classList.remove('alerta-error', 'alerta-exito');
    dialogoAlerta.classList.add(`alerta-${tipo}`);
    dialogoAlerta.showModal();
}

// La accion se lanza antes de cerrar, porque al cerrar el aviso se descarta el borrador
enlaceAlerta.addEventListener('click', () => {
    const accion = accionEnlaceAlerta;
    accion?.();
    dialogoAlerta.close();
});

document.getElementById('boton-alerta-aceptar').addEventListener('click', () => {
    dialogoAlerta.close();
});

// Se cierre con Aceptar, con Escape o tras el enlace: lo escrito que no se ha guardado se pierde
dialogoAlerta.addEventListener('close', () => {
    borradorPendiente = null;
    accionEnlaceAlerta = null;
});
