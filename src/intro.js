import * as THREE from 'three';
import { WORLD, waveHeight } from './config.js';

// ---------- Ajustes rápidos ----------
const INTRO_DURATION = 36.0;   // Duración total de la intro (segundos)
const INTRO_START_SEC = 0;     // Segundo inicial de audio/musica-intro.ogg
const MUSIC_FADE_IN = 2.4;     // Fade-in de musica-intro.ogg
const MUSIC_FADE_OUT = 3.5;    // Fade-out hacia musica-juego.ogg antes de acabar
const BOAT_ARRIVE_END = 18.0;  // Cuándo termina de atracar la barca en el muelle
const SKIP_SHOW_AT = 1.4;      // Cuándo aparece el botón discreto "Saltar"

// Ruta curva por el centro exacto del canal libre de rocas (Mar Abierto -> canal -> muelle)
const BOAT_P0 = { x: 10.0, z: -52.0 };
const BOAT_P1 = { x: 16.5, z: -21.0 };
const BOAT_P2 = { x: WORLD.mooring.x, z: WORLD.mooring.z };

const CSS = `
#intro-overlay {
  position: fixed; inset: 0; z-index: 60;
  display: none; pointer-events: auto;
  overflow: hidden;
  font-family: Georgia, 'Times New Roman', serif;
  color: #f4efe4;
}
#intro-overlay.open { display: block; }
#intro-vignette {
  position: absolute; inset: 0; pointer-events: none;
  background:
    linear-gradient(180deg, rgba(4,9,16,.60) 0%, rgba(4,9,16,0) 24%, rgba(4,9,16,0) 64%, rgba(4,9,16,.74) 100%),
    radial-gradient(115% 88% at 50% 45%, rgba(0,0,0,0) 46%, rgba(4,9,16,.58) 100%);
}
#intro-bars::before, #intro-bars::after {
  content: ''; position: absolute; left: 0; right: 0; height: clamp(26px, 6.5vh, 66px);
  background: #04080f; pointer-events: none; opacity: .96;
}
#intro-bars::before { top: 0; }
#intro-bars::after  { bottom: 0; }
#intro-fade {
  position: absolute; inset: 0; pointer-events: none;
  background: #04080f; opacity: 1;
}
#intro-stage {
  position: absolute; inset: 0; pointer-events: none;
  display: flex; flex-direction: column; align-items: center; justify-content: flex-end;
  padding: 0 28px clamp(56px, 11.5vh, 112px);
  text-align: center;
  opacity: 0;
  will-change: opacity, transform;
}
#intro-stage.center { justify-content: center; padding-bottom: 0; }
.in-eyebrow {
  font-family: system-ui, -apple-system, sans-serif;
  font-size: 11px; letter-spacing: .38em; text-transform: uppercase;
  color: rgba(255, 213, 74, .92);
  text-shadow: 0 2px 16px rgba(0,0,0,.85);
  margin-bottom: 10px;
}
.in-title {
  margin: 0;
  font-size: clamp(48px, 10vw, 108px);
  font-weight: 400;
  letter-spacing: .30em;
  text-indent: .30em;
  color: #faf4e6;
  text-shadow: 0 8px 42px rgba(0,0,0,.78), 0 0 36px rgba(255,213,74,.22);
}
.in-line {
  margin: 0;
  max-width: 760px;
  font-size: clamp(20px, 3vw, 33px);
  font-weight: 400;
  font-style: italic;
  letter-spacing: .04em;
  line-height: 1.3;
  color: #f6f0e3;
  text-shadow: 0 3px 24px rgba(0,0,0,.88);
}
.in-rule {
  width: clamp(64px, 9vw, 128px); height: 1px;
  margin: 16px auto;
  background: linear-gradient(90deg, transparent, rgba(255,213,74,.86), transparent);
}
.in-sub {
  margin: 0;
  font-family: system-ui, -apple-system, sans-serif;
  font-size: 12.5px; letter-spacing: .24em; text-transform: uppercase;
  color: rgba(244,239,228,.82);
  text-shadow: 0 2px 16px rgba(0,0,0,.88);
}
#intro-skip {
  position: absolute; right: 26px; bottom: clamp(14px, 2.2vh, 22px); z-index: 3;
  background: transparent; border: none; padding: 6px 10px; cursor: pointer;
  font-family: system-ui, -apple-system, sans-serif;
  font-size: 11px; letter-spacing: .22em; text-transform: uppercase;
  color: rgba(244,239,228,.52);
  opacity: 0; pointer-events: none;
  transition: opacity .5s ease, color .2s ease;
}
#intro-skip.show { opacity: 1; pointer-events: auto; }
#intro-skip:hover { color: rgba(255,213,74,.95); }
#intro-skip:focus-visible { outline: 1px solid rgba(255,213,74,.7); outline-offset: 4px; }

/* Oculta el HUD mientras corre la intro */
body.in-intro #hud-left,
body.in-intro #hud-right,
body.in-intro #crosshair,
body.in-intro #prompt,
body.in-intro #resume,
body.in-intro #sail,
body.in-intro #rig-select,
body.in-intro #zone-chip,
body.in-intro #power,
body.in-intro #fight,
body.in-intro #hint,
body.in-intro #toasts,
body.in-intro #notices {
  opacity: 0 !important;
  pointer-events: none !important;
}
`;

