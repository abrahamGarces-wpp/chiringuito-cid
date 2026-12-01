// Cargara los componentes de components/ (navbar y footer) y los insertara en su hueco de cada pagina.

async function cargarComponente(id, ruta) {
    const hueco = document.getElementById(id);
    if (!hueco) return;
    const respuesta = await fetch(ruta);
    hueco.innerHTML = await respuesta.text();
}

cargarComponente('navbar', 'components/navbar.html');
cargarComponente('footer', 'components/footer.html');
