import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { RevisionEjercicio } from "@/app/components/ejercicios/RevisionEjercicio";
import { EsperarResultado } from "@/app/components/examen/EsperarResultado";
import { Aviso } from "@/app/components/ui/Aviso";
import { BotonEnlace } from "@/app/components/ui/Boton";
import { Encabezado, TituloPagina } from "@/app/components/ui/Encabezado";
import { estudianteParaPagina } from "@/lib/auth/guards";
import { entregaDelEstudiante, type RevisionEstudiante } from "@/lib/datos/revision";
import { formatearFecha } from "@/lib/fechas";
import { accionRepetir, leerIntento } from "@/lib/intentos";
import { FECHA_URL, MAX_INTENTOS } from "@/lib/tipos";

export const metadata: Metadata = { title: "Tu corrección" };

// Al terminar un intento el estudiante ve solo su corrección: cada ejercicio con
// lo que escribió y qué le quedó bien y mal. Sin puntaje ni retroalimentación
// (el staff sí los ve). Lo que decía el audio y las respuestas correctas solo
// cuando ya usó sus intentos o cerró el plazo (antes ni siquiera salen de la BD
// hacia la página: ver entregaDelEstudiante). Mientras la IA corrige la pregunta
// abierta, la página se actualiza sola. ?intento=N; sin él, el último.
export default function PaginaCorreccion({ params, searchParams }: PageProps<"/dia/[fecha]/resultado">) {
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
  const estudiante = await estudianteParaPagina(`/dia/${fecha}/resultado${intento ? `?intento=${intento}` : ""}`);
  const d = await entregaDelEstudiante(fecha, intento, estudiante);
  if (!d) notFound();
  const repetir = accionRepetir(d.dia.fecha, d.estadoDia);
  const visibles = d.estadoDia.correctas_visibles;
  const enProceso = d.estado !== "listo" && d.estado !== "error";
  const abiertaSinCorregir = d.respuestas.some((r) => r.tipo === "abierta" && r.nota === null);

  return (
    <>
      {enProceso && <EsperarResultado entregaId={d.id} />}
      <Encabezado nombre={estudiante.nombre} detalle={estudiante.generacion_nombre} salir />
      <main className="mx-auto w-full max-w-[900px] flex-1 px-[18px] pt-[18px] pb-12 md:px-7 md:pt-[34px]">
        <TituloPagina
          antes={`Día ${d.dia.numero} · ${formatearFecha(d.dia.fecha)} · Intento ${d.intento} de ${MAX_INTENTOS}`}
          titulo="Tu corrección"
          subtitulo="Mira qué te quedó bien y qué debes corregir."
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
        {d.estado === "error" && abiertaSinCorregir && (
          <Aviso className="mb-4">La corrección de tu pregunta abierta se está demorando. Vuelve en un rato: aparecerá aquí.</Aviso>
        )}
        {!visibles && (
          <Aviso className="mb-4">
            Lo que decía cada audio y las respuestas correctas se mostrarán cuando termines tus intentos
            {estudiante.entrega_hasta ? ` o cuando cierre el plazo (${formatearFecha(estudiante.entrega_hasta)})` : ""}.
            Por ahora puedes ver qué palabras escribiste mal y dónde te faltó alguna.
          </Aviso>
        )}
        <ol className="flex flex-col gap-4">
          {d.respuestas.map((r, i) => (
            <li key={r.ejercicio_id}>
              <RevisionEjercicio r={r} numero={i + 1} correctasVisibles={visibles} conNota={false} />
            </li>
          ))}
        </ol>
      </main>
    </>
  );
}

// Con dos intentos: un enlace a la corrección de cada uno.
function TusIntentos({ d }: { d: RevisionEstudiante }) {
  return (
    <nav aria-label="Tus intentos" className="mb-4 flex flex-wrap items-center gap-2 text-sm">
      <span className="font-semibold text-gris">Tus intentos:</span>
      {d.intentos.map((a) =>
        a.numero === d.intento ? (
          <span key={a.numero} aria-current="page" className="rounded-full bg-rosa px-3 py-1 font-bold text-white">
            Intento {a.numero}
          </span>
        ) : (
          <Link
            key={a.numero}
            href={`/dia/${d.dia.fecha}/resultado?intento=${a.numero}`}
            className="rounded-full border-[1.5px] border-borde bg-white px-3 py-1 font-semibold text-violeta hover:border-violeta"
          >
            Intento {a.numero}
          </Link>
        ),
      )}
    </nav>
  );
}
