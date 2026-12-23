import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paint, box, cyl, cone } from '../geometry.js';

// ---------- Muelle, faro, rocas, montañas y el mar con personalidad ----------
// Lo estático va en dos mallas: la cercana y el horizonte.
export function createWorld(scene) {
  const parts = [];
  const far = [];   // horizonte: niebla suavizada para que no desaparezca
  const WOOD_A = 0x8a6a4a, WOOD_B = 0x7a5c3e, POST = 0x5f4a34;
  for (let i = 0; i < 10; i++) {
    box(parts, 2.6, 0.12, 0.86, i % 2 ? WOOD_A : WOOD_B, 0, 0.55, 13.1 - i * 0.94);
  }
  for (const z of [5.0, 8.5, 12.0]) {
    cyl(parts, 0.09, 0.11, 2.6, POST, -1.2, -0.6, z, 8);
    cyl(parts, 0.09, 0.11, 2.6, POST, 1.2, -0.6, z, 8);
  }
  cyl(parts, 0.045, 0.055, 1.9, POST, -1.15, 1.5, 5.2, 8);
  box(parts, 0.2, 0.05, 0.2, 0x3a3226, -1.15, 2.5, 5.2);
  cyl(parts, 0.16, 0.13, 0.26, 0x1d6a7a, 0.95, 0.74, 10.8, 12);
  box(parts, 0.5, 0.42, 0.5, 0x9a7a52, -0.85, 0.82, 11.6);
  const rope = new THREE.TorusGeometry(0.14, 0.045, 6, 14);
  rope.rotateX(Math.PI / 2);
  rope.translate(0.7, 0.64, 9.6);
  parts.push(paint(rope, 0xb8a070));
  for (const [x, y, z, s] of [[-24, -0.4, -30, 3], [-21, -0.5, -27, 2.2], [-27, -0.6, -33, 2.6]]) {
    const g = new THREE.DodecahedronGeometry(s, 0);
    g.scale(1, 0.55, 1);
    g.translate(x, y, z);
    parts.push(paint(g, 0x3a4254));
  }
  cyl(parts, 1.0, 1.35, 7, 0xe8e4dc, -24, 3.6, -30, 14);
  cyl(parts, 1.18, 1.24, 1.0, 0xc84a3c, -24, 2.1, -30, 14);
  cyl(parts, 1.06, 1.12, 1.0, 0xc84a3c, -24, 5.2, -30, 14);
  cyl(parts, 1.3, 1.3, 0.16, 0x2a3040, -24, 7.15, -30, 14);
  cone(parts, 0.95, 0.85, 0xc84a3c, -24, 8.5, -30, 14);

  // ---------- El mar con personalidad ----------
  // Todo decorativo y fuera del canal de la barca.
  const ROCK_SEA = 0x3a4254, SAND_ISLE = 0xc9b98a, ISLE_GRASS = 0x4d8544, WRECK = 0x5a4632;
  // pitones emergiendo a media distancia
  for (const [x, z, r, h] of [[35, -85, 3, 7], [-28, -75, 2.4, 5.5], [55, -60, 2.8, 6]]) {
    const g = new THREE.DodecahedronGeometry(r, 0);
    g.scale(0.7, (h / r) * 0.5, 0.7);
    g.translate(x, h * 0.35, z);
    parts.push(paint(g, ROCK_SEA));
  }
  // islotes bajos de arena
  for (const [x, z, r] of [[48, -110, 6], [-45, -105, 5]]) {
    const g = new THREE.CylinderGeometry(r * 0.7, r, 1.2, 9);
    g.translate(x, 0.3, z);
    far.push(paint(g, SAND_ISLE));
  }
  // una palmera en el islote grande
  {
    const px = 48, pz = -110;
    let ty = 1.5, tx = px;
    for (let k = 0; k < 3; k++) {
      const seg = new THREE.CylinderGeometry(0.09 - k * 0.015, 0.11 - k * 0.015, 0.9, 7);
      seg.rotateZ(0.14);
      tx += Math.sin(0.14) * 0.45; ty += 0.82;
      seg.translate(tx, ty - 0.4, pz);
      far.push(paint(seg, 0x8a6a4a));
    }
    for (let f = 0; f < 6; f++) {
      const a = (f / 6) * Math.PI * 2;
      const fr = new THREE.BoxGeometry(1.7, 0.04, 0.4);
      fr.translate(0.85, 0, 0);
      fr.rotateZ(-0.45);
      fr.rotateY(a);
      fr.translate(tx, ty + 0.15, pz);
      far.push(paint(fr, ISLE_GRASS));
    }
  }
  // islas lejanas en el horizonte
  const isle = new THREE.ConeGeometry(30, 9, 8);
  isle.scale(1.4, 1, 0.6);
  isle.translate(10, 2, -150);
  far.push(paint(isle, 0x2a3450));
  const isle2 = new THREE.ConeGeometry(22, 6, 7);
  isle2.scale(1.2, 1, 0.5);
  isle2.translate(85, 1.5, -140);
  far.push(paint(isle2, 0x2a3450));
  // pecio junto al caladero: un casco hundido y un mástil
  const hull = new THREE.BoxGeometry(2.2, 0.9, 5);
  hull.rotateZ(0.18); hull.rotateY(0.5);
  hull.translate(21, 0.35, -50);
  parts.push(paint(hull, WRECK));
  const mast = new THREE.CylinderGeometry(0.08, 0.1, 3.2, 6);
  mast.rotateZ(0.3);
  mast.translate(21, 1.6, -50);
  parts.push(paint(mast, 0x4a3a28));
  // rocas de superficie cerca del caladero
  for (const [x, z, s] of [[24, -46, 1.2], [2, -60, 1.0], [22, -58, 0.9]]) {
    const g = new THREE.DodecahedronGeometry(s, 0);
    g.scale(1, 0.5, 1);
    g.translate(x, 0.15, z);
    parts.push(paint(g, ROCK_SEA));
  }
  // montañas al fondo
  for (const [x, z, r, h, hex] of [[-60, -170, 42, 20, 0x2a3450], [30, -175, 58, 26, 0x2a3450]]) {
    const g = new THREE.ConeGeometry(r, h, 7);
    g.scale(1, 1, 0.45);
    g.translate(x, h / 2 - 1, z);
    far.push(paint(g, hex));
  }

  const material = () => new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 0, specular: 0x000000 });
  scene.add(new THREE.Mesh(mergeGeometries(parts, false), material()));

  const farMat = material();
  farMat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <fog_fragment>', `
      #ifdef USE_FOG
        gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, smoothstep(fogNear, fogFar, vFogDepth) * 0.72);
      #endif
    `);
  };
  scene.add(new THREE.Mesh(mergeGeometries(far, false), farMat));
}