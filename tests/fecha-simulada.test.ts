import { describe, expect, it } from "vitest";
import { fechaSimulada } from "@/lib/db";

// FECHA_SIMULADA (db/006): solo para pruebas (también en producción, mientras exista la variable).
describe("fecha simulada", () => {
  it("usa la fecha del entorno, también en producción", () => {
    expect(fechaSimulada({ FECHA_SIMULADA: "2026-12-09" })).toBe("2026-12-09");
    expect(fechaSimulada({ FECHA_SIMULADA: "2026-12-20", VERCEL_ENV: "production" })).toBe("2026-12-20");
  });

  it("sin la variable, la fecha real", () => {
    expect(fechaSimulada({})).toBeNull();
    expect(fechaSimulada({ FECHA_SIMULADA: " " })).toBeNull();
  });

  it("rechaza una fecha mal escrita", () => {
    expect(() => fechaSimulada({ FECHA_SIMULADA: "9/12/2026" })).toThrow(/YYYY-MM-DD/);
  });
});
