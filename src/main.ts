/**
 * Punto de entrada principal de la aplicación.
 *
 * Orquesta todos los módulos en orden:
 * 1. Inicializa la escena 3D
 * 2. Aplica el mapa de calor
 * 3. Inicializa raycasting
 * 4. Ejecuta auditoría logística
 * 5. Inicializa controles de cámara y editor de estantes
 * 6. Arranca el loop de renderizado
 */

import { initWarehouse, startRenderLoop, scene, renderer, camera, shelfMeshes } from "./scene/warehouse";
import { updateHeatmap } from "./scene/heatmap";
import { initRaycaster } from "./scene/raycaster";
import { initOrbitControls, initShelfEditor } from "./scene/controls";
import { mineAssocRules } from "./engine/apriori";
import { runLogisticsAudit, highlightRecommendation } from "./engine/logistics";
import { renderHeatmapLegend, renderLogisticsPanel } from "./ui/panel";
import { generateTransactions } from "./data/generateTransactions";
import inventoryData from "./data/inventory.json";

// --- FUNCIÓN AUXILIAR ---

/**
 * Convierte un SKU de producto al ID de su estante.
 * Busca en el inventario qué estante tiene ese SKU.
 * Retorna string vacío si no encuentra coincidencia.
 */
function skuToShelfId(sku: string): string {
  const item = inventoryData.find((i) => i.productSku === sku);
  return item?.shelfId ?? "";
}

// --- INICIALIZACIÓN ---

// Contenedor principal del canvas 3D
const container = document.getElementById("app")!;

// 1. Levantar la escena 3D con estantes, luces y cámara
initWarehouse(container);

// 2. Generar 1000 transacciones sintéticas y minar reglas de asociación
const transactions = generateTransactions(1000);
const affinityMap = mineAssocRules(transactions, 0.02, 0.5);

// 3. Construir mapa de ventas SKU → frecuencia para el heatmap
const salesData = new Map<string, number>(
  inventoryData.map((item) => [item.productSku, item.salesFrequency])
);

// 4. Aplicar colores del mapa de calor a los estantes
updateHeatmap(shelfMeshes, salesData);

// 5. Inicializar raycasting: clic en estante → panel + parpadeo
initRaycaster(renderer, camera, shelfMeshes, affinityMap, scene, skuToShelfId);

// 6. Inicializar controles de órbita de la cámara
initOrbitControls(renderer, camera);

// 7. Inicializar editor de estantes (posición y tamaño con sliders)
initShelfEditor(shelfMeshes);

// 8. Renderizar leyenda del mapa de calor
renderHeatmapLegend();

// 9. Ejecutar auditoría logística y mostrar recomendaciones
const recommendations = runLogisticsAudit(affinityMap, scene, skuToShelfId);
renderLogisticsPanel(recommendations, (shelfA, shelfB) => {
  highlightRecommendation(shelfA, shelfB, scene);
});

// 10. Arrancar el loop de animación
startRenderLoop();
(window as any).scene = scene;
