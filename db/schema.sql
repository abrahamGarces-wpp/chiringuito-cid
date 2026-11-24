-- ============================================================
-- Base de datos del Chiringuito CID - Conciertos
-- Ejecutar en DBeaver como script (Option + X)
-- ============================================================

CREATE DATABASE IF NOT EXISTS chiringuito_cid
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE chiringuito_cid;

-- borro las tablas para poder relanzar el script desde cero
-- (productos era la tabla de la version anterior)
DROP TABLE IF EXISTS productos;
DROP TABLE IF EXISTS conciertos;

CREATE TABLE conciertos (
  id          INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  artista     VARCHAR(100)  NOT NULL,
  fecha       DATE          NOT NULL,
  hora        TIME          NOT NULL,
  descripcion VARCHAR(255)  NOT NULL,
  estilo      VARCHAR(50)   NOT NULL,
  precio      DECIMAL(6, 2) NOT NULL DEFAULT 0 CHECK (precio >= 0), -- 0 = entrada libre
  imagen_url  VARCHAR(255)  NOT NULL,
  instagram   VARCHAR(255)  NULL,     -- redes sociales opcionales: NULL si no tiene
  facebook    VARCHAR(255)  NULL,
  youtube     VARCHAR(255)  NULL,
  destacado   BOOLEAN       NOT NULL DEFAULT FALSE,
  creado_en   TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_fecha (fecha)   -- se filtra y ordena por fecha (proximos / pasados)
);

-- Datos de ejemplo (sacados del diseno de Figma)
-- Los dos primeros tienen fecha pasada para poder probar el filtro "Pasados"
INSERT INTO conciertos (artista, fecha, hora, descripcion, estilo, precio, imagen_url, instagram, facebook, youtube, destacado) VALUES
  ('El Kanka',                      '2026-07-12', '22:00:00', 'El cantautor malagueño vuelve a Mojácar con su directo más fresco y cercano.',      'Indie Folk / Rumba',        0.00,  'https://picsum.photos/seed/elkanka/800/500',      'https://instagram.com/elkanka',       NULL,                                  'https://youtube.com/@elkanka',        FALSE),
  ('Los Datsuns',                   '2026-07-26', '22:00:00', 'Rock and roll de la vieja escuela con un sonido que hará vibrar la arena.',          'Rock & Blues',              8.00,  'https://picsum.photos/seed/datsuns/800/500',      'https://instagram.com/thedatsuns',    NULL,                                  NULL,                                  FALSE),
  ('Noche Flamenca en El CID',      '2027-07-04', '21:30:00', 'Una velada de flamenco puro con artistas de Almería junto al Mediterráneo.',        'Flamenco',                  0.00,  'https://picsum.photos/seed/flamenca/800/500',     NULL,                                  NULL,                                  NULL,                                  FALSE),
  ('Marea Reggae',                  '2027-07-11', '22:00:00', 'El mejor reggae para bailar con la brisa del mar bajo el cielo de Almería.',        'Reggae / Dub',              0.00,  'https://picsum.photos/seed/reggae/800/500',       'https://instagram.com/mareareggae',   NULL,                                  NULL,                                  FALSE),
  ('Dúo Acústico Verano',           '2027-07-18', '21:00:00', 'Versiones acústicas de los grandes éxitos del pop nacional e internacional.',      'Pop Acústico',              0.00,  'https://picsum.photos/seed/acustico/800/500',     NULL,                                  NULL,                                  NULL,                                  FALSE),
  ('Funk Soul Sisters',             '2027-07-25', '22:00:00', 'Puro groove de funk y soul para no dejar de bailar toda la noche.',                 'Funk / Soul',               6.00,  'https://picsum.photos/seed/funksoul/800/500',     'https://instagram.com/funksoulsisters', 'https://facebook.com/funksoulsisters', NULL,                                FALSE),
  ('Entre Dos Aguas — Tributo a Héroes del Silencio', '2027-08-01', '22:00:00', 'El mejor tributo a Héroes del Silencio llega a la playa de Mojácar.', 'Rock / Tributo', 8.00, 'https://picsum.photos/seed/heroes/800/500', NULL, 'https://facebook.com/entredosaguastributo', NULL, FALSE),
  ('Jazz Mediterrani Quartet',      '2027-08-08', '21:00:00', 'Jazz contemporáneo con sabor mediterráneo para las noches más elegantes.',         'Jazz',                      12.00, 'https://picsum.photos/seed/jazz/800/500',         NULL,                                  NULL,                                  'https://youtube.com/@jazzmediterrani', FALSE),
  ('Latin Vibes',                   '2027-08-15', '22:00:00', 'La noche latina más caliente del verano: salsa, cumbia y reggaetón.',               'Salsa / Cumbia / Reggaetón', 0.00, 'https://picsum.photos/seed/latin/800/500',        'https://instagram.com/latinvibes',    NULL,                                  NULL,                                  FALSE),
  ('Gran Fiesta de Cierre de Verano — Varios Artistas', '2027-08-29', '22:00:00', 'La fiesta definitiva para cerrar el mejor verano en El CID con 6 horas de música.', 'Variado', 10.00, 'https://picsum.photos/seed/cierre/800/500', 'https://instagram.com/chiringuitocid', 'https://facebook.com/chiringuitocid', NULL, TRUE),
  ('Rosalia',                       '2036-07-15', '22:00:00', 'Concierto de verano en la plaza del pueblo',                                        'Flamenco Pop',              25.00, 'https://picsum.photos/seed/rosalia/800/500',      'https://instagram.com/rosalia.vt',    NULL,                                  'https://youtube.com/@rosalia',        TRUE),
  ('Estopa',                        '2036-08-02', '21:30:00', 'Fiestas patronales - Noche de rumba',                                               'Rumba Rock',                15.00, 'https://picsum.photos/seed/estopa/800/500',       'https://instagram.com/estopa',        'https://facebook.com/estopa',         NULL,                                  FALSE),
  ('Vetusta Morla',                 '2036-06-20', '20:00:00', 'Presentacion nuevo disco en acustico',                                              'Indie Rock',                30.00, 'https://picsum.photos/seed/vetusta/800/500',      'https://instagram.com/vetustamorla',  'https://facebook.com/vetustamorla',   'https://youtube.com/@vetustamorla',   TRUE);
