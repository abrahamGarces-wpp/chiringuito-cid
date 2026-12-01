// Logica de la pagina publica: pedira los conciertos a la API y pintara el carrusel de destacados y los proximos eventos.

let diapositivaActual = 0;   // posicion de la diapositiva que se ve en el carrusel

function fechaDeHoy() {   // hoy en aaaa-mm-dd, el mismo formato que llega de la api
    const hoy = new Date();   // fecha y hora de ahora
    const mes = String(hoy.getMonth() + 1).padStart(2, '0');   // mes con dos cifras (los meses van de 0 a 11)
    const dia = String(hoy.getDate()).padStart(2, '0');   // dia con dos cifras
    return `${hoy.getFullYear()}-${mes}-${dia}`;   // aaaa-mm-dd
}

function formatearFecha(concierto) {   // fecha larga: domingo, 29 de agosto de 2027
    const [anio, mes, dia] = concierto.fecha.split('-').map(Number);   // '2027-08-29' -> [2027, 8, 29]
    return new Date(anio, mes - 1, dia).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });   // crea la fecha en hora local y la escribe en espanol
}

function formatearPrecio(concierto) {   // precio para mostrar
    return Number(concierto.precio) === 0 ? 'Entrada libre' : `${concierto.precio} €`;   // si es 0, entrada libre
}

function pintarRedes(concierto) {   // botones de las redes que tenga el concierto
    const redes = { Instagram: concierto.instagram, Facebook: concierto.facebook, YouTube: concierto.youtube };   // nombre: enlace
    let html = '';   // aqui se juntan los enlaces
    for (const [nombre, enlace] of Object.entries(redes)) {   // en cada vuelta el nombre de la red y su enlace
        if (enlace) html += `<li class="list-inline-item"><a class="btn btn-sm btn-outline-secondary" href="${enlace}" target="_blank" rel="noopener">${nombre}</a></li>`;   // solo si tiene enlace
    }
    return html ? `<ul class="redes list-inline mb-0">${html}</ul>` : '';   // si no tiene ninguna no pinta la lista
}

function pintarCarrusel(destacados) {   // una diapositiva por cada destacado (la llama cargarPagina)
    const carrusel = document.getElementById('carrusel-destacados');   // la caja del carrusel
    if (destacados.length === 0) {   // si no hay destacados
        // mensaje con enlace a la seccion de proximos eventos
        carrusel.innerHTML = `
            <div class="sin-destacados text-center text-light py-5 px-3">
                <p class="h4 mb-3">¡No hay conciertos destacados por el momento!</p>
                <a href="#proximos" class="sin-destacados-enlace link-light">Conoce nuestros próximos eventos</a>
            </div>
        `;
        document.getElementById('carrusel-anterior').hidden = true;   // oculta la flecha izquierda
        document.getElementById('carrusel-siguiente').hidden = true;   // y la derecha
        return;   // no sigue
    }
    carrusel.innerHTML = '';   // vacia el carrusel antes de pintar
    for (const concierto of destacados) {   // una vuelta por destacado
        const diapositiva = document.createElement('article');   // crea la diapositiva
        diapositiva.classList.add('diapositiva', 'position-relative');   // clases para el css
        diapositiva.hidden = true;   // empiezan todas ocultas
        // html de la diapositiva: imagen y encima el estilo, artista, fecha y precio
        diapositiva.innerHTML = `
            <div class="ratio ratio-21x9">
                <img src="${concierto.imagen_url}" alt="${concierto.artista}" class="object-fit-cover">
            </div>
            <div class="diapositiva-texto position-absolute bottom-0 start-0 end-0 p-4 p-md-5 text-light">
                <div class="container">
                    <span class="diapositiva-estilo badge text-bg-warning mb-2">${concierto.estilo}</span>
                    <h2 class="display-6 fw-bold">${concierto.artista}</h2>
                    <p class="mb-1">${formatearFecha(concierto)} - ${concierto.hora.slice(0, 5)}</p>
                    <p class="mb-0 fw-semibold">${formatearPrecio(concierto)}</p>
                </div>
            </div>
        `;
        carrusel.append(diapositiva);   // la mete en el carrusel
    }
    const hayVarias = destacados.length > 1;   // con uno solo no hacen falta flechas
    document.getElementById('carrusel-anterior').hidden = !hayVarias;   // muestra u oculta la flecha izquierda
    document.getElementById('carrusel-siguiente').hidden = !hayVarias;   // y la derecha
    mostrarDiapositiva(0);   // ensena la primera
}

