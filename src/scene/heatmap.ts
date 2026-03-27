/**
 * Módulo de Mapa de Calor.
 * 
 * Colorea cada estante según su frecuencia de ventas:
 * - Azul frío  (#0047AB) → productos que poco se venden
 * - Rojo cálido (#FF2400) → productos más vendidos
 * 
 * Usa THREE.Color.lerp() para interpolar suavemente entre colores.
 */

import * as THREE from "three";
import type { ShelfUserData } from "./warehouse";

/**
 * Convierte una frecuencia de ventas a un color interpolado.
 * 
 * Primero normaliza la frecuencia al rango [0, 1] para que
 * la interpolación sea independiente de los valores absolutos.
 * Sin normalización, si todos los productos tienen frecuencia
 * alta, todo aparecería rojo sin distinguir nada.
 * 
 * @param frequency - Ventas por semana del producto
 * @param minFreq   - Mínimo del dataset
 * @param maxFreq   - Máximo del dataset
 */
export function salesToColor(
  frequency: number,
  minFreq: number,
  maxFreq: number
): THREE.Color {
  // Normalizar a [0, 1] con clamp para evitar valores fuera de rango
  const t = Math.max(0, Math.min(1,
    (frequency - minFreq) / (maxFreq - minFreq)
  ));

  const cold = new THREE.Color(0x0047ab); // azul cobalto (frío)
  const mid  = new THREE.Color(0xffff00); // amarillo (tibio)
  const warm = new THREE.Color(0xff2400); // rojo escarlata (caliente)

  // Escala de 3 puntos para mayor riqueza visual:
  // t < 0.5 → interpolamos entre frío y tibio
  // t >= 0.5 → interpolamos entre tibio y caliente
  if (t < 0.5) {
    return cold.clone().lerp(mid, t * 2);
  } else {
    return mid.clone().lerp(warm, (t - 0.5) * 2);
  }
}

/**
 * Actualiza el color de todos los estantes según sus ventas.
 * Los estantes con ventas muy altas (top 20%) también emiten
 * luz propia (emissive) para destacar visualmente.
 * 
 * @param meshes    - Array de todos los Mesh de estantes
 * @param salesData - Map de SKU → frecuencia de ventas
 */
export function updateHeatmap(
  meshes: THREE.Mesh[],
  salesData: Map<string, number>
): void {
  const freqs = [...salesData.values()];
  const min = Math.min(...freqs);
  const max = Math.max(...freqs);

  meshes.forEach((mesh) => {
    const data = mesh.userData as ShelfUserData;
    const freq = salesData.get(data.productSku) ?? 0;
    const color = salesToColor(freq, min, max);

    const mat = mesh.material as THREE.MeshStandardMaterial;
    mat.color = color;

    // Los más vendidos (top 20%) brillan con emisión propia
    const normalized = (freq - min) / (max - min);
    if (normalized > 0.8) {
      mat.emissive = new THREE.Color(0xff2400);
      mat.emissiveIntensity = 0.2;
    } else {
      // Resetear emisión en los demás
      mat.emissive = new THREE.Color(0x000000);
      mat.emissiveIntensity = 0;
    }
  });
}
