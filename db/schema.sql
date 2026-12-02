-- ============================================================
-- Base de datos del Chiringuito CID - Conciertos
-- Ejecutar en DBeaver como script (Option + X)
-- Se puede relanzar sin miedo: solo crea lo que falta y no borra datos.
-- Los conciertos de ejemplo van aparte, en datos-ejemplo.sql
-- ============================================================

CREATE DATABASE IF NOT EXISTS chiringuito_cid
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE chiringuito_cid;

CREATE TABLE IF NOT EXISTS conciertos (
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

-- La tabla "sesiones" del login no va aqui: la crea el servidor al arrancar.
