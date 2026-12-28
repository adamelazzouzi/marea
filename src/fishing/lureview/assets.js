import * as THREE from 'three';

// ---------- Geometrías, paletas y pools de efectos para la vista de señuelo ----------
export const LURE_FX = {
  cucharilla:  0xffdf7a,
  vinilo:      0x70eaff,
  popper:      0xf0fbff,
  luminoso:    0x7dffc4,
  calamar_lum: 0xd06bff,
  jig_abisal:  0xc86bff,
};

export const FISH_TINTS = [0x071a26, 0x0a212e, 0x0b1f22, 0x101c28, 0x082330, 0x13201e];
export const ABYSS_FISH_TINTS = [0x2a1545, 0x1d294a, 0x351748, 0x1c344d, 0x2f1b4e, 0x221f46];

export function makeFishBodyGeo() {
  const s = new THREE.Shape([
    new THREE.Vector2(0.56, 0),
    new THREE.Vector2(0.36, 0.14),
    new THREE.Vector2(0.06, 0.19),
    new THREE.Vector2(-0.24, 0.13),
    new THREE.Vector2(-0.46, 0.055),
    new THREE.Vector2(-0.46, -0.055),
    new THREE.Vector2(-0.24, -0.13),
    new THREE.Vector2(0.06, -0.19),
    new THREE.Vector2(0.36, -0.14),
  ]);
  const geo = new THREE.ShapeGeometry(s);
  geo.rotateX(-Math.PI / 2);
  return geo;
}

export function makePecGeo() {
  const s = new THREE.Shape([
    new THREE.Vector2(0.18, 0.16),
    new THREE.Vector2(0.01, 0.34),
    new THREE.Vector2(-0.08, 0.14),
  ]);
  const g1 = new THREE.ShapeGeometry(s);
  g1.rotateX(-Math.PI / 2);
  return g1;
}

export function makeTailGeo() {
  const s = new THREE.Shape([
    new THREE.Vector2(0, 0.052),
    new THREE.Vector2(-0.34, 0.19),
    new THREE.Vector2(-0.21, 0),
    new THREE.Vector2(-0.34, -0.19),
    new THREE.Vector2(0, -0.052),
  ]);
  const geo = new THREE.ShapeGeometry(s);
  geo.rotateX(-Math.PI / 2);
  return geo;
}

export function makeGlintGeo() {
  const pts = [];
  const inner = 0.14, outer = 0.85;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const r = i % 2 === 0 ? outer : inner;
    pts.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r));
  }
  const geo = new THREE.ShapeGeometry(new THREE.Shape(pts));
  geo.rotateX(-Math.PI / 2);
  return geo;
}

export function makeTrenchTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 63);
  g.addColorStop(0.0, 'rgba(5, 2, 13, 0.84)');
  g.addColorStop(0.55, 'rgba(9, 4, 24, 0.70)');
  g.addColorStop(0.84, 'rgba(14, 6, 34, 0.36)');
  g.addColorStop(1.0, 'rgba(14, 6, 34, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createFishSilhouettes(scene, count = 6) {
  const bodyGeo = makeFishBodyGeo();
  const pecGeo = makePecGeo();
  const tailGeo = makeTailGeo();
  const telGeo = new THREE.RingGeometry(0.76, 0.9, 28).rotateX(-Math.PI / 2);
  const fish = [];

  for (let i = 0; i < count; i++) {
    const root = new THREE.Group();
    const bodyMat = new THREE.MeshBasicMaterial({
      color: FISH_TINTS[i % FISH_TINTS.length],
      transparent: true, opacity: 0.66, depthWrite: false, side: THREE.DoubleSide,
    });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    const pecL = new THREE.Mesh(pecGeo, bodyMat);
    const pecR = new THREE.Mesh(pecGeo, bodyMat);
    pecR.scale.z = -1;
    const tailPivot = new THREE.Group();
    tailPivot.position.set(-0.43, 0, 0);
    const tail = new THREE.Mesh(tailGeo, bodyMat);
    tailPivot.add(tail);

    const telMat = new THREE.MeshBasicMaterial({
      color: 0x5be4ff, transparent: true, opacity: 0, depthWrite: false,
      side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    });
    const telRing = new THREE.Mesh(telGeo, telMat);
    telRing.position.y = -0.01;
    telRing.renderOrder = 1;

    body.renderOrder = 2;
    pecL.renderOrder = 2;
    pecR.renderOrder = 2;
    tail.renderOrder = 2;
    root.add(telRing, body, pecL, pecR, tailPivot);

    const lenScale = 1.0 + Math.random() * 0.68;
    const wRatio = 0.94 + Math.random() * 0.16;
    root.scale.set(lenScale, 1, lenScale * wRatio);
    root.visible = false;
    scene.add(root);

    fish.push({
      mesh: root, tailPivot, telRing, telMat, bodyMat,
      size: lenScale, wRatio,
      pos: new THREE.Vector3(), vel: new THREE.Vector3(),
      swimPhase: Math.random() * Math.PI * 2,
      interest: 0, dart: false, dartT: 0,
      wanderT: Math.random() * 2, curYaw: 0,
    });
  }
  return fish;
}

export function createRingPool(scene, { count, inner, outer, segments, color, renderOrder, maxAge, maxScale }) {
  const geo = new THREE.RingGeometry(inner, outer, segments).rotateX(-Math.PI / 2);
  const items = [];
  for (let i = 0; i < count; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color, transparent: true, opacity: 0, depthWrite: false,
      side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = renderOrder;
    mesh.visible = false;
    scene.add(mesh);
    items.push({ mesh, mat, pos: new THREE.Vector3(), age: 1, maxAge, maxScale });
  }
  return items;
}
