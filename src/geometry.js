import * as THREE from 'three';

// ---------- Geometría común ----------
// Piezas con color en los vértices, listas para fusionar en una sola malla.

// mergeGeometries exige que todas las piezas tengan los mismos atributos
function ensureAttrs(geometry) {
  const count = geometry.attributes.position.count;
  if (!geometry.attributes.uv) geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  if (!geometry.attributes.color) geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(count * 3).fill(1), 3));
  if (!geometry.index) {
    const idx = [];
    for (let i = 0; i < count; i++) idx.push(i);
    geometry.setIndex(idx);
  }
  return geometry;
}

export function paint(geometry, hex) {
  ensureAttrs(geometry);
  const c = new THREE.Color(hex);
  const count = geometry.attributes.position.count;
  const data = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) { data[i * 3] = c.r; data[i * 3 + 1] = c.g; data[i * 3 + 2] = c.b; }
  geometry.setAttribute('color', new THREE.BufferAttribute(data, 3));
  return geometry;
}

export function box(parts, w, h, d, hex, x, y, z) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(x, y, z);
  parts.push(paint(g, hex));
}

export function cyl(parts, rT, rB, h, hex, x, y, z, seg = 8) {
  const g = new THREE.CylinderGeometry(rT, rB, h, seg);
  g.translate(x, y, z);
  parts.push(paint(g, hex));
}

export function cone(parts, r, h, hex, x, y, z, seg = 7) {
  const g = new THREE.ConeGeometry(r, h, seg);
  g.translate(x, y, z);
  parts.push(paint(g, hex));
}