// 7 planos coherentes (3 con el pescador visible en la barca + 4 estilo outro sobre la isla)
const SHOTS = [
  // ---- ACTO I: La travesía en barca (0.0 – 18.0 s) ----
  {
    t0: 0.0, t1: 6.2, mode: 'boatChase',
    eyebrow: 'Mar Abierto',
    line: 'Cuarenta años lejos de esta costa',
    center: false,
  },
  {
    t0: 6.2, t1: 12.2, mode: 'boatHeroFront',
    eyebrow: 'La travesía',
    line: 'Solo una vieja carta… y un mar lleno de leyendas',
    center: false,
  },
  {
    t0: 12.2, t1: 18.0, mode: 'boatSide',
    eyebrow: 'La cala',
    line: 'Todo vuelve a empezar aquí',
    center: false,
  },
  // ---- ACTO II: La isla (estilo outro, 18.0 – 31.6 s) ----
  {
    t0: 18.0, t1: 22.8, mode: 'cam',
    p0: [-14.0, 11.5, -42.0], p1: [-35.0, 13.5, -24.0],
    l0: [-24.0, 6.2, -30.0],  l1: [-19.0, 4.8, -18.0],
    eyebrow: 'El faro',
    line: 'Cuando cae la noche, su luz guarda la entrada',
    center: false,
  },
  {
    t0: 22.8, t1: 27.0, mode: 'cam',
    p0: [-10.5, 5.2, 8.5],  p1: [-2.8, 3.8, 12.8],
    l0: [-4.5, 1.4, 17.8],  l1: [2.8, 2.3, 21.8],
    eyebrow: 'La orilla',
    line: 'Cada especie tiene su hora, su cebo y su fondo',
    center: false,
  },
  {
    t0: 27.0, t1: 31.6, mode: 'cam',
    p0: [7.5, 6.2, -6.5], p1: [4.0, 5.0, 3.5],
    l0: [1.8, 2.6, 18.0], l1: [2.8, 2.8, 21.5],
    title: 'MAREA',
    sub: 'Tu viaje comienza ahora',
    center: true,
  },
  // ---- ACTO III: El despertar (31.6 – 36.0 s) ----
  {
    t0: 31.6, t1: 36.0, mode: 'cam',
    p0: [2.6, 3.05, 15.6], p1: [3.2, 2.86, 19.3],
    l0: [3.2, 2.45, 22.8], l1: [3.2, 2.45, 22.8],
    eyebrow: 'Al atardecer',
    line: 'Despiertas en la choza',
    center: false,
  },
];

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smoother = (t) => t * t * t * (t * (t * 6 - 15) + 10);

function lerpV(out, a, b, k) {
  out.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k);
}

// Bezier cuadrática con ease-out suave al final para atracar con naturalidad
function sampleBoat(u, out) {
  const s = clamp01(u);
  const t = clamp01(s * (1.28 - 0.28 * s));
  const inv = 1 - t;
  const x = inv * inv * BOAT_P0.x + 2 * inv * t * BOAT_P1.x + t * t * BOAT_P2.x;
  const z = inv * inv * BOAT_P0.z + 2 * inv * t * BOAT_P1.z + t * t * BOAT_P2.z;
  const dx = 2 * inv * (BOAT_P1.x - BOAT_P0.x) + 2 * t * (BOAT_P2.x - BOAT_P1.x);
  const dz = 2 * inv * (BOAT_P1.z - BOAT_P0.z) + 2 * t * (BOAT_P2.z - BOAT_P1.z);
  out.x = x;
  out.z = z;
  out.heading = Math.atan2(-dx, -dz);
  out.fx = -Math.sin(out.heading);
  out.fz = -Math.cos(out.heading);
  out.rx = Math.cos(out.heading);
  out.rz = -Math.sin(out.heading);
}

