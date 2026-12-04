import { Fragment, type ReactNode } from "react";
import type { RespuestaRevision } from "@/lib/datos/revision";
import type { DetalleCompletar } from "@/lib/ejercicios/calificar";
import { partirEnunciado } from "@/lib/ejercicios/completar";
import type { DetalleTranscripcion, Operacion } from "@/lib/ejercicios/transcripcion";
import { ETIQUETA_TIPO } from "@/lib/tipos";
import { leerDetalleAbierta, marcarRespuesta } from "@/lib/ejercicios/abierta";
import { ConNegritas, ParrafosConNegritas } from "./ConNegritas";
import { Pista } from "./Pista";
import { ReproductorAudio } from "./ReproductorAudio";

// Un ejercicio ya entregado: lo que escribió, lo que decía el audio, la
// comparación palabra por palabra (transcripción), los espacios marcados
// (completar) o la nota y la corrección de la IA (abierta). Cada error lleva
// su corrección en un mensajito (Pista). Lo usan la revisión del estudiante y
// la vista del staff. Sin correctasVisibles (aún no entrega ningún intento)
// no sale el texto completo del audio: los datos ya llegan sin él
// (lib/ejercicios/ocultar.ts).

export function tonoNota(nota: number | null): string {
  if (nota === null) return "bg-lavanda text-violeta";
  if (nota >= 0.8) return "bg-[rgba(34,197,94,0.14)] text-exito";
  if (nota >= 0.5) return "bg-[rgba(250,204,21,0.2)] text-[#a16207]";
  return "bg-[rgba(239,68,68,0.10)] text-error";
}

export function RevisionEjercicio({
  r,
  numero,
  mostrarPeso = false,
  correctasVisibles = true,
}: {
  r: RespuestaRevision;
  numero: number;
  mostrarPeso?: boolean;
  correctasVisibles?: boolean;
}) {
  const titulo = r.titulo?.trim() || (r.tipo === "abierta" ? "Pregunta" : `Audio ${numero}`);
  const notaTexto =
    r.nota === null ? "Calificando…" : r.tipo === "abierta" ? `${Math.round(r.nota * 10)}/10` : `${Math.round(r.nota * 100)}%`;

  return (
    <article className="rounded-[14px] border-[1.5px] border-borde bg-white px-[18px] py-5 md:px-[22px]">
      <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[13px] font-semibold text-gris">
            {numero}. {r.tipo === "abierta" ? "Pregunta" : ETIQUETA_TIPO[r.tipo]}
            {mostrarPeso && ` · peso ${r.peso}`}
          </p>
          <h2 className="text-[18px] font-extrabold text-titulo">{titulo}</h2>
        </div>
        <span className={`shrink-0 rounded-full px-3 py-1 text-sm font-extrabold ${tonoNota(r.nota)}`}>{notaTexto}</span>
      </header>

      {r.audio_url && (
        <div className="mb-4">
          <ReproductorAudio src={r.audio_url} etiqueta={titulo} />
        </div>
      )}

      {r.tipo === "transcripcion" && <Transcripcion r={r} visibles={correctasVisibles} />}
      {r.tipo === "completar" && <Completar r={r} visibles={correctasVisibles} />}
      {r.tipo === "abierta" && <Abierta r={r} />}
    </article>
  );
}

function Bloque({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="mt-3.5 first:mt-0">
      <p className="mb-1.5 text-xs font-bold tracking-wide text-gris uppercase">{titulo}</p>
      {children}
    </div>
  );
}

const textoPlano = "rounded-[10px] bg-campo px-3.5 py-3 text-[15px] leading-relaxed whitespace-pre-wrap text-tinta";

