// Logica del front: pedira los conciertos a la API y los mostrara en la pagina.

let todosLosConciertos = [];
let filtroActivo = 'todos';
let idAEliminar = null;
const dialogoEliminar = document.getElementById('dialogo-eliminar');
const dialogoFormulario = document.getElementById('dialogo-formulario');
const formulario = document.getElementById('formulario-concierto');
const dialogoAlerta = document.getElementById('dialogo-alerta');

function fechaDeHoy() {
    const hoy = new Date();
    const mes = String(hoy.getMonth() + 1).padStart(2, '0');
    const dia = String(hoy.getDate()).padStart(2, '0');
    return `${hoy.getFullYear()}-${mes}-${dia}`;
}

function pintarConciertos(conciertos) {
    const listaConciertos = document.getElementById('lista-conciertos');
    listaConciertos.innerHTML = '';
    for (const concierto of conciertos) {
        const tarjeta = document.createElement('article');
        tarjeta.classList.add('tarjeta-concierto');
        const [anio, mes, dia] = concierto.fecha.split('-');
        const fecha = `${dia}/${mes}/${anio}`;
        const precio = Number(concierto.precio) === 0 ? 'Entrada libre' : `${concierto.precio} €`;
        tarjeta.innerHTML = `
            <h3>${concierto.artista}</h3>
            <p>${fecha} - ${concierto.hora.slice(0, 5)}</p>
            <p>${precio}</p>
            <button type="button" class="boton boton-editar" data-id="${concierto.id}">Editar</button>
            <button type="button" class="boton boton-peligro boton-eliminar" data-id="${concierto.id}">Eliminar</button>
        `;

        const botonEliminar = tarjeta.querySelector('.boton-eliminar');
        botonEliminar.addEventListener('click', () => {
            idAEliminar = concierto.id;
            dialogoEliminar.showModal();
        });

        const botonEditar = tarjeta.querySelector('.boton-editar');
        botonEditar.addEventListener('click', () => {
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
        const coincideTexto = concierto.artista.toLowerCase().includes(texto)
            || concierto.estilo.toLowerCase().includes(texto);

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

    pintarConciertos(resultado);
}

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
    const respuesta = await fetch(`/api/conciertos/${idAEliminar}`, { method: 'DELETE' });
    dialogoEliminar.close();
    if (!respuesta.ok) {
        mostrarAlerta('No se pudo eliminar el concierto');
    } else {
        mostrarAlerta('Concierto eliminado', 'exito');
    }
    cargarConciertos();
});

function mostrarAlerta(mensaje, tipo = 'error') {
    const contenedor = document.getElementById('alerta-mensaje');
    contenedor.innerHTML = '';
    const lineas = Array.isArray(mensaje) ? mensaje : [mensaje];
    for (const linea of lineas) {
        const parrafo = document.createElement('p');
        parrafo.textContent = linea;
        contenedor.append(parrafo);
    }
    dialogoAlerta.classList.remove('alerta-error', 'alerta-exito');
    dialogoAlerta.classList.add(`alerta-${tipo}`);
    dialogoAlerta.showModal();
}

document.getElementById('boton-alerta-aceptar').addEventListener('click', () => {
    dialogoAlerta.close();
});

function abrirFormulario(concierto) {
    formulario.reset();
    const titulo = document.getElementById('titulo-formulario');

    if (concierto) {
        titulo.textContent = 'Editar concierto';
        document.getElementById('id').value = concierto.id;
        document.getElementById('artista').value = concierto.artista;
        document.getElementById('fecha').value = concierto.fecha;
        document.getElementById('hora').value = concierto.hora.slice(0, 5);
        document.getElementById('descripcion').value = concierto.descripcion;
        document.getElementById('estilo').value = concierto.estilo;
        document.getElementById('precio').value = concierto.precio;
        document.getElementById('imagen_url').value = concierto.imagen_url;
        document.getElementById('instagram').value = concierto.instagram ?? '';
        document.getElementById('facebook').value = concierto.facebook ?? '';
        document.getElementById('youtube').value = concierto.youtube ?? '';
        document.getElementById('destacado').checked = Boolean(concierto.destacado);
    } else {
        titulo.textContent = 'Nuevo concierto';
    }

    dialogoFormulario.showModal();
}

document.getElementById('boton-nuevo').addEventListener('click', () => {
    abrirFormulario();
});

document.getElementById('boton-cancelar').addEventListener('click', () => {
    dialogoFormulario.close();
});

formulario.addEventListener('submit', async (evento) => {
    evento.preventDefault();

    const id = document.getElementById('id').value;
    const concierto = {
        artista: document.getElementById('artista').value,
        fecha: document.getElementById('fecha').value,
        hora: document.getElementById('hora').value,
        descripcion: document.getElementById('descripcion').value,
        estilo: document.getElementById('estilo').value,
        precio: Number(document.getElementById('precio').value),
        imagen_url: document.getElementById('imagen_url').value,
        instagram: document.getElementById('instagram').value,
        facebook: document.getElementById('facebook').value,
        youtube: document.getElementById('youtube').value,
        destacado: document.getElementById('destacado').checked
    };

    const url = id ? `/api/conciertos/${id}` : '/api/conciertos';
    const metodo = id ? 'PUT' : 'POST';

    const respuesta = await fetch(url, {
        method: metodo,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(concierto)
    });

    if (!respuesta.ok) {
        const datos = await respuesta.json();
        mostrarAlerta(datos.errores ?? datos.mensaje);
        return;
    }

    dialogoFormulario.close();
    mostrarAlerta(id ? 'Concierto modificado' : 'Concierto creado', 'exito');
    cargarConciertos();
});

async function cargarConciertos() {
    const respuesta = await fetch('/api/conciertos');
    const conciertos = await respuesta.json();
    todosLosConciertos = conciertos;
    aplicarFiltros();
    pintarContadores(conciertos);
}

cargarConciertos();
