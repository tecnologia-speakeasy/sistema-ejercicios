// Corrección de una pregunta abierta, marcada sobre lo que escribió el
// estudiante. La IA devuelve los errores de una o pocas palabras como
// { mal, bien } ("live" → "lived"); aquí se ubican en su respuesta para
// pintarlos en rojo con la corrección en un mensajito. Los que no se encuentran
// (la IA los copió distinto) se muestran abajo, con la corrección de las frases.
// Puro: sin BD.

export type CorreccionPalabra = {
  mal: string;
  bien: string;
  /** Explicación corta, solo en errores de gramática (vacía o ausente en los de ortografía). */
  porque?: string;
};
/** respuestas.detalle de la parte abierta, ya calificada por la IA. */
export type DetalleAbierta = { palabras: CorreccionPalabra[] };

/** Un trozo de la respuesta: texto normal o un error con su corrección. */
export type Tramo = { texto: string; bien?: string; porque?: string };

// Lo pidió el negocio: puntuación, comas, puntos, espacios y mayúsculas no son
// errores. Una corrección que solo cambia eso ("i" → "I", "alot," → "alot")
// no se marca, aunque la IA la devuelva.
const sinFormato = (s: string) =>
  s
    .normalize("NFC")
    .toLowerCase()
    .replace(/[‘’ʼ´`]/g, "'")
    .replace(/[^\p{L}\p{N}'\s]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
export const soloFormato = (p: CorreccionPalabra) => sinFormato(p.mal) === sinFormato(p.bien);

const escapar =(s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Primera aparición de `mal` como palabra(s) completa(s) desde `desde`, que no
// pise un error ya ubicado. Primero tal cual, luego sin distinguir mayúsculas.
function buscar(texto: string, mal: string, desde: number, ocupados: [number, number][]): number {
  for (const flags of ["gu", "giu"]) {
    const re = new RegExp(`(?<![\\p{L}\\p{N}'’])${escapar(mal)}(?![\\p{L}\\p{N}'’])`, flags);
    re.lastIndex = desde;
    let m: RegExpExecArray | null;
    while ((m = re.exec(texto))) {
      const ini = m.index;
      const fin = ini + m[0].length;
      if (!ocupados.some(([a, b]) => ini < b && fin > a)) return ini;
      re.lastIndex = ini + 1;
    }
  }
  return -1;
}

export function marcarRespuesta(
  texto: string,
  palabras: CorreccionPalabra[],
): { tramos: Tramo[]; sinUbicar: CorreccionPalabra[] } {
  const ubicados: { ini: number; fin: number; bien: string; porque?: string }[] = [];
  const sinUbicar: CorreccionPalabra[] = [];
  let cursor = 0;
  for (const p of palabras) {
    const mal = p.mal.trim();
    if (!mal || !p.bien.trim() || soloFormato(p)) continue;
    const ocupados = ubicados.map((u) => [u.ini, u.fin] as [number, number]);
    // Van en el orden de la respuesta: se busca después del anterior y, si no, desde el principio.
    let ini = buscar(texto, mal, cursor, ocupados);
    if (ini === -1) ini = buscar(texto, mal, 0, ocupados);
    if (ini === -1) {
      sinUbicar.push({ mal, bien: p.bien.trim(), ...(p.porque?.trim() ? { porque: p.porque.trim() } : {}) });
      continue;
    }
    ubicados.push({ ini, fin: ini + mal.length, bien: p.bien.trim(), porque: p.porque?.trim() || undefined });
    cursor = ini + mal.length;
  }

  ubicados.sort((a, b) => a.ini - b.ini);
  const tramos: Tramo[] = [];
  let pos = 0;
  for (const u of ubicados) {
    if (u.ini > pos) tramos.push({ texto: texto.slice(pos, u.ini) });
    tramos.push({ texto: texto.slice(u.ini, u.fin), bien: u.bien, ...(u.porque ? { porque: u.porque } : {}) });
    pos = u.fin;
  }
  if (pos < texto.length) tramos.push({ texto: texto.slice(pos) });
  return { tramos, sinUbicar };
}

/** Lee respuestas.detalle de una abierta (o null si es de antes de este formato). */
export function leerDetalleAbierta(detalle: unknown): DetalleAbierta | null {
  const d = detalle as { palabras?: unknown } | null;
  if (!d || !Array.isArray(d.palabras)) return null;
  return {
    palabras: d.palabras
      .filter((p): p is CorreccionPalabra => typeof p?.mal === "string" && typeof p?.bien === "string")
      .map((p) => ({ mal: p.mal, bien: p.bien, ...(typeof p.porque === "string" && p.porque.trim() ? { porque: p.porque.trim() } : {}) })),
  };
}
