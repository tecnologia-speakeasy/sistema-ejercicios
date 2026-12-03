-- =====================================================================
-- 004 · Audios de transcripción sin texto (borradores)
--
-- Permite cargar los audios primero y escribir lo que dicen después:
--   - Un ejercicio de transcripción puede quedar SIN texto mientras su día
--     NO esté publicado (o mientras esté desactivado).
--   - Un día no se puede publicar si tiene audios activos sin texto.
-- Así un estudiante nunca recibe un audio que no se puede calificar.
--
-- Correr ANTES de desplegar el código que la usa:
--   psql "<DATABASE_URL sin ?schema=...>" -f db/004_audios_sin_texto.sql
-- =====================================================================

BEGIN;
SET LOCAL search_path TO ejercicio, public;

CREATE OR REPLACE FUNCTION validar_ejercicio() RETURNS trigger AS $$
DECLARE r JSONB := NEW.respuestas; e JSONB; espacios INT; publicado BOOLEAN;
BEGIN
    CASE NEW.tipo
    WHEN 'transcripcion' THEN
        IF NEW.audio_url IS NULL OR btrim(NEW.audio_url) = '' THEN
            RAISE EXCEPTION 'Transcripción: sube el audio o pega su enlace';
        END IF;
        IF NEW.transcripcion IS NULL OR btrim(NEW.transcripcion) = '' THEN
            NEW.transcripcion := NULL;
            SELECT d.publicado INTO publicado FROM dias d WHERE d.id = NEW.dia_id;
            IF NEW.activo AND publicado THEN
                RAISE EXCEPTION 'Transcripción: escribe lo que dice el audio (el día está publicado)';
            END IF;
        END IF;
        NEW.enunciado := NULL; NEW.respuestas := NULL; NEW.rubrica := NULL;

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
        NEW.transcripcion := NULL; NEW.rubrica := NULL;

    WHEN 'abierta' THEN
        IF NEW.enunciado IS NULL OR btrim(NEW.enunciado) = '' THEN
            RAISE EXCEPTION 'Abierta: escribe la pregunta';
        END IF;
        NEW.transcripcion := NULL; NEW.respuestas := NULL;
    END CASE;
    RETURN NEW;
END $$ LANGUAGE plpgsql
    SET search_path = ejercicio, public;

-- Publicar exige que todos los audios activos tengan su texto.
CREATE FUNCTION validar_publicar_dia() RETURNS trigger AS $$
DECLARE faltan INT;
BEGIN
    IF NEW.publicado AND NOT OLD.publicado THEN
        SELECT count(*) INTO faltan FROM ejercicios e
         WHERE e.dia_id = NEW.id AND e.activo AND e.tipo = 'transcripcion' AND e.transcripcion IS NULL;
        IF faltan > 0 THEN
            RAISE EXCEPTION 'No se puede publicar: % audio(s) todavía sin su texto', faltan;
        END IF;
    END IF;
    RETURN NEW;
END $$ LANGUAGE plpgsql
    SET search_path = ejercicio, public;

CREATE TRIGGER trg_validar_publicar_dia BEFORE UPDATE OF publicado ON dias
FOR EACH ROW EXECUTE FUNCTION validar_publicar_dia();

COMMIT;
