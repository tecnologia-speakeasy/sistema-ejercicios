-- =====================================================================
-- 005 · G1: audio + transcripción + pregunta abierta en UN solo registro
--
-- En el programa audio_largo (G1) cada día es un solo ejercicio de
-- transcripción que lleva:
--   audio_url      el audio
--   transcripcion  lo que dice (se califica palabra por palabra)
--   enunciado      la pregunta abierta (la califica la IA)
--   rubrica        guía opcional de la IA para la pregunta
--   peso           lo que vale el audio en el día (70)
--   peso_pregunta  lo que vale la pregunta en el día (30)
-- El estudiante contesta las dos partes; en `respuestas` quedan 2 filas del
-- mismo ejercicio: parte 'principal' (el audio) y parte 'pregunta'.
--
-- También une los datos que ya había: en cada día de audio_largo con UNA
-- transcripción y UNA abierta activas, la pregunta pasa al registro del
-- audio, sus respuestas pasan a la parte 'pregunta' y la abierta se borra.
-- Los días que no cuadran (p. ej. un audio de «completar») se dejan igual.
--
-- Correr ANTES de desplegar el código que la usa:
--   psql "<DATABASE_URL sin ?schema=...>" -f db/005_g1_un_registro.sql
-- =====================================================================

BEGIN;
SET LOCAL search_path TO ejercicio, public;

ALTER TABLE ejercicios ADD COLUMN peso_pregunta NUMERIC(5,2) CHECK (peso_pregunta > 0);

ALTER TABLE respuestas ADD COLUMN parte TEXT NOT NULL DEFAULT 'principal'
    CHECK (parte IN ('principal', 'pregunta'));
ALTER TABLE respuestas DROP CONSTRAINT respuestas_entrega_id_ejercicio_id_key;
ALTER TABLE respuestas ADD CONSTRAINT respuestas_entrega_ejercicio_parte_key UNIQUE (entrega_id, ejercicio_id, parte);

CREATE OR REPLACE FUNCTION validar_ejercicio() RETURNS trigger AS $$
DECLARE r JSONB := NEW.respuestas; e JSONB; espacios INT; publicado BOOLEAN; programa programa_generacion;
BEGIN
    CASE NEW.tipo
    WHEN 'transcripcion' THEN
        IF NEW.audio_url IS NULL OR btrim(NEW.audio_url) = '' THEN
            RAISE EXCEPTION 'Transcripción: sube el audio o pega su enlace';
        END IF;
        SELECT d.publicado, g.programa INTO publicado, programa
          FROM dias d JOIN generaciones g ON g.id = d.generacion_id WHERE d.id = NEW.dia_id;
        IF NEW.transcripcion IS NULL OR btrim(NEW.transcripcion) = '' THEN
            NEW.transcripcion := NULL;
            IF NEW.activo AND publicado THEN
                RAISE EXCEPTION 'Transcripción: escribe lo que dice el audio (el día está publicado)';
            END IF;
        END IF;
        -- La pregunta abierta del día (solo G1).
        IF NEW.enunciado IS NULL OR btrim(NEW.enunciado) = '' THEN
            NEW.enunciado := NULL; NEW.rubrica := NULL; NEW.peso_pregunta := NULL;
        ELSE
            IF programa <> 'audio_largo' THEN
                RAISE EXCEPTION 'Transcripción: la pregunta abierta solo va en el programa de audio largo';
            END IF;
            IF NEW.peso_pregunta IS NULL THEN
                RAISE EXCEPTION 'Transcripción: falta el peso de la pregunta abierta';
            END IF;
        END IF;
        NEW.respuestas := NULL;

    WHEN 'completar' THEN
        IF NEW.enunciado IS NULL OR btrim(NEW.enunciado) = '' THEN
            RAISE EXCEPTION 'Completar: escribe el texto';
        END IF;
        espacios := (SELECT count(*) FROM regexp_matches(NEW.enunciado, '_{3,}', 'g'));
        IF espacios = 0 THEN
            RAISE EXCEPTION 'Completar: marca al menos un espacio';
        END IF;
        IF r IS NULL OR jsonb_typeof(r) <> 'array' OR jsonb_array_length(r) <> espacios THEN
            RAISE EXCEPTION 'Completar: el texto tiene % espacios y hay % listas de respuestas',
                            espacios, CASE WHEN jsonb_typeof(r) = 'array' THEN jsonb_array_length(r) ELSE 0 END;
        END IF;
        FOR e IN SELECT * FROM jsonb_array_elements(r) LOOP
            IF jsonb_typeof(e) <> 'array' OR jsonb_array_length(e) < 1 THEN
                RAISE EXCEPTION 'Completar: cada espacio necesita al menos una respuesta';
            END IF;
        END LOOP;
        NEW.transcripcion := NULL; NEW.rubrica := NULL; NEW.peso_pregunta := NULL;

    WHEN 'abierta' THEN
        IF NEW.enunciado IS NULL OR btrim(NEW.enunciado) = '' THEN
            RAISE EXCEPTION 'Abierta: escribe la pregunta';
        END IF;
        NEW.transcripcion := NULL; NEW.respuestas := NULL; NEW.peso_pregunta := NULL;
    END CASE;
    RETURN NEW;
