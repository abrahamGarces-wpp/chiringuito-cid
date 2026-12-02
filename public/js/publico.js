// Logica de la pagina de conciertos: pide los conciertos a la API y pinta el carrusel de destacados y los proximos eventos.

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

// 25 -> "25 €", 8.5 -> "8,50 €", 0 -> "Entrada libre"
function formatearPrecio(concierto) {
    const precio = Number(concierto.precio);
    if (precio === 0) return 'Entrada libre';
    return `${precio.toLocaleString('es-ES', { minimumFractionDigits: Number.isInteger(precio) ? 0 : 2 })} €`;
}

function pintarRedes(concierto) {
    const redes = { youtube: concierto.youtube, instagram: concierto.instagram, facebook: concierto.facebook };
    let html = '';
    for (const [nombre, enlace] of Object.entries(redes)) {
        if (enlace) {
            html += `<a href="${enlace}" target="_blank" rel="noopener" aria-label="${nombre}"><img src="img/iconos/${nombre}.png" alt="" class="icono-xs"></a>`;
        }
    }
    return html ? `<div class="redes flex gap-xs">${html}</div>` : '';
}

function pintarCarrusel(destacados) {
    const carrusel = document.getElementById('carrusel-destacados');

    if (destacados.length === 0) {
        document.querySelector('.carrusel').innerHTML = `
            <div class="sin-destacados">
                <p class="playfair c-blanco fs-xl">¡No hay conciertos destacados por el momento!</p>
                <a href="#proximos" class="lato c-dorado fs-md">Conoce nuestros próximos eventos</a>
            </div>
        `;
        return;
    }

    carrusel.innerHTML = '';
    for (const concierto of destacados) {
        const diapositiva = document.createElement('article');
        diapositiva.classList.add('swiper-slide', 'diapositiva');
        diapositiva.style.backgroundImage = `url("${concierto.imagen_url}")`;
        diapositiva.innerHTML = `
            <div class="diapositiva-texto">
                <ul class="flex flex-wrap gap-xs mb-s">
                    <li class="etiqueta bg-dorado c-negro lato">${concierto.estilo}</li>
                    <li class="etiqueta bg-verde c-blanco lato">
                        <img src="img/iconos/estrella-blanca.png" alt="" class="icono-xs">
                        Destacado
                    </li>
                </ul>
                <h3 class="playfair c-blanco fs-titulo-seccion mb-s">${concierto.artista}</h3>
                <p class="lato c-blanco fs-mdg mb-m texto-suave">${concierto.descripcion}</p>
                <div class="flex flex-wrap items-center gap-m lato c-blanco fs-sm">
                    <p class="flex items-center gap-xs">
                        <img src="img/iconos/calendario-blanco.png" alt="Fecha" class="icono-s">
                        <span class="capitalizar">${formatearFecha(concierto)}</span>
                    </p>
                    <p class="flex items-center gap-xs">
                        <img src="img/iconos/reloj-blanco.png" alt="Hora" class="icono-s">
                        ${concierto.hora.slice(0, 5)}
                    </p>
                    <p class="precio-borde c-dorado fw-bold">${formatearPrecio(concierto)}</p>
                </div>
            </div>
        `;
        carrusel.append(diapositiva);
    }

    // Swiper convierte el .swiper en carrusel: se desliza con el dedo, con las flechas y con los puntitos
    const hayVarias = destacados.length > 1;
    new Swiper('.carrusel', {
        slidesPerView: 1,
        spaceBetween: 24,
        loop: hayVarias,       // al llegar al final vuelve al principio (con una sola diapositiva no hace falta)
        speed: 1500,           // lo que tarda en pasar de una diapositiva a otra, en milisegundos
        navigation: {
            prevEl: '.swiper-button-prev',
            nextEl: '.swiper-button-next'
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
        lista.innerHTML = '<p class="lato c-gris">No hay conciertos programados. Vuelve pronto.</p>';
        return;
    }
    lista.innerHTML = '';
    for (const concierto of proximos) {
        const tarjeta = document.createElement('article');
        tarjeta.classList.add('tarjeta-evento');
        tarjeta.innerHTML = `
            <div class="tarjeta-evento-insignias flex gap-xs">
                <span class="etiqueta bg-dorado c-negro lato fw-bold">${formatearPrecio(concierto)}</span>
                ${concierto.destacado ? `
                    <span class="etiqueta bg-verde c-blanco lato">
                        <img src="img/iconos/estrella-blanca.png" alt="" class="icono-xs">
                        Destacado
                    </span>` : ''}
            </div>
            <div class="tarjeta-evento-imagen">
                <img src="${concierto.imagen_url}" alt="" loading="lazy">
            </div>
            <div class="tarjeta-evento-texto">
                <p class="flex items-center gap-xs mb-s lato c-verde fs-xs">
                    <img src="img/iconos/calendario-verde.png" alt="Fecha" class="icono-xs">
                    ${formatearFecha(concierto)}
                </p>
                <h3 class="playfair fw-medio fs-lg mb-xs">${concierto.artista}</h3>
                <p class="lato c-gris fs-md mb-s">${concierto.descripcion}</p>
                <div class="flex items-center justify-between gap-m mb-s lato c-arena-oscuro fs-xs">
                    <p class="flex items-center gap-xs">
                        <img src="img/iconos/reloj-gris.png" alt="Hora" class="icono-xs">
                        ${concierto.hora.slice(0, 5)} h
                    </p>
                    <p class="flex items-center gap-xs">
                        <img src="img/iconos/etiqueta-gris.png" alt="Género" class="icono-xs">
                        ${concierto.estilo}
                    </p>
                </div>
                ${pintarRedes(concierto)}
            </div>
        `;
        lista.append(tarjeta);
    }
}

// El formulario de suscripcion aun no guarda nada: de momento solo avisa
document.getElementById('formulario-suscripcion').addEventListener('submit', evento => {
    evento.preventDefault();
    const aviso = document.getElementById('aviso-suscripcion');
    aviso.textContent = 'La suscripción por correo estará disponible muy pronto. ¡Síguenos en redes mientras tanto!';
    aviso.hidden = false;
});

async function cargarPagina() {
    const respuesta = await fetch('/api/conciertos');
    const conciertos = await respuesta.json();

    const hoy = fechaDeHoy();
    const proximos = conciertos.filter(concierto => concierto.fecha >= hoy);
    const destacados = proximos.filter(concierto => concierto.destacado);

    pintarCarrusel(destacados);
    pintarProximos(proximos);

    // Las tarjetas se animan despues de pintarlas, porque antes no existen
    animarTarjetas();
}

cargarPagina();
