import * as THREE from 'three';
import { paint, cyl, cone } from '../geometry.js';
import { HUT, heightAt, pathInfo } from './terrain.js';

// Generador con semilla FIJA: el bosque es "aleatorio" pero siempre el mismo
function rng(seed) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Todo sale del mismo generador: no cambiar el orden o cambia el mapa
export function createVegetation({ parts, circles, addShadow }) {
  // ---------- Vegetación y rocas (posiciones fijas para todos) ----------
  const rand = rng(20261223);
  const treeSpots = [];
  const clearOf = (x, z) => {
    if (heightAt(x, z) < 0.7) return false;
    if (Math.hypot(x - HUT.cx, z - HUT.cz) < 6.5) return false;
    if (pathInfo(x, z).d < 2.2) return false;
    if (Math.abs(x) < 2.4 && z < 15.5) return false;
    return treeSpots.every((t) => Math.hypot(t.x - x, t.z - z) > 2.6);
  };
  for (let i = 0; i < 400 && treeSpots.length < 24; i++) {
    const x = -32 + rand() * 64, z = 16 + rand() * 44;
    if (!clearOf(x, z)) continue;
    const s = 0.8 + rand() * 0.7, g = heightAt(x, z);
    treeSpots.push({ x, z });
    cyl(parts, 0.09 * s, 0.15 * s, 1.1 * s, 0x6a4a30, x, g + 0.55 * s, z, 7);
    cone(parts, 1.0 * s, 1.6 * s, 0x2f6a3a, x, g + 1.6 * s, z, 8);
    cone(parts, 0.78 * s, 1.35 * s, 0x3a7a44, x, g + 2.5 * s, z, 8);
    cone(parts, 0.5 * s, 1.0 * s, 0x2f6a3a, x, g + 3.3 * s, z, 8);
    circles.push({ x, z, r: 0.32 * s });
    addShadow(x, z, 0.9 * s);
  }
  // dos palmeras en la playa, inclinadas hacia el mar
  for (const [px, pz, lean] of [[-5.5, 16.2, 0.16], [8.0, 18.0, -0.12]]) {
    const g = heightAt(px, pz);
    let ty = g, tx = px;
    for (let k = 0; k < 3; k++) {
      const seg = new THREE.CylinderGeometry(0.09 - k * 0.015, 0.11 - k * 0.015, 0.9, 7);
      seg.rotateZ(lean);
      tx += Math.sin(lean) * 0.45; ty += 0.82;
      seg.translate(tx, ty - 0.4, pz);
      parts.push(paint(seg, 0x8a6a4a));
    }
    for (let f = 0; f < 6; f++) {
      const a = (f / 6) * Math.PI * 2;
      const fr = new THREE.BoxGeometry(1.7, 0.04, 0.4);
      fr.translate(0.85, 0, 0);
      fr.rotateZ(-0.45);
      fr.rotateY(a);
      fr.translate(tx, ty + 0.15, pz);
      parts.push(paint(fr, 0x3f8a4a));
    }
    circles.push({ x: px, z: pz, r: 0.22 });
    addShadow(px, pz, 0.8);
  }
  for (let i = 0; i < 10; i++) {
    const x = -28 + rand() * 56, z = 18 + rand() * 40;
    if (heightAt(x, z) < 0.7 || Math.hypot(x - HUT.cx, z - HUT.cz) < 5.5 || pathInfo(x, z).d < 1.8) continue;
    const s = 0.4 + rand() * 0.5, g = heightAt(x, z);
    const b = new THREE.SphereGeometry(s, 8, 6);
    b.scale(1, 0.7, 1);
    b.translate(x, g + s * 0.4, z);
    parts.push(paint(b, rand() > 0.5 ? 0x3a7a44 : 0x4d8544));
    addShadow(x, z, s * 0.9);
  }
  for (let i = 0; i < 12; i++) {
    const x = -30 + rand() * 60, z = 15 + rand() * 46;
    if (heightAt(x, z) < 0.25 || Math.hypot(x - HUT.cx, z - HUT.cz) < 6 || pathInfo(x, z).d < 1.8) continue;
    const s = 0.35 + rand() * 0.75, g = heightAt(x, z);
    const r = new THREE.DodecahedronGeometry(s, 0);
    r.scale(1, 0.65, 1);
    r.rotateY(rand() * 6);
    r.translate(x, g + s * 0.3, z);
    parts.push(paint(r, 0x7a8088));
    if (s > 0.55) { circles.push({ x, z, r: s * 0.8 }); addShadow(x, z, s); }
  }
  for (let i = 0; i < 80; i++) {
    const x = -30 + rand() * 60, z = 15 + rand() * 46;
    const g = heightAt(x, z);
    if (g < 0.65 || pathInfo(x, z).d < 1.1 || Math.hypot(x - HUT.cx, z - HUT.cz) < 4.5) continue;
    for (let k = 0; k < 3; k++) {
      const t = new THREE.ConeGeometry(0.05, 0.3 + rand() * 0.15, 4);
      t.rotateZ((rand() - 0.5) * 0.5);
      t.translate(x + (rand() - 0.5) * 0.25, g + 0.14, z + (rand() - 0.5) * 0.25);
      parts.push(paint(t, rand() > 0.5 ? 0x5f9a52 : 0x6faa5e));
    }
  }
}