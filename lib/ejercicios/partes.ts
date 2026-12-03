import type { TipoEjercicio } from "@/lib/tipos";

// G1 (db/005_g1_un_registro.sql): un ejercicio de transcripción puede traer en
// `enunciado` la pregunta abierta del día. Se guarda en UN registro, pero el
// estudiante contesta dos partes y cada una tiene su nota y su peso:
//   principal  el audio (transcripción), peso = `peso`
//   pregunta   la pregunta abierta (la califica la IA), peso = `peso_pregunta`
// En `respuestas` cada parte es una fila (ejercicio_id, parte). En el
// navegador cada parte se identifica con una clave: "328" y "328p".
// Puro: sin BD.

export type Parte = "principal" | "pregunta";

export const claveParte = (id: number, parte: Parte): string => (parte === "pregunta" ? `${id}p` : String(id));

/** Una transcripción que trae su pregunta abierta (G1). */
export function tienePregunta(e: { tipo: TipoEjercicio; enunciado: string | null }): boolean {
  return e.tipo === "transcripcion" && !!e.enunciado?.trim();
}

/** Un ejercicio tal como lo ve el estudiante antes de entregar (v_ejercicios_publicos). */
export type FilaPublica = {
  id: number;
  orden: number;
  tipo: TipoEjercicio;
  titulo: string | null;
  instruccion: string | null;
  audio_url: string | null;
  enunciado: string | null;
  espacios: number | null;
};

export type PartePublica = FilaPublica & { clave: string; parte: Parte };

/**
 * Lo que ve el estudiante: el audio y, si la trae, la pregunta como un paso
 * aparte. La pregunta no repite el audio, el título ni la instrucción del audio.
 */
export function partesPublicas(e: FilaPublica): PartePublica[] {
  const principal: PartePublica = { ...e, clave: claveParte(e.id, "principal"), parte: "principal" };
  if (!tienePregunta(e)) return [principal];
  return [
    { ...principal, enunciado: null },
    {
      ...e,
      tipo: "abierta",
      titulo: null,
      instruccion: null,
      audio_url: null,
      espacios: null,
      clave: claveParte(e.id, "pregunta"),
      parte: "pregunta",
    },
  ];
}

/** Columnas de `ejercicios` que hacen falta para calificar. */
export type FilaParaCalificar = {
  id: number;
  tipo: TipoEjercicio;
  peso: number;
  peso_pregunta: number | null;
  enunciado: string | null;
  transcripcion: string | null;
  /** JSONB tal cual: string[][] en completar. */
  respuestas: unknown;
};

export type ParteParaCalificar = {
  ejercicio_id: number;
  parte: Parte;
  clave: string;
  tipo: TipoEjercicio;
  peso: number;
  transcripcion: string | null;
  respuestas: unknown;
};

/** Las partes que se califican, cada una con su peso. */
export function partesParaCalificar(e: FilaParaCalificar): ParteParaCalificar[] {
  const principal: ParteParaCalificar = {
    ejercicio_id: e.id,
    parte: "principal",
    clave: claveParte(e.id, "principal"),
    tipo: e.tipo,
    peso: e.peso,
    transcripcion: e.transcripcion,
    respuestas: e.respuestas,
  };
  if (!tienePregunta(e)) return [principal];
  return [
    principal,
    {
      ejercicio_id: e.id,
      parte: "pregunta",
      clave: claveParte(e.id, "pregunta"),
      tipo: "abierta",
      peso: e.peso_pregunta ?? e.peso,
      transcripcion: null,
      respuestas: null,
    },
  ];
}

/** Peso de un ejercicio en el día (audio + pregunta, si la trae). */
export function pesoEnElDia(e: {
  tipo: TipoEjercicio;
  enunciado: string | null;
  peso: number;
  peso_pregunta: number | null;
}): number {
  return e.peso + (tienePregunta(e) ? (e.peso_pregunta ?? 0) : 0);
}
