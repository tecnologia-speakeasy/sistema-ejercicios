-- =====================================================================
-- 006 · Fecha simulada (solo para pruebas)
--
-- hoy_bogota() decide qué días ve el estudiante, cuáles están desbloqueados y
-- si cerró el plazo. Ahora, si la CONEXIÓN trae el parámetro
-- ejercicio.fecha_simulada (YYYY-MM-DD), devuelve esa fecha en vez de la de
-- hoy. Lo pone lib/db.ts solo cuando existe FECHA_SIMULADA en el entorno y no
-- es producción. Sin el parámetro, todo funciona igual que antes.
--
--   psql "<DATABASE_URL sin ?schema=...>" -f db/006_fecha_simulada.sql
-- =====================================================================

BEGIN;
SET LOCAL search_path TO ejercicio, public;

CREATE OR REPLACE FUNCTION hoy_bogota() RETURNS date AS $$
    SELECT coalesce(
        nullif(current_setting('ejercicio.fecha_simulada', true), '')::date,
        (now() AT TIME ZONE 'America/Bogota')::date)
$$ LANGUAGE sql STABLE;

COMMIT;
