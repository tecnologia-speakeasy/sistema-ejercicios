import { describe, expect, it } from "vitest";
import { leerDetalleAbierta, marcarRespuesta } from "@/lib/ejercicios/abierta";

const texto = "Five years ago, I live in a small apartment. I live alone now and I has a job.";

describe("marcarRespuesta (pregunta abierta)", () => {
  it("ubica cada error en orden y deja el resto del texto igual", () => {
    const { tramos, sinUbicar } = marcarRespuesta(texto, [
      { mal: "live", bien: "lived" },
      { mal: "I has", bien: "I have" },
    ]);
    expect(sinUbicar).toEqual([]);
    expect(tramos.map((t) => t.texto).join("")).toBe(texto);
    expect(tramos.filter((t) => t.bien)).toEqual([
      { texto: "live", bien: "lived" },
      { texto: "I has", bien: "I have" },
    ]);
    // El primer "live" (el del pasado) es el marcado, no el segundo.
    expect(tramos[0].texto).toBe("Five years ago, I ");
  });
  it("no marca dentro de otra palabra y acepta otras mayúsculas", () => {
    const { tramos } = marcarRespuesta("I am alive. Live is good.", [{ mal: "live", bien: "life" }]);
    expect(tramos.filter((t) => t.bien)).toEqual([{ texto: "Live", bien: "life" }]);
  });
  it("lo que no encuentra queda para la lista de abajo; ignora correcciones vacías o iguales", () => {
    const { tramos, sinUbicar } = marcarRespuesta("Hello world", [
      { mal: "helo", bien: "hello" },
      { mal: "world", bien: "world" },
      { mal: "", bien: "x" },
    ]);
    expect(sinUbicar).toEqual([{ mal: "helo", bien: "hello" }]);
    expect(tramos).toEqual([{ texto: "Hello world" }]);
  });
  it("no marca puntuación, espacios ni mayúsculas", () => {
    const { tramos, sinUbicar } = marcarRespuesta("i like it, and i go", [
      { mal: "i", bien: "I" },
      { mal: "it,", bien: "it" },
      { mal: "go", bien: "went" },
    ]);
    expect(sinUbicar).toEqual([]);
    expect(tramos.filter((t) => t.bien)).toEqual([{ texto: "go", bien: "went" }]);
  });
  it("lee el detalle guardado y tolera el formato viejo", () => {
    expect(leerDetalleAbierta({ palabras: [{ mal: "a", bien: "b" }, { mal: 1 }] })).toEqual({ palabras: [{ mal: "a", bien: "b" }] });
    expect(leerDetalleAbierta(null)).toBeNull();
  });
});
