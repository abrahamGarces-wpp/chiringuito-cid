// Logica de la pagina de conciertos: pide los conciertos a la API y pinta el carrusel de destacados,
// las tarjetas de proximos conciertos (con filtros) y el aviso del formulario de suscripcion.

const TELEFONO_WHATSAPP = '34910000000';
let proximosConciertos = [];

function fechaDeHoy() {
    const hoy = new Date();
    const mes = String(hoy.getMonth() + 1).padStart(2, '0');
    const dia = String(hoy.getDate()).padStart(2, '0');
    return `${hoy.getFullYear()}-${mes}-${dia}`;
}

function aFecha(concierto) {
    const [anio, mes, dia] = concierto.fecha.split('-').map(Number);
    return new Date(anio, mes - 1, dia);
}

function formatearFecha(concierto) {
    return aFecha(concierto).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
}

// 25 -> "25 €", 8.5 -> "8,50 €", 0 -> "Entrada libre"
function formatearPrecio(concierto) {
    const precio = Number(concierto.precio);
    if (precio === 0) return 'Entrada libre';
    return `${precio.toLocaleString('es-ES', { minimumFractionDigits: Number.isInteger(precio) ? 0 : 2 })} €`;
}

// Enlace de WhatsApp con el mensaje ya escrito para reservar en ese concierto
function enlaceReserva(concierto) {
    const mensaje = `Hola, quiero reservar mesa para el concierto de ${concierto.artista} (${formatearFecha(concierto)}).`;
    return `https://wa.me/${TELEFONO_WHATSAPP}?text=${encodeURIComponent(mensaje)}`;
}

function pintarRedes(concierto) {
    const redes = { instagram: concierto.instagram, facebook: concierto.facebook, youtube: concierto.youtube };
    let html = '';
    for (const [nombre, enlace] of Object.entries(redes)) {
        if (enlace) {
            html += `<a href="${enlace}" target="_blank" rel="noopener" aria-label="${concierto.artista} en ${nombre}"><svg class="icono icono-s" aria-hidden="true"><use href="img/iconos.svg#${nombre}"/></svg></a>`;
        }
    }
    return `<div class="redes">${html}</div>`;
}

// Carrusel de destacados
function pintarCarrusel(destacados) {
    const carrusel = document.getElementById('carrusel-destacados');

    if (destacados.length === 0) {
        document.querySelector('.carrusel').innerHTML = `
            <div class="sin-destacados">
                <p class="playfair fs-xxl">Pronto anunciamos los destacados</p>
                <a href="#proximos" class="boton boton-claro">Ver toda la agenda</a>
            </div>
        `;
        document.querySelectorAll('.carrusel-boton').forEach(boton => (boton.hidden = true));
        return;
    }

    carrusel.innerHTML = '';
    for (const original of destacados) {
        const concierto = conciertoSeguro(original);
        const diapositiva = document.createElement('article');
        diapositiva.classList.add('swiper-slide', 'diapositiva');
        diapositiva.style.backgroundImage = `url("${enlaceSeguro(original.imagen_url).replace(/"/g, '%22')}")`;
        diapositiva.innerHTML = `
            <div class="diapositiva-texto flex flex-col gap-s">
                <div class="flex flex-wrap gap-xs">
                    <span class="etiqueta etiqueta-acento">${concierto.estilo}</span>
                    <span class="etiqueta etiqueta-cristal">
                        <svg class="icono icono-s" aria-hidden="true"><use href="img/iconos.svg#estrella"/></svg>
                        Destacado
                    </span>
                </div>
                <h3 class="titulo-seccion">${concierto.artista}</h3>
                <p class="fs-lg texto-banner">${concierto.descripcion}</p>
                <div class="flex flex-wrap items-center gap-m fs-sm mt-xs">
                    <span class="dato capitalizar"><svg class="icono icono-s" aria-hidden="true"><use href="img/iconos.svg#calendario"/></svg>${escapar(formatearFecha(original))}</span>
                    <span class="dato"><svg class="icono icono-s" aria-hidden="true"><use href="img/iconos.svg#reloj"/></svg>${concierto.hora.slice(0, 5)} h</span>
                    <span class="etiqueta-precio">${formatearPrecio(original)}</span>
                </div>
                <a href="${escapar(enlaceReserva(original))}" target="_blank" rel="noopener" class="boton boton-acento w-ajustado mt-s">
                    Reservar para este concierto
                    <svg class="icono icono-s icono-flecha" aria-hidden="true"><use href="img/iconos.svg#flecha"/></svg>
                </a>
            </div>
        `;
        carrusel.append(diapositiva);
    }

    // Swiper convierte el .swiper en carrusel: se desliza con el dedo, con las flechas, el teclado y los puntitos
    const hayVarias = destacados.length > 1;
    document.querySelectorAll('.carrusel-boton').forEach(boton => (boton.hidden = !hayVarias));
    new Swiper('.carrusel', {
        slidesPerView: 1,
        loop: hayVarias,          // al llegar al final vuelve al principio
        speed: 700,               // lo que tarda en pasar de una diapositiva a otra, en milisegundos
        grabCursor: true,
        keyboard: { enabled: true },
        a11y: { prevSlideMessage: 'Concierto anterior', nextSlideMessage: 'Concierto siguiente', paginationBulletMessage: 'Ir al concierto {{index}}' },
        navigation: { prevEl: '.carrusel-anterior', nextEl: '.carrusel-siguiente' },
        pagination: { el: '.swiper-pagination', clickable: true }
    });
}

