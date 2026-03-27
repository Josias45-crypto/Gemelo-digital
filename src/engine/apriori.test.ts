/**
 * Tests del algoritmo Apriori.
 * Validamos que soporte, confianza y lift se calculen correctamente
 * antes de conectar el motor a la escena 3D.
 */

import { describe, it, expect } from "vitest";
import { calcSupport, mineAssocRules } from "./apriori";

// Dataset pequeño y controlado para verificar manualmente los resultados
const mockTransactions = [
  ["RAM-16GB-DDR4", "MB-Z790"],
  ["RAM-16GB-DDR4", "MB-Z790"],
  ["RAM-16GB-DDR4", "CPU-I9-13900K"],
  ["SSD-1TB-NVME", "GPU-RTX4070"],
  ["RAM-16GB-DDR4", "MB-Z790", "CPU-I9-13900K"],
];

describe("calcSupport", () => {
  it("calcula el soporte individual correctamente", () => {
    const sup = calcSupport(mockTransactions);

    // RAM aparece en 4 de 5 transacciones = 0.8
    expect(sup.get("RAM-16GB-DDR4")).toBeCloseTo(0.8);

    // MB aparece en 3 de 5 transacciones = 0.6
    expect(sup.get("MB-Z790")).toBeCloseTo(0.6);

    // SSD aparece en 1 de 5 transacciones = 0.2
    expect(sup.get("SSD-1TB-NVME")).toBeCloseTo(0.2);
  });
});

describe("mineAssocRules", () => {
  it("encuentra reglas con soporte y confianza mínimos", () => {
    // minSup=0.3 (par debe aparecer en al menos 30% de tickets)
    // minConf=0.5 (confianza mínima del 50%)
    const rules = mineAssocRules(mockTransactions, 0.3, 0.5);

    // RAM→MB debe existir: aparecen juntos en 3/5 = 0.6 de soporte
    expect(rules.has("RAM-16GB-DDR4")).toBe(true);

    const ramRules = rules.get("RAM-16GB-DDR4")!;
    const mbRule = ramRules.find((r) => r.product === "MB-Z790");
    expect(mbRule).toBeDefined();
  });

  it("las reglas están ordenadas por lift descendente", () => {
    const rules = mineAssocRules(mockTransactions, 0.1, 0.3);
    rules.forEach((assocs) => {
      for (let i = 0; i < assocs.length - 1; i++) {
        // Cada regla debe tener lift >= que la siguiente
        expect(assocs[i].lift).toBeGreaterThanOrEqual(assocs[i + 1].lift);
      }
    });
  });

  it("lift es mayor a 1 para pares con asociación real", () => {
    const rules = mineAssocRules(mockTransactions, 0.1, 0.3);
    const ramRules = rules.get("RAM-16GB-DDR4") ?? [];
    const mbRule = ramRules.find((r) => r.product === "MB-Z790");

    // RAM y MB se compran juntos más de lo esperado por azar
    expect(mbRule?.lift).toBeGreaterThan(1);
  });
});
