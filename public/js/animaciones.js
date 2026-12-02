// Animaciones de las paginas publicas con GSAP y su plugin ScrollTrigger.
// gsap.fromTo(elemento, desde, hasta): anima el elemento desde unos valores hasta otros.
// scrollTrigger: la animacion arranca cuando el elemento entra en pantalla, no al cargar la pagina.
//
// Pocas y ligeras, para que vaya fino tambien en moviles lentos:
// - solo se anima la posicion (y) y la opacidad, que el navegador mueve sin recalcular la pagina
// - las cosas aparecen al entrar en pantalla, se van al salir y vuelven a aparecer al volver (toggleActions)
// - el parallax solo en pantallas grandes
// - si la persona pide menos movimiento (sistema o panel de accesibilidad), no se anima nada

gsap.registerPlugin(ScrollTrigger);

const sinMovimiento = () =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    document.documentElement.dataset.movimiento === 'reducido';

// Curva de salida rapida y frenada: lo que entra arranca rapido y se posa suave
const CURVA = 'power3.out';

// toggleActions dice que hacer en cada uno de los 4 momentos del scroll:
// al entrar bajando / al salir por arriba / al volver a entrar subiendo / al salir por abajo.
// 'play reverse play reverse' = aparece al entrar y se va al salir, por arriba o por abajo, todas las veces.
const IR_Y_VOLVER = 'play reverse play reverse';

// Entrada de la portada al cargar: los textos suben un poco, uno detras de otro
function animarPortada() {
    if (sinMovimiento()) return;
    gsap.fromTo(
        '.hero-entrada',
        { opacity: 0, y: 24 },
        { opacity: 1, y: 0, duration: 0.8, ease: CURVA, stagger: 0.08, delay: 0.1 }
    );
}

// Los bloques con .revelar suben 32px y aparecen cuando ya asoman un poco (su borde de arriba llega al 88% de la pantalla)
function animarRevelar() {
    if (sinMovimiento()) return;
    gsap.utils.toArray('.revelar').forEach(bloque => {
        gsap.fromTo(
            bloque,
            { opacity: 0, y: 32 },
            {
                opacity: 1,
                y: 0,
                duration: 1.1,
                ease: CURVA,
                scrollTrigger: { trigger: bloque, start: 'top 88%', end: 'bottom 12%', toggleActions: IR_Y_VOLVER }
            }
        );
    });

    // En un grupo, cada hijo sale 60 ms despues del anterior
    gsap.utils.toArray('.revelar-grupo').forEach(grupo => {
        gsap.fromTo(
            grupo.children,
            { opacity: 0, y: 20 },
            {
                opacity: 1,
                y: 0,
                duration: 0.9,
                ease: CURVA,
                stagger: 0.1,
                scrollTrigger: { trigger: grupo, start: 'top 90%', end: 'bottom 10%', toggleActions: IR_Y_VOLVER }
            }
        );
    });
}

// Las fotos grandes se destapan de abajo arriba (clip-path), como una persiana que sube
function animarFotos() {
    if (sinMovimiento()) return;
    gsap.utils.toArray('.foto-revelar').forEach(foto => {
        gsap.fromTo(
            foto,
            { clipPath: 'inset(100% 0% 0% 0%)' },
            {
                clipPath: 'inset(0% 0% 0% 0%)',
                duration: 1.2,
                ease: 'power3.inOut',
                scrollTrigger: { trigger: foto, start: 'top 90%', end: 'bottom 10%', toggleActions: IR_Y_VOLVER }
            }
        );
    });

    // La foto pequena de la paella sale despues de la grande: hace falta bajar un poco mas
    gsap.utils.toArray('.foto-encima').forEach(foto => {
        gsap.fromTo(
            foto,
            { opacity: 0, scale: 0.94 },
            {
                opacity: 1,
                scale: 1,
                duration: 0.8,
                ease: CURVA,
                scrollTrigger: {
                    trigger: foto.parentElement,
                    start: 'top 62%',
                    end: 'bottom 10%',
                    toggleActions: IR_Y_VOLVER
                }
            }
        );
    });
}

// Parallax: las fotos se mueven un poco mas despacio que el scroll. La de la paella, mas rapido, para dar profundidad.
// scrub ata la animacion a la rueda del raton: si paras de bajar, la foto se para.
// gsap.matchMedia: solo en pantallas de 768px o mas, donde se aprecia y el movil no sufre.
function animarParallax() {
    if (sinMovimiento()) return;
    gsap.matchMedia().add('(min-width: 768px)', () => {
        gsap.utils.toArray('.parallax').forEach(foto => {
            const rapido = foto.classList.contains('parallax-rapido');
            gsap.fromTo(
                foto,
                { yPercent: rapido ? -13 : -10 },
                {
                    yPercent: 0,
                    ease: 'none',
                    scrollTrigger: { trigger: foto.parentElement, start: 'top bottom', end: 'bottom top', scrub: 0.4 }
                }
            );
            if (rapido) {
                gsap.fromTo(
                    foto.parentElement,
                    { y: 30 },
                    {
                        y: -40,
                        ease: 'none',
                        scrollTrigger: {
                            trigger: foto.parentElement,
                            start: 'top bottom',
                            end: 'bottom top',
                            scrub: 0.4
                        }
                    }
                );
            }
        });
    });
}

// Tarjetas de conciertos: salen por filas, una detras de otra.
// ScrollTrigger.batch junta las tarjetas que entran a la vez (una fila) y anima solo ese lote.
function animarTarjetas() {
    if (sinMovimiento()) return;
    gsap.set('.tarjeta-evento', { opacity: 0, y: 24 });
    const aparecer = lote =>
        gsap.to(lote, { opacity: 1, y: 0, duration: 0.9, ease: CURVA, stagger: 0.12, overwrite: true });
    const irse = lote => gsap.to(lote, { opacity: 0, y: 24, duration: 0.35, ease: 'power2.in', overwrite: true });
    ScrollTrigger.batch('.tarjeta-evento', {
        start: 'top 90%',
        end: 'bottom 10%',
        onEnter: aparecer,
        onLeave: irse,
        onEnterBack: aparecer,
        onLeaveBack: irse
    });
    // Las tarjetas acaban de cambiar el alto de la pagina: ScrollTrigger recalcula donde empieza cada animacion
    ScrollTrigger.refresh();
}

animarPortada();
animarRevelar();
animarFotos();
animarParallax();
