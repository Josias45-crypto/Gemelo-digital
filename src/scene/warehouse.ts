/**
 * Módulo de la escena 3D del almacén.
 * 
 * Responsabilidades:
 * - Crear el renderer, cámara y escena de Three.js
 * - Construir los 5 estantes con sus metadatos (userData)
 * - Manejar luces y fondo
 * - Exportar referencias que necesitan los otros módulos
 */

import * as THREE from "three";
import inventoryData from "../data/inventory.json";

// --- TIPOS ---

/** Metadatos que vive dentro de cada Mesh de estante */
export interface ShelfUserData {
  shelfId: string;
  productSku: string;
  productName: string;
  salesFrequency: number;
  currentStock: number;
  category: string;
  position3D: { x: number; y: number; z: number };
}

/** Configuración visual de un estante (tamaño y posición) */
interface ShelfConfig {
  id: string;
  w: number; // ancho
  h: number; // alto
  d: number; // profundidad
  x: number;
  y: number;
  z: number;
}

// --- ESCENA GLOBAL ---
export const scene = new THREE.Scene();
export const renderer = new THREE.WebGLRenderer({ antialias: true });
export const camera = new THREE.PerspectiveCamera(
  60,                                          // campo de visión en grados
  window.innerWidth / window.innerHeight,      // relación de aspecto
  0.1,                                         // plano cercano
  1000                                         // plano lejano
);

// Array con todos los Mesh de estantes (lo usan heatmap y raycaster)
export const shelfMeshes: THREE.Mesh[] = [];

// --- FUNCIONES ---

/**
 * Crea un Mesh 3D para un estante y le embebe los metadatos
 * del inventario en su propiedad userData.
 * userData es un objeto libre de Three.js: lo usamos para
 * guardar info del producto sin crear estructuras externas.
 */
function createShelfMesh(
  config: ShelfConfig,
  inventory: ShelfUserData
): THREE.Mesh {
  const geo = new THREE.BoxGeometry(config.w, config.h, config.d);

  const mat = new THREE.MeshStandardMaterial({
    color: 0x8b6914, // marrón madera por defecto
    roughness: 0.8,
    metalness: 0.1,
  });

  const mesh = new THREE.Mesh(geo, mat);

  // name es clave: permite scene.getObjectByName("S01") sin iterar toda la escena
  mesh.name = config.id;

  // Posición en el espacio 3D
  mesh.position.set(config.x, config.y, config.z);

  // Embebemos todos los metadatos del inventario en el Mesh
  // Así cada estante "sabe" qué producto representa
  mesh.userData = { ...inventory };

  return mesh;
}

/**
 * Inicializa toda la escena: renderer, cámara, luces y estantes.
 * Llama a esta función una sola vez al arrancar la app.
 */
export function initWarehouse(container: HTMLElement): void {
  // Configurar renderer
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(window.devicePixelRatio);
  renderer.shadowMap.enabled = true;
  container.appendChild(renderer.domElement);

  // Fondo gris oscuro para que los colores del heatmap resalten
  scene.background = new THREE.Color(0x1a1a2e);

  // Cámara: alejada y elevada para ver todos los estantes
  camera.position.set(0, 6, 12);
  camera.lookAt(0, 0, 0);

  // Luz ambiental suave para que nada quede completamente oscuro
  const ambient = new THREE.AmbientLight(0xffffff, 0.4);
  scene.add(ambient);

  // Luz direccional principal con sombras
  const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
  dirLight.position.set(5, 10, 5);
  dirLight.castShadow = true;
  scene.add(dirLight);

  // Piso del almacén
  const floorGeo = new THREE.PlaneGeometry(20, 10);
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x2d2d2d });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2; // rotar para que quede horizontal
  floor.position.y = -1.5;
  floor.receiveShadow = true;
  scene.add(floor);

  // Crear los 5 estantes desde el JSON de inventario
  inventoryData.forEach((item) => {
    const config: ShelfConfig = {
      id: item.shelfId,
      w: 1.2, // ancho del estante
      h: 2.0, // alto del estante
      d: 0.8, // profundidad del estante
      x: item.position3D.x,
      y: item.position3D.y,
      z: item.position3D.z,
    };

    const mesh = createShelfMesh(config, item as ShelfUserData);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    scene.add(mesh);
    shelfMeshes.push(mesh); // guardamos referencia para heatmap y raycaster
  });

  // Redimensionar escena si el usuario cambia el tamaño de la ventana
  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
}

/**
 * Loop de animación principal.
 * Three.js necesita que llamemos render() en cada frame.
 */
export function startRenderLoop(): void {
  function animate() {
    requestAnimationFrame(animate);
    renderer.render(scene, camera);
  }
  animate();
}
