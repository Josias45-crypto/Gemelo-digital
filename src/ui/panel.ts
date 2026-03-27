/**
 * Módulo del Panel Lateral de Información.
 *
 * Muestra al usuario:
 * - El producto del estante seleccionado
 * - Su top 3 de productos asociados con métricas
 * - La leyenda del mapa de calor
 * - Las recomendaciones logísticas (Fase 5)
 */

import type { ShelfUserData } from "../scene/warehouse";
import type { AssocRule } from "../engine/apriori";
import type { LogisticRecommendation } from "../engine/logistics";

/**
 * Actualiza el panel lateral con info del estante clickeado.
 * Muestra nombre del producto y top 3 asociados con sus métricas.
 *
 * @param data  - Metadatos del estante seleccionado
 * @param rules - Top 3 reglas de asociación para ese producto
 */
export function updateInfoPanel(
  data: ShelfUserData,
  rules: AssocRule[]
): void {
  const panel = document.getElementById("info-panel")!;

  // Construimos el HTML del panel dinámicamente
  panel.innerHTML = `
    <h2 class="panel-title">📦 Estante ${data.shelfId}</h2>
    <p class="product-name">${data.productName}</p>
    <p class="product-meta">SKU: <strong>${data.productSku}</strong></p>
    <p class="product-meta">Stock: <strong>${data.currentStock} unidades</strong></p>
    <p class="product-meta">Ventas/semana: <strong>${data.salesFrequency}</strong></p>
    <p class="product-meta">Categoría: <strong>${data.category}</strong></p>

    <h3 class="section-title">🔗 Productos Asociados</h3>
    ${rules.length === 0
      ? `<p class="no-rules">Sin asociaciones suficientes</p>`
      : rules.map((r) => `
          <div class="rule-card">
            <p class="rule-product">${r.product}</p>
            <div class="rule-metrics">
              <span class="metric">
                Confianza: <strong>${(r.confidence * 100).toFixed(1)}%</strong>
              </span>
              <span class="metric">
                Lift: <strong>${r.lift.toFixed(2)}</strong>
              </span>
              <span class="metric">
                Soporte: <strong>${(r.support * 100).toFixed(1)}%</strong>
              </span>
            </div>
          </div>
        `).join("")
    }
  `;
}

/**
 * Renderiza el panel de recomendaciones logísticas (Fase 5).
 * Para cada par con alta afinidad pero lejos en el almacén,
 * muestra un botón "Ver en escena" que resalta ambos estantes.
 *
 * @param recs      - Lista de recomendaciones ordenada por prioridad
 * @param onViewFn  - Callback que recibe los IDs de los dos estantes
 */
export function renderLogisticsPanel(
  recs: LogisticRecommendation[],
  onViewFn: (shelfA: string, shelfB: string) => void
): void {
  const panel = document.getElementById("logistics-panel")!;

  panel.innerHTML = `
    <h2 class="panel-title">⚠️ Recomendaciones Logísticas</h2>
    ${recs.length === 0
      ? `<p class="no-rules">No hay pares problemáticos detectados</p>`
      : recs.map((rec) => `
          <div class="rec-card">
            <p class="rec-products">
              <strong>${rec.productA}</strong> ↔ <strong>${rec.productB}</strong>
            </p>
            <div class="rule-metrics">
              <span class="metric">Distancia: <strong>${rec.distance.toFixed(1)} u</strong></span>
              <span class="metric">Lift: <strong>${rec.lift.toFixed(2)}</strong></span>
              <span class="metric">Prioridad: <strong>${rec.priority.toFixed(1)}</strong></span>
            </div>
            <button
              class="view-btn"
              data-shelf-a="${rec.shelfA}"
              data-shelf-b="${rec.shelfB}"
            >
              👁 Ver en escena
            </button>
          </div>
        `).join("")
    }
  `;

  // Registrar el evento de cada botón "Ver en escena"
  panel.querySelectorAll(".view-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const shelfA = (btn as HTMLElement).dataset.shelfA!;
      const shelfB = (btn as HTMLElement).dataset.shelfB!;
      onViewFn(shelfA, shelfB);
    });
  });
}

/**
 * Renderiza la leyenda del mapa de calor en el panel lateral.
 * Muestra el gradiente azul → amarillo → rojo con etiquetas.
 */
export function renderHeatmapLegend(): void {
  const legend = document.getElementById("heatmap-legend")!;

  legend.innerHTML = `
    <h3 class="section-title">🌡 Mapa de Calor</h3>
    <div class="legend-gradient"></div>
    <div class="legend-labels">
      <span>Bajo</span>
      <span>Medio</span>
      <span>Alto</span>
    </div>
  `;
}