// Tarjetas de proximos conciertos
function crearTarjeta(original) {
    const concierto = conciertoSeguro(original);
    const tarjeta = document.createElement('article');
    tarjeta.classList.add('tarjeta-evento');
    tarjeta.id = `concierto-${concierto.id}`;
    tarjeta.innerHTML = `
        <div class="tarjeta-evento-imagen">
            <img src="${concierto.imagen_url}" alt="" loading="lazy" width="600" height="375">
            <div class="tarjeta-evento-insignias">
                ${concierto.destacado ? '<span class="etiqueta-estilo"><svg class="icono icono-s estrella" aria-hidden="true"><use href="img/iconos.svg#estrella"/></svg>Destacado</span>' : ''}
                <span class="etiqueta-precio">${formatearPrecio(original)}</span>
            </div>
        </div>
        <div class="tarjeta-evento-texto">
            <h3 class="playfair fs-xl" title="${concierto.artista}">${concierto.artista}</h3>
            <p class="estilo-musical">
                <svg class="icono c-primario" aria-hidden="true"><use href="img/iconos.svg#musica"/></svg>
                <span>${concierto.estilo}</span>
            </p>
            <p class="fecha-y-hora fs-sm fw-bold">
                <span class="dato capitalizar"><svg class="icono icono-s c-primario" aria-hidden="true"><use href="img/iconos.svg#calendario"/></svg>${escapar(formatearFecha(original))}</span>
                <span class="dato"><svg class="icono icono-s c-primario" aria-hidden="true"><use href="img/iconos.svg#reloj"/></svg>${concierto.hora.slice(0, 5)} h</span>
            </p>
            <p class="descripcion c-suave">${concierto.descripcion}</p>
            <div class="tarjeta-evento-pie">
                ${pintarRedes(concierto)}
                <a href="${escapar(enlaceReserva(original))}" target="_blank" rel="noopener" class="enlace-reservar">
                    Reservar
                    <svg class="icono icono-s" aria-hidden="true"><use href="img/iconos.svg#flecha"/></svg>
                </a>
            </div>
        </div>
    `;
    return tarjeta;
}

function pintarProximos(filtro = 'todos') {
    const lista = document.getElementById('lista-proximos');
    const conciertos = proximosConciertos.filter(concierto => {
        if (filtro === 'gratis') return Number(concierto.precio) === 0;
        if (filtro === 'destacados') return concierto.destacado;
        return true;
    });

    lista.innerHTML = '';
    lista.setAttribute('aria-busy', 'false');

    if (conciertos.length === 0) {
        lista.innerHTML = `
            <div class="vacio">
                <p class="playfair fs-xl mb-xs">No hay conciertos con este filtro</p>
                <p class="c-suave">Prueba con "Todos" para ver la agenda completa.</p>
            </div>
        `;
        return;
    }

    for (const concierto of conciertos) lista.append(crearTarjeta(concierto));
    animarTarjetas();
}

// Si se llega con un enlace tipo conciertos.html#concierto-3 (desde la portada), baja hasta esa tarjeta y la resalta
function irAlConciertoDelEnlace() {
    if (!location.hash.startsWith('#concierto-')) return;
    const tarjeta = document.querySelector(location.hash);
    if (!tarjeta) return;
    // Se espera un momento a que ScrollTrigger termine de recolocar la pagina; si no, devuelve el scroll arriba
    setTimeout(() => {
        const destino = tarjeta.getBoundingClientRect().top + window.scrollY - (window.innerHeight - tarjeta.offsetHeight) / 2;
        window.scrollTo({ top: destino, behavior: 'instant' });
        tarjeta.classList.add('resaltada');
        setTimeout(() => tarjeta.classList.remove('resaltada'), 2500);
    }, 150);
}

// Filtros: Todos / Entrada libre / Destacados
document.querySelectorAll('.chip').forEach(chip => {
    chip.addEventListener('click', () => {
        document.querySelectorAll('.chip').forEach(otro => otro.setAttribute('aria-pressed', otro === chip));
        pintarProximos(chip.dataset.filtro);
    });
});

// Suscripcion
// El formulario aun no guarda correos: comprueba el formato y avisa de que llegara pronto
document.getElementById('formulario-suscripcion').addEventListener('submit', evento => {
    evento.preventDefault();
    const campo = document.getElementById('email-suscripcion');
    const aviso = document.getElementById('aviso-suscripcion');
    aviso.hidden = false;
    if (!campo.checkValidity()) {
        aviso.textContent = 'Revisa el correo: parece que le falta algo (por ejemplo, la @).';
        campo.focus();
        return;
    }
    aviso.textContent = 'Gracias. Los avisos por correo estarán disponibles muy pronto; mientras tanto, síguenos en redes.';
});

// Carga
async function cargarPagina() {
    const lista = document.getElementById('lista-proximos');
    try {
        const respuesta = await fetch('/api/conciertos');
        if (!respuesta.ok) throw new Error('La agenda no ha respondido');
        const conciertos = await respuesta.json();

        const hoy = fechaDeHoy();
        proximosConciertos = conciertos
            .filter(concierto => concierto.fecha >= hoy)
            .sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora));

        pintarCarrusel(proximosConciertos.filter(concierto => concierto.destacado));
        pintarProximos();
        irAlConciertoDelEnlace();
    } catch (error) {
        lista.setAttribute('aria-busy', 'false');
        lista.innerHTML = `
            <div class="vacio">
                <p class="playfair fs-xl mb-xs">No hemos podido cargar la agenda</p>
                <p class="c-suave">Recarga la página en un momento o escríbenos por WhatsApp.</p>
            </div>
        `;
    }
}

cargarPagina();
