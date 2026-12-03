// Carga los audios ya subidos a Vercel Blob como ejercicios de transcripción SIN
// texto (db/004_audios_sin_texto.sql). El texto se escribe después en el panel.
//
// Uso (sin --aplicar solo simula: hace todo en una transacción y la deshace):
//   npm run cargar-audios -- ruta/audios-vercel.json
//   npm run cargar-audios -- ruta/audios-vercel.json --aplicar
//
// El JSON trae { "g1": [...], "g2": [...] } con { gen, dia, audio, fecha, url }.
// Cada clave se busca como generación "<clave>-vacaciones" (g1 → g1-vacaciones);
// se cambia con --codigo g1=otro-codigo.
//
// - Se puede correr otra vez: salta los audios cuyo enlace ya está en ese día.
// - Orden = número del audio; si ese lugar está ocupado, los demás bajan uno.
// - Peso = el del programa (pesoPorDefecto).
// - Un día publicado al que se le agrega un audio se DESPUBLICA (no se puede
//   publicar con audios sin texto). Se vuelve a publicar al completar los textos.
//
// Carga las variables de entorno igual que Next.js (.env.local, .env, ...).

import { loadEnvConfig } from "@next/env";
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { z } from "zod";
import { transaction } from "../lib/db";
import { pesoPorDefecto, type Programa } from "../lib/tipos";

loadEnvConfig(process.cwd());

const audioSchema = z.object({
  dia: z.number().int().positive(),
  audio: z.number().int().positive(),
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  url: z.url().startsWith("https://"),
});
const archivoSchema = z.record(z.string(), z.array(audioSchema));

class Simulacro extends Error {}

function fallar(mensaje: string): never {
  console.error(`✗ ${mensaje}`);
  process.exit(1);
}

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    aplicar: { type: "boolean", default: false },
    codigo: { type: "string", multiple: true, default: [] },
  },
});

const ruta = positionals[0] ?? fallar("Falta la ruta del JSON: npm run cargar-audios -- audios-vercel.json");
const datos = archivoSchema.safeParse(JSON.parse(readFileSync(ruta, "utf8")));
if (!datos.success) fallar(`El JSON no tiene la forma esperada:\n${z.prettifyError(datos.error)}`);

const codigos = new Map(
  values.codigo.map((c) => {
    const [clave, codigo] = c.split("=");
    if (!clave || !codigo) fallar(`--codigo debe ser clave=codigo (ej. g1=g1-vacaciones), no "${c}"`);
    return [clave, codigo] as const;
  }),
);

type Resumen = { codigo: string; insertados: number; yaEstaban: number; despublicados: Set<string> };

function cargar(datos: z.infer<typeof archivoSchema>): Promise<Resumen[]> {
  return transaction(async (tx) => {
    const resumenes: Resumen[] = [];
    for (const [clave, audios] of Object.entries(datos)) {
      const codigo = codigos.get(clave) ?? `${clave}-vacaciones`;
      const { rows: gens } = await tx.query<{ id: number; programa: Programa }>(
        `SELECT id, programa FROM generaciones WHERE codigo = $1`,
        [codigo],
      );
      if (!gens[0]) throw new Error(`No existe la generación "${codigo}" (clave "${clave}" del JSON).`);
      const { id: generacionId, programa } = gens[0];
      const peso = pesoPorDefecto(programa, "transcripcion");
      const r: Resumen = { codigo, insertados: 0, yaEstaban: 0, despublicados: new Set() };

      for (const a of [...audios].sort((x, y) => x.fecha.localeCompare(y.fecha) || x.audio - y.audio)) {
        const { rows: dias } = await tx.query<{ id: number; numero: number; publicado: boolean }>(
          `SELECT d.id, (d.fecha - g.fecha_inicio + 1) AS numero, d.publicado
             FROM dias d JOIN generaciones g ON g.id = d.generacion_id
            WHERE d.generacion_id = $1 AND d.fecha = $2`,
          [generacionId, a.fecha],
        );
        const dia = dias[0];
        if (!dia) throw new Error(`${codigo}: no hay día con fecha ${a.fecha}.`);
        if (dia.numero !== a.dia) {
          throw new Error(`${codigo}: el ${a.fecha} es el día ${dia.numero}, pero el JSON dice día ${a.dia}.`);
        }

        const { rowCount: existe } = await tx.query(`SELECT 1 FROM ejercicios WHERE dia_id = $1 AND audio_url = $2`, [
          dia.id,
          a.url,
        ]);
        if (existe) {
          r.yaEstaban++;
          continue;
        }

        if (dia.publicado) {
          await tx.query(`UPDATE dias SET publicado = FALSE WHERE id = $1 AND publicado`, [dia.id]);
          r.despublicados.add(`día ${dia.numero} (${a.fecha})`);
        }
        // Si el lugar está ocupado, el resto baja uno (UNIQUE (dia_id, orden) es DEFERRABLE).
        await tx.query(
          `UPDATE ejercicios SET orden = orden + 1
            WHERE dia_id = $1 AND orden >= $2
              AND EXISTS (SELECT 1 FROM ejercicios o WHERE o.dia_id = $1 AND o.orden = $2)`,
          [dia.id, a.audio],
        );
        await tx.query(
          `INSERT INTO ejercicios (dia_id, orden, tipo, titulo, audio_url, transcripcion, peso)
           VALUES ($1, $2, 'transcripcion', $3, $4, NULL, $5)`,
          [dia.id, a.audio, `Audio ${a.audio}`, a.url, peso],
        );
        r.insertados++;
      }
      resumenes.push(r);
    }

    for (const r of resumenes) {
      console.log(`\n${r.codigo}: ${r.insertados} audios nuevos, ${r.yaEstaban} ya estaban.`);
      if (r.despublicados.size) console.log(`  Despublicados (${r.despublicados.size}): ${[...r.despublicados].join(", ")}`);
    }
    if (!values.aplicar) throw new Simulacro();
    return resumenes;
  });
}

cargar(datos.data).then(
  (resumenes) => console.log(`\n✓ Cargado (${resumenes.reduce((s, r) => s + r.insertados, 0)} audios).`),
  (e) => {
    if (e instanceof Simulacro) console.log("\n(Simulación: no se guardó nada. Para guardar, agrega --aplicar.)");
    else fallar(e instanceof Error ? e.message : String(e));
  },
);
