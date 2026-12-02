-- ============================================================
-- Conciertos de ejemplo del Chiringuito CID
-- Ejecutar en DBeaver como script despues de schema.sql
-- Solo inserta si la tabla esta vacia: relanzarlo no duplica ni borra nada.
-- Grupos inventados. Las fechas se calculan desde el dia en que se ejecuta:
-- dos ya pasados (para probar el filtro "Pasados") y el resto en las semanas siguientes.
-- ============================================================

USE chiringuito_cid;

INSERT INTO conciertos (artista, fecha, hora, descripcion, estilo, precio, imagen_url, instagram, facebook, youtube, destacado)
SELECT * FROM (
  SELECT 'Los Cangrejos Eléctricos' AS artista, CURDATE() - INTERVAL 20 DAY AS fecha, '22:00:00' AS hora,
         'Rock and roll de la vieja escuela con un sonido que hace vibrar la arena.' AS descripcion,
         'Rock & Blues' AS estilo, 8.00 AS precio,
         'https://images.unsplash.com/photo-1546708770-589dab7b22c7?w=1200&q=70&auto=format&fit=crop' AS imagen_url,
         'https://instagram.com' AS instagram, NULL AS facebook, NULL AS youtube, FALSE AS destacado
  UNION ALL SELECT 'Brisa de Levante', CURDATE() - INTERVAL 6 DAY, '21:30:00',
         'Cantautora almeriense con su directo más fresco y cercano.',
         'Indie Folk', 0.00,
         'https://images.unsplash.com/photo-1460723237483-7a6dc9d0b212?w=1200&q=70&auto=format&fit=crop',
         'https://instagram.com', NULL, 'https://youtube.com', FALSE
  UNION ALL SELECT 'Noche Flamenca en El CID', CURDATE() + INTERVAL 5 DAY, '21:30:00',
         'Una velada de flamenco puro con artistas de la tierra junto al Mediterráneo.',
         'Flamenco', 0.00,
         'https://images.unsplash.com/photo-1722461079337-1775b8f61137?w=1200&q=70&auto=format&fit=crop',
         NULL, NULL, NULL, TRUE
  UNION ALL SELECT 'Marea Dub', CURDATE() + INTERVAL 12 DAY, '22:00:00',
         'Reggae y dub para bailar con la brisa del mar bajo el cielo de Almería.',
         'Reggae / Dub', 0.00,
         'https://images.unsplash.com/photo-1746211990995-172d58808b15?w=1200&q=70&auto=format&fit=crop',
         'https://instagram.com', NULL, NULL, FALSE
  UNION ALL SELECT 'Dúo Sal y Arena', CURDATE() + INTERVAL 19 DAY, '21:00:00',
         'Versiones acústicas de los grandes éxitos del pop nacional e internacional.',
         'Pop Acústico', 0.00,
         'https://images.unsplash.com/photo-1790009227149-311bf0e792d6?w=1200&q=70&auto=format&fit=crop',
         NULL, NULL, NULL, FALSE
  UNION ALL SELECT 'Las Hermanas Groove', CURDATE() + INTERVAL 26 DAY, '22:00:00',
         'Puro groove de funk y soul para no dejar de bailar toda la noche.',
         'Funk / Soul', 6.00,
         'https://images.unsplash.com/photo-1415201364774-f6f0bb35f28f?w=1200&q=70&auto=format&fit=crop',
         'https://instagram.com', 'https://facebook.com', NULL, FALSE
  UNION ALL SELECT 'Cuarteto Mediterráneo', CURDATE() + INTERVAL 33 DAY, '21:00:00',
         'Jazz contemporáneo con sabor mediterráneo para las noches más elegantes.',
         'Jazz', 12.00,
         'https://images.unsplash.com/photo-1541804627596-3b5b9ef58c93?w=1200&q=70&auto=format&fit=crop',
         NULL, NULL, 'https://youtube.com', TRUE
  UNION ALL SELECT 'Ritmo Caribe', CURDATE() + INTERVAL 40 DAY, '22:00:00',
         'La noche latina más caliente del verano: salsa, cumbia y bachata.',
         'Salsa / Cumbia', 0.00,
         'https://images.unsplash.com/photo-1530808773500-f697df4bf53d?w=1200&q=70&auto=format&fit=crop',
         'https://instagram.com', NULL, NULL, FALSE
  UNION ALL SELECT 'Gran Fiesta de Cierre de Verano', CURDATE() + INTERVAL 54 DAY, '22:00:00',
         'La fiesta definitiva para cerrar el verano en El CID con seis horas de música.',
         'Variado', 10.00,
         'https://images.unsplash.com/photo-1546484458-6904289cd4f0?w=1200&q=70&auto=format&fit=crop',
         'https://instagram.com', 'https://facebook.com', NULL, TRUE
) AS ejemplos
WHERE NOT EXISTS (SELECT 1 FROM conciertos);
