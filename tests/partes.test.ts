import { describe, expect, it } from "vitest";
import { calificarEjercicio, puntajeDia } from "@/lib/ejercicios/calificar";
import { aFilaEjercicio, entradaEjercicioSchema } from "@/lib/ejercicios/entrada";
import { partesParaCalificar, partesPublicas, pesoEnElDia, tienePregunta } from "@/lib/ejercicios/partes";
import { respuestasSchema } from "@/lib/ejercicios/respuestas";

// G1: el audio, su transcripción y la pregunta abierta van en UN registro (db/005).
const g1 = {
  id: 328,
  orden: 1,
  tipo: "transcripcion" as const,
  titulo: "Audio 1",
  instruccion: null,
  audio_url: "https://x/a.mp3",
  enunciado: "What are your plans?",
  espacios: null,
};

describe("partes de un ejercicio de G1", () => {
  it("el estudiante ve el audio y luego la pregunta, con claves distintas", () => {
    const [audio, pregunta] = partesPublicas(g1);
    expect(audio).toMatchObject({ clave: "328", tipo: "transcripcion", enunciado: null, audio_url: "https://x/a.mp3" });
    expect(pregunta).toMatchObject({
      clave: "328p",
      tipo: "abierta",
      enunciado: "What are your plans?",
      audio_url: null,
      titulo: null,
    });
  });

  it("sin pregunta (G2) queda una sola parte", () => {
    expect(partesPublicas({ ...g1, enunciado: null })).toHaveLength(1);
    expect(tienePregunta({ tipo: "transcripcion", enunciado: "  " })).toBe(false);
    expect(tienePregunta({ tipo: "abierta", enunciado: "¿Qué?" })).toBe(false);
  });

  it("se califica cada parte con su peso: audio 70 + pregunta 30", () => {
    const fila = { ...g1, peso: 70, peso_pregunta: 30, transcripcion: "I like the beach", respuestas: null };
    const partes = partesParaCalificar(fila);
    expect(partes.map((p) => [p.clave, p.tipo, p.peso])).toEqual([
      ["328", "transcripcion", 70],
      ["328p", "abierta", 30],
    ]);
    const respuestas: Record<string, string> = { "328": "I like the beach", "328p": "I will travel." };
    const notas = partes.map((p) => ({ nota: calificarEjercicio(p, respuestas[p.clave]).nota, peso: p.peso }));
    expect(notas[0].nota).toBe(1);
    expect(notas[1].nota).toBeNull(); // la califica la IA
    expect(puntajeDia([notas[0], { nota: 0.5, peso: 30 }])).toBe(85);
    expect(pesoEnElDia(fila)).toBe(100);
  });

  it("el navegador puede mandar la clave de la pregunta", () => {
    expect(respuestasSchema.safeParse({ "328": "a", "328p": "b" }).success).toBe(true);
    expect(respuestasSchema.safeParse({ "328x": "a" }).success).toBe(false);
  });
});

describe("formulario del audio de G1", () => {
  const base = { tipo: "transcripcion", titulo: "", instruccion: "", peso: "70", audio_url: "https://x/a.mp3" };

  it("guarda transcripción y pregunta en la misma fila", () => {
    const e = entradaEjercicioSchema.parse({
      ...base,
      transcripcion: "I like the beach",
      enunciado: "What are your plans?",
      rubrica: "",
      peso_pregunta: "30",
    });
    const r = aFilaEjercicio(e);
    expect(r).toMatchObject({
      ok: true,
      fila: { transcripcion: "I like the beach", enunciado: "What are your plans?", rubrica: null, peso_pregunta: 30 },
    });
  });

  it("la transcripción puede quedar vacía y sin pregunta no hay peso de pregunta", () => {
    const r = aFilaEjercicio(entradaEjercicioSchema.parse({ ...base, transcripcion: "", peso_pregunta: "30" }));
    expect(r).toMatchObject({ ok: true, fila: { transcripcion: null, enunciado: null, peso_pregunta: null } });
  });

  it("con pregunta exige su peso", () => {
    const r = aFilaEjercicio(entradaEjercicioSchema.parse({ ...base, enunciado: "¿Qué?", peso_pregunta: "" }));
    expect(r).toMatchObject({ ok: false, campo: "peso_pregunta" });
  });
});
