import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { leerIntento } from "@/lib/intentos";
import { FECHA_URL } from "@/lib/tipos";

// Ya no hay pantalla de resultado con feedback: al entregar se va directo a
// "Tus respuestas", que muestra el puntaje y la corrección de cada parte. Esta
// ruta queda para los enlaces viejos.
export default function PaginaResultado({ params, searchParams }: PageProps<"/dia/[fecha]/resultado">) {
  return (
    <Suspense fallback={<div className="fondo-pagina min-h-screen flex-1" />}>
      <Redirigir params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Redirigir({
  params,
  searchParams,
}: {
  params: Promise<{ fecha: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<never> {
  const [{ fecha }, sp] = await Promise.all([params, searchParams]);
  if (!FECHA_URL.test(fecha)) notFound();
  const intento = leerIntento(sp.intento);
  redirect(`/dia/${fecha}/respuestas${intento ? `?intento=${intento}` : ""}`);
}
