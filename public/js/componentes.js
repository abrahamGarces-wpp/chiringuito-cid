// Cargara los componentes de components/ (navbar y footer) y los insertara en su hueco de cada pagina.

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
    if (!navbar) return;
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

cargarComponente('navbar', 'components/navbar.html').then(activarNavbarConScroll);
cargarComponente('footer', 'components/footer.html');
