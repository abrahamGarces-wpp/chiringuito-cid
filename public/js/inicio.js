// Portada: busca el proximo concierto y lo ensena en la tarjeta de abajo a la derecha.
// Si la agenda esta vacia o la API falla, la tarjeta se queda oculta y la portada sigue igual.

async function pintarProximoConcierto() {
    const tarjeta = document.getElementById('proximo-concierto');
    try {
        await idiomaListo;
        const respuesta = await fetch('/api/conciertos');
        if (!respuesta.ok) return;
        const conciertos = await respuesta.json();

        const hoy = new Date().toISOString().slice(0, 10);
        const proximo = conciertos
            .filter(concierto => concierto.fecha >= hoy)
            .sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora))[0];
        if (!proximo) return;

        const [anio, mes, dia] = proximo.fecha.split('-').map(Number);
        const fecha = new Date(anio, mes - 1, dia);
        const nombreMes = fecha.toLocaleDateString(localeActual(), { month: 'short' }).replace('.', '');

        tarjeta.innerHTML = `
            <span class="proximo-fecha">
                <span class="playfair fs-xxl fw-bold">${dia}</span>
                <span class="antetitulo fs-xs">${nombreMes}</span>
            </span>
            <span class="flex flex-col">
                <span class="antetitulo fs-xs texto-banner">${t('inicio.proximo')}</span>
                <span class="playfair fs-xl">${escapar(proximo.artista)}</span>
                <span class="flex flex-wrap gap-s fs-sm">
                    <span>${escapar(proximo.estilo)}</span>
                    <span class="dato"><svg class="icono icono-s" aria-hidden="true"><use href="img/iconos.svg#reloj"/></svg>${escapar(t('comun.hora', { hora: proximo.hora.slice(0, 5) }))}</span>
                </span>
            </span>
        `;
        // El enlace lleva directo a la tarjeta de ese concierto en la pagina de conciertos
        tarjeta.href = `conciertos.html#concierto-${proximo.id}`;
        tarjeta.hidden = false;
    } catch (error) {
        tarjeta.hidden = true;
    }
}

pintarProximoConcierto();
// Al cambiar de idioma se vuelve a pintar (el mes y la hora cambian de formato)
document.addEventListener('cambio-idioma', pintarProximoConcierto);
