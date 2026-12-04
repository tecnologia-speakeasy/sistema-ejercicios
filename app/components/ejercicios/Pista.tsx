"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

// Una palabra marcada con su corrección en un mensajito encima: aparece al
// pasar el mouse (escritorio) o al tocarla (celular) y se cierra al tocar
// fuera o con Escape.
export function Pista({
  children,
  mensaje,
  etiqueta,
  className = "",
}: {
  children: ReactNode;
  /** Lo que dice el mensajito (la palabra correcta). */
  mensaje: ReactNode;
  /** Para lectores de pantalla: "hungri, se escribe hungry". */
  etiqueta: string;
  className?: string;
}) {
  const [abierto, setAbierto] = useState(false);
  const caja = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: PointerEvent) => {
      if (!caja.current?.contains(e.target as Node)) setAbierto(false);
    };
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && setAbierto(false);
    document.addEventListener("pointerdown", fuera);
    document.addEventListener("keydown", tecla);
    return () => {
      document.removeEventListener("pointerdown", fuera);
      document.removeEventListener("keydown", tecla);
    };
  }, [abierto]);

  return (
    <span
      ref={caja}
      className="relative inline-block"
      onMouseEnter={() => setAbierto(true)}
      onMouseLeave={() => setAbierto(false)}
    >
      <button
        type="button"
        aria-label={etiqueta}
        aria-expanded={abierto}
        onClick={() => setAbierto((v) => !v)}
        className={`cursor-pointer rounded px-1 ${className}`}
      >
        {children}
      </button>
      {abierto && (
        <span
          role="tooltip"
          className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 -translate-x-1/2 animate-fade-up w-max max-w-[min(260px,80vw)] rounded-lg bg-tinta px-2.5 py-1.5 text-[13px] leading-snug font-semibold text-white shadow-[0_6px_18px_rgba(30,20,50,0.25)]"
        >
          {mensaje}
          <span
            aria-hidden
            className="absolute top-full left-1/2 -translate-x-1/2 border-x-[6px] border-t-[6px] border-x-transparent border-t-tinta"
          />
        </span>
      )}
    </span>
  );
}
