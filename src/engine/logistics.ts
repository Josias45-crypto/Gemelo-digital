/**
 * Motor de Reestructuración Logística - Fase 5
 *
 * Analiza las distancias 3D entre estantes con alta afinidad.
 * Si dos productos que se compran juntos frecuentemente están
 * lejos en el almacén, genera una alerta de reubicación.
 *
 * Score de prioridad = distancia × lift
 * Ejemplo: distancia=10, lift=3 → score=30 (alta prioridad)
 *          distancia=2,  lift=8 → score=16 (media prioridad)
 */

import * as THREE from "three";
import type { AffinityMap } from "./apriori";

// --- TIPOS ---

/** Una recomendación de reubicación entre dos productos afines */
export interface LogisticRecommendation {
  productA: string;  // SKU del producto A
  productB: string;  // SKU del producto B
  distance: number;  // Distancia euclidiana 3D entre sus estantes
  lift: number;      // Lift de la regla de asociación
  priority: number;  // Score = distancia × lift (mayor = más urgente)
  shelfA: string;    // ID del estante de A
  shelfB: string;    // ID del estante de B
}

// --- CONSTANTES ---

/** Distancia mínima en unidades Three.js para considerar una reubicación */
const DIST_THRESHOLD = 3.0;

/** Lift mínimo para considerar que la asociación es significativa */
const LIFT_THRESHOLD = 2.0;

// --- FUNCIONES ---

/**
 * Calcula la distancia euclidiana 3D entre dos Mesh.
 * THREE.Vector3.distanceTo() ya implementa:
 * sqrt((bx-ax)² + (by-ay)² + (bz-az)²)
 */
export function euclidean3D(a: THREE.Mesh, b: THREE.Mesh): number {
  return a.position.distanceTo(b.position);
}

/**
 * Ejecuta la auditoría logística completa del almacén.
 *
 * Para cada regla con lift > LIFT_THRESHOLD, calcula la distancia
 * entre los estantes involucrados. Si supera DIST_THRESHOLD,
 * genera una recomendación de reubicación.
 *
 * @param rules      - Mapa de afinidad del motor Apriori
 * @param scene      - Escena Three.js (para buscar estantes por nombre)
 * @param skuToShelf - Función que convierte SKU → ID de estante
 * @returns Lista de recomendaciones ordenada por prioridad descendente
 */
export function runLogisticsAudit(
  rules: AffinityMap,
  scene: THREE.Scene,
  skuToShelf: (sku: string) => string
): LogisticRecommendation[] {
  const recs: LogisticRecommendation[] = [];

  rules.forEach((assocs, skuA) => {
    // Buscar el Mesh del estante A en la escena
    const meshA = scene.getObjectByName(skuToShelf(skuA)) as THREE.Mesh;
    if (!meshA) return; // si no existe en escena, saltamos

    // Solo analizar asociaciones con lift significativo
    assocs
      .filter((r) => r.lift > LIFT_THRESHOLD)
      .forEach((r) => {
        const meshB = scene.getObjectByName(
          skuToShelf(r.product)
        ) as THREE.Mesh;
        if (!meshB) return;

        const dist = euclidean3D(meshA, meshB);

        // Solo reportar si la distancia supera el umbral
        if (dist > DIST_THRESHOLD) {
          recs.push({
            productA: skuA,
            productB: r.product,
            distance: dist,
            lift: r.lift,
            priority: dist * r.lift, // mayor score = más urgente reubicar
            shelfA: meshA.name,
            shelfB: meshB.name,
          });
        }
      });
  });

  // Ordenar de mayor a menor prioridad
  return recs.sort((a, b) => b.priority - a.priority);
}

/**
 * Resalta visualmente los dos estantes de una recomendación
 * y dibuja una línea entre ellos para mostrar la distancia.
 *
 * @param shelfA  - ID del primer estante
 * @param shelfB  - ID del segundo estante
 * @param scene   - Escena Three.js
 */
export function highlightRecommendation(
  shelfA: string,
  shelfB: string,
  scene: THREE.Scene
): void {
  const meshA = scene.getObjectByName(shelfA) as THREE.Mesh;
  const meshB = scene.getObjectByName(shelfB) as THREE.Mesh;
  if (!meshA || !meshB) return;

  // Resaltar A en azul y B en rojo para distinguirlos
  (meshA.material as THREE.MeshStandardMaterial).color.setHex(0x0047ab);
  (meshB.material as THREE.MeshStandardMaterial).color.setHex(0xff2400);

  // Eliminar línea anterior si existe
  const oldLine = scene.getObjectByName("audit-line");
  if (oldLine) scene.remove(oldLine);

  // Dibujar línea entre los dos estantes para visualizar la distancia
  const points = [meshA.position.clone(), meshB.position.clone()];
  const geo = new THREE.BufferGeometry().setFromPoints(points);
  const mat = new THREE.LineBasicMaterial({ color: 0xffffff, linewidth: 2 });
  const line = new THREE.Line(geo, mat);
  line.name = "audit-line"; // nombre para poder eliminarlo después
  scene.add(line);
}