// Pescador low-poly articulado sentado en el banco central (z=0.16, mirando hacia la proa -Z)
function buildFisherman() {
  const root = new THREE.Group();
  root.position.set(0, 0.49, 0.16);

  const geos = [];
  const mats = [];
  const trackG = (g) => { geos.push(g); return g; };
  const trackM = (hex) => {
    const m = new THREE.MeshPhongMaterial({ color: hex, shininess: 0, specular: 0x000000 });
    mats.push(m);
    return m;
  };

  const mCoat = trackM(0xd89f38);   // Chubasquero mostaza (resalta genial sobre el mar)
  const mCoatD = trackM(0xb88128);  // Sombras/solapa
  const mPants = trackM(0x283644);  // Pantalón marino
  const mBoot = trackM(0x1f2328);   // Botas oscuras
  const mSkin = trackM(0xe0b494);   // Piel cálida
  const mBeanie = trackM(0x23384a); // Gorro de lana
  const mScarf = trackM(0xb84a39);  // Bufanda roja de mar
  const mHair = trackM(0x3a2a20);   // Pelo/patillas

  // Cadera y piernas flexionadas hacia proa (-Z) con botas en el piso interior
  const legG = trackG(new THREE.BoxGeometry(0.14, 0.14, 0.34));
  const shinG = trackG(new THREE.BoxGeometry(0.12, 0.25, 0.12));
  const bootG = trackG(new THREE.BoxGeometry(0.13, 0.08, 0.20));
  for (const s of [-1, 1]) {
    const thigh = new THREE.Mesh(legG, mPants);
    thigh.position.set(s * 0.105, 0.05, -0.15);
    thigh.rotation.x = 0.08;
    root.add(thigh);

    const shin = new THREE.Mesh(shinG, mPants);
    shin.position.set(s * 0.105, -0.09, -0.32);
    shin.rotation.x = -0.14;
    root.add(shin);

    const boot = new THREE.Mesh(bootG, mBoot);
    boot.position.set(s * 0.105, -0.22, -0.37);
    root.add(boot);
  }

  // Torso articulado (se inclina adelante/atrás con el golpe de remo)
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.06, 0.01);
  root.add(torsoPivot);

  const pelvis = new THREE.Mesh(trackG(new THREE.BoxGeometry(0.35, 0.13, 0.24)), mCoatD);
  pelvis.position.set(0, 0.04, 0);
  torsoPivot.add(pelvis);

  const chest = new THREE.Mesh(trackG(new THREE.BoxGeometry(0.40, 0.42, 0.26)), mCoat);
  chest.position.set(0, 0.28, 0);
  torsoPivot.add(chest);

  // Pechera / cuello del chubasquero
  const collar = new THREE.Mesh(trackG(new THREE.BoxGeometry(0.30, 0.09, 0.28)), mCoatD);
  collar.position.set(0, 0.49, 0.0);
  torsoPivot.add(collar);

  // Bufanda + cola que ondea con la brisa marina
  const scarfRing = new THREE.Mesh(trackG(new THREE.CylinderGeometry(0.125, 0.135, 0.085, 8)), mScarf);
  scarfRing.position.set(0, 0.52, -0.01);
  torsoPivot.add(scarfRing);

  const scarfTailPivot = new THREE.Group();
  scarfTailPivot.position.set(0.08, 0.51, 0.12);
  torsoPivot.add(scarfTailPivot);

  const scarfTail = new THREE.Mesh(trackG(new THREE.BoxGeometry(0.085, 0.035, 0.34)), mScarf);
  scarfTail.position.set(0, -0.02, 0.17);
  scarfTail.rotation.x = -0.22;
  scarfTailPivot.add(scarfTail);

  // Cabeza y gorro
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.56, -0.01);
  torsoPivot.add(headPivot);

  const head = new THREE.Mesh(trackG(new THREE.BoxGeometry(0.22, 0.23, 0.22)), mSkin);
  head.position.set(0, 0.12, 0);
  headPivot.add(head);

  const beard = new THREE.Mesh(trackG(new THREE.BoxGeometry(0.224, 0.09, 0.13)), mHair);
  beard.position.set(0, 0.055, -0.05);
  headPivot.add(beard);

  const beanieRim = new THREE.Mesh(trackG(new THREE.CylinderGeometry(0.135, 0.14, 0.06, 8)), mBeanie);
  beanieRim.position.set(0, 0.21, 0.0);
  headPivot.add(beanieRim);

  const beanieTop = new THREE.Mesh(trackG(new THREE.SphereGeometry(0.125, 8, 6)), mBeanie);
  beanieTop.scale.set(1, 0.85, 1.05);
  beanieTop.position.set(0, 0.25, 0.015);
  headPivot.add(beanieTop);

  // Brazos articulados extendidos hacia los remos
  const armG = trackG(new THREE.BoxGeometry(0.115, 0.115, 0.44));
  const handG = trackG(new THREE.BoxGeometry(0.095, 0.095, 0.095));
  const makeArm = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.24, 0.41, -0.02);
    const sleeve = new THREE.Mesh(armG, mCoat);
    sleeve.position.set(side * 0.07, -0.05, -0.22);
    pivot.add(sleeve);
    const hand = new THREE.Mesh(handG, mSkin);
    hand.position.set(side * 0.11, -0.08, -0.45);
    pivot.add(hand);
    torsoPivot.add(pivot);
    return pivot;
  };
  const armL = makeArm(-1);
  const armR = makeArm(1);

  return {
    root,
    torsoPivot,
    headPivot,
    scarfTailPivot,
    armL,
    armR,
    dispose() {
      for (const g of geos) g.dispose();
      for (const m of mats) m.dispose();
    },
  };
}

