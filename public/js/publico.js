// Logica de la pagina publica: pedira los conciertos a la API y pintara el carrusel de destacados y los proximos eventos.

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
    return html ? `<ul class="redes flex gap-s">${html}</ul>` : '';
}

function pintarCarrusel(destacados) {
    const carrusel = document.getElementById('carrusel-destacados');
    const hayVarias = destacados.length > 1;
    document.getElementById('carrusel-anterior').hidden = !hayVarias;
    document.getElementById('carrusel-siguiente').hidden = !hayVarias;

    if (destacados.length === 0) {
        carrusel.innerHTML = `
            <div class="sin-destacados">
                <p>¡No hay conciertos destacados por el momento!</p>
                <a href="#proximos" class="sin-destacados-enlace">Conoce nuestros próximos eventos</a>
            </div>
        `;
        return;
    }

    carrusel.innerHTML = '';
    for (const concierto of destacados) {
        const diapositiva = document.createElement('article');
        diapositiva.classList.add('swiper-slide', 'diapositiva');
        diapositiva.innerHTML = `
            <img src="${concierto.imagen_url}" alt="${concierto.artista}" class="diapositiva-imagen">
            <div class="diapositiva-texto contenedor c-blanco">
                <div class="flex gap-xs mb-s">
                    <span class="etiqueta bg-dorado c-negro">${concierto.estilo}</span>
                    <span class="etiqueta bg-verde c-blanco">★ Destacado</span>
                </div>
                <h2 class="fs-xxl mb-s">${concierto.artista}</h2>
                <p class="fs-lg fw-light mb-m">${concierto.descripcion}</p>
                <p class="flex flex-wrap items-center gap-s fs-sm">
                    <span>${formatearFecha(concierto)}</span>
                    <span>${concierto.hora.slice(0, 5)} h</span>
                    <span class="etiqueta-borde">${formatearPrecio(concierto)}</span>
                </p>
            </div>
        `;
        carrusel.append(diapositiva);
    }

    // Swiper convierte el .swiper en carrusel: se desliza con el dedo, con las flechas y con los puntitos
    new Swiper('.carrusel', {
        slidesPerView: 1,
        loop: hayVarias,       // al llegar al final vuelve al principio (con una sola diapositiva no hace falta)
        speed: 1500,           // lo que tarda en pasar de una diapositiva a otra, en milisegundos
        navigation: {
            prevEl: '#carrusel-anterior',
            nextEl: '#carrusel-siguiente'
        },
        pagination: {
            el: '.swiper-pagination',
            clickable: true
        }
    });
}

function pintarProximos(proximos) {
    const lista = document.getElementById('lista-proximos');
    if (proximos.length === 0) {
        lista.innerHTML = '<p class="c-gris">No hay conciertos programados. Vuelve pronto.</p>';
        return;
    }
    lista.innerHTML = '';
    for (const concierto of proximos) {
        const tarjeta = document.createElement('article');
        tarjeta.classList.add('tarjeta-evento');
        tarjeta.innerHTML = `
            <div class="tarjeta-evento-imagen">
                <img src="${concierto.imagen_url}" alt="${concierto.artista}" loading="lazy">
                <span class="tarjeta-evento-precio etiqueta bg-dorado c-negro fw-bold">${formatearPrecio(concierto)}</span>
            </div>
            <div class="tarjeta-evento-texto">
                <p class="fs-xs c-verde mayusculas">${concierto.estilo}</p>
                <h3 class="fs-lg">${concierto.artista}</h3>
                <p class="fs-sm c-gris">${formatearFecha(concierto)} - ${concierto.hora.slice(0, 5)} h</p>
                <p>${concierto.descripcion}</p>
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

    // Las animaciones van despues de pintar, porque necesitan que las tarjetas ya existan
    animarSecciones();
    animarTarjetas();
}

cargarPagina();