END $$ LANGUAGE plpgsql
    SET search_path = ejercicio, public;

-- ---------------------------------------------------------------------
-- Datos: unir la abierta de cada día de G1 con su audio de transcripción.
-- ---------------------------------------------------------------------
CREATE TEMP TABLE pares ON COMMIT DROP AS
SELECT d.id AS dia_id, t.id AS audio_id, a.id AS abierta_id, a.enunciado, a.rubrica, a.peso
  FROM dias d
  JOIN generaciones g ON g.id = d.generacion_id AND g.programa = 'audio_largo'
  JOIN ejercicios t ON t.dia_id = d.id AND t.activo AND t.tipo = 'transcripcion' AND t.enunciado IS NULL
  JOIN ejercicios a ON a.dia_id = d.id AND a.activo AND a.tipo = 'abierta' AND a.audio_url IS NULL
 WHERE (SELECT count(*) FROM ejercicios x WHERE x.dia_id = d.id AND x.activo AND x.tipo = 'transcripcion') = 1
   AND (SELECT count(*) FROM ejercicios x WHERE x.dia_id = d.id AND x.activo AND x.tipo = 'abierta') = 1
   AND NOT EXISTS (SELECT 1 FROM ejercicios x WHERE x.dia_id = d.id AND x.activo AND x.tipo = 'completar');

UPDATE ejercicios e
   SET enunciado = p.enunciado, rubrica = p.rubrica, peso_pregunta = p.peso
  FROM pares p WHERE e.id = p.audio_id;

UPDATE respuestas r
   SET ejercicio_id = p.audio_id, parte = 'pregunta'
  FROM pares p WHERE r.ejercicio_id = p.abierta_id;

DELETE FROM ejercicios WHERE id IN (SELECT abierta_id FROM pares);

UPDATE ejercicios e SET orden = x.n
  FROM (SELECT id, row_number() OVER (PARTITION BY dia_id ORDER BY orden)::int AS n
          FROM ejercicios WHERE dia_id IN (SELECT dia_id FROM pares)) x
 WHERE e.id = x.id AND e.orden <> x.n;

-- Qué se unió y qué quedó aparte (para revisarlo a mano).
SELECT count(*) AS dias_unidos FROM pares;
SELECT g.codigo, d.fecha, string_agg(e.tipo::text || ' #' || e.id, ', ' ORDER BY e.orden) AS quedaron_aparte
  FROM dias d JOIN generaciones g ON g.id = d.generacion_id AND g.programa = 'audio_largo'
  JOIN ejercicios e ON e.dia_id = d.id AND e.activo
 WHERE EXISTS (SELECT 1 FROM ejercicios x WHERE x.dia_id = d.id AND x.activo AND x.tipo = 'abierta')
 GROUP BY g.codigo, d.fecha ORDER BY d.fecha;

COMMIT;
