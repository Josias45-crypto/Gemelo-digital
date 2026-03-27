/**
 * Módulo de Raycasting e Interactividad.
 *
 * Cuando el usuario hace clic en un estante:
 * 1. Detecta qué estante fue clickeado (raycasting)
 * 2. Lo resalta en amarillo (seleccionado)
 * 3. Consulta el motor Apriori para obtener productos asociados
 * 4. Hace parpadear los estantes asociados en naranja
 * 5. Actualiza el panel lateral con la información
 *
 * Raycasting: lanza un rayo invisible desde la cámara
 * a través del punto de clic y detecta qué objeto 3D intersecta.
 */

import * as THREE from "three";
import type { ShelfUserData } from "./warehouse";
import type { AffinityMap } from "../engine/apriori";
import { updateInfoPanel } from "../ui/panel";

// --- ESTADO INTERNO ---

/** Intervalo del efecto de parpadeo (guardamos referencia para limpiarlo) */
let blinkInterval: number | null = null;

/** Mesh actualmente seleccionado (para restaurar su color al deseleccionar) */
let selectedMesh: THREE.Mesh | null = null;

/** Color original del estante seleccionado (para restaurarlo) */
let originalColor: THREE.Color | null = null;

// --- FUNCIONES ---

/**
 * Hace parpadear un grupo de estantes en color naranja.
 * Siempre limpia el intervalo anterior antes de crear uno nuevo
 * para evitar acumulación de timers con múltiples clics.
 *
 * @param meshes - Estantes a hacer parpadear
 */
function blinkShelves(meshes: THREE.Mesh[]): void {
  // Limpiar parpadeo anterior si existe
  if (blinkInterval) clearInterval(blinkInterval);

  let state = false;

  blinkInterval = setInterval(() => {
    state = !state;

    meshes.forEach((m) => {
      const mat = m.material as THREE.MeshStandardMaterial;
      // Alterna entre naranja brillante y sin emisión
      mat.emissive.setHex(state ? 0xff8c00 : 0x000000);
      mat.emissiveIntensity = state ? 0.6 : 0;
    });
  }, 500) as unknown as number;
}

/**
 * Resalta el estante seleccionado en amarillo
 * y restaura el color del estante previamente seleccionado.
 */
function highlightSelected(mesh: THREE.Mesh): void {
  // Restaurar estante anterior
  if (selectedMesh && originalColor) {
    const prevMat = selectedMesh.material as THREE.MeshStandardMaterial;
    prevMat.color.copy(originalColor);
    prevMat.emissive.setHex(0x000000);
    prevMat.emissiveIntensity = 0;
  }

  // Guardar referencia y color original del nuevo seleccionado
  selectedMesh = mesh;
  const mat = mesh.material as THREE.MeshStandardMaterial;
  originalColor = mat.color.clone();

  // Resaltar en amarillo
  mat.color.setHex(0xffd700);
}

/**
 * Maneja el clic sobre un estante.
 * Busca los productos asociados y activa parpadeo + panel.
 *
 * @param mesh       - Estante clickeado
 * @param affinityMap - Reglas de asociación del motor Apriori
 * @param scene      - Escena Three.js (para buscar estantes por SKU)
 * @param skuToShelf - Función que convierte SKU → ID de estante
 */
function onShelfClick(
  mesh: THREE.Mesh,
  affinityMap: AffinityMap,
  scene: THREE.Scene,
  skuToShelf: (sku: string) => string
): void {
  const data = mesh.userData as ShelfUserData;

  // Obtener top 3 reglas de asociación para este producto
  const rules = affinityMap.get(data.productSku) ?? [];
  const top3 = rules.slice(0, 3);

  // Buscar los Mesh de los productos asociados en la escena
  const assocMeshes = top3
    .map((r) => scene.getObjectByName(skuToShelf(r.product)) as THREE.Mesh)
    .filter(Boolean); // filtrar nulls si algún SKU no tiene estante

  // Resaltar seleccionado y hacer parpadear asociados
  highlightSelected(mesh);
  blinkShelves(assocMeshes);

  // Actualizar panel lateral con info del producto y sus asociados
  updateInfoPanel(data, top3);
}

/**
 * Inicializa el sistema de raycasting.
 * Registra el listener de clic en el canvas del renderer.
 *
 * NDC = Normalized Device Coordinates: sistema de coordenadas
 * de -1 a 1 que Three.js usa internamente. Debemos convertir
 * los píxeles de pantalla a NDC antes de lanzar el rayo.
 *
 * @param renderer    - Renderer de Three.js
 * @param camera      - Cámara de la escena
 * @param shelfMeshes - Array de todos los estantes
 * @param affinityMap - Reglas del motor Apriori
 * @param scene       - Escena Three.js
 * @param skuToShelf  - Función SKU → shelfId
 */
export function initRaycaster(
  renderer: THREE.WebGLRenderer,
  camera: THREE.PerspectiveCamera,
  shelfMeshes: THREE.Mesh[],
  affinityMap: AffinityMap,
  scene: THREE.Scene,
  skuToShelf: (sku: string) => string
): void {
  const raycaster = new THREE.Raycaster();
  const mouse = new THREE.Vector2();

  renderer.domElement.addEventListener("click", (e) => {
    // Convertir coordenadas de píxeles a NDC (-1 a 1)
    const rect = renderer.domElement.getBoundingClientRect();
    mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    // Lanzar rayo desde la cámara a través del punto del clic
    raycaster.setFromCamera(mouse, camera);

    // Detectar intersecciones con los estantes
    // El array viene ordenado por distancia: [0] es el más cercano
    const hits = raycaster.intersectObjects(shelfMeshes);

    if (hits.length > 0) {
      const clicked = hits[0].object as THREE.Mesh;
      onShelfClick(clicked, affinityMap, scene, skuToShelf);
    }
  });
}
