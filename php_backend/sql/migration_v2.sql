-- Migración incremental segura para beceacbf_tupuente (MySQL 8 / Percona)
-- Ejecutar en phpMyAdmin sobre la base ya existente SIN borrar datos.
-- Si alguna columna ya existe, omitir esa línea o verificar antes en Estructura.

SET NAMES utf8mb4;

ALTER TABLE consultas
  ADD COLUMN origen VARCHAR(32) NOT NULL DEFAULT 'ninguno' AFTER idioma_estado,
  ADD COLUMN tiene_audio TINYINT(1) NOT NULL DEFAULT 0 AFTER tiene_imagen,
  ADD INDEX idx_origen (origen);
