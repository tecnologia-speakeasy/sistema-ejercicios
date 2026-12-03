import { describe, expect, it } from "vitest";
import { fechaSimulada } from "@/lib/db";

// FECHA_SIMULADA (db/006): solo para pruebas, nunca en producción.
describe("fecha simulada", () => {
  it("usa la fecha del entorno", () => {
    expect(fechaSimulada({ FECHA_SIMULADA: "2026-12-09" })).toBe("2026-12-09");
  });

  it("vacía o en producción, la fecha real", () => {
    expect(fechaSimulada({})).toBeNull();
    expect(fechaSimulada({ FECHA_SIMULADA: " " })).toBeNull();
    expect(fechaSimulada({ FECHA_SIMULADA: "2026-12-09", VERCEL_ENV: "production" })).toBeNull();
  });

  it("rechaza una fecha mal escrita", () => {
    expect(() => fechaSimulada({ FECHA_SIMULADA: "9/12/2026" })).toThrow(/YYYY-MM-DD/);
  });
});
