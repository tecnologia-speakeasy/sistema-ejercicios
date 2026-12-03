// Barra de progreso del examen (xs.progressRow de a2): la barra es global y el
// contador, por sección. La usa la práctica del día.
export function BarraProgreso({
  actual,
  total,
  contador,
}: {
  /** Posición global, desde 1. */
  actual: number;
  total: number;
  /** "3/10" dentro de la sección. */
  contador: string;
}) {
  return (
    <div className="mb-[30px] flex items-center gap-4">
      <div
        role="progressbar"
        aria-label="Progreso del día"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={actual}
        className="h-2 flex-1 overflow-hidden rounded-full bg-[rgba(120,90,180,0.15)]"
      >
        <div
          className="h-full rounded-full transition-[width] duration-300"
          style={{ width: `${(actual / total) * 100}%`, background: "linear-gradient(90deg, #9475df 0%, #ff327d 100%)" }}
        />
      </div>
      <span className="shrink-0 text-[15px] font-semibold text-gris">{contador}</span>
    </div>
  );
}
