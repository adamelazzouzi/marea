import * as THREE from 'three';
import { makeFishMesh } from '../fish.js';

// ---------- Retratos 3D de especies para el cuaderno ----------
// Un único WebGLRenderer offscreen compartido (192x108) que renderiza cada especie
// una sola vez y guarda el dataURL en caché. Si WebGL no está disponible, devuelve
// null y collection.js usa el respaldo SVG existente.

const W = 192;
const H = 108;
const portraitCache = new Map();

let unavailable = false;
let renderer = null;
let scene = null;
let camera = null;
let silhouetteMat = null;

const _box = new THREE.Box3();
const _size = new THREE.Vector3();
const _center = new THREE.Vector3();

function ensureRenderer() {
  if (unavailable) return false;
  if (renderer) return true;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: 'low-power',
    });
    renderer.setPixelRatio(1);
    renderer.setSize(W, H, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setClearColor(0x000000, 0);

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 30);

    // Iluminación de estudio: hemisférica + clave cálida + contraluz frío
    const hemi = new THREE.HemisphereLight(0xdaf0ff, 0x1a3040, 1.35);
    const key = new THREE.DirectionalLight(0xfff1d6, 2.35);
    key.position.set(2.4, 3.0, 4.2);
    const rim = new THREE.DirectionalLight(0x7cd8ff, 1.25);
    rim.position.set(-2.8, 1.6, -2.5);
    const fill = new THREE.DirectionalLight(0x9ac6da, 0.7);
    fill.position.set(-1.5, -2.0, 2.2);
    scene.add(hemi, key, rim, fill);

    silhouetteMat = new THREE.MeshStandardMaterial({
      color: 0x1f303c,
      emissive: 0x0b1620,
      emissiveIntensity: 0.45,
      roughness: 0.85,
      metalness: 0.05,
      side: THREE.DoubleSide,
    });
    return true;
  } catch {
    unavailable = true;
    return false;
  }
}

export function getFishPortrait(id, caught = true) {
  const key = `${id}:${caught ? 1 : 0}`;
  if (portraitCache.has(key)) return portraitCache.get(key);
  if (!ensureRenderer()) return null;

  let mesh = null;
  try {
    mesh = makeFishMesh(id);
    if (!caught) mesh.material = silhouetteMat;

    // Leve giro tres cuartos para mostrar volumen anatómico y aletas
    mesh.rotation.set(0.06, -0.22, 0.03);
    scene.add(mesh);
    mesh.updateMatrixWorld(true);

    _box.setFromObject(mesh);
    _box.getSize(_size);
    _box.getCenter(_center);

    mesh.position.sub(_center);
    mesh.updateMatrixWorld(true);

    const fov = THREE.MathUtils.degToRad(camera.fov);
    const aspect = W / H;
    const fitH = _size.y / (2 * Math.tan(fov / 2));
    const fitW = _size.x / (2 * Math.tan(fov / 2) * aspect);
    const dist = Math.max(fitH, fitW) * 1.28 + _size.z * 0.75;

    camera.position.set(0, 0, Math.max(dist, 0.6));
    camera.lookAt(0, 0, 0);

    renderer.render(scene, camera);
    const url = renderer.domElement.toDataURL('image/png');
    portraitCache.set(key, url);
    return url;
  } catch {
    return null;
  } finally {
    if (mesh) scene.remove(mesh);
  }
}

export function disposeFishPortraits() {
  portraitCache.clear();
  if (silhouetteMat) {
    silhouetteMat.dispose();
    silhouetteMat = null;
  }
  if (renderer) {
    renderer.dispose();
    renderer = null;
  }
  scene = null;
  camera = null;
}
