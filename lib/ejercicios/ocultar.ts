import type { TipoEjercicio } from "@/lib/tipos";
import type { Detalle } from "./calificar";

// Mientras le queden intentos, el estudiante no ve el texto completo del audio
// ni las respuestas aceptadas de completar: se quitan aquí, en el servidor,
// antes de pintar la revisión. Sí ve, palabra por palabra, qué escribió mal y
// cuál era la correcta (en el mensajito de cada palabra): lo pidió el negocio.

type ConCorrectas = {
  tipo: TipoEjercicio;
  transcripcion: string | null;
  correctas: string[][] | null;
  detalle: Detalle;
};

export function sinCorrectas<T extends ConCorrectas>(r: T): T {
  return { ...r, transcripcion: null, correctas: null };
}
