-- Esquema para importar directamente en phpMyAdmin dentro de la base beceacbf_tupuente
-- Sin CREATE DATABASE ni USE (la base ya existe en el servidor).

SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS fuentes (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  tema ENUM('identidad', 'inscripcion', 'becas', 'pagos', 'constancias', 'general') NOT NULL DEFAULT 'general',
  titulo VARCHAR(180) NOT NULL,
  resumen_oficial TEXT NOT NULL,
  palabras_clave VARCHAR(255) NOT NULL DEFAULT '',
  url_oficial VARCHAR(255) NOT NULL DEFAULT '[PENDIENTE: llenar con fuente oficial verificada]',
  fecha_consulta VARCHAR(60) NOT NULL DEFAULT '[PENDIENTE: llenar con fuente oficial verificada]',
  activo TINYINT(1) NOT NULL DEFAULT 1,
  creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_tema_activo (tema, activo),
  FULLTEXT KEY ft_fuentes (titulo, resumen_oficial, palabras_clave)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS consultas (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  tema VARCHAR(32) NOT NULL,
  idioma VARCHAR(24) NOT NULL,
  idioma_estado VARCHAR(32) NOT NULL DEFAULT 'activo',
  origen VARCHAR(32) NOT NULL DEFAULT 'ninguno',
  tiene_imagen TINYINT(1) NOT NULL DEFAULT 0,
  tiene_audio TINYINT(1) NOT NULL DEFAULT 0,
  puede_confirmar TINYINT(1) NOT NULL DEFAULT 0,
  fuentes_usadas TINYINT UNSIGNED NOT NULL DEFAULT 0,
  estado_http SMALLINT UNSIGNED NOT NULL DEFAULT 200,
  latencia_ms INT UNSIGNED NOT NULL DEFAULT 0,
  creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_creado_en (creado_en),
  INDEX idx_tema_idioma (tema, idioma),
  INDEX idx_origen (origen)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS rate_limit (
  ip_hash CHAR(64) NOT NULL,
  minuto BIGINT UNSIGNED NOT NULL,
  conteo INT UNSIGNED NOT NULL DEFAULT 1,
  PRIMARY KEY (ip_hash, minuto)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
