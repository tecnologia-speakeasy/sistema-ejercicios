import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { RevisionEjercicio } from "@/app/components/ejercicios/RevisionEjercicio";
import { EsperarResultado } from "@/app/components/examen/EsperarResultado";
import { BotonEnlace } from "@/app/components/ui/Boton";
import { Encabezado, TituloPagina } from "@/app/components/ui/Encabezado";
import { estudianteParaPagina } from "@/lib/auth/guards";
import { entregaDelEstudiante, type RevisionEstudiante } from "@/lib/datos/revision";
import { accionRepetir, leerIntento } from "@/lib/intentos";
import { FECHA_URL, MAX_INTENTOS } from "@/lib/tipos";

export const metadata: Metadata = { title: "Mis respuestas" };

// A donde llega el estudiante al entregar (sin pantalla de feedback): el puntaje
// del intento y cada parte corregida (la transcripción palabra por palabra y la
// pregunta con la nota y la corrección de la IA). Lo que decía el audio solo
// cuando ya usó sus intentos o cerró el plazo (antes ni siquiera sale de la BD
// hacia la página: ver entregaDelEstudiante). ?intento=N; sin él, el último.
export default function PaginaRespuestas({ params, searchParams }: PageProps<"/dia/[fecha]/respuestas">) {
  return (
    <div className="fondo-pagina flex min-h-screen flex-1 flex-col text-tinta">
      <Suspense fallback={<Encabezado />}>
        <Contenido params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Contenido({
  params,
  searchParams,
}: {
  params: Promise<{ fecha: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ fecha }, sp] = await Promise.all([params, searchParams]);
  if (!FECHA_URL.test(fecha)) notFound();
  const intento = leerIntento(sp.intento);
  const estudiante = await estudianteParaPagina(`/dia/${fecha}/respuestas${intento ? `?intento=${intento}` : ""}`);
  const d = await entregaDelEstudiante(fecha, intento, estudiante);
  if (!d) notFound();
  const repetir = accionRepetir(d.dia.fecha, d.estadoDia);
  // La IA todavía califica la pregunta: la página se actualiza sola al terminar.
  const calificando = d.estado === "pendiente" || d.estado === "calificando";

  return (
    <>
      <Encabezado nombre={estudiante.nombre} detalle={estudiante.generacion_nombre} salir />
      {calificando && <EsperarResultado entregaId={d.id} />}
      <main className="mx-auto w-full max-w-[900px] flex-1 px-[18px] pt-[18px] pb-12 md:px-7 md:pt-[34px]">
        <TituloPagina
          antes={`Día ${d.dia.numero} · Intento ${d.intento} de ${MAX_INTENTOS}`}
          titulo="Tus respuestas"
          subtitulo={
            d.puntaje_total === null ? (
              calificando ? (
                "Estamos calificando tu pregunta: en unos segundos verás tu puntaje."
              ) : (
                "Tu puntaje aparecerá cuando terminemos de calificar tu pregunta."
              )
            ) : (
              <>
                Puntaje de este intento: <strong>{d.puntaje_total}/100</strong>
              </>
            )
          }
          acciones={
            <>
              {repetir && (
                <BotonEnlace href={repetir.href} variante="secundario">
                  {repetir.texto}
                </BotonEnlace>
              )}
              <BotonEnlace href="/">Volver al inicio</BotonEnlace>
            </>
          }
        />
        {d.intentos.length > 1 && <TusIntentos d={d} />}
        <ol className="flex flex-col gap-4">
          {d.respuestas.map((r, i) => (
            <li key={r.clave}>
              <RevisionEjercicio r={r} numero={i + 1} correctasVisibles={d.estadoDia.correctas_visibles} />
            </li>
          ))}
        </ol>
      </main>
    </>
  );
}

// Con dos intentos: pasar de uno a otro (para el progreso cuenta el mejor).
function TusIntentos({ d }: { d: RevisionEstudiante }) {
  return (
    <nav aria-label="Tus intentos" className="mb-4 flex flex-wrap items-center gap-2 text-sm">
      {d.intentos.map((a) => {
        const texto = `Intento ${a.numero} · ${a.puntaje_total ?? "…"}/100`;
        return a.numero === d.intento ? (
          <span key={a.numero} aria-current="page" className="rounded-full bg-rosa px-3.5 py-1.5 font-bold text-white">
            {texto}
          </span>
        ) : (
          <Link
            key={a.numero}
            href={`/dia/${d.dia.fecha}/respuestas?intento=${a.numero}`}
            className="rounded-full border-[1.5px] border-borde px-3.5 py-1.5 font-semibold text-gris-oscuro hover:border-rosa hover:text-rosa"
          >
            {texto}
          </Link>
        );
      })}
    </nav>
  );
}
