// Panel del admin (3/6): lista de conciertos. Pintar tarjetas, contadores, filtros, orden, busqueda y borrar.

// ---------- Conciertos ----------

// Lo que se ve cuando no hay nada que ensenar: o no hay conciertos, o la busqueda/filtro no encuentra ninguno
function crearListaVacia() {
    const vacio = document.createElement('div');
    vacio.className = 'vacio';
    const titulo = document.createElement('p');
    titulo.className = 'playfair fs-xl mb-xs';
    const texto = document.createElement('p');
    texto.className = 'c-suave';
    if (todosLosConciertos.length === 0) {
        titulo.textContent = 'Todavía no hay conciertos';
        texto.textContent = 'Crea el primero con el botón «+ Nuevo concierto».';
    } else {
        titulo.textContent = 'Ningún concierto coincide';
        texto.textContent = 'Prueba con otra búsqueda o con el filtro «Todos».';
    }
    vacio.append(titulo, texto);
    return vacio;
}

function pintarConciertos(conciertos) {
    const listaConciertos = document.getElementById('lista-conciertos');
    listaConciertos.innerHTML = '';
    if (conciertos.length === 0) {
        listaConciertos.append(crearListaVacia());
        return;
    }
    for (const concierto of conciertos) {
        const tarjeta = document.createElement('article');
        tarjeta.classList.add('tarjeta-concierto');
        const [anio, mes, dia] = concierto.fecha.split('-');
        const fecha = `${dia}/${mes}/${anio}`;
        const precio = Number(concierto.precio) === 0 ? 'Entrada libre' : `${concierto.precio} €`;
        tarjeta.innerHTML = `
            ${concierto.destacado ? '<span class="tarjeta-concierto-destacado">★ Destacado</span>' : ''}
            <span class="tarjeta-concierto-estilo">${escapar(concierto.estilo)}</span>
            <h3>${escapar(concierto.artista)}</h3>
            <p>${escapar(fecha)} - ${escapar(concierto.hora.slice(0, 5))}</p>
            <p class="tarjeta-concierto-descripcion">${escapar(concierto.descripcion)}</p>
            <p>${precio}</p>
            <div class="flex gap-xs mt-s">
                <button type="button" class="boton boton-editar" data-id="${Number(concierto.id)}">Editar</button>
                <button type="button" class="boton boton-peligro boton-eliminar" data-id="${Number(concierto.id)}">Eliminar</button>
            </div>
        `;

        const botonEliminar = tarjeta.querySelector('.boton-eliminar');
        botonEliminar.addEventListener('click', async () => {
            if (!(await comprobarSesion())) return;
            idAEliminar = concierto.id;
            dialogoEliminar.showModal();
        });

        const botonEditar = tarjeta.querySelector('.boton-editar');
        botonEditar.addEventListener('click', async () => {
            if (!(await comprobarSesion())) return;
            abrirFormulario(concierto);
        });

        listaConciertos.append(tarjeta);
    }
}

function pintarContadores(conciertos) {
    const hoy = fechaDeHoy();

    const proximos = conciertos.filter(concierto => concierto.fecha >= hoy);

    document.getElementById('contador-total').textContent = conciertos.length;
    document.getElementById('contador-proximos').textContent = proximos.length;
    document.getElementById('contador-pasados').textContent = conciertos.length - proximos.length;
}

function aplicarFiltros() {
    const texto = document.getElementById('buscador').value.toLowerCase();
    const hoy = fechaDeHoy();

    const resultado = todosLosConciertos.filter(concierto => {
        const coincideTexto =
            concierto.artista.toLowerCase().includes(texto) || concierto.estilo.toLowerCase().includes(texto);

        const fecha = concierto.fecha;
        let coincideFiltro;
        switch (filtroActivo) {
            case 'proximos':
                coincideFiltro = fecha >= hoy;
                break;
            case 'pasados':
                coincideFiltro = fecha < hoy;
                break;
            default:
                coincideFiltro = true;
        }
        return coincideTexto && coincideFiltro;
    });

    pintarConciertos(ordenar(resultado));
}

const COMPARADORES = {
    fecha: (a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora),
    precio: (a, b) => Number(a.precio) - Number(b.precio),
    artista: (a, b) => a.artista.localeCompare(b.artista, 'es', { sensitivity: 'base' })
};

function ordenar(conciertos) {
    const [criterio, sentido] = document.getElementById('orden').value.split('-');
    const signo = sentido === 'desc' ? -1 : 1;
    return [...conciertos].sort(
        (a, b) =>
            Number(Boolean(b.destacado)) - Number(Boolean(a.destacado)) ||
            signo * COMPARADORES[criterio](a, b) ||
            COMPARADORES.fecha(a, b)
    );
}

document.getElementById('orden').addEventListener('change', aplicarFiltros);

document.getElementById('buscador').addEventListener('input', aplicarFiltros);

const botonesFiltro = document.querySelectorAll('.filtro');
for (const boton of botonesFiltro) {
    boton.addEventListener('click', () => {
        filtroActivo = boton.dataset.filtro;

        for (const otro of botonesFiltro) {
            otro.classList.remove('filtro-activo');
        }
        boton.classList.add('filtro-activo');

        aplicarFiltros();
    });
}

document.getElementById('boton-cancelar-eliminar').addEventListener('click', () => {
    dialogoEliminar.close();
});

document.getElementById('boton-confirmar-eliminar').addEventListener('click', async () => {
    const respuesta = await peticion(`/api/conciertos/${idAEliminar}`, { method: 'DELETE' });
    if (!respuesta) return;
    dialogoEliminar.close();
    if (!respuesta.ok) {
        mostrarAlerta('No se pudo eliminar el concierto');
    } else {
        mostrarAlerta('Concierto eliminado', 'exito');
    }
    cargarConciertos();
});
