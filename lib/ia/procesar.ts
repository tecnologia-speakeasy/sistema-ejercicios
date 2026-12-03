import "server-only";
import { query, transaction } from "@/lib/db";
import type { DetalleAbierta } from "@/lib/ejercicios/abierta";
import { puntajeDia } from "@/lib/ejercicios/calificar";
import { MAX_FALLOS_AUTOMATICOS } from "@/lib/datos/entregas";
import { llamarOpenAI } from "./openai";
import { abiertasPendientes, leerSalidaEntrega, promptEntrega, type EjercicioParaIA } from "./prompts";

// Después de entregar (fuera de cualquier transacción) la IA califica las
// preguntas abiertas (G1): UNA llamada a OpenAI por entrega (cada intento). No
// escribe feedback del día; cada pregunta queda con su nota y su corrección.
// Una entrega sin abiertas por calificar queda 'listo' al entregar
// (enviarEntrega) y no llega aquí.
//
//   pendiente ──tomar──▶ calificando ──▶ listo
//                             │
//                             └─ falla ─▶ pendiente (ia_intentos + 1) ─ al 3.º ─▶ error
//
// Lo lanzan: el envío (after()), la pantalla que espera (/estado, que lo
// relanza si quedó suelto) y el staff ("Reintentar IA"). El candado
// (procesando_hasta) garantiza que solo uno llama a la IA por entrega.

export const FALLOS_PARA_ERROR = 3;
/** Vence después del maxDuration de las rutas (300 s): si el proceso murió, otro lo retoma. */
const CANDADO_MIN = 6;

export type ResultadoProceso = "listo" | "fallo" | "ocupado";

export async function procesarEntrega(
  entregaId: number,
  { forzar = false }: { forzar?: boolean } = {},
): Promise<ResultadoProceso> {
  const { rowCount } = await query(
    `UPDATE entregas
        SET estado = 'calificando', procesando_hasta = now() + make_interval(mins => $2)
      WHERE id = $1
        AND estado IN ('pendiente', 'error', 'calificando')
        AND (procesando_hasta IS NULL OR procesando_hasta < now())
        AND ($3 OR ia_intentos < $4)`,
    [entregaId, CANDADO_MIN, forzar, MAX_FALLOS_AUTOMATICOS],
  );
  if (!rowCount) return "ocupado";

  try {
    // En G1 la pregunta abierta es la parte 'pregunta' del ejercicio del audio
    // (lib/ejercicios/partes.ts): para la IA es una abierta, con el id del
    // ejercicio (cada ejercicio tiene a lo sumo una parte abierta).
    const { rows: items } = await query<EjercicioParaIA & { respuesta_id: string; peso: number }>(
      `SELECT r.id AS respuesta_id, e.id AS ejercicio_id, e.orden,
              CASE WHEN r.parte = 'pregunta' THEN 'abierta' ELSE e.tipo::text END AS tipo,
              CASE WHEN e.tipo = 'transcripcion' AND r.parte = 'principal' THEN NULL ELSE e.enunciado END AS enunciado,
              e.rubrica, r.respuesta, r.nota::float8 AS nota, r.peso::float8 AS peso
         FROM respuestas r JOIN ejercicios e ON e.id = r.ejercicio_id
        WHERE r.entrega_id = $1
        ORDER BY e.orden, r.parte = 'pregunta'`,
      [entregaId],
    );
    const abiertas = abiertasPendientes(items);
    const notas = abiertas.length
      ? leerSalidaEntrega(
          await llamarOpenAI(promptEntrega(items), { temperatura: 0.2 }),
          abiertas.map((a) => a.ejercicio_id),
        )
      : new Map();

    const calificadas = abiertas.map((a) => {
      const n = notas.get(a.ejercicio_id)!;
      a.nota = n.nota / 10;
      const detalle: DetalleAbierta = { palabras: n.palabras };
      return { id: a.respuesta_id, nota: a.nota, comentario: n.comentario, detalle };
    });
    const puntaje = puntajeDia(items.map((it) => ({ nota: it.nota, peso: it.peso })));

    await transaction(async (tx) => {
      if (calificadas.length) {
        await tx.query(
          `UPDATE respuestas r SET nota = x.nota, feedback = nullif(x.comentario, ''), detalle = x.detalle
             FROM jsonb_to_recordset($1::jsonb) AS x(id bigint, nota numeric, comentario text, detalle jsonb)
            WHERE r.id = x.id`,
          [JSON.stringify(calificadas)],
        );
      }
      await tx.query(
        `UPDATE entregas
            SET puntaje_total = $2, estado = 'listo', procesando_hasta = NULL, ia_error = NULL
          WHERE id = $1`,
        [entregaId, puntaje],
      );
    });
    return "listo";
  } catch (err) {
    const mensaje = (err instanceof Error ? err.message : String(err)).slice(0, 500);
    console.error(`[ia] entrega ${entregaId}: ${mensaje}`);
    await query(
      `UPDATE entregas
          SET ia_intentos = ia_intentos + 1, ia_error = $2, procesando_hasta = NULL,
              estado = (CASE WHEN ia_intentos + 1 >= $3 THEN 'error' ELSE 'pendiente' END)::estado_entrega
        WHERE id = $1`,
      [entregaId, mensaje, FALLOS_PARA_ERROR],
    ).catch((x) => console.error(`[ia] no se pudo registrar el fallo de la entrega ${entregaId}`, x));
    return "fallo";
  }
}
