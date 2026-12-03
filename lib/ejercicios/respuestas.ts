import { z } from "zod";

// Lo que manda el navegador mientras practica: { [clave]: respuesta }. La clave
// es el id del ejercicio, o "<id>p" para la pregunta abierta de un audio de G1
// (lib/ejercicios/partes.ts).
// Texto (transcripción, abierta) o un texto por espacio (completar). Los
// límites solo frenan abusos; los ejercicios que no son del día se ignoran.
export type Respuestas = Record<string, string | string[]>;

export const respuestasSchema = z
  .record(
    z.string().regex(/^\d{1,9}p?$/, "Ejercicio inválido"),
    z.union([z.string().max(20_000, "Respuesta demasiado larga"), z.array(z.string().max(500)).max(200)]),
  )
  .refine((r) => Object.keys(r).length <= 100, "Demasiadas respuestas");