function mostrarDiapositiva(posicion) {   // ensena solo la diapositiva de esa posicion
    const diapositivas = document.querySelectorAll('.diapositiva');   // todas las diapositivas
    diapositivaActual = (posicion + diapositivas.length) % diapositivas.length;   // si se pasa del final vuelve a la primera y si baja de 0 va a la ultima
    diapositivas.forEach((diapositiva, i) => {   // recorre cada diapositiva con su posicion
        diapositiva.hidden = i !== diapositivaActual;   // oculta todas menos la actual
    });
}

document.getElementById('carrusel-anterior').addEventListener('click', () => {   // flecha izquierda
    mostrarDiapositiva(diapositivaActual - 1);   // la anterior
});

document.getElementById('carrusel-siguiente').addEventListener('click', () => {   // flecha derecha
    mostrarDiapositiva(diapositivaActual + 1);   // la siguiente
});

function pintarProximos(proximos) {   // una tarjeta por cada proximo concierto (la llama cargarPagina)
    const lista = document.getElementById('lista-proximos');   // la caja de proximos eventos
    if (proximos.length === 0) {   // si no hay conciertos futuros
        lista.innerHTML = '<p>No hay conciertos programados. Vuelve pronto.</p>';   // mensaje en vez de lista vacia
        return;   // no sigue
    }
    lista.innerHTML = '';   // vacia la lista antes de pintar
    for (const concierto of proximos) {   // una vuelta por concierto
        const tarjeta = document.createElement('article');   // crea la tarjeta
        tarjeta.classList.add('tarjeta-evento', 'col');   // clases para el css
        // html de la tarjeta: imagen, estilo, artista, fecha, descripcion, precio y redes
        tarjeta.innerHTML = `
            <div class="card h-100 shadow-sm">
                <div class="ratio ratio-16x9">
                    <img src="${concierto.imagen_url}" alt="${concierto.artista}" class="card-img-top object-fit-cover" loading="lazy">
                </div>
                <div class="tarjeta-evento-texto card-body d-flex flex-column">
                    <span class="tarjeta-evento-estilo badge text-bg-secondary align-self-start mb-2">${concierto.estilo}</span>
                    <h3 class="h5 card-title">${concierto.artista}</h3>
                    <p class="text-body-secondary small mb-2">${formatearFecha(concierto)} - ${concierto.hora.slice(0, 5)}</p>
                    <p class="card-text">${concierto.descripcion}</p>
                    <p class="tarjeta-evento-precio fw-semibold mt-auto">${formatearPrecio(concierto)}</p>
                    ${pintarRedes(concierto)}
                </div>
            </div>
        `;
        lista.append(tarjeta);   // la mete en la pagina
    }
}

async function cargarPagina() {   // pide los conciertos y lo pinta todo
    const respuesta = await fetch('/api/conciertos');   // get /api/conciertos, ya llegan ordenados por fecha
    const conciertos = await respuesta.json();   // convierte la respuesta en un array

    const hoy = fechaDeHoy();   // hoy en aaaa-mm-dd
    const proximos = conciertos.filter(concierto => concierto.fecha >= hoy);   // solo los de hoy en adelante (comparando textos aaaa-mm-dd)
    const destacados = proximos.filter(concierto => concierto.destacado);   // de esos, los destacados (mysql da 1 o 0)

    pintarCarrusel(destacados);   // pinta el carrusel
    pintarProximos(proximos);   // pinta los proximos
}

cargarPagina();   // arranca todo al cargar la pagina
