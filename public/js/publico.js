// Logica de la pagina publica: pedira los conciertos a la API y pintara el carrusel de destacados y los proximos eventos.

let diapositivaActual = 0;

function fechaDeHoy() {
    const hoy = new Date();
    const mes = String(hoy.getMonth() + 1).padStart(2, '0');
    const dia = String(hoy.getDate()).padStart(2, '0');
    return `${hoy.getFullYear()}-${mes}-${dia}`;
}

function formatearFecha(concierto) {
    const [anio, mes, dia] = concierto.fecha.split('-').map(Number);
    return new Date(anio, mes - 1, dia).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

function formatearPrecio(concierto) {
    return Number(concierto.precio) === 0 ? 'Entrada libre' : `${concierto.precio} €`;
}

function pintarRedes(concierto) {
    const redes = { Instagram: concierto.instagram, Facebook: concierto.facebook, YouTube: concierto.youtube };
    let html = '';
    for (const [nombre, enlace] of Object.entries(redes)) {
        if (enlace) html += `<li><a href="${enlace}" target="_blank" rel="noopener">${nombre}</a></li>`;
    }
    return html ? `<ul class="redes">${html}</ul>` : '';
}

function pintarCarrusel(destacados) {
    const carrusel = document.getElementById('carrusel-destacados');
    if (destacados.length === 0) {
        carrusel.innerHTML = `
            <div class="sin-destacados">
                <p>¡No hay conciertos destacados por el momento!</p>
                <a href="#proximos" class="sin-destacados-enlace">Conoce nuestros próximos eventos</a>
            </div>
        `;
        document.getElementById('carrusel-anterior').hidden = true;
        document.getElementById('carrusel-siguiente').hidden = true;
        return;
    }
    carrusel.innerHTML = '';
    for (const concierto of destacados) {
        const diapositiva = document.createElement('article');
        diapositiva.classList.add('diapositiva');
        diapositiva.hidden = true;
        diapositiva.innerHTML = `
            <img src="${concierto.imagen_url}" alt="${concierto.artista}">
            <div class="diapositiva-texto">
                <p class="diapositiva-estilo">${concierto.estilo}</p>
                <h2>${concierto.artista}</h2>
                <p>${formatearFecha(concierto)} - ${concierto.hora.slice(0, 5)}</p>
                <p>${formatearPrecio(concierto)}</p>
            </div>
        `;
        carrusel.append(diapositiva);
    }
    const hayVarias = destacados.length > 1;
    document.getElementById('carrusel-anterior').hidden = !hayVarias;
    document.getElementById('carrusel-siguiente').hidden = !hayVarias;
    mostrarDiapositiva(0);
}

function mostrarDiapositiva(posicion) {
    const diapositivas = document.querySelectorAll('.diapositiva');
    diapositivaActual = (posicion + diapositivas.length) % diapositivas.length;
    diapositivas.forEach((diapositiva, i) => {
        diapositiva.hidden = i !== diapositivaActual;
    });
}

document.getElementById('carrusel-anterior').addEventListener('click', () => {
    mostrarDiapositiva(diapositivaActual - 1);
});

document.getElementById('carrusel-siguiente').addEventListener('click', () => {
    mostrarDiapositiva(diapositivaActual + 1);
});

function pintarProximos(proximos) {
    const lista = document.getElementById('lista-proximos');
    if (proximos.length === 0) {
        lista.innerHTML = '<p>No hay conciertos programados. Vuelve pronto.</p>';
        return;
    }
    lista.innerHTML = '';
    for (const concierto of proximos) {
        const tarjeta = document.createElement('article');
        tarjeta.classList.add('tarjeta-evento');
        tarjeta.innerHTML = `
            <img src="${concierto.imagen_url}" alt="${concierto.artista}" loading="lazy">
            <div class="tarjeta-evento-texto">
                <p class="tarjeta-evento-estilo">${concierto.estilo}</p>
                <h3>${concierto.artista}</h3>
                <p>${formatearFecha(concierto)} - ${concierto.hora.slice(0, 5)}</p>
                <p>${concierto.descripcion}</p>
                <p class="tarjeta-evento-precio">${formatearPrecio(concierto)}</p>
                ${pintarRedes(concierto)}
            </div>
        `;
        lista.append(tarjeta);
    }
}

async function cargarPagina() {
    const respuesta = await fetch('/api/conciertos');
    const conciertos = await respuesta.json();

    const hoy = fechaDeHoy();
    const proximos = conciertos.filter(concierto => concierto.fecha >= hoy);
    const destacados = proximos.filter(concierto => concierto.destacado);

    pintarCarrusel(destacados);
    pintarProximos(proximos);
}

cargarPagina();
