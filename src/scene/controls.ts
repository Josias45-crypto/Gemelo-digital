/**
 * Módulo de Controles de Cámara y Edición de Estantes.
 *
 * Permite al usuario:
 * - Orbitar la cámara alrededor del almacén (clic + arrastrar)
 * - Hacer zoom con la rueda del mouse
 * - Modificar posición y tamaño de cada estante desde el panel UI
 */

import * as THREE from "three";
import type { ShelfUserData } from "./warehouse";

// --- ESTADO DE LA CÁMARA ---

/** Estado interno del mouse para calcular el movimiento de órbita */
const mouse = {
  isDown: false,
  lastX: 0,
  lastY: 0,
};

/** Ángulos esféricos de la cámara alrededor del centro */
const orbit = {
  theta: 0,    // rotación horizontal (azimut)
  phi: 0.4,    // rotación vertical (elevación)
  radius: 12,  // distancia al centro
};

// --- ÓRBITA ---

/**
 * Actualiza la posición de la cámara según los ángulos de órbita.
 * Convierte coordenadas esféricas a cartesianas:
 * x = r·sin(phi)·sin(theta)
 * y = r·cos(phi)
 * z = r·sin(phi)·cos(theta)
 */
function updateCameraPosition(camera: THREE.PerspectiveCamera): void {
  camera.position.x = orbit.radius * Math.sin(orbit.phi) * Math.sin(orbit.theta);
  camera.position.y = orbit.radius * Math.cos(orbit.phi);
  camera.position.z = orbit.radius * Math.sin(orbit.phi) * Math.cos(orbit.theta);
  camera.lookAt(0, 0, 0);
}

/**
 * Inicializa los controles de órbita de la cámara.
 * Registra eventos de mouse en el canvas del renderer.
 *
 * @param renderer - Renderer de Three.js
 * @param camera   - Cámara de la escena
 */
export function initOrbitControls(
  renderer: THREE.WebGLRenderer,
  camera: THREE.PerspectiveCamera
): void {
  const canvas = renderer.domElement;

  // Al presionar el mouse, activar modo arrastre
  canvas.addEventListener("mousedown", (e) => {
    mouse.isDown = true;
    mouse.lastX = e.clientX;
    mouse.lastY = e.clientY;
  });

  // Al soltar el mouse, desactivar modo arrastre
  canvas.addEventListener("mouseup", () => {
    mouse.isDown = false;
  });

  // Al mover el mouse, calcular delta y actualizar ángulos de órbita
  canvas.addEventListener("mousemove", (e) => {
    if (!mouse.isDown) return;

    const dx = e.clientX - mouse.lastX;
    const dy = e.clientY - mouse.lastY;

    // Sensibilidad de rotación
    orbit.theta -= dx * 0.005;
    orbit.phi   -= dy * 0.005;

    // Limitar la elevación para no pasar por los polos
    orbit.phi = Math.max(0.1, Math.min(Math.PI - 0.1, orbit.phi));

    mouse.lastX = e.clientX;
    mouse.lastY = e.clientY;

    updateCameraPosition(camera);
  });

  // Zoom con la rueda del mouse
  canvas.addEventListener("wheel", (e) => {
    orbit.radius += e.deltaY * 0.01;
    // Limitar zoom entre 3 y 30 unidades
    orbit.radius = Math.max(3, Math.min(30, orbit.radius));
    updateCameraPosition(camera);
  });

  // Posición inicial de la cámara
  updateCameraPosition(camera);
}

// --- EDITOR DE ESTANTES ---

/**
 * Inicializa el panel de edición de estantes.
 * Cuando el usuario selecciona un estante del dropdown,
 * puede modificar su posición (X, Y, Z) y tamaño (W, H, D)
 * con sliders que actualizan la escena en tiempo real.
 *
 * @param shelfMeshes - Array de todos los Mesh de estantes
 */
