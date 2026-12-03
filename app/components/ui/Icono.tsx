import type { ReactNode } from "react";

// Iconos de línea (24×24, trazo con currentColor). Pocos y propios, para no
// sumar una librería por media docena de dibujos.

export type NombreIcono =
  | "generaciones"
  | "resultados"
  | "estudiantes"
  | "staff"
  | "configurar"
  | "mas"
  | "salir"
  | "abajo"
  | "copiar"
  | "listo"
  | "llave"
  | "descargar"
  | "subir"
  | "buscar"
  | "basura"
  | "candado"
  | "audifonos"
  | "mensaje"
  | "flecha"
  | "reproducir";

const TRAZOS: Record<NombreIcono, ReactNode> = {
  // Capas apiladas
  generaciones: (
    <>
      <path d="M12 3 3 7.5 12 12l9-4.5L12 3Z" />
      <path d="m3 12 9 4.5 9-4.5" />
      <path d="m3 16.5 9 4.5 9-4.5" />
    </>
  ),
  // Barras
  resultados: (
    <>
      <path d="M3 20h18" />
      <path d="M6 20v-8" />
      <path d="M11 20V5" />
      <path d="M16 20v-5" />
    </>
  ),
  // Dos personas
  estudiantes: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c.8-3.6 3.3-5.5 6.5-5.5s5.7 1.9 6.5 5.5" />
      <circle cx="17" cy="9" r="2.5" />
      <path d="M17.5 14.5c2.2.3 3.6 1.9 4 4.5" />
    </>
  ),
  // Escudo
  staff: (
    <>
      <path d="M12 3 19.5 6v5.5c0 4.4-3.1 8-7.5 9.5-4.4-1.5-7.5-5.1-7.5-9.5V6L12 3Z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  // Controles deslizantes
  configurar: (
    <>
      <path d="M4 7h9" />
      <path d="M17 7h3" />
      <circle cx="15" cy="7" r="2" />
      <path d="M4 17h3" />
      <path d="M11 17h9" />
      <circle cx="9" cy="17" r="2" />
    </>
  ),
  mas: (
    <>
      <circle cx="5" cy="12" r="1.3" fill="currentColor" />
      <circle cx="12" cy="12" r="1.3" fill="currentColor" />
      <circle cx="19" cy="12" r="1.3" fill="currentColor" />
    </>
  ),
  salir: (
    <>
      <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" />
      <path d="m10 17 5-5-5-5" />
      <path d="M15 12H4" />
    </>
  ),
  abajo: <path d="m6 9 6 6 6-6" />,
  // Dos hojas superpuestas
  copiar: (
    <>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15H4.5A1.5 1.5 0 0 1 3 13.5v-9A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5V5" />
    </>
  ),
  listo: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  // Llave (contraseña)
  llave: (
    <>
      <circle cx="8" cy="15" r="4" />
      <path d="m10.85 12.15 8.65-8.65" />
      <path d="m16 6 2.5 2.5" />
      <path d="m14 8 2 2" />
    </>
  ),
  // Flecha hacia una bandeja (exportar)
  descargar: (
    <>
      <path d="M12 4v11" />
      <path d="m7 10 5 5 5-5" />
      <path d="M4 19h16" />
    </>
  ),
  // Flecha desde una bandeja (cargar archivo)
  subir: (
    <>
      <path d="M12 15V4" />
      <path d="m7 9 5-5 5 5" />
      <path d="M4 19h16" />
    </>
  ),
  // Lupa
  buscar: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m20 20-4.4-4.4" />
    </>
  ),
  // Caneca (eliminar)
  basura: (
    <>
      <path d="M4 7h16" />
      <path d="M9 7V4.5h6V7" />
      <path d="m6 7 1 13h10l1-13" />
      <path d="M10 11v5.5" />
      <path d="M14 11v5.5" />
    </>
  ),
  // Candado (día bloqueado)
  candado: (
    <>
      <rect x="5" y="11" width="14" height="9.5" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </>
  ),
  // Audífonos (audio)
  audifonos: (
    <>
      <path d="M4 15v-3a8 8 0 0 1 16 0v3" />
      <rect x="3.5" y="14" width="4.5" height="6.5" rx="1.6" />
      <rect x="16" y="14" width="4.5" height="6.5" rx="1.6" />
    </>
  ),
  // Globo de texto (pregunta abierta)
  mensaje: (
    <>
      <path d="M4.5 5h15a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H10l-4.5 3.5V17h-1a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z" />
      <path d="M8 9.5h8" />
      <path d="M8 12.8h5" />
    </>
  ),
  // Flecha a la derecha (avanzar)
  flecha: (
    <>
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </>
  ),
  // Triángulo (empezar)
  reproducir: <path d="M8 5.5v13l10-6.5-10-6.5Z" fill="currentColor" />,
};

export function Icono({ nombre, className = "size-5" }: { nombre: NombreIcono; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className}
    >
      {TRAZOS[nombre]}
    </svg>
  );
}
