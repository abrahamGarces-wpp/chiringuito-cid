// Preferencias de la persona: tema (claro, oscuro o sistema) y panel de accesibilidad
// (tamano de letra, alto contraste y pausar animaciones). Todo se guarda en localStorage.
// El idioma tambien se guarda aqui, pero lo maneja idioma.js.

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

// Desplegable de la navbar (lo usan el tema y el idioma): un boton que abre un menu pequeno.
// "contenedor" es el .selector; cada opcion lleva data-valor. Al elegir una se llama a alElegir(valor).
// Devuelve una funcion para marcar la opcion elegida.
function conectarDesplegable(contenedor, alElegir) {
    const boton = contenedor.querySelector('.selector-boton');
    const menu = contenedor.querySelector('.menu-selector');
    const opciones = menu.querySelectorAll('[data-valor]');

    function abrir() {
        menu.classList.add('abierto');
        boton.setAttribute('aria-expanded', 'true');
        menu.querySelector('[aria-checked="true"]')?.focus();
    }

    function cerrar(devolverFoco = true) {
        menu.classList.remove('abierto');
        boton.setAttribute('aria-expanded', 'false');
        if (devolverFoco) boton.focus();
    }

    boton.addEventListener('click', () => (menu.classList.contains('abierto') ? cerrar() : abrir()));
    opciones.forEach(opcion => {
        opcion.addEventListener('click', () => {
            alElegir(opcion.dataset.valor);
            cerrar();
        });
    });

    // Se cierra con Escape o pulsando fuera
    document.addEventListener('keydown', evento => {
        if (evento.key === 'Escape' && menu.classList.contains('abierto')) cerrar();
    });
    document.addEventListener('click', evento => {
        if (menu.classList.contains('abierto') && !menu.contains(evento.target) && !boton.contains(evento.target))
            cerrar(false);
    });

    return valor => opciones.forEach(opcion => opcion.setAttribute('aria-checked', opcion.dataset.valor === valor));
}

// La navbar se carga despues (componentes.js), por eso esto se llama cuando ya esta en la pagina.
// Un boton con el icono del tema elegido; al pulsarlo se despliega un menu con Claro, Oscuro y Sistema.
const ICONO_TEMA = { claro: 'sol', oscuro: 'luna', sistema: 'pantalla' };

function conectarSelectorTema() {
    const contenedor = document.getElementById('selector-tema');
    const boton = contenedor.querySelector('.selector-boton');

    const marcarOpcion = conectarDesplegable(contenedor, tema => {
        guardarPreferencia('tema', tema);
        aplicarTema(tema);
        marcar(tema);
    });

    function marcar(tema) {
        marcarOpcion(tema);
        boton.querySelector('use').setAttribute('href', `img/iconos.svg#${ICONO_TEMA[tema]}`);
        boton.setAttribute('aria-label', t('tema.actual', { tema: t(`tema.${tema}`) }));
    }

    marcar(leerPreferencias().tema || 'sistema');
    document.addEventListener('cambio-idioma', () => marcar(leerPreferencias().tema || 'sistema'));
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
    boton.dataset.i18nAttr = 'aria-label:accesibilidad.boton';
    boton.setAttribute('aria-expanded', 'false');
    boton.setAttribute('aria-controls', 'panel-accesibilidad');
    boton.innerHTML = '<svg class="icono" aria-hidden="true"><use href="img/iconos.svg#accesibilidad"/></svg>';

    const panel = document.createElement('section');
    panel.id = 'panel-accesibilidad';
    panel.className = 'accesibilidad-panel';
    panel.setAttribute('aria-label', 'Accesibilidad');
    panel.dataset.i18nAttr = 'aria-label:accesibilidad.titulo';
    panel.innerHTML = `
        <div class="flex items-center justify-between mb-s">
            <h2 class="playfair fs-xl" data-i18n="accesibilidad.titulo">Accesibilidad</h2>
            <button type="button" class="boton-cerrar-panel boton-icono" aria-label="Cerrar" data-i18n-attr="aria-label:comun.cerrar">
                <svg class="icono" aria-hidden="true"><use href="img/iconos.svg#cerrar"/></svg>
            </button>
        </div>
        <div class="panel-grupo">
            <p class="fs-sm fw-bold mb-xs" id="titulo-letra" data-i18n="accesibilidad.letra">Tamaño de letra</p>
            <div class="segmentado" role="group" aria-labelledby="titulo-letra">
                <button type="button" data-letra="normal" aria-label="Letra normal" data-i18n-attr="aria-label:accesibilidad.letra_normal">A</button>
                <button type="button" data-letra="grande" aria-label="Letra grande" data-i18n-attr="aria-label:accesibilidad.letra_grande" style="font-size:1.15em">A</button>
                <button type="button" data-letra="muy-grande" aria-label="Letra muy grande" data-i18n-attr="aria-label:accesibilidad.letra_muy_grande" style="font-size:1.3em">A</button>
            </div>
        </div>
        <div class="panel-grupo">
            <button type="button" class="interruptor" role="switch" data-opcion="contraste" aria-checked="false">
                <span data-i18n="accesibilidad.contraste">Alto contraste</span> <span class="interruptor-pista" aria-hidden="true"></span>
            </button>
            <button type="button" class="interruptor" role="switch" data-opcion="movimiento" aria-checked="false">
                <span data-i18n="accesibilidad.movimiento">Pausar animaciones</span> <span class="interruptor-pista" aria-hidden="true"></span>
            </button>
        </div>
        <button type="button" class="enlace-restablecer" data-i18n="accesibilidad.restablecer">Restablecer ajustes predeterminados</button>
    `;

    document.body.append(panel, boton);

    const botonesLetra = panel.querySelectorAll('[data-letra]');
    const interruptores = panel.querySelectorAll('.interruptor');

    // Pinta el panel segun lo que esta guardado
    function refrescar() {
        const preferencias = leerPreferencias();
        const letra = preferencias.letra || 'normal';
        botonesLetra.forEach(b => b.setAttribute('aria-pressed', b.dataset.letra === letra));
        panel
            .querySelector('[data-opcion="contraste"]')
            .setAttribute('aria-checked', preferencias.contraste === 'alto');
        panel
            .querySelector('[data-opcion="movimiento"]')
            .setAttribute('aria-checked', preferencias.movimiento === 'reducido');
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
        if (panel.classList.contains('abierto') && !panel.contains(evento.target) && !boton.contains(evento.target))
            cerrar(false);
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
        // El tema y el idioma no son de accesibilidad: se quedan como estaban
        const { tema, idioma } = leerPreferencias();
        localStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ tema, idioma }));
        delete raiz.dataset.letra;
        delete raiz.dataset.contraste;
        delete raiz.dataset.movimiento;
        refrescar();
    });

    refrescar();
}

crearPanelAccesibilidad();
