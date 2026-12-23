import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { WORLD } from './config.js';
import { createTerrain, groundAt, surfaceAt } from './island/terrain.js';
import { createHut } from './island/hut.js';
import { createProps } from './island/props.js';
import { createVegetation } from './island/vegetation.js';

// ---------- La isla ----------
// Un mapa ÚNICO: nada de semillas. La altura del terreno sale de constantes,
// así que es idéntica para todo el mundo y en toda partida. La misma función
// analítica que dibuja el terreno sirve de colisión: los pies pisan lo que se ve.
// Todo lo estático se fusiona en UNA malla con colores en los vértices.
export function createIsland(scene, camera) {
  const circles = [];   // { x, z, r }
  const boxes = [];     // { x0, z0, x1, z1 }
  const parts = [];
  const shadows = [];
  const addShadow = (x, z, r, stretch = 1) => {
    const g = new THREE.CircleGeometry(r, 14);
    g.scale(1, stretch, 1);
    g.rotateX(-Math.PI / 2);
    g.translate(x, groundAt(x, z) + 0.02, z);
    shadows.push(g);
  };
  const ctx = { parts, circles, boxes, addShadow };
  const seat = WORLD.seat;
  // El orden importa: es el mismo en el que se construía antes
  createTerrain(scene);
  const { windowMat, lanternMat, hutLight } = createHut(scene, ctx);
  const { chairRod, pathLampMat } = createProps(scene, ctx);
  createVegetation(ctx);
  // OPTIMIZACIÓN: Phong mate en vez de Standard para toda la isla fusionada.
  const staticMesh = new THREE.Mesh(
    mergeGeometries(parts, false),
    new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 0, specular: 0x000000 })
  );
  scene.add(staticMesh);
  const shadowMesh = new THREE.Mesh(
    mergeGeometries(shadows, false),
    new THREE.MeshBasicMaterial({ color: 0x081420, transparent: true, opacity: 0.24, depthWrite: false })
  );
  shadowMesh.renderOrder = 1;
  scene.add(shadowMesh);

  // ---------- Baliza de la silla ----------
  // Un halo dorado que flota sobre la silla SOLO mientras caminas: es la forma
  // de encontrar el sitio de pesca desde cualquier punto de la isla.
  const beaconMat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(0xffd54a) }, uStrength: { value: 0.5 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform vec3 uColor; uniform float uStrength; varying vec2 vUv;
      void main(){
        float d = length(vUv - 0.5) * 2.0;
        float a = (1.0 - smoothstep(0.0, 1.0, d)) * uStrength;
        gl_FragColor = vec4(uColor, a);
        #include <colorspace_fragment>
      }`,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  });
  const beacon = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), beaconMat);
  beacon.renderOrder = 6;
  beacon.visible = false;
  scene.add(beacon);

  return {
    groundAt,
    surfaceAt,
    circles,
    boxes,
    setRodTaken(v) { chairRod.visible = !v; },
    setBeacon(v) { beacon.visible = v; },
    update(t, night, lamp) {
      const flicker = 1 + Math.sin(t * 9.1) * 0.07 + Math.sin(t * 21.3) * 0.03;
      windowMat.emissiveIntensity = lamp * 0.55 * flicker;
      lanternMat.emissiveIntensity = lamp * 0.9 * flicker;
      pathLampMat.emissiveIntensity = lamp * 0.8 * flicker;
      hutLight.intensity = (0.12 + night * 1.5) * flicker;
      if (beacon.visible) {
        beacon.position.set(seat.x, 2.35 + Math.sin(t * 1.6) * 0.12, seat.z);
        beacon.lookAt(camera.position);
        beaconMat.uniforms.uStrength.value = 0.3 + 0.18 * Math.sin(t * 2.2);
      }
    },
  };
}