// Estela plana de espuma detrás de la popa (pool fijo, sin allocations en update)
function buildWake(parentScene) {
  const geo = new THREE.CircleGeometry(1, 10);
  geo.rotateX(-Math.PI / 2);
  const count = 8;
  const items = [];
  for (let i = 0; i < count; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xeaf6ff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = 2;
    mesh.visible = false;
    parentScene.add(mesh);
    items.push({ mesh, mat, life: i / count, x: 0, z: 0, scale: 0.4 });
  }
  return {
    items,
    reset() {
      for (let i = 0; i < items.length; i++) {
        items[i].mesh.visible = false;
        items[i].mat.opacity = 0;
        items[i].life = i / items.length;
      }
    },
    update(dt, waveT, boatState, emitting) {
      const { x, z, fx, fz } = boatState;
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        it.life += dt * 0.62;
        if (it.life >= 1) {
          it.life -= 1;
          if (emitting) {
            it.x = x - fx * 1.55;
            it.z = z - fz * 1.55;
            it.scale = 0.42;
            it.mesh.visible = true;
          } else {
            it.mesh.visible = false;
          }
        }
        if (it.mesh.visible) {
          const s = it.scale + it.life * 2.15;
          const y = waveHeight(it.x, it.z, waveT) * 0.9 + 0.045;
          it.mesh.position.set(it.x, y, it.z);
          it.mesh.scale.set(s, 1, s * 0.72);
          it.mat.opacity = Math.sin(it.life * Math.PI) * 0.24 * (1 - it.life * 0.45);
        }
      }
    },
    dispose() {
      for (const it of items) {
        it.mesh.parent?.remove(it.mesh);
        it.mat.dispose();
      }
      geo.dispose();
    },
  };
}

