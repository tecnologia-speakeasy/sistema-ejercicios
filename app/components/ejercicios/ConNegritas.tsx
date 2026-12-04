import { Fragment } from "react";

// Texto de la IA con **negritas**: lo único de formato que se le permite. Se
// pinta como <strong> (React escapa el resto: nada de HTML). Los ** sueltos
// que queden sin pareja se quitan.
export function ConNegritas({ texto }: { texto: string }) {
  const partes = texto.split(/\*\*([^*]+?)\*\*/g);
  return (
    <>
      {partes.map((p, i) =>
        i % 2 === 1 ? (
          <strong key={i} className="font-bold">
            {p}
          </strong>
        ) : (
          <Fragment key={i}>{p.replace(/\*\*/g, "")}</Fragment>
        ),
      )}
    </>
  );
}

// Corrección en viñetas: cada línea en su párrafo, con un poco de aire.
export function ParrafosConNegritas({ texto }: { texto: string }) {
  const lineas = texto
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  return (
    <div className="flex flex-col gap-2">
      {lineas.map((l, i) => (
        <p key={i}>
          <ConNegritas texto={l} />
        </p>
      ))}
    </div>
  );
}
