// Carga los componentes de components/ (navbar y footer) y los inserta en su hueco de cada pagina.

async function cargarComponente(id, ruta) {
    const hueco = document.getElementById(id);
    if (!hueco) return false;
    const respuesta = await fetch(ruta);
    const html = await respuesta.text();
    // Se espera a tener los textos del idioma para meterlo ya traducido (sin parpadeo)
    await idiomaListo;
    hueco.innerHTML = html;
    traducir(hueco);
    return true;
}

// Navbar que reacciona al scroll:
// - arriba del todo: transparente
// - en cuanto bajas un poco: con fondo (.con-fondo)
// - bajando y pasada su altura: se esconde (.oculta); en cuanto subes, vuelve a salir
const ALTO_NAVBAR = 80;

function activarNavbarConScroll() {
    const navbar = document.getElementById('navbar');
    let scrollAnterior = window.scrollY;
    let pendiente = false;

    function actualizarNavbar() {
        const scrollActual = window.scrollY;
        const bajando = scrollActual > scrollAnterior;
        navbar.classList.toggle('con-fondo', scrollActual > 8);
        navbar.classList.toggle('oculta', bajando && scrollActual > ALTO_NAVBAR);
        scrollAnterior = scrollActual;
        pendiente = false;
    }

    actualizarNavbar();
    // Como mucho una actualizacion por fotograma, aunque el scroll dispare muchos eventos
    window.addEventListener(
        'scroll',
        () => {
            if (pendiente) return;
            pendiente = true;
            requestAnimationFrame(actualizarNavbar);
        },
        { passive: true }
    );
}

// Marca el enlace de la pagina en la que estas
function marcarEnlaceActivo() {
    const paginaActual = location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('.navbar-enlace').forEach(enlace => {
        const activo = enlace.getAttribute('href') === paginaActual;
        enlace.classList.toggle('activo', activo);
        if (activo) enlace.setAttribute('aria-current', 'page');
    });
}

// Movil: la hamburguesa abre y cierra el menu; se cierra al pulsar un enlace o con Escape
function activarMenuMovil() {
    const boton = document.getElementById('navbar-menu');
    const menu = document.getElementById('navbar-enlaces');
    const icono = boton.querySelector('use');

    function ponerMenu(abierto) {
        menu.classList.toggle('abierto', abierto);
        boton.setAttribute('aria-expanded', abierto);
        boton.setAttribute('aria-label', t(abierto ? 'nav.cerrar_menu' : 'nav.abrir_menu'));
        icono.setAttribute('href', `img/iconos.svg#${abierto ? 'cerrar' : 'menu'}`);
        document.body.style.overflow = abierto ? 'hidden' : '';
        document.body.classList.toggle('menu-abierto', abierto);
    }

    boton.addEventListener('click', () => ponerMenu(!menu.classList.contains('abierto')));
    document.addEventListener('cambio-idioma', () => {
        boton.setAttribute('aria-label', t(menu.classList.contains('abierto') ? 'nav.cerrar_menu' : 'nav.abrir_menu'));
    });
    menu.querySelectorAll('a').forEach(enlace => enlace.addEventListener('click', () => ponerMenu(false)));
    document.addEventListener('keydown', evento => {
        if (evento.key === 'Escape' && menu.classList.contains('abierto')) {
            ponerMenu(false);
            boton.focus();
        }
    });
}

cargarComponente('navbar', 'components/navbar.html').then(cargada => {
    if (!cargada) return;
    activarNavbarConScroll();
    marcarEnlaceActivo();
    activarMenuMovil();
    conectarSelectorTema(); // esta en preferencias.js
    conectarSelectorIdioma(); // esta en idioma.js
});
cargarComponente('footer', 'components/footer.html');
