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
  ('El Kanka',                      '2026-07-12', '22:00:00', 'El cantautor malagueño vuelve a Mojácar con su directo más fresco y cercano.',      'Indie Folk / Rumba',        0.00,  'https://images.unsplash.com/photo-1460723237483-7a6dc9d0b212?w=1200&q=70&auto=format&fit=crop',      'https://instagram.com',       NULL,                                  'https://youtube.com',        FALSE),
  ('Los Datsuns',                   '2026-07-26', '22:00:00', 'Rock and roll de la vieja escuela con un sonido que hará vibrar la arena.',          'Rock & Blues',              8.00,  'https://images.unsplash.com/photo-1546708770-589dab7b22c7?w=1200&q=70&auto=format&fit=crop',      'https://instagram.com',    NULL,                                  NULL,                                  FALSE),
  ('Noche Flamenca en El CID',      '2027-07-04', '21:30:00', 'Una velada de flamenco puro con artistas de Almería junto al Mediterráneo.',        'Flamenco',                  0.00,  'https://images.unsplash.com/photo-1722461079337-1775b8f61137?w=1200&q=70&auto=format&fit=crop',     NULL,                                  NULL,                                  NULL,                                  FALSE),
  ('Marea Reggae',                  '2027-07-11', '22:00:00', 'El mejor reggae para bailar con la brisa del mar bajo el cielo de Almería.',        'Reggae / Dub',              0.00,  'https://images.unsplash.com/photo-1746211990995-172d58808b15?w=1200&q=70&auto=format&fit=crop',       'https://instagram.com',   NULL,                                  NULL,                                  FALSE),
  ('Dúo Acústico Verano',           '2027-07-18', '21:00:00', 'Versiones acústicas de los grandes éxitos del pop nacional e internacional.',      'Pop Acústico',              0.00,  'https://images.unsplash.com/photo-1790009227149-311bf0e792d6?w=1200&q=70&auto=format&fit=crop',     NULL,                                  NULL,                                  NULL,                                  FALSE),
  ('Funk Soul Sisters',             '2027-07-25', '22:00:00', 'Puro groove de funk y soul para no dejar de bailar toda la noche.',                 'Funk / Soul',               6.00,  'https://images.unsplash.com/photo-1415201364774-f6f0bb35f28f?w=1200&q=70&auto=format&fit=crop',     'https://instagram.com', 'https://facebook.com', NULL,                                FALSE),
  ('Entre Dos Aguas — Tributo a Héroes del Silencio', '2027-08-01', '22:00:00', 'El mejor tributo a Héroes del Silencio llega a la playa de Mojácar.', 'Rock / Tributo', 8.00, 'https://images.unsplash.com/photo-1782216574068-11d96a20fc09?w=1200&q=70&auto=format&fit=crop', NULL, 'https://facebook.com', NULL, FALSE),
  ('Jazz Mediterrani Quartet',      '2027-08-08', '21:00:00', 'Jazz contemporáneo con sabor mediterráneo para las noches más elegantes.',         'Jazz',                      12.00, 'https://images.unsplash.com/photo-1541804627596-3b5b9ef58c93?w=1200&q=70&auto=format&fit=crop',         NULL,                                  NULL,                                  'https://youtube.com', FALSE),
  ('Latin Vibes',                   '2027-08-15', '22:00:00', 'La noche latina más caliente del verano: salsa, cumbia y reggaetón.',               'Salsa / Cumbia / Reggaetón', 0.00, 'https://images.unsplash.com/photo-1530808773500-f697df4bf53d?w=1200&q=70&auto=format&fit=crop',        'https://instagram.com',    NULL,                                  NULL,                                  FALSE),
  ('Gran Fiesta de Cierre de Verano — Varios Artistas', '2027-08-29', '22:00:00', 'La fiesta definitiva para cerrar el mejor verano en El CID con 6 horas de música.', 'Variado', 10.00, 'https://images.unsplash.com/photo-1546484458-6904289cd4f0?w=1200&q=70&auto=format&fit=crop', 'https://instagram.com', 'https://facebook.com', NULL, TRUE),
  ('Rosalia',                       '2036-07-15', '22:00:00', 'Concierto de verano en la plaza del pueblo',                                        'Flamenco Pop',              25.00, 'https://images.unsplash.com/photo-1517230878791-4d28214057c2?w=1200&q=70&auto=format&fit=crop',      'https://instagram.com',    NULL,                                  'https://youtube.com',        TRUE),
  ('Estopa',                        '2036-08-02', '21:30:00', 'Fiestas patronales - Noche de rumba',                                               'Rumba Rock',                15.00, 'https://images.unsplash.com/photo-1653538532920-979f6bafde53?w=1200&q=70&auto=format&fit=crop',       'https://instagram.com',        'https://facebook.com',         NULL,                                  FALSE),
  ('Vetusta Morla',                 '2036-06-20', '20:00:00', 'Presentacion nuevo disco en acustico',                                              'Indie Rock',                30.00, 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=1200&q=70&auto=format&fit=crop',      'https://instagram.com',  'https://facebook.com',   'https://youtube.com',   TRUE);