export function createIntro({ camera, music, boat = null, boatMesh = null }) {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);

  const root = document.createElement('div');
  root.id = 'intro-overlay';
  root.setAttribute('aria-hidden', 'true');
  root.innerHTML = `
    <div id="intro-vignette"></div>
    <div id="intro-bars"></div>
    <div id="intro-stage"></div>
    <button id="intro-skip" type="button">Saltar</button>
    <div id="intro-fade"></div>
  `;
  document.body.appendChild(root);

  const stageEl = root.querySelector('#intro-stage');
  const fadeEl = root.querySelector('#intro-fade');
  const skipBtn = root.querySelector('#intro-skip');

  const pos = new THREE.Vector3();
  const look = new THREE.Vector3();
  const boatState = { x: 0, z: 0, heading: 0, fx: 0, fz: 1, rx: 1, rz: 0, y: 0, pitch: 0, roll: 0 };

  const oars = boatMesh?.userData?.oars ?? null;
  const lamp = boatMesh?.userData?.lamp ?? null;
  const bowLamp = boatMesh?.userData?.bowLamp ?? null;

  let active = false;
  let elapsed = 0;
  let waveT = 0;
  let oarPhase = 0;
  let oarAmp = 1;
  let currentShot = -1;
  let musicHandedOff = false;
  let skipping = false;
  let skipT = 0;
  let skipFromFade = 0;
  let onDoneCb = null;
  let revealRaf = 0;
  let boatLockedByIntro = false;
  let fisherman = null;
  let wake = null;

  function mountActors() {
    if (!boatMesh) return;
    if (!fisherman) {
      fisherman = buildFisherman();
      boatMesh.add(fisherman.root);
    }
    if (!wake && boatMesh.parent) {
      wake = buildWake(boatMesh.parent);
    }
    wake?.reset();
  }

  function removeActors() {
    if (fisherman) {
      fisherman.root.parent?.remove(fisherman.root);
      fisherman.dispose();
      fisherman = null;
    }
    if (wake) {
      wake.dispose();
      wake = null;
    }
  }

  function applyBoatPose(u, dt, rowing, idx, localT) {
    sampleBoat(u, boatState);
    const { x, z, heading, fx, fz, rx, rz } = boatState;
    const h = waveHeight(x, z, waveT) * 0.9 + 0.02;
    const hF = waveHeight(x + fx * 1.1, z + fz * 1.1, waveT);
    const hB = waveHeight(x - fx * 1.1, z - fz * 1.1, waveT);
    const hR = waveHeight(x + rx * 0.6, z + rz * 0.6, waveT);
    const hL = waveHeight(x - rx * 0.6, z - rz * 0.6, waveT);
    const pitch = clamp((hB - hF) * 0.26, -0.12, 0.12);
    const roll = clamp((hR - hL) * 0.30, -0.14, 0.14);

    boatState.y = h;
    boatState.pitch = pitch;
    boatState.roll = roll;

    const wantAmp = rowing ? 1 : 0;
    oarAmp += (wantAmp - oarAmp) * (1 - Math.exp(-4.5 * dt));
    if (oarAmp > 0.01) oarPhase += dt * 4.1;
    const sweep = Math.sin(oarPhase) * 0.32 * oarAmp;
    const lift = Math.cos(oarPhase) * 0.13 * oarAmp;

    if (boatMesh) {
      boatMesh.position.set(x, h, z);
      boatMesh.rotation.set(pitch, heading, roll);
      if (oars) {
        oars.left.rotation.y = -0.24 + sweep;
        oars.left.rotation.z = 0.06 - lift;
        oars.right.rotation.y = 0.24 - sweep;
        oars.right.rotation.z = -0.06 + lift;
      }
      if (lamp) lamp.material.emissiveIntensity = 1.05;
      if (bowLamp) bowLamp.material.emissiveIntensity = 0.85;
    }

    if (fisherman) {
      const pull = Math.sin(oarPhase) * oarAmp;
      const dip = Math.cos(oarPhase) * oarAmp;
      fisherman.torsoPivot.rotation.x = -0.14 + pull * 0.16;
      fisherman.armL.rotation.x = -0.18 + dip * 0.16;
      fisherman.armL.rotation.y = 0.14 + pull * 0.24;
      fisherman.armR.rotation.x = -0.18 + dip * 0.16;
      fisherman.armR.rotation.y = -0.14 - pull * 0.24;

      // Mirada coherente: otea el horizonte, el faro (Shot 2) y el muelle/choza (Shot 3)
      let lookYaw = Math.sin(waveT * 0.6) * 0.12;
      if (idx === 1) lookYaw = -0.34 + Math.sin(localT * Math.PI) * 0.22;
      else if (idx === 2) lookYaw = 0.12 + localT * 0.24;
      fisherman.headPivot.rotation.y = lookYaw;
      fisherman.headPivot.rotation.x = rowing ? -0.04 + pull * 0.05 : -0.10;

      // Bufanda ondeando con la brisa marina
      const wind = rowing ? 1 : 0.45;
      fisherman.scarfTailPivot.rotation.x = Math.sin(waveT * 5.6) * 0.14 * wind + 0.06;
      fisherman.scarfTailPivot.rotation.y = Math.cos(waveT * 4.3) * 0.20 * wind;
    }

    wake?.update(dt, waveT, boatState, rowing);
  }

  function restoreBoat() {
    removeActors();
    if (!boatLockedByIntro) return;
    boatLockedByIntro = false;
    if (oars) {
      oars.left.rotation.y = -0.24;
      oars.left.rotation.z = 0.06;
      oars.right.rotation.y = 0.24;
      oars.right.rotation.z = -0.06;
    }
    if (lamp) lamp.material.emissiveIntensity = 0;
    if (bowLamp) bowLamp.material.emissiveIntensity = 0;
    boat?.moor?.();
    boat?.freeze?.(false);
  }

  function renderShotText(shot) {
    stageEl.classList.toggle('center', !!shot.center);
    if (shot.title) {
      stageEl.innerHTML = `
        <div class="in-title">${shot.title}</div>
        <div class="in-rule"></div>
        <p class="in-sub">${shot.sub}</p>
      `;
    } else {
      stageEl.innerHTML = `
        <div class="in-eyebrow">${shot.eyebrow}</div>
        <p class="in-line">${shot.line}</p>
      `;
    }
  }

  function onKeyCapture(e) {
    if (!active) return;
    if (e.code === 'Escape' || e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      e.stopImmediatePropagation();
      skip();
      return;
    }
    e.preventDefault();
    e.stopImmediatePropagation();
  }

  function revealAfterFinish() {
    cancelAnimationFrame(revealRaf);
    let last = performance.now();
    let alpha = 1;
    const step = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      alpha -= dt / 0.85;
      if (alpha <= 0) {
        fadeEl.style.opacity = '0';
        root.classList.remove('open');
        root.setAttribute('aria-hidden', 'true');
        return;
      }
      fadeEl.style.opacity = String(smoother(alpha));
      revealRaf = requestAnimationFrame(step);
    };
    revealRaf = requestAnimationFrame(step);
  }

  function finish() {
    if (!active) return;
    active = false;
    skipping = false;
    window.removeEventListener('keydown', onKeyCapture, true);
    document.body.classList.remove('in-intro');
    stageEl.style.opacity = '0';
    skipBtn.classList.remove('show');
    fadeEl.style.opacity = '1';
    restoreBoat();
    if (!musicHandedOff) {
      musicHandedOff = true;
      music?.set('game', 2.4, 2.2);
    }
    const cb = onDoneCb;
    onDoneCb = null;
    cb?.();
    revealAfterFinish();
  }

  function skip() {
    if (!active || skipping) return;
    skipping = true;
    skipT = 0;
    skipFromFade = parseFloat(fadeEl.style.opacity) || 0;
    skipBtn.classList.remove('show');
    if (!musicHandedOff) {
      musicHandedOff = true;
      music?.set('game', 2.2, 1.4);
    }
  }

  skipBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    skip();
  });

  function start({ onDone } = {}) {
    cancelAnimationFrame(revealRaf);
    active = true;
    elapsed = 0;
    waveT = 0;
    oarPhase = 0;
    oarAmp = 1;
    currentShot = -1;
    musicHandedOff = false;
    skipping = false;
    skipT = 0;
    onDoneCb = onDone ?? null;

    if (boat && boatMesh) {
      boat.freeze?.(true);
      boatLockedByIntro = true;
      mountActors();
    }

    document.body.classList.add('in-intro');
    root.classList.add('open');
    root.setAttribute('aria-hidden', 'false');
    stageEl.style.opacity = '0';
    skipBtn.classList.remove('show');
    fadeEl.style.opacity = '1';

    window.addEventListener('keydown', onKeyCapture, true);

    music?.restart?.('intro', INTRO_START_SEC);
    music?.set?.('intro', MUSIC_FADE_IN);
    update(0);
  }

  function update(dt) {
    if (!active) return;

    waveT += dt;

    if (skipping) {
      skipT += dt;
      const k = clamp01(skipT / 0.45);
      fadeEl.style.opacity = String(skipFromFade + (1 - skipFromFade) * smoother(k));
      stageEl.style.opacity = String(1 - k);
      if (k >= 1) finish();
      return;
    }

    elapsed += dt;

    if (elapsed >= SKIP_SHOW_AT) skipBtn.classList.add('show');

    // Crossfade automático hacia musica-juego.ogg (sin recortar el audio)
    if (!musicHandedOff && elapsed >= INTRO_DURATION - MUSIC_FADE_OUT) {
      musicHandedOff = true;
      music?.set?.('game', 3.0, MUSIC_FADE_OUT);
    }

    // Buscar plano actual
    let idx = SHOTS.length - 1;
    for (let i = 0; i < SHOTS.length; i++) {
      if (elapsed < SHOTS[i].t1) { idx = i; break; }
    }
    const shot = SHOTS[idx];
    if (idx !== currentShot) {
      currentShot = idx;
      renderShotText(shot);
    }

    const dur = shot.t1 - shot.t0;
    const localT = clamp01((elapsed - shot.t0) / dur);
    const k = smoother(localT);

    // Acto I: barca con pescador remando y estela; Acto II–III: barca ya amarrada y limpia
    const arriving = elapsed < BOAT_ARRIVE_END;
    if (arriving) {
      applyBoatPose(elapsed / BOAT_ARRIVE_END, dt, elapsed < BOAT_ARRIVE_END - 2.0, idx, localT);
    } else if (boatLockedByIntro) {
      restoreBoat();
    }

    // Cámara cinematográfica
    if (shot.mode === 'boatChase') {
      const { x, y, z, fx, fz, rx, rz } = boatState;
      const dist = 9.0 - 2.6 * k;
      const height = 5.2 - 1.9 * k;
      const side = -2.8 + 3.4 * k;
      pos.set(x - fx * dist + rx * side, y + height, z - fz * dist + rz * side);
      look.set(x + fx * 5.2, y + 1.05, z + fz * 5.2);
      camera.position.copy(pos);
      camera.lookAt(look);
    } else if (shot.mode === 'boatHeroFront') {
      const { x, y, z, fx, fz, rx, rz } = boatState;
      const dist = 5.6 - 1.2 * k;
      const side = 3.2 - 0.8 * k;
      const height = 2.25 - 0.45 * k;
      pos.set(x + fx * dist + rx * side, y + height, z + fz * dist + rz * side);
      look.set(x - fx * 0.3, y + 1.02, z - fz * 0.3);
      camera.position.copy(pos);
      camera.lookAt(look);
    } else if (shot.mode === 'boatSide') {
      const { x, y, z, fx, fz, rx, rz } = boatState;
      const side = 7.4 - 1.8 * k;
      const height = 2.5 + 0.55 * k;
      const pan = -1.4 + 3.2 * k;
      pos.set(x + rx * side + fx * pan, y + height, z + rz * side + fz * pan);
      look.set(x + fx * (1.2 + 2.0 * k), y + 1.08, z + fz * (1.2 + 2.0 * k));
      camera.position.copy(pos);
      camera.lookAt(look);
    } else {
      lerpV(pos, shot.p0, shot.p1, k);
      lerpV(look, shot.l0, shot.l1, k);
      camera.position.copy(pos);
      camera.lookAt(look);
    }

    // Visibilidad y sutil movimiento del texto (estilo cine)
    const fadeTextIn = clamp01((elapsed - shot.t0 - 0.4) / 0.9);
    const fadeTextOut = clamp01((shot.t1 - elapsed - 0.35) / 0.8);
    stageEl.style.opacity = String(Math.min(fadeTextIn, fadeTextOut));
    stageEl.style.transform = shot.center
      ? `scale(${1 + localT * 0.035})`
      : `translateY(${(1 - localT) * 6 - 3}px)`;

    // Fundido de entrada, respiro suave entre cortes y fundido final a negro
    let curtain = 0;
    if (elapsed < 1.5) curtain = 1 - smoother(elapsed / 1.5);
    else if (elapsed > INTRO_DURATION - 1.6) {
      curtain = smoother(clamp01((elapsed - (INTRO_DURATION - 1.6)) / 1.6));
    } else if (localT < 0.065 && idx > 0) {
      curtain = (idx === 3 ? 0.55 : 0.30) * (1 - localT / 0.065);
    } else if (localT > 0.935 && idx < SHOTS.length - 1) {
      curtain = (idx === 2 ? 0.55 : 0.30) * ((localT - 0.935) / 0.065);
    }
    fadeEl.style.opacity = String(curtain);

    if (elapsed >= INTRO_DURATION) finish();
  }

  return {
    get active() { return active; },
    start,
    update,
    skip,
  };
}