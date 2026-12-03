import { Suspense } from "react";
import Link from "next/link";
import { Encabezado } from "@/app/components/ui/Encabezado";
import { Icono, type NombreIcono } from "@/app/components/ui/Icono";
import { Tarjeta } from "@/app/components/ui/Tarjeta";
import { estudianteParaPagina } from "@/lib/auth/guards";
import { diasDelEstudiante, type DiaEstudiante } from "@/lib/datos/entregas";
import type { Programa } from "@/lib/tipos";

// Inicio del estudiante: el saludo, el día de hoy en grande y todos sus días en
// una cuadrícula. Los que aún no llegan se ven bloqueados (sin enlace); el de
// hoy y los anteriores se pueden abrir. Mobile first: en el celular la tarjeta
// de hoy va arriba y la cuadrícula debajo.
export default function Inicio() {
  return (
    <div className="fondo-pagina flex min-h-screen flex-1 flex-col text-tinta">
      <Suspense fallback={<Encabezado />}>
        <Contenido />
      </Suspense>
    </div>
  );
}

async function Contenido() {
  const estudiante = await estudianteParaPagina();
  const dias = await diasDelEstudiante(estudiante);
  // La tarjeta grande: hoy; antes de empezar, el primer día; al terminar, el último.
  const destacado = dias.find((d) => d.es_hoy) ?? dias.find((d) => d.estado === "bloqueado") ?? dias.at(-1) ?? null;

  return (
    <>
      <Encabezado nombre={estudiante.nombre} detalle={estudiante.generacion_nombre} salir />
      <main className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col px-[18px] pt-8 pb-12 md:px-7 md:pt-10 lg:justify-center lg:py-10">
        <h1 className="mb-6 text-[clamp(26px,4vw,34px)] leading-tight font-extrabold text-marca">
          Hola, {estudiante.nombre}
        </h1>

        {!estudiante.generacion_activa && (
          <Tarjeta variante="lavanda" className="mb-6 text-[15px]">
            Tu generación está desactivada por ahora: puedes ver tus días, pero no hacer ejercicios.
          </Tarjeta>
        )}

        {dias.length === 0 || !destacado ? (
          <Tarjeta className="mx-auto flex max-w-[580px] flex-col items-center text-center">
            <p className="text-lg font-bold text-titulo">Aún no hay ejercicios</p>
            <p className="mt-1.5 text-[15px] text-gris-oscuro">Cuando tu coordinador los publique, aparecerán aquí.</p>
          </Tarjeta>
        ) : (
          <div className="grid items-stretch gap-5 lg:grid-cols-[340px_1fr] xl:grid-cols-[360px_1fr] lg:gap-6">
            <TarjetaHoy dia={destacado} total={dias.length} programa={estudiante.programa} />

            <section
              aria-labelledby="titulo-dias"
              className="rounded-[22px] border border-borde-suave bg-white/90 p-4 shadow-[0_8px_30px_rgba(65,39,107,0.06)] sm:p-6"
            >
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <h2 id="titulo-dias" className="text-[17px] font-bold text-tinta">
                  Tus días
                </h2>
                <p className="text-[13px] font-semibold text-gris">{dias.length} días</p>
              </div>
              <ul className="grid grid-cols-4 gap-2 sm:grid-cols-6 sm:gap-2.5 md:grid-cols-9 lg:grid-cols-6 xl:grid-cols-9">
                {dias.map((d) => (
                  <li key={d.id}>
                    <MiniDia dia={d} />
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-x-5 gap-y-2.5 border-t border-borde-suave pt-4">
                <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-[12px] font-semibold text-gris-oscuro" aria-label="Qué significa cada día">
                  <li className="flex items-center gap-1.5">
                    <Icono nombre="listo" className="size-3.5 text-exito" /> Hecho
                  </li>
                  <li className="flex items-center gap-1.5">
                    <span className="size-2 rounded-full bg-rosa" aria-hidden /> Pendiente
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Icono nombre="reproducir" className="size-2.5 text-rosa" /> Hoy
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Icono nombre="candado" className="size-3.5 text-gris-claro" /> Bloqueado
                  </li>
                </ul>
                <p className="text-[12px] text-gris">Un día nuevo se abre cada día a las 12:00 a. m. (hora de Colombia).</p>
              </div>
            </section>
          </div>
        )}
      </main>
    </>
  );
}

// Qué trae cada día, según el programa de su generación.
const CONTENIDO: Record<Programa, { icono: NombreIcono; texto: string }[]> = {
  audio_largo: [
    { icono: "audifonos", texto: "Audio para transcribir" },
    { icono: "mensaje", texto: "Pregunta" },
  ],
  audios_cortos: [{ icono: "audifonos", texto: "10 audios para transcribir" }],
};

// Morado → rosado con un brillo arriba (como la barra superior y el login).
const FONDO_HOY =
  "radial-gradient(circle at 78% 16%, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0) 40%), " +
  "linear-gradient(150deg, #41276b 0%, #5b2f9c 45%, #8a3aa6 72%, #e9407e 100%)";

function TarjetaHoy({ dia, total, programa }: { dia: DiaEstudiante; total: number; programa: Programa }) {
  const etiqueta = {
    disponible: dia.es_hoy ? "Disponible hoy" : "Disponible",
    en_curso: "En curso",
    calificando: "Calificando",
    completado: dia.puntaje === null ? "Completado" : `Completado · ${dia.puntaje}/100`,
    sin_material: "Aún no está listo",
    cerrado: "Cerrado",
    bloqueado: "Muy pronto",
  }[dia.estado];

  const accion =
    dia.estado === "disponible"
      ? { texto: `Empezar día ${dia.numero}`, href: `/dia/${dia.fecha}` }
      : dia.estado === "en_curso"
        ? { texto: `Continuar día ${dia.numero}`, href: `/dia/${dia.fecha}` }
        : dia.estado === "completado" || dia.estado === "calificando"
          ? { texto: "Ver mis respuestas", href: `/dia/${dia.fecha}/respuestas` }
          : null;

  const nota =
    dia.estado === "bloqueado"
        ? "Se desbloquea a las 12:00 a. m. (hora de Colombia)."
        : dia.estado === "sin_material"
          ? "Vuelve en un rato."
          : dia.estado === "cerrado"
            ? "Ya no se reciben entregas."
            : null;

  return (
    <article
      style={{ background: FONDO_HOY }}
      className="flex h-full flex-col gap-6 rounded-[24px] px-6 py-6 text-white shadow-[0_18px_44px_rgba(65,39,107,0.28)] sm:px-8 sm:py-8"
    >
      <span className="inline-flex w-fit items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-[13px] font-bold">
        <span className={`size-2 rounded-full ${dia.estado === "bloqueado" ? "bg-white/60" : "bg-rosa-claro"}`} aria-hidden />
        {etiqueta}
      </span>

      <div>
        <p className="flex items-baseline gap-2.5">
          <span className="text-[clamp(52px,7vw,68px)] leading-none font-extrabold tracking-tight">Día {dia.numero}</span>
          <span className="text-[17px] font-semibold text-white/75">de {total}</span>
        </p>
        {dia.titulo && <p className="mt-2 text-[14px] font-semibold text-white/70">{dia.titulo}</p>}
      </div>

      <ul className="flex flex-col gap-3">
        {CONTENIDO[programa].map((c) => (
          <li key={c.texto} className="flex items-center gap-3 text-[16px] font-medium">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/15">
              <Icono nombre={c.icono} className="size-5" />
            </span>
            {c.texto}
          </li>
        ))}
      </ul>

      {(accion || nota) && (
        <div className="mt-auto flex flex-col gap-2.5">
          {accion && (
            <Link
              href={accion.href}
              className="flex h-[52px] items-center justify-center gap-2 rounded-[14px] bg-white text-[16px] font-bold text-marca shadow-[0_8px_22px_rgba(26,10,46,0.18)] transition-transform hover:-translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {accion.texto}
              <Icono nombre="flecha" className="size-[18px]" />
            </Link>
          )}
          {nota && <p className="text-[13px] text-white/75">{nota}</p>}
        </div>
      )}
    </article>
  );
}

type Aspecto = "bloqueado" | "hoy" | "hecho" | "pendiente" | "en_curso" | "cerrado" | "pronto";

// Cómo se pinta cada casilla de la cuadrícula.
const ASPECTO: Record<Aspecto, { caja: string; etiqueta: string; pie: string; texto: string }> = {
  bloqueado: { caja: "border-borde-suave bg-campo", etiqueta: "text-gris-claro", pie: "", texto: "" },
  hoy: {
    caja: "border-rosa bg-[#fff4f8]",
    etiqueta: "text-rosa",
    pie: "text-rosa",
    texto: "Hoy",
  },
  hecho: { caja: "border-exito-borde bg-[#f3fcf6]", etiqueta: "text-tinta", pie: "", texto: "" },
  pendiente: { caja: "border-rosa-palido bg-white", etiqueta: "text-tinta", pie: "text-rosa-hover", texto: "Pendiente" },
  en_curso: { caja: "border-violeta/40 bg-lavanda", etiqueta: "text-violeta", pie: "text-violeta", texto: "En curso" },
  cerrado: { caja: "border-borde-suave bg-white", etiqueta: "text-gris-oscuro", pie: "text-gris", texto: "Sin entregar" },
  pronto: { caja: "border-borde-suave bg-white", etiqueta: "text-gris-oscuro", pie: "text-gris", texto: "Pronto" },
};

function aspectoDe(dia: DiaEstudiante): Aspecto {
  if (dia.estado === "bloqueado") return "bloqueado";
  if (dia.estado === "completado" || dia.estado === "calificando") return "hecho";
  if (dia.es_hoy && (dia.estado === "disponible" || dia.estado === "en_curso")) return "hoy";
  if (dia.estado === "en_curso") return "en_curso";
  if (dia.estado === "disponible") return "pendiente";
  if (dia.estado === "cerrado") return "cerrado";
  return "pronto";
}

function MiniDia({ dia }: { dia: DiaEstudiante }) {
  const aspecto = aspectoDe(dia);
  const a = ASPECTO[aspecto];
  const href =
    aspecto === "hecho"
      ? `/dia/${dia.fecha}/respuestas`
      : aspecto === "hoy" || aspecto === "pendiente" || aspecto === "en_curso"
        ? `/dia/${dia.fecha}`
        : null;

  const marca =
    aspecto === "bloqueado" ? (
      <Icono nombre="candado" className="size-3 shrink-0 text-gris-claro" />
    ) : aspecto === "hecho" ? (
      dia.estado === "calificando" ? (
        <span className="size-2 shrink-0 animate-pulse rounded-full bg-violeta" aria-hidden />
      ) : (
        <Icono nombre="listo" className="size-3.5 shrink-0 text-exito" />
      )
    ) : aspecto === "hoy" ? (
      <Icono nombre="reproducir" className="size-2.5 shrink-0 text-rosa" />
    ) : aspecto === "pendiente" ? (
      <span className="size-2 shrink-0 rounded-full bg-rosa" aria-hidden />
    ) : aspecto === "en_curso" ? (
      <span className="size-2 shrink-0 rounded-full bg-violeta" aria-hidden />
    ) : null;

  // Abajo a la derecha: el puntaje (si ya lo tiene) o el estado.
  const pie =
    dia.puntaje !== null ? (
      <span className="text-[19px] leading-none font-extrabold text-tinta">
        {dia.puntaje}
        <span className="text-[11px] font-bold text-rosa-hover">/100</span>
      </span>
    ) : (
      <span className={`text-[11.5px] font-bold ${a.pie}`}>
        {dia.estado === "calificando" ? "Calificando" : a.texto}
      </span>
    );

  const caja = (
    <div
      className={`flex aspect-[1/1.05] min-h-[68px] flex-col justify-between rounded-[13px] p-2 transition ${aspecto === "hoy" ? "border-[2.5px]" : "border-[1.5px]"} ${a.caja} ${
        href ? "group-hover:-translate-y-0.5 group-hover:shadow-[0_8px_20px_rgba(65,39,107,0.14)]" : ""
      }`}
      title={dia.intentos > 1 ? `Mejor de ${dia.intentos} intentos` : undefined}
    >
      <div className="flex items-center justify-between gap-1">
        <span className={`text-[12px] font-bold whitespace-nowrap ${a.etiqueta}`}>Día {dia.numero}</span>
        {marca}
      </div>
      <div className="self-end text-right">{pie}</div>
    </div>
  );

  const etiqueta = `Día ${dia.numero}${a.texto ? `, ${a.texto.toLowerCase()}` : ""}${
    aspecto === "bloqueado" ? ", bloqueado" : ""
  }${dia.puntaje !== null ? `, ${dia.puntaje} de 100` : ""}`;
  return href ? (
    <Link
      href={href}
      aria-label={etiqueta}
      className="group block rounded-[13px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rosa"
    >
      {caja}
    </Link>
  ) : (
    <div aria-label={etiqueta} role="img">
      {caja}
    </div>
  );
}
