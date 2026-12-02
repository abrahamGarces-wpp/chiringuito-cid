// Carga los componentes de components/ (navbar y footer) y los inserta en su hueco de cada pagina.

async function cargarComponente(id, ruta) {
    const hueco = document.getElementById(id);
    if (!hueco) return;
    const respuesta = await fetch(ruta);
    hueco.innerHTML = await respuesta.text();
}

// Navbar que reacciona al scroll:
// - arriba del todo: transparente
// - en cuanto bajas un poco: con fondo (.con-fondo)
// - bajando y pasados 80px: se esconde (.oculta); en cuanto subes, vuelve a salir
const ALTO_NAVBAR = 80;

function activarNavbarConScroll() {
    const navbar = document.getElementById('navbar');
    let scrollAnterior = window.scrollY;

    function actualizarNavbar() {
        const scrollActual = window.scrollY;
        const bajando = scrollActual > scrollAnterior;
        navbar.classList.toggle('con-fondo', scrollActual > 0);
        navbar.classList.toggle('oculta', bajando && scrollActual > ALTO_NAVBAR);
        scrollAnterior = scrollActual;
    }

    actualizarNavbar();
    window.addEventListener('scroll', actualizarNavbar, { passive: true });
}

// Marca en dorado el enlace de la pagina en la que estas
function marcarEnlaceActivo() {
    const paginaActual = location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('.navbar-enlace').forEach(enlace => {
        enlace.classList.toggle('activo', enlace.getAttribute('href') === paginaActual);
    });
}

// Movil: la hamburguesa abre y cierra el menu; al pulsar un enlace se cierra
function activarMenuMovil() {
    const boton = document.getElementById('navbar-menu');
    const menu = document.getElementById('navbar-enlaces');

    boton.addEventListener('click', () => {
        const abierto = menu.classList.toggle('abierto');
        boton.setAttribute('aria-expanded', abierto);
        boton.textContent = abierto ? '✕' : '☰';
    });

    menu.querySelectorAll('a').forEach(enlace => {
        enlace.addEventListener('click', () => {
            menu.classList.remove('abierto');
            boton.setAttribute('aria-expanded', false);
            boton.textContent = '☰';
        });
    });
}

cargarComponente('navbar', 'components/navbar.html').then(() => {
    if (!document.getElementById('navbar')) return;
    activarNavbarConScroll();
    marcarEnlaceActivo();
    activarMenuMovil();
});
cargarComponente('footer', 'components/footer.html');
