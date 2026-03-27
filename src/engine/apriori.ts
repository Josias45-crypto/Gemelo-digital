/**
 * Motor de Minería de Datos - Algoritmo Apriori
 * 
 * Extrae reglas de asociación entre productos a partir de
 * un historial de transacciones. Sin librerías externas.
 * 
 * Conceptos clave:
 * - Soporte: qué tan frecuente aparece un producto (o par)
 * - Confianza: dado A, qué tan probable es que también esté B
 * - Lift: qué tanto mejora la probabilidad de B si está A (>1 = positivo)
 */

import type { Transaction } from "../data/generateTransactions";

// --- TIPOS ---

/** Una regla de asociación: "quien compra A, probablemente compra B" */
export interface AssocRule {
  product: string;    // SKU del producto asociado (B)
  confidence: number; // Probabilidad de B dado A (0 a 1)
  lift: number;       // Cuánto más probable es B con A que sin A
  support: number;    // Frecuencia del par A+B en todas las transacciones
}

/** Mapa de afinidad: para cada SKU, su lista de productos asociados */
export type AffinityMap = Map<string, AssocRule[]>;

// --- FUNCIONES ---

/**
 * Paso 1: Calcula el soporte individual de cada SKU.
 * Soporte(A) = transacciones con A / total transacciones
 * 
 * @returns Map donde la clave es el SKU y el valor es su frecuencia relativa
 */
export function calcSupport(transactions: Transaction[]): Map<string, number> {
  const freq = new Map<string, number>();
  const n = transactions.length;

  transactions.forEach((txn) => {
    // Usamos Set para ignorar duplicados dentro del mismo ticket
    [...new Set(txn)].forEach((sku) => {
      freq.set(sku, (freq.get(sku) ?? 0) + 1);
    });
  });

  // Convertir conteo absoluto a frecuencia relativa (0 a 1)
  freq.forEach((count, sku) => freq.set(sku, count / n));

  return freq;
}

/**
 * Paso 2: Extrae todas las reglas de asociación de pares.
 * Para cada par (A, B) que supere minSup, calcula confianza y lift.
 * 
 * @param txns       - Array de transacciones
 * @param minSup     - Soporte mínimo del par (default 2% = 0.02)
 * @param minConf    - Confianza mínima de la regla (default 50% = 0.5)
 * @returns AffinityMap con reglas ordenadas por lift descendente
 */
export function mineAssocRules(
  txns: Transaction[],
  minSup: number = 0.02,
  minConf: number = 0.5
): AffinityMap {
  const n = txns.length;

  // Soporte individual de cada SKU
  const sup = calcSupport(txns);

  // Mapa para contar co-ocurrencias de pares
  // Clave: "SKU_A|SKU_B", Valor: soporte del par
  const pairFreq = new Map<string, number>();

  txns.forEach((txn) => {
    const unique = [...new Set(txn)];

    // Recorremos todos los pares posibles dentro del ticket
    for (let i = 0; i < unique.length; i++) {
      for (let j = i + 1; j < unique.length; j++) {
        // Guardamos ambas direcciones: A→B y B→A
        const key1 = `${unique[i]}|${unique[j]}`;
        const key2 = `${unique[j]}|${unique[i]}`;

        pairFreq.set(key1, (pairFreq.get(key1) ?? 0) + 1 / n);
        pairFreq.set(key2, (pairFreq.get(key2) ?? 0) + 1 / n);
      }
    }
  });

  // Construir el mapa de reglas filtrando por soporte y confianza
  const rules: AffinityMap = new Map();

  pairFreq.forEach((pairSup, key) => {
    // Filtrar pares que no alcanzan el soporte mínimo
    if (pairSup < minSup) return;

    const [a, b] = key.split("|");

    // Confianza(A→B) = Soporte(A∪B) / Soporte(A)
    const conf = pairSup / (sup.get(a) ?? 1);
    if (conf < minConf) return;

    // Lift(A→B) = Confianza(A→B) / Soporte(B)
    const lift = conf / (sup.get(b) ?? 1);

    // Agregar la regla al mapa
    const existing = rules.get(a) ?? [];
    existing.push({ product: b, confidence: conf, lift, support: pairSup });

    // Ordenar por lift descendente: las más significativas primero
    rules.set(a, existing.sort((x, y) => y.lift - x.lift));
  });

  return rules;
}
