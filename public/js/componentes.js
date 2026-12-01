// Cargara los componentes de components/ (navbar y footer) y los insertara en su hueco de cada pagina.

// pide un html de components/ y lo mete dentro del elemento con ese id. se llama abajo para navbar y footer
async function cargarComponente(id, ruta) {   // id del hueco en la pagina y ruta del archivo html
    const hueco = document.getElementById(id);   // busca el elemento donde va el componente
    if (!hueco) return;   // si la pagina no tiene ese hueco no hace nada
    const respuesta = await fetch(ruta);   // pide el archivo html al servidor
    hueco.innerHTML = await respuesta.text();   // lee el html como texto y lo mete en el hueco
}

cargarComponente('navbar', 'components/navbar.html');   // carga la barra de navegacion
cargarComponente('footer', 'components/footer.html');   // carga el pie de pagina
