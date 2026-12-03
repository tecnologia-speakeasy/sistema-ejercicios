"use client";

import { useRef, useState } from "react";

// Audio de un ejercicio con controles propios (los del navegador se ven
// distintos en cada uno): reproducir/pausar, barra para moverse, el tiempo,
// "‹ 5 s" para repetir el último trozo y la velocidad (más lento ayuda a
// transcribir). Sin límite de reproducciones.
const VELOCIDADES = [0.75, 1] as const;

function formatoTiempo(s: number): string {
  if (!Number.isFinite(s) || s < 0) return "0:00";
  const total = Math.floor(s);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

export function ReproductorAudio({ src, etiqueta = "Audio" }: { src: string; etiqueta?: string }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [velocidad, setVelocidad] = useState<number>(1);
  const [sonando, setSonando] = useState(false);
  const [actual, setActual] = useState(0);
  const [duracion, setDuracion] = useState(0);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(false);

  const avance = duracion > 0 ? Math.min(100, (actual / duracion) * 100) : 0;

  function alternar() {
    const a = audio.current;
    if (!a) return;
    if (a.paused) {
      setCargando(a.readyState < 3);
      void a.play().catch(() => setCargando(false));
    } else {
      a.pause();
    }
  }

  function cambiarVelocidad(v: number) {
    setVelocidad(v);
    if (audio.current) audio.current.playbackRate = v;
  }

  function retroceder() {
    const a = audio.current;
    if (!a) return;
    a.currentTime = Math.max(0, a.currentTime - 5);
    setActual(a.currentTime);
    void a.play().catch(() => {});
  }

  function mover(segundos: number) {
    const a = audio.current;
    if (!a) return;
    a.currentTime = segundos;
    setActual(segundos);
  }

  return (
    <div className="rounded-[18px] border-[1.5px] border-borde bg-[linear-gradient(135deg,#faf7ff_0%,#fff5f9_100%)] px-4 py-4 md:px-5">
      <audio
        ref={audio}
        preload="metadata"
        src={src}
        onLoadedMetadata={(e) => {
          e.currentTarget.playbackRate = velocidad;
          setDuracion(e.currentTarget.duration);
        }}
        onDurationChange={(e) => setDuracion(e.currentTarget.duration)}
        onTimeUpdate={(e) => setActual(e.currentTarget.currentTime)}
        onPlay={() => setSonando(true)}
        onPlaying={() => setCargando(false)}
        onWaiting={() => setCargando(true)}
        onPause={() => {
          setSonando(false);
          setCargando(false);
        }}
        onEnded={() => setSonando(false)}
        onError={() => setError(true)}
      />

      <div className="flex items-center gap-3.5 md:gap-4">
        <button
          type="button"
          onClick={alternar}
          disabled={error}
          aria-label={sonando ? `Pausar ${etiqueta}` : `Reproducir ${etiqueta}`}
          className="flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-full bg-rosa text-white transition-transform hover:bg-rosa-hover md:size-14 hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {cargando ? (
            <span className="size-5 animate-spin rounded-full border-[2.5px] border-white/40 border-t-white" aria-hidden />
          ) : sonando ? (
            <svg viewBox="0 0 24 24" className="size-6" fill="currentColor" aria-hidden>
              <rect x="6.5" y="5" width="4" height="14" rx="1.2" />
              <rect x="13.5" y="5" width="4" height="14" rx="1.2" />
            </svg>
          ) : (
            // Triángulo centrado a ojo: un poco a la derecha del centro de su caja.
            <svg viewBox="0 0 24 24" className="size-6" fill="currentColor" aria-hidden>
              <path d="M6.6 5.2v13.6a1 1 0 0 0 1.5.86l10.6-6.8a1 1 0 0 0 0-1.72L8.1 4.34A1 1 0 0 0 6.6 5.2Z" />
            </svg>
          )}
        </button>

        <div className="min-w-0 flex-1">
          <div className="mb-2 flex items-baseline justify-between gap-3">
            <span className="text-[11px] font-bold tracking-[1.2px] text-violeta uppercase">Listening</span>
            <span className="text-[13px] font-semibold text-gris-oscuro tabular-nums">
              {formatoTiempo(actual)} <span className="text-gris-claro">/ {formatoTiempo(duracion)}</span>
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={duracion || 0}
            step={0.1}
            value={Math.min(actual, duracion || 0)}
            onChange={(e) => mover(Number(e.target.value))}
            disabled={!duracion || error}
            aria-label={`Avance de ${etiqueta}`}
            aria-valuetext={`${formatoTiempo(actual)} de ${formatoTiempo(duracion)}`}
            style={{
              background: `linear-gradient(90deg, #9b97a8 0%, #9b97a8 ${avance}%, #e6e4ec ${avance}%, #e6e4ec 100%)`,
            }}
            className="block h-2 w-full cursor-pointer appearance-none rounded-full disabled:cursor-default [&::-moz-range-thumb]:size-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-[3px] [&::-moz-range-thumb]:border-[#9b97a8] [&::-moz-range-thumb]:bg-white [&::-webkit-slider-thumb]:size-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-[3px] [&::-webkit-slider-thumb]:border-[#9b97a8] [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-[0_1px_4px_rgba(65,39,107,0.3)]"
          />
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-3 text-[13px] text-error">
          No pudimos cargar el audio. Revisa tu conexión y recarga la página.
        </p>
      )}

      <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-borde-suave pt-3 text-[13px]">
        <button
          type="button"
          onClick={retroceder}
          disabled={error}
          className="flex cursor-pointer items-center gap-1.5 rounded-full border-[1.5px] border-borde bg-white px-3 py-1 font-semibold text-gris-oscuro transition-colors hover:border-rosa hover:text-rosa disabled:cursor-not-allowed disabled:opacity-50"
        >
          <svg
            viewBox="0 0 24 24"
            className="size-4"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <path d="M3 12a9 9 0 1 0 3-6.7" />
            <path d="M3 4v4.5h4.5" />
          </svg>
          5 s
        </button>
        <span className="ml-auto text-gris">Velocidad</span>
        <div role="group" aria-label="Velocidad" className="flex rounded-full border-[1.5px] border-borde bg-white p-0.5">
          {VELOCIDADES.map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={velocidad === v}
              onClick={() => cambiarVelocidad(v)}
              className={`cursor-pointer rounded-full px-3 py-0.5 font-semibold transition-colors ${
                velocidad === v ? "bg-rosa text-white" : "text-gris-oscuro hover:text-rosa"
              }`}
            >
              {v === 1 ? "Normal" : `${v}×`}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
