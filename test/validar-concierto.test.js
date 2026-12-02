// Reglas de los conciertos: que se acepta y que se rechaza antes de llegar a la base de datos.

const { test, describe, mock } = require('node:test');
const assert = require('node:assert/strict');
const { limpiarConcierto, validarConcierto } = require('../servicios/conciertos');
const { conciertoValido } = require('./apoyo');

// Valida igual que la ruta: primero se limpia y luego se comprueba
function errores(cambios, fechaAnterior) {
    return validarConcierto(limpiarConcierto(conciertoValido(cambios)), fechaAnterior);
}

describe('limpiarConcierto', () => {
    test('quita los espacios de los extremos', () => {
        assert.equal(limpiarConcierto({ artista: '  Estopa  ' }).artista, 'Estopa');
    });
    test('convierte las redes vacias en null', () => {
        const limpio = limpiarConcierto({ instagram: '', facebook: '   ', youtube: 'https://youtube.com/x' });
        assert.equal(limpio.instagram, null);
        assert.equal(limpio.facebook, null);
        assert.equal(limpio.youtube, 'https://youtube.com/x');
    });
    test('no cambia el objeto original', () => {
        const original = { artista: ' A ' };
        limpiarConcierto(original);
        assert.equal(original.artista, ' A ');
    });
});

describe('validarConcierto', () => {
    test('un concierto completo y correcto no da errores', () => {
        assert.deepEqual(errores(), []);
    });

    test('pide todos los campos obligatorios', () => {
        const lista = validarConcierto(limpiarConcierto({}));
        for (const campo of ['artista', 'fecha', 'hora', 'descripcion', 'estilo', 'imagen_url']) {
            assert.ok(lista.includes(`Falta el campo ${campo}`), campo);
        }
    });

    test('un campo solo con espacios cuenta como vacio', () => {
        assert.ok(errores({ artista: '   ' }).includes('Falta el campo artista'));
    });

    test('rechaza campos de texto que no son texto, sin romperse', () => {
        assert.deepEqual(errores({ artista: 123 }), ['El campo artista tiene que ser texto']);
        assert.deepEqual(errores({ descripcion: ['a'] }), ['El campo descripcion tiene que ser texto']);
    });

    describe('fecha', () => {
        test('rechaza un formato que no es AAAA-MM-DD', () => {
            assert.ok(errores({ fecha: '15/07/2099' }).includes('Formato de fecha incorrecto (AAAA-MM-DD)'));
        });
        test('rechaza una fecha que no existe', () => {
            assert.ok(errores({ fecha: '2099-02-31' }).includes('La fecha no existe'));
        });
        test('acepta el 29 de febrero de un bisiesto', () => {
            assert.deepEqual(errores({ fecha: '2096-02-29' }), []);
        });
        test('rechaza una fecha pasada', () => {
            assert.ok(errores({ fecha: '2000-01-01' }).includes('La fecha no puede ser anterior a hoy'));
        });
        test('"hoy" es el de España aunque el servidor vaya con otra hora', t => {
            // 23:30 en Londres del 14 de julio = 01:30 del 15 en España: el 14 ya es pasado
            mock.timers.enable({ apis: ['Date'], now: Date.parse('2099-07-14T23:30:00Z') });
            t.after(() => mock.timers.reset());
            assert.deepEqual(errores({ fecha: '2099-07-15' }), []);
            assert.ok(errores({ fecha: '2099-07-14' }).includes('La fecha no puede ser anterior a hoy'));
        });
        test('al editar deja mantener la fecha pasada que ya tenia', () => {
            assert.deepEqual(errores({ fecha: '2000-01-01' }, '2000-01-01'), []);
        });
        test('al editar no deja cambiarla a otra fecha pasada', () => {
            assert.ok(errores({ fecha: '2000-01-02' }, '2000-01-01').includes('La fecha no puede ser anterior a hoy'));
        });
    });

    describe('hora', () => {
        test('acepta HH:MM y HH:MM:SS', () => {
            assert.deepEqual(errores({ hora: '09:30' }), []);
            assert.deepEqual(errores({ hora: '23:59:59' }), []);
        });
        test('rechaza horas imposibles', () => {
            for (const hora of ['24:00', '9:30', '12:60', 'mediodia']) {
                assert.ok(errores({ hora }).includes('Formato de hora incorrecto (HH:MM)'), hora);
            }
        });
    });

    describe('artista y estilo', () => {
        test('aceptan nombres con signos habituales', () => {
            for (const artista of ['AC/DC', 'Rock & Blues', 'Blink-182', "Guns N' Roses", 'Los Del Río (Tributo)']) {
                assert.deepEqual(errores({ artista }), [], artista);
            }
        });
        test('rechazan simbolos raros y nombres sin letras', () => {
            assert.equal(errores({ artista: '<script>' }).length, 1);
            assert.equal(errores({ artista: '1234' }).length, 1);
        });
        test('respetan la longitud maxima', () => {
            assert.ok(errores({ artista: 'a'.repeat(101) }).includes('Longitud maxima de artista es 100'));
            assert.ok(errores({ estilo: 'a'.repeat(51) }).includes('Longitud maxima de estilo es 50'));
        });
    });

    test('la descripcion tiene un minimo y un maximo', () => {
        assert.ok(errores({ descripcion: 'corta' }).includes('La descripcion tiene que tener al menos 10 caracteres'));
        assert.ok(errores({ descripcion: 'a'.repeat(251) }).includes('Longitud maxima de descripcion es 250'));
    });

    describe('precio', () => {
        test('sin precio vale (entrada libre)', () => {
            assert.deepEqual(errores({ precio: undefined }), []);
        });
        test('acepta 0, enteros y dos decimales', () => {
            for (const precio of [0, 8, 12.5, 9.99, 9999.99]) assert.deepEqual(errores({ precio }), [], String(precio));
        });
        test('rechaza negativos, demasiado grandes, tres decimales y texto', () => {
            for (const precio of [-1, 10000, 1.234, '5']) assert.equal(errores({ precio }).length, 1, String(precio));
        });
    });

    describe('enlaces', () => {
        test('la imagen tiene que ser http o https', () => {
            assert.ok(
                errores({ imagen_url: 'ftp://example.com/a.webp' }).includes(
                    'El campo imagen_url tiene que empezar por http:// o https://'
                )
            );
            assert.ok(
                errores({ imagen_url: 'javascript:alert(1)' }).includes(
                    'El campo imagen_url tiene que empezar por http:// o https://'
                )
            );
        });
        test('cada red tiene que ser de su web', () => {
            assert.deepEqual(errores({ instagram: 'https://www.instagram.com/banda' }), []);
            assert.deepEqual(errores({ youtube: 'https://youtu.be/abc' }), []);
            assert.deepEqual(errores({ facebook: 'https://m.facebook.com/banda' }), []);
            assert.ok(
                errores({ instagram: 'https://facebook.com/banda' }).includes(
                    'El enlace de instagram tiene que ser de instagram.com'
                )
            );
        });
        test('no deja colar otra web que termine igual', () => {
            assert.equal(errores({ instagram: 'https://falso-instagram.com/banda' }).length, 1);
        });
    });

    test('destacado solo admite true o false', () => {
        assert.deepEqual(errores({ destacado: true }), []);
        for (const destacado of [1, 'si', 'true']) {
            assert.ok(
                errores({ destacado }).includes('El campo destacado tiene que ser true o false'),
                String(destacado)
            );
        }
    });
});
