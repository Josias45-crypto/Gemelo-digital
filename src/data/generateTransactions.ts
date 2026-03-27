/**
 * Generador de dataset sintético de transacciones de venta.
 * Crea 1000 tickets con bias hacia pares frecuentes para que
 * el algoritmo Apriori encuentre reglas de asociación reales.
 */

// Un ticket de venta es simplemente un array de SKUs comprados juntos
export type Transaction = string[];

/**
 * Genera transacciones aleatorias con probabilidades de co-ocurrencia
 * definidas manualmente para simular comportamiento real de compras.
 */
export function generateTransactions(count: number = 1000): Transaction[] {
  const transactions: Transaction[] = [];

  // Todos los SKUs disponibles en el almacén
  const allSkus = [
    "RAM-16GB-DDR4",
    "MB-Z790",
    "CPU-I9-13900K",
    "SSD-1TB-NVME",
    "GPU-RTX4070",
  ];

  // Pares con alta probabilidad de comprarse juntos (bias intencional)
  // Esto garantiza que Apriori encuentre reglas con lift > 1
  const biasedPairs: [string, string, number][] = [
    ["RAM-16GB-DDR4", "MB-Z790", 0.45],      // RAM + Placa Madre: 45% de co-ocurrencia
    ["CPU-I9-13900K", "MB-Z790", 0.40],      // CPU + Placa Madre: 40%
    ["SSD-1TB-NVME", "CPU-I9-13900K", 0.35], // SSD + CPU: 35%
    ["GPU-RTX4070", "RAM-16GB-DDR4", 0.30],  // GPU + RAM: 30%
  ];

  for (let i = 0; i < count; i++) {
    const basket = new Set<string>();

    // Paso 1: agregar un SKU base aleatorio para arrancar el ticket
    const base = allSkus[Math.floor(Math.random() * allSkus.length)];
    basket.add(base);

    // Paso 2: por cada par con bias, si el primer producto ya está
    // en el ticket, agregar el segundo con la probabilidad definida
    biasedPairs.forEach(([a, b, prob]) => {
      if (basket.has(a) && Math.random() < prob) basket.add(b);
      if (basket.has(b) && Math.random() < prob) basket.add(a);
    });

    // Paso 3: agregar productos adicionales aleatorios (2-4 extras)
    const extras = Math.floor(Math.random() * 3) + 2;
    for (let j = 0; j < extras; j++) {
      const sku = allSkus[Math.floor(Math.random() * allSkus.length)];
      basket.add(sku);
    }

    transactions.push([...basket]);
  }

  return transactions;
}
