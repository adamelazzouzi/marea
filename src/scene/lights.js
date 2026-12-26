import * as THREE from 'three';

import { LIGHTHOUSE } from './world.js';

// ---------- Halo radial ----------
function makeGlow(colorHex, size) {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uStrength: { value: 0.5 },
    },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform vec3 uColor; uniform float uStrength; varying vec2 vUv;
      void main(){
        float d = length(vUv - 0.5) * 2.0;
        if (d >= 1.0) discard;
        // Núcleo cálido con corona suave (evita sensación de círculo plano)
        float core = exp(-d * d * 9.0) * 0.65;
        float halo = pow(max(1.0 - d, 0.0001), 2.3) * 0.65;
        float a = (core + halo) * uStrength;
        gl_FragColor = vec4(uColor * (1.0 + core * 0.5), a);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
  mesh.renderOrder = 5;
  return mesh;
}

// ---------- Haz del faro volumétrico (sin bordes duros) ----------
const BEAM_LEN = 78;
function makeBeam() {
  const geo = new THREE.CylinderGeometry(0.42, 7.0, BEAM_LEN, 24, 1, true);
  geo.translate(0, -BEAM_LEN / 2 - 0.32, 0);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(0xffdfa6) },
      uOpacity: { value: 0 },
    },
    vertexShader: `
      varying float vAlong;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      void main(){
        vAlong = clamp((-position.y - 0.32) / ${BEAM_LEN.toFixed(1)}, 0.0, 1.0);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mv.xyz;
        vNormalV = normalMatrix * normal;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 uColor; uniform float uOpacity;
      varying float vAlong; varying vec3 vNormalV; varying vec3 vViewPos;
      void main(){
        // Atenuación longitudinal + borde suave Fresnel para ocultar la silueta del cono
        float along = pow(max(1.0 - vAlong, 0.0001), 1.65) * smoothstep(0.0, 0.035, vAlong);
        float nLen = dot(vNormalV, vNormalV);
        float vLen = dot(vViewPos, vViewPos);
        vec3 nDir = nLen > 1e-8 ? vNormalV * inversesqrt(nLen) : vec3(0.0, 0.0, 1.0);
        vec3 vDir = vLen > 1e-8 ? vViewPos * inversesqrt(vLen) : vec3(0.0, 0.0, 1.0);
        float edge = pow(max(abs(dot(nDir, vDir)), 0.0001), 1.75);
        float a = along * edge * uOpacity * 2.35;
        if (a <= 0.001) discard;
        vec3 col = mix(vec3(0.95, 0.78, 0.50), vec3(1.0, 0.95, 0.82), pow(max(1.0 - vAlong, 0.0001), 2.4));
        gl_FragColor = vec4(col * uColor * a, a);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = Math.PI / 2;
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;

  // Haz opuesto más tenue para dar equilibrio clásico de faro costero
  const backMesh = new THREE.Mesh(geo, mat);
  backMesh.rotation.x = -Math.PI / 2;
  backMesh.scale.set(0.72, 0.65, 0.72);
  backMesh.frustumCulled = false;
  backMesh.renderOrder = 4;

  const group = new THREE.Group();
  group.add(mesh, backMesh);
  return { group, mat, optic: null };
}

export function createLights(scene) {
  // ---------- Lámparas y halos ----------
  const lampMat = new THREE.MeshLambertMaterial({ color: 0xffc86e, emissive: 0xffb347, emissiveIntensity: 1.9 });
  const pierLamp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.16), lampMat);
  pierLamp.position.set(-1.15, 2.36, 5.2);
  scene.add(pierLamp);

  // Farol de la puerta y ventanas iluminadas del faro (comparten lampMat)
  const doorLamp = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.16, 0.10), lampMat);
  doorLamp.position.set(...LIGHTHOUSE.doorLampPos);
  scene.add(doorLamp);
  for (const w of LIGHTHOUSE.windows) {
    const pane = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.40, 0.04), lampMat);
    pane.position.set(w.x, w.y, w.z);
    pane.rotation.y = w.angle;
    scene.add(pane);
  }

  // Óptica Fresnel giratoria dentro de la linterna
  const lightLampMat = lampMat.clone();
  const lanternPos = new THREE.Vector3(LIGHTHOUSE.x, LIGHTHOUSE.lanternY, LIGHTHOUSE.z);
  const lightLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.56, 14), lightLampMat);
  lightLamp.position.copy(lanternPos);
  scene.add(lightLamp);

  const glowPier = makeGlow(0xffb858, 1.8);
  glowPier.position.copy(pierLamp.position);

  // OPTIMIZACIÓN iGPU: FrontSide en vez de DoubleSide.
  const glowLight = makeGlow(0xffcf7a, 8.8);
  glowLight.material.side = THREE.FrontSide;
  glowLight.position.copy(lanternPos);
  scene.add(glowPier, glowLight);

  // ---------- Haz y aros Fresnel giratorios ----------
  const beam = makeBeam();
  beam.group.position.copy(lanternPos);
  const optic = new THREE.Group();
  optic.position.copy(lanternPos);
  const brassMat = new THREE.MeshPhongMaterial({ color: 0xc99c47, specular: 0xffe4a0, shininess: 65 });
  const topRing = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.032, 6, 18), brassMat);
  topRing.rotation.x = Math.PI / 2;
  topRing.position.y = 0.28;
  const botRing = topRing.clone();
  botRing.position.y = -0.28;
  optic.add(topRing, botRing);
  // Dos lentes dióptricas opuestas orientadas con los haces (-Z y +Z)
  for (const dir of [-1, 1]) {
    const lensRing = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.032, 8, 16), brassMat);
    lensRing.position.z = dir * 0.42;
    const lensInner = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.022, 6, 14), lightLampMat);
    lensInner.position.z = dir * 0.43;
    const bullseye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), lightLampMat);
    bullseye.scale.set(1, 1, 0.45);
    bullseye.position.z = dir * 0.44;
    optic.add(lensRing, lensInner, bullseye);
  }
  beam.optic = optic;
  scene.add(optic, beam.group);
  return { lampMat, lightLampMat, glowPier, glowLight, beam };
}