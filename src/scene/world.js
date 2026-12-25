import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paint, box, cyl, cone } from '../geometry.js';

// ---------- Muelle, faro y cordilleras del horizonte ----------
// Lo estático va en dos mallas: la cercana y el horizonte.

// Cordillera: un cono deformado de forma continua, con crestas y barrancos
function ridge(x, z, radius, height, seed, hex) {
  const g = new THREE.ConeGeometry(radius, height, 40, 10);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const px = p.getX(i), py = p.getY(i), pz = p.getZ(i);
    const a = Math.atan2(pz, px);
    const k = 1 + 0.22 * Math.sin(a * 5 + seed) + 0.12 * Math.sin(a * 11 + py * 0.4 + seed);
    const peak = 1 + 0.18 * Math.sin(a * 3 + seed * 2) * (py / height + 0.5);
    p.setXYZ(i, px * k, (py + height / 2) * peak - height / 2, pz * k);
  }
  g.computeVertexNormals();
  g.scale(1.3, 1, 0.4);
  g.translate(x, height / 2 - 1.5, z);
  return paint(g, hex);
}

export function createWorld(scene) {
  const parts = [];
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

  // Faro y sus rocas (la barca colisiona con ellas en boat.js)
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

  // Cordilleras de horizonte alejadas para despejar el corredor de La Cueva del Rey
  const far = [
    ridge(-120, -265, 44, 24, 1.3, 0x2a3450),
    ridge(-68,  -310, 52, 34, 4.1, 0x333f5e),
    ridge(118,  -305, 58, 30, 2.6, 0x2a3450),
    ridge(162,  -255, 38, 20, 5.7, 0x333f5e),
  ];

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