function Transcripcion({ r, visibles }: { r: RespuestaRevision; visibles: boolean }) {
  const d = r.detalle as DetalleTranscripcion | null;
  return (
    <>
      <Bloque titulo="Tu transcripción">
        <p className={textoPlano}>{typeof r.respuesta === "string" ? r.respuesta : <em className="text-gris">(vacía)</em>}</p>
      </Bloque>
      {visibles && r.transcripcion && (
        <Bloque titulo="Lo que decía el audio">
          <p className={`${textoPlano} bg-lavanda`}>{r.transcripcion}</p>
        </Bloque>
      )}
      {d && d.aciertos === d.palabras && d.ops.length === d.palabras && d.palabras > 0 ? (
        <p className="mt-3 text-sm font-semibold text-exito">¡Perfecta! Escribiste las {d.palabras} palabras del audio.</p>
      ) : d && d.ops.length > 0 && (
        <Bloque titulo={`Palabra por palabra · ${d.aciertos} de ${d.palabras} correctas`}>
          <p className="rounded-[10px] border border-borde-suave px-3.5 py-3 text-[15px] leading-[2.1]">
            {d.ops.map((o, i) => (
              <Fragment key={i}>
                <Palabra o={o} />{" "}
              </Fragment>
            ))}
          </p>
          <Leyenda />
        </Bloque>
      )}
    </>
  );
}

// Igual que los errores de la pregunta: rojo con subrayado punteado, sin tachar.
const rojo =
  "bg-[rgba(239,68,68,0.10)] font-semibold text-error underline decoration-error/50 decoration-dotted underline-offset-4";

// Cada error con su corrección en el mensajito (pasar el mouse o tocarla).
function Palabra({ o }: { o: Operacion }) {
  switch (o.t) {
    case "ok":
      return <span className="text-tinta">{o.p}</span>;
    case "cambio":
      return (
        <Pista
          etiqueta={`${o.dada}: se escribe ${o.p}`}
          mensaje={
            <>
              Se escribe: <span className="text-[#86efac]">{o.p}</span>
            </>
          }
          className={rojo}
        >
          {o.dada}
        </Pista>
      );
    case "falta":
      return (
        <Pista
          etiqueta={`Aquí te faltó la palabra ${o.p}`}
          mensaje={
            <>
              Te faltó: <span className="text-[#86efac]">{o.p}</span>
            </>
          }
          className="inline-block w-8 border border-dashed border-error/60 align-middle leading-[1.4]"
        >
          &nbsp;
        </Pista>
      );
    case "sobra":
      return (
        <Pista
          etiqueta={`${o.dada}: no estaba en el audio`}
          mensaje="No estaba en el audio"
          className={rojo}
        >
          {o.dada}
        </Pista>
      );
  }
}

function Leyenda() {
  return (
    <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gris-oscuro">
      <span>
        <span className="rounded bg-[rgba(239,68,68,0.10)] px-1 font-semibold text-error underline decoration-error/50 decoration-dotted underline-offset-4">así</span> mal escrita, distinta o de más
      </span>
      <span>
        <span className="inline-block w-6 rounded border border-dashed border-error/60 align-middle leading-[1.2]">&nbsp;</span>{" "}
        aquí te faltó una palabra
      </span>
      <span className="font-semibold text-violeta">Toca o pasa el mouse por una palabra para ver la correcta.</span>
      <span className="text-gris">No cuentan mayúsculas, puntuación ni tildes.</span>
    </p>
  );
}

function Completar({ r, visibles }: { r: RespuestaRevision; visibles: boolean }) {
  const d = r.detalle as DetalleCompletar | null;
  const partes = partirEnunciado(r.enunciado ?? "");
  return (
    <Bloque titulo="Tu texto">
      <p className="rounded-[10px] border border-borde-suave px-3.5 py-3 text-[16px] leading-[2.1] whitespace-pre-line text-tinta">
        {partes.map((seg, i) => {
          const espacio = d?.espacios[i];
          const correcta = r.correctas?.[i]?.[0] ?? "";
          return (
            <Fragment key={i}>
              {seg}
              {i < partes.length - 1 &&
                (espacio?.correcta ? (
                  <span className="rounded bg-[rgba(34,197,94,0.14)] px-1.5 font-semibold text-exito">{espacio.dada}</span>
                ) : (
                  <span className="whitespace-nowrap">
                    {espacio?.dada ? (
                      <s className="rounded bg-[rgba(239,68,68,0.10)] px-1.5 text-error">{espacio.dada}</s>
                    ) : (
                      <span className="rounded bg-[rgba(239,68,68,0.10)] px-1.5 text-error">(vacío)</span>
                    )}
                    {visibles && (
                      <span className="ml-0.5 rounded bg-[rgba(34,197,94,0.14)] px-1.5 font-semibold text-exito">{correcta}</span>
                    )}
                  </span>
                ))}
            </Fragment>
          );
        })}
      </p>
      {d && (
        <p className="mt-2 text-xs text-gris-oscuro">
          {d.espacios.filter((e) => e.correcta).length} de {d.espacios.length} espacios correctos.
        </p>
      )}
    </Bloque>
  );
}

function Abierta({ r }: { r: RespuestaRevision }) {
  const texto = typeof r.respuesta === "string" ? r.respuesta : null;
  // Formato nuevo: errores de pocas palabras marcados sobre la respuesta. Las
  // entregas calificadas antes solo traen el comentario.
  const detalle = r.nota !== null ? leerDetalleAbierta(r.detalle) : null;
  const marcado = texto && detalle ? marcarRespuesta(texto, detalle.palabras) : null;
  const errores = marcado ? marcado.tramos.some((t) => t.bien) : false;
  const sinUbicar = marcado?.sinUbicar ?? [];
  const frases = r.feedback?.trim() ?? "";

  return (
    <>
      <Bloque titulo="Pregunta">
        <p className="text-[15px] font-semibold whitespace-pre-line text-tinta">{r.enunciado}</p>
      </Bloque>
      <Bloque titulo="Tu respuesta">
        <p className={`${textoPlano} leading-[1.9]`}>
          {texto === null ? (
            <em className="text-gris">(vacía)</em>
          ) : marcado ? (
            marcado.tramos.map((t, i) =>
              t.bien ? (
                <Pista
                  key={i}
                  etiqueta={`${t.texto}: se escribe ${t.bien}${t.porque ? `. ${t.porque.replace(/\*\*/g, "")}` : ""}`}
                  mensaje={
                    <>
                      Se escribe: <span className="text-[#86efac]">{t.bien}</span>
                      {t.porque && (
                        <span className="mt-1 block font-normal text-white/85">
                          <ConNegritas texto={t.porque} />
                        </span>
                      )}
                    </>
                  }
                  className="bg-[rgba(239,68,68,0.10)] font-semibold text-error underline decoration-error/50 decoration-dotted underline-offset-4"
                >
                  {t.texto}
                </Pista>
              ) : (
                <Fragment key={i}>{t.texto}</Fragment>
              ),
            )
          ) : (
            texto
          )}
        </p>
        {errores && (
          <p className="mt-2 text-xs font-semibold text-violeta">
            Toca o pasa el mouse por las palabras en rojo para ver cómo se escriben.
          </p>
        )}
      </Bloque>
      {r.nota === null ? (
        <Bloque titulo="Corrección">
          <p className="rounded-[10px] bg-lavanda px-3.5 py-3 text-[15px] text-tinta">La IA está calificando tu respuesta…</p>
        </Bloque>
      ) : texto === null ? (
        <Bloque titulo="Corrección">
          <p className="rounded-[10px] bg-lavanda px-3.5 py-3 text-[15px] text-tinta">No respondiste esta pregunta.</p>
        </Bloque>
      ) : frases || sinUbicar.length > 0 ? (
        <Bloque titulo="Corrección">
          <div className="flex flex-col gap-2 rounded-[10px] bg-lavanda px-3.5 py-3 text-[15px] leading-relaxed text-tinta">
            {sinUbicar.map((p, i) => (
              <p key={i}>
                • &quot;{p.mal}&quot; → &quot;{p.bien}&quot;
                {p.porque && (
                  <>
                    : <ConNegritas texto={p.porque} />
                  </>
                )}
              </p>
            ))}
            {frases && <ParrafosConNegritas texto={frases} />}
          </div>
        </Bloque>
      ) : (
        !errores && <p className="mt-3 text-sm font-semibold text-exito">¡Muy bien! No encontramos errores.</p>
      )}
    </>
  );
}