export function initShelfEditor(shelfMeshes: THREE.Mesh[]): void {
  const editor = document.getElementById("shelf-editor")!;

  // Construir el dropdown con todos los estantes
  const options = shelfMeshes
    .map((m) => {
      const d = m.userData as ShelfUserData;
      return `<option value="${m.name}">${m.name} - ${d.productName}</option>`;
    })
    .join("");

  editor.innerHTML = `
    <h3 class="section-title">🔧 Editar Estante</h3>
    <select id="shelf-select" class="shelf-select">${options}</select>

    <div class="slider-group">
      <label>Posición X: <span id="val-x">0</span></label>
      <input type="range" id="pos-x" min="-8" max="8" step="0.5" value="0">

      <label>Posición Y: <span id="val-y">0</span></label>
      <input type="range" id="pos-y" min="-3" max="3" step="0.5" value="0">

      <label>Posición Z: <span id="val-z">0</span></label>
      <input type="range" id="pos-z" min="-5" max="5" step="0.5" value="0">
    </div>

    <div class="slider-group">
      <label>Ancho: <span id="val-w">1.2</span></label>
      <input type="range" id="size-w" min="0.5" max="3" step="0.1" value="1.2">

      <label>Alto: <span id="val-h">2.0</span></label>
      <input type="range" id="size-h" min="0.5" max="4" step="0.1" value="2.0">

      <label>Profundidad: <span id="val-d">0.8</span></label>
      <input type="range" id="size-d" min="0.5" max="3" step="0.1" value="0.8">
    </div>
  `;

  /**
   * Obtiene el Mesh actualmente seleccionado en el dropdown.
   */
  function getSelectedMesh(): THREE.Mesh {
    const id = (document.getElementById("shelf-select") as HTMLSelectElement).value;
    return shelfMeshes.find((m) => m.name === id)!;
  }

  /**
   * Sincroniza los sliders con los valores actuales del estante seleccionado.
   * Se llama cada vez que el usuario cambia el dropdown.
   */
  function syncSliders(): void {
    const mesh = getSelectedMesh();

    // Sincronizar posición
    (document.getElementById("pos-x") as HTMLInputElement).value =
      String(mesh.position.x);
    (document.getElementById("pos-y") as HTMLInputElement).value =
      String(mesh.position.y);
    (document.getElementById("pos-z") as HTMLInputElement).value =
      String(mesh.position.z);

    document.getElementById("val-x")!.textContent = mesh.position.x.toFixed(1);
    document.getElementById("val-y")!.textContent = mesh.position.y.toFixed(1);
    document.getElementById("val-z")!.textContent = mesh.position.z.toFixed(1);

    // Sincronizar tamaño desde la geometría actual
    const geo = mesh.geometry as THREE.BoxGeometry;
    const w = geo.parameters.width.toFixed(1);
    const h = geo.parameters.height.toFixed(1);
    const d = geo.parameters.depth.toFixed(1);

    (document.getElementById("size-w") as HTMLInputElement).value = w;
    (document.getElementById("size-h") as HTMLInputElement).value = h;
    (document.getElementById("size-d") as HTMLInputElement).value = d;

    document.getElementById("val-w")!.textContent = w;
    document.getElementById("val-h")!.textContent = h;
    document.getElementById("val-d")!.textContent = d;
  }

  // Cambiar de estante en el dropdown sincroniza los sliders
  document.getElementById("shelf-select")!.addEventListener("change", syncSliders);

  // --- SLIDERS DE POSICIÓN ---

  document.getElementById("pos-x")!.addEventListener("input", (e) => {
    const val = parseFloat((e.target as HTMLInputElement).value);
    getSelectedMesh().position.x = val;
    document.getElementById("val-x")!.textContent = val.toFixed(1);
  });

  document.getElementById("pos-y")!.addEventListener("input", (e) => {
    const val = parseFloat((e.target as HTMLInputElement).value);
    getSelectedMesh().position.y = val;
    document.getElementById("val-y")!.textContent = val.toFixed(1);
  });

  document.getElementById("pos-z")!.addEventListener("input", (e) => {
    const val = parseFloat((e.target as HTMLInputElement).value);
    getSelectedMesh().position.z = val;
    document.getElementById("val-z")!.textContent = val.toFixed(1);
  });

  // --- SLIDERS DE TAMAÑO ---
  // Al cambiar el tamaño hay que reemplazar la geometría completa
  // porque BoxGeometry no es mutable después de crearse

  function resizeMesh(axis: "w" | "h" | "d", val: number): void {
    const mesh = getSelectedMesh();
    const geo = mesh.geometry as THREE.BoxGeometry;

    // Leer dimensiones actuales
    const w = axis === "w" ? val : geo.parameters.width;
    const h = axis === "h" ? val : geo.parameters.height;
    const d = axis === "d" ? val : geo.parameters.depth;

    // Reemplazar geometría (dispose libera memoria de la GPU)
    mesh.geometry.dispose();
    mesh.geometry = new THREE.BoxGeometry(w, h, d);

    document.getElementById(`val-${axis}`)!.textContent = val.toFixed(1);
  }

  document.getElementById("size-w")!.addEventListener("input", (e) => {
    resizeMesh("w", parseFloat((e.target as HTMLInputElement).value));
  });

  document.getElementById("size-h")!.addEventListener("input", (e) => {
    resizeMesh("h", parseFloat((e.target as HTMLInputElement).value));
  });

  document.getElementById("size-d")!.addEventListener("input", (e) => {
    resizeMesh("d", parseFloat((e.target as HTMLInputElement).value));
  });

  // Sincronizar al inicio con el primer estante
  syncSliders();
}
