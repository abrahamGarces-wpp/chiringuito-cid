// Panel del admin (6/6): arranque. Carga los conciertos y comprueba la sesion al abrir el panel.
// Va el ultimo: usa funciones de todas las piezas anteriores.

async function cargarConciertos() {
    const respuesta = await fetch('/api/conciertos');
    const conciertos = await respuesta.json();
    todosLosConciertos = conciertos;
    aplicarFiltros();
    pintarContadores(conciertos);
}

iniciarSesionPanel();
cargarConciertos();
