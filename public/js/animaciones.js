// Animaciones de las paginas publicas con GSAP y su plugin ScrollTrigger.
// gsap.fromTo(elemento, desde, hasta): anima el elemento desde unos valores hasta otros.
// scrollTrigger: la animacion arranca cuando el elemento entra en pantalla, no al cargar la pagina.

gsap.registerPlugin(ScrollTrigger);

// Si la persona tiene activado "reducir movimiento" en su sistema, no se anima nada
const reducirMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Cada seccion con la clase .anima-subir sube 100px y aparece cuando su borde de arriba llega al 75% de la pantalla
function animarSecciones() {
    if (reducirMovimiento) return;
    document.querySelectorAll('.anima-subir').forEach(seccion => {
        gsap.fromTo(seccion,
            { opacity: 0, y: 100 },
            {
                opacity: 1,
                y: 0,
                duration: 0.8,
                ease: 'power2.out',
                scrollTrigger: {
                    trigger: seccion,
                    start: 'top 75%',
                    // al entrar: play; al volver a subir por encima: reverse (se vuelve a esconder)
                    toggleActions: 'play none none reverse'
                }
            }
        );
    });
}

// Parallax: las fotos con .parallax bajan mas despacio que el scroll.
// scrub: true ata la animacion a la rueda del raton; si paras de bajar, la foto se para.
function animarParallax() {
    if (reducirMovimiento) return;
    document.querySelectorAll('.parallax').forEach(foto => {
        gsap.fromTo(foto,
            { yPercent: -13 },
            {
                yPercent: 0,
                ease: 'none',
                scrollTrigger: {
                    trigger: foto,
                    start: 'top bottom',
                    end: 'top 30%',
                    scrub: true
                }
            }
        );
    });
}

// Las tarjetas de proximos eventos salen por filas, una detras de otra (stagger: 0.15s entre cada una).
// ScrollTrigger.batch junta en un "lote" las tarjetas que entran en pantalla a la vez (una fila)
// y anima solo ese lote; asi la tarjeta 20 no espera a que salgan las 19 anteriores.
function animarTarjetas() {
    if (reducirMovimiento) return;
    gsap.set('.tarjeta-evento', { opacity: 0, y: 50 });
    ScrollTrigger.batch('.tarjeta-evento', {
        start: 'top 85%',
        onEnter: lote => gsap.to(lote, { opacity: 1, y: 0, duration: 0.6, ease: 'power2.out', stagger: 0.15 }),
        onLeaveBack: lote => gsap.to(lote, { opacity: 0, y: 50, duration: 0.3 })
    });
    // Las tarjetas acaban de cambiar el alto de la pagina: ScrollTrigger recalcula donde empieza cada animacion
    ScrollTrigger.refresh();
}

animarSecciones();
animarParallax();
