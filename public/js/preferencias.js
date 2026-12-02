// Preferencias de la persona: tema (claro, oscuro o sistema) y panel de accesibilidad
// (tamano de letra, alto contraste y pausar animaciones). Todo se guarda en localStorage.

const CLAVE_PREFERENCIAS = 'cid-preferencias';
const raiz = document.documentElement;
const sistemaOscuro = window.matchMedia('(prefers-color-scheme: dark)');

function leerPreferencias() {
    try {
        return JSON.parse(localStorage.getItem(CLAVE_PREFERENCIAS)) || {};
    } catch (error) {
        return {};
    }
}

function guardarPreferencia(nombre, valor) {
    const preferencias = leerPreferencias();
    preferencias[nombre] = valor;
    localStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify(preferencias));
}

// Tema
// Cambia el tema sin que cada elemento haga su propia transicion (si no, el fondo y el texto cambian a destiempo)
function aplicarTema(tema) {
    const efectivo = tema === 'sistema' ? (sistemaOscuro.matches ? 'oscuro' : 'claro') : tema;
    raiz.classList.add('cambiando-tema');
    raiz.dataset.tema = efectivo;
    requestAnimationFrame(() => requestAnimationFrame(() => raiz.classList.remove('cambiando-tema')));
}

// La navbar se carga despues (componentes.js), por eso esto se llama cuando ya esta en la pagina
function conectarSelectorTema() {
    const botones = document.querySelectorAll('.selector-tema button');
    const marcar = tema => botones.forEach(boton => boton.setAttribute('aria-pressed', boton.dataset.tema === tema));

    marcar(leerPreferencias().tema || 'sistema');
    botones.forEach(boton => {
        boton.addEventListener('click', () => {
            guardarPreferencia('tema', boton.dataset.tema);
            aplicarTema(boton.dataset.tema);
            marcar(boton.dataset.tema);
        });
    });
}

// Si eliges "sistema" y cambias el modo del ordenador con la web abierta, la web le sigue
sistemaOscuro.addEventListener('change', () => {
    if ((leerPreferencias().tema || 'sistema') === 'sistema') aplicarTema('sistema');
});

// Panel de accesibilidad
function crearPanelAccesibilidad() {
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = 'accesibilidad-boton';
    boton.setAttribute('aria-label', 'Opciones de accesibilidad');
    boton.setAttribute('aria-expanded', 'false');
    boton.setAttribute('aria-controls', 'panel-accesibilidad');
    boton.innerHTML = '<svg class="icono" aria-hidden="true"><use href="img/iconos.svg#accesibilidad"/></svg>';

    const panel = document.createElement('section');
    panel.id = 'panel-accesibilidad';
    panel.className = 'accesibilidad-panel';
    panel.setAttribute('aria-label', 'Accesibilidad');
    panel.innerHTML = `
        <div class="flex items-center justify-between mb-s">
            <h2 class="playfair fs-xl">Accesibilidad</h2>
            <button type="button" class="boton-cerrar-panel boton-icono" aria-label="Cerrar">
                <svg class="icono" aria-hidden="true"><use href="img/iconos.svg#cerrar"/></svg>
            </button>
        </div>
        <div class="panel-grupo">
            <p class="fs-sm fw-bold mb-xs" id="titulo-letra">Tamaño de letra</p>
            <div class="segmentado" role="group" aria-labelledby="titulo-letra">
                <button type="button" data-letra="normal" aria-label="Letra normal">A</button>
                <button type="button" data-letra="grande" aria-label="Letra grande" style="font-size:1.15em">A</button>
                <button type="button" data-letra="muy-grande" aria-label="Letra muy grande" style="font-size:1.3em">A</button>
            </div>
        </div>
        <div class="panel-grupo">
            <button type="button" class="interruptor" role="switch" data-opcion="contraste" aria-checked="false">
                Alto contraste <span class="interruptor-pista" aria-hidden="true"></span>
            </button>
            <button type="button" class="interruptor" role="switch" data-opcion="movimiento" aria-checked="false">
                Pausar animaciones <span class="interruptor-pista" aria-hidden="true"></span>
            </button>
        </div>
        <button type="button" class="enlace-restablecer">Restablecer</button>
    `;

    document.body.append(panel, boton);

    const botonesLetra = panel.querySelectorAll('[data-letra]');
    const interruptores = panel.querySelectorAll('.interruptor');

    // Pinta el panel segun lo que esta guardado
    function refrescar() {
        const preferencias = leerPreferencias();
        const letra = preferencias.letra || 'normal';
        botonesLetra.forEach(b => b.setAttribute('aria-pressed', b.dataset.letra === letra));
        panel.querySelector('[data-opcion="contraste"]').setAttribute('aria-checked', preferencias.contraste === 'alto');
        panel.querySelector('[data-opcion="movimiento"]').setAttribute('aria-checked', preferencias.movimiento === 'reducido');
    }

    function abrir() {
        panel.classList.add('abierto');
        boton.setAttribute('aria-expanded', 'true');
        panel.querySelector('button').focus();
    }

    function cerrar(devolverFoco = true) {
        panel.classList.remove('abierto');
        boton.setAttribute('aria-expanded', 'false');
        if (devolverFoco) boton.focus();
    }

    boton.addEventListener('click', () => (panel.classList.contains('abierto') ? cerrar() : abrir()));
    panel.querySelector('.boton-cerrar-panel').addEventListener('click', () => cerrar());

    // Se cierra con Escape o pulsando fuera
    document.addEventListener('keydown', evento => {
        if (evento.key === 'Escape' && panel.classList.contains('abierto')) cerrar();
    });
    document.addEventListener('click', evento => {
        if (panel.classList.contains('abierto') && !panel.contains(evento.target) && !boton.contains(evento.target)) cerrar(false);
    });

    botonesLetra.forEach(b => {
        b.addEventListener('click', () => {
            const letra = b.dataset.letra;
            guardarPreferencia('letra', letra);
            if (letra === 'normal') delete raiz.dataset.letra;
            else raiz.dataset.letra = letra;
            refrescar();
        });
    });

    interruptores.forEach(interruptor => {
        interruptor.addEventListener('click', () => {
            const activo = interruptor.getAttribute('aria-checked') !== 'true';
            if (interruptor.dataset.opcion === 'contraste') {
                guardarPreferencia('contraste', activo ? 'alto' : 'normal');
                if (activo) raiz.dataset.contraste = 'alto';
                else delete raiz.dataset.contraste;
            } else {
                guardarPreferencia('movimiento', activo ? 'reducido' : 'normal');
                if (activo) raiz.dataset.movimiento = 'reducido';
                else delete raiz.dataset.movimiento;
            }
            refrescar();
        });
    });

    panel.querySelector('.enlace-restablecer').addEventListener('click', () => {
        const tema = leerPreferencias().tema;
        localStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify(tema ? { tema } : {}));
        delete raiz.dataset.letra;
        delete raiz.dataset.contraste;
        delete raiz.dataset.movimiento;
        refrescar();
    });

    refrescar();
}

crearPanelAccesibilidad();
