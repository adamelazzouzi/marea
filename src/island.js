import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { WORLD } from './config.js';
import { createTerrain, groundAt, surfaceAt, CAMPFIRE } from './island/terrain.js';
import { createHut } from './island/hut.js';
import { createProps } from './island/props.js';
import { createVegetation } from './island/vegetation.js';

// ---------- La isla ----------
// Un mapa ÚNICO: nada de semillas variables. La altura del terreno sale de constantes,
// así que es idéntica para todo el mundo y en toda partida. La misma función
// analítica que dibuja el terreno sirve de colisión: los pies pisan lo que se ve.
// Todo lo estático se fusiona en UNA malla con colores en los vértices.

// Chispas de la hoguera y luciérnagas nocturnas en un solo draw call
function createAtmospherePoints(scene) {
  const SPARKS = 14;
  const FIREFLIES = 24;
  const total = SPARKS + FIREFLIES;
  const pos = new Float32Array(total * 3);
  const kind = new Float32Array(total);
  const phase = new Float32Array(total);
  const speed = new Float32Array(total);
  const radius = new Float32Array(total);

  let s = 918273;
  const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };

  const fireY = groundAt(CAMPFIRE.x, CAMPFIRE.z) + 0.35;
  for (let i = 0; i < SPARKS; i++) {
    pos[i * 3] = CAMPFIRE.x;
    pos[i * 3 + 1] = fireY;
    pos[i * 3 + 2] = CAMPFIRE.z;
    kind[i] = 0;
    phase[i] = rnd();
    speed[i] = 0.28 + rnd() * 0.24;
    radius[i] = 0.14 + rnd() * 0.26;
  }

  for (let i = SPARKS; i < total; i++) {
    const x = -16 + rnd() * 30;
    const z = 16 + rnd() * 20;
    const g = groundAt(x, z);
    pos[i * 3] = x;
    pos[i * 3 + 1] = Math.max(g, 0.7) + 0.8 + rnd() * 1.4;
    pos[i * 3 + 2] = z;
    kind[i] = 1;
    phase[i] = rnd() * 6.283;
    speed[i] = 0.35 + rnd() * 0.55;
    radius[i] = 0.65 + rnd() * 1.1;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aKind', new THREE.BufferAttribute(kind, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
  geo.setAttribute('aSpeed', new THREE.BufferAttribute(speed, 1));
  geo.setAttribute('aRadius', new THREE.BufferAttribute(radius, 1));

  const uniforms = { uTime: { value: 0 }, uNight: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      attribute float aKind, aPhase, aSpeed, aRadius;
      uniform float uTime, uNight;
      varying float vAlpha;
      varying float vKind;
      void main() {
        vec3 p = position;
        vKind = aKind;
        if (aKind < 0.5) {
          float life = fract(uTime * aSpeed + aPhase);
          float ang = aPhase * 6.283 + life * 7.0 + uTime * 0.8;
          p.x += cos(ang) * aRadius * (0.4 + life * 1.4) + life * 0.35;
          p.z += sin(ang) * aRadius * (0.4 + life * 1.4);
          p.y += life * 2.25;
          vAlpha = sin(life * 3.14159) * (0.55 + 0.45 * uNight);
        } else {
          p.x += sin(uTime * aSpeed * 0.6 + aPhase) * aRadius;
          p.z += cos(uTime * aSpeed * 0.5 + aPhase * 1.3) * aRadius;
          p.y += sin(uTime * aSpeed * 0.9 + aPhase * 0.7) * 0.35;
          float blink = 0.35 + 0.65 * pow(clamp(0.5 + 0.5 * sin(uTime * (1.2 + aSpeed) + aPhase * 2.0), 0.0001, 1.0), 2.0);
          vAlpha = smoothstep(0.08, 0.55, uNight) * blink;
        }
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float dist = max(-mv.z, 0.1);
        float baseSize = aKind < 0.5 ? 28.0 : 34.0;
        gl_PointSize = clamp(baseSize / dist, 1.6, 9.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      varying float vAlpha;
      varying float vKind;
      void main() {
        if (vAlpha <= 0.004) discard;
        float d = length(gl_PointCoord - 0.5);
        float soft = smoothstep(0.5, 0.05, d);
        vec3 col = vKind < 0.5 ? vec3(1.0, 0.58, 0.16) : vec3(0.88, 1.0, 0.45);
        gl_FragColor = vec4(col * soft * vAlpha, soft * vAlpha);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 5;
  scene.add(points);
  return uniforms;
}

export function createIsland(scene, camera) {
  const circles = [];   // { x, z, r }
  const boxes = [];     // { x0, z0, x1, z1 }
  const segments = [];  // { ax, az, bx, bz, r }
  const parts = [];
  const shadows = [];
  const addShadow = (x, z, r, stretch = 1) => {
    const g = new THREE.CircleGeometry(r, 14);
    g.scale(1, stretch, 1);
    g.rotateX(-Math.PI / 2);
    g.translate(x, groundAt(x, z) + 0.02, z);
    shadows.push(g);
  };
  const ctx = { parts, circles, boxes, segments, addShadow };
  const seat = WORLD.seat;

  createTerrain(scene);
  const { windowMat, lanternMat, hutLight } = createHut(scene, ctx);
  const { chairRod, pathLampMat, campfireLight, flameGroup, flameUniforms, emberMat, smokeOrigins } = createProps(scene, ctx);
  createVegetation(ctx, scene);

  // OPTIMIZACIÓN: Phong mate con grano procedural (sin balanceo por viento) para madera, piedra y corteza.
  const staticMat = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 0, specular: 0x000000 });
  staticMat.userData.grain = true;
  const staticMesh = new THREE.Mesh(mergeGeometries(parts, false), staticMat);
  scene.add(staticMesh);

  // Color 0x081420 requerido por scene/detail.js para ocultar sombras falsas cuando hay sombra real
  const shadowMesh = new THREE.Mesh(
    mergeGeometries(shadows, false),
    new THREE.MeshBasicMaterial({ color: 0x081420, transparent: true, opacity: 0.24, depthWrite: false })
  );
  shadowMesh.renderOrder = 1;
  scene.add(shadowMesh);

  // ---------- Humo suave radial de la chimenea y la hoguera ----------
  const smokeCanvas = document.createElement('canvas');
  smokeCanvas.width = 64; smokeCanvas.height = 64;
  const sCtx = smokeCanvas.getContext('2d');
  const sGrad = sCtx.createRadialGradient(32, 32, 2, 32, 32, 31);
  sGrad.addColorStop(0.0, 'rgba(225,228,234,0.85)');
  sGrad.addColorStop(0.5, 'rgba(210,215,224,0.38)');
  sGrad.addColorStop(1.0, 'rgba(200,206,216,0)');
  sCtx.fillStyle = sGrad;
  sCtx.fillRect(0, 0, 64, 64);
  const smokeTex = new THREE.CanvasTexture(smokeCanvas);
  smokeTex.colorSpace = THREE.SRGBColorSpace;
  const smokeGeo = new THREE.PlaneGeometry(0.95, 0.95);
  const smokePuffs = [];
  for (const origin of smokeOrigins) {
    for (let i = 0; i < 4; i++) {
      const mat = new THREE.MeshBasicMaterial({
        map: smokeTex,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(smokeGeo, mat);
      mesh.renderOrder = 3;
      scene.add(mesh);
      smokePuffs.push({ mesh, mat, origin, offset: i / 4 });
    }
  }

  const atmosUniforms = createAtmospherePoints(scene);

  // ---------- Baliza de la silla ----------
  // Un halo dorado que flota sobre la silla SOLO mientras caminas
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
    segments,
    setRodTaken(v) { chairRod.visible = !v; },
    setBeacon(v) { beacon.visible = v; },
    update(t, night, lamp) {
      const flicker = 1 + Math.sin(t * 9.1) * 0.07 + Math.sin(t * 21.3) * 0.03;
      const fireFlick = 1 + Math.sin(t * 11.7) * 0.14 + Math.sin(t * 23.1) * 0.06;

      windowMat.emissiveIntensity = lamp * 0.55 * flicker;
      lanternMat.emissiveIntensity = lamp * 0.9 * flicker;
      pathLampMat.emissiveIntensity = lamp * 0.85 * flicker;
      hutLight.intensity = (0.12 + night * 1.5) * flicker;

      // animación de la hoguera volumétrica
      emberMat.emissiveIntensity = (0.95 + night * 1.1) * fireFlick;
      campfireLight.intensity = (0.45 + night * 2.4) * fireFlick;
      flameUniforms.uTime.value = t;
      flameUniforms.uNight.value = night;
      flameGroup.scale.set(
        0.95 + Math.sin(t * 9.3) * 0.05,
        0.92 + Math.sin(t * 11.7) * 0.1 + Math.sin(t * 23.0) * 0.04,
        0.95 + Math.cos(t * 8.4) * 0.05
      );

      // humo ascendente con deriva de brisa
      for (const s of smokePuffs) {
        const life = (t * 0.18 + s.origin.phase + s.offset) % 1;
        const sc = s.origin.scale * (0.55 + life * 1.9);
        s.mesh.position.set(
          s.origin.x + life * 1.35 + Math.sin(t * 0.9 + s.offset * 6.0) * 0.18,
          s.origin.y + life * 2.8,
          s.origin.z + life * 0.45 + Math.cos(t * 0.7 + s.offset * 5.0) * 0.12
        );
        s.mesh.scale.set(sc, sc, sc);
        s.mesh.lookAt(camera.position);
        s.mat.opacity = Math.sin(life * Math.PI) * (0.18 - night * 0.05);
      }

      atmosUniforms.uTime.value = t;
      atmosUniforms.uNight.value = night;

      if (beacon.visible) {
        beacon.position.set(seat.x, 2.35 + Math.sin(t * 1.6) * 0.12, seat.z);
        beacon.lookAt(camera.position);
        beaconMat.uniforms.uStrength.value = 0.3 + 0.18 * Math.sin(t * 2.2);
      }
    },
  };
}