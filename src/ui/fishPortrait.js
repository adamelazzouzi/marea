import * as THREE from 'three';
import { makeFishMesh } from '../fish.js';

// ---------- Retratos 3D de especies para el cuaderno ----------
// Renderiza cada especie una sola vez con un WebGLRenderer offscreen temporal (192x108),
// cachea el dataURL y libera el contexto WebGL tras una breve pausa de inactividad para
// no mantener un segundo contexto GPU abierto permanentemente.

const W = 192;
const H = 108;
const IDLE_RELEASE_MS = 1500;
const portraitCache = new Map();

let unavailable = false;
let renderer = null;
let scene = null;
let camera = null;
let silhouetteMat = null;
let releaseTimer = 0;

const _box = new THREE.Box3();
const _size = new THREE.Vector3();
const _center = new THREE.Vector3();

function releaseRenderer() {
  if (releaseTimer) {
    clearTimeout(releaseTimer);
    releaseTimer = 0;
  }
  if (!renderer) return;
  try {
    const gl = renderer.getContext?.();
    silhouetteMat?.dispose?.();
    renderer.dispose();
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    // Si el navegador ya descartó el contexto, no hacemos nada
  }
  renderer = null;
  scene = null;
  camera = null;
  silhouetteMat = null;
}

function scheduleRelease() {
  if (releaseTimer) clearTimeout(releaseTimer);
  releaseTimer = setTimeout(releaseRenderer, IDLE_RELEASE_MS);
}

function ensureRenderer() {
  if (unavailable) return false;
  if (renderer) return true;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      renderer = null;
      scene = null;
      camera = null;
      silhouetteMat = null;
    }, { once: true });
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
    scheduleRelease();
    return url;
  } catch {
    releaseRenderer();
    return null;
  } finally {
    if (mesh && scene) scene.remove(mesh);
  }
}

export function releaseFishPortraitContext() {
  releaseRenderer();
}
