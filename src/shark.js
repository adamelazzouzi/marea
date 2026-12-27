import * as THREE from 'three';
import { WORLD, waveHeight } from './config.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
};

// Perfil longitudinal del gran tiburón blanco (u = 0 hocico .. u = 1 pedúnculo caudal)
// rx: semiancho lateral, ryTop: altura dorsal, ryBot: profundidad ventral, yOff: arqueado
const BODY_RINGS = [
  { u: 0.00, rx: 0.02, ryTop: 0.02, ryBot: 0.02, yOff: 0.01 },
  { u: 0.05, rx: 0.16, ryTop: 0.14, ryBot: 0.11, yOff: 0.01 },
  { u: 0.13, rx: 0.30, ryTop: 0.27, ryBot: 0.24, yOff: 0.02 },
  { u: 0.24, rx: 0.42, ryTop: 0.39, ryBot: 0.36, yOff: 0.03 },
  { u: 0.37, rx: 0.48, ryTop: 0.46, ryBot: 0.42, yOff: 0.02 },
  { u: 0.52, rx: 0.44, ryTop: 0.42, ryBot: 0.37, yOff: 0.01 },
  { u: 0.68, rx: 0.33, ryTop: 0.31, ryBot: 0.27, yOff: 0.00 },
  { u: 0.83, rx: 0.20, ryTop: 0.19, ryBot: 0.16, yOff: 0.00 },
  { u: 0.95, rx: 0.13, ryTop: 0.11, ryBot: 0.10, yOff: 0.00 },
  { u: 1.00, rx: 0.08, ryTop: 0.09, ryBot: 0.09, yOff: 0.00 },
];

function buildTorsoGeometry(length = 4.2) {
  const segs = 24;
  const positions = [];
  const colors = [];
  const indices = [];

  const backCol = new THREE.Color(0x283747);
  const flankCol = new THREE.Color(0x4b5f73);
  const bellyCol = new THREE.Color(0xdbe4eb);
  const tmpCol = new THREE.Color();

  for (let i = 0; i < BODY_RINGS.length; i++) {
    const r = BODY_RINGS[i];
    // +Z es hacia el morro, -Z hacia la cola (luego orientamos el grupo hacia +Z o lookAt)
    const z = (0.36 - r.u) * length;
    for (let j = 0; j <= segs; j++) {
      const a = (j / segs) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const x = ca * r.rx;
      const y = (sa >= 0 ? sa * r.ryTop : sa * r.ryBot) + r.yOff;
      positions.push(x, y, z);

      // Contrasombreado real de gran blanco: lomo gris pizarra, transición marcada en el flanco, vientre pálido
      const wave = Math.sin(r.u * 26 + ca * 4) * 0.05;
      const heightRatio = sa + wave;
      if (heightRatio > 0.08) {
        tmpCol.copy(backCol).lerp(flankCol, clamp(1 - (heightRatio - 0.08) * 1.4, 0, 1));
      } else if (heightRatio > -0.14) {
        const k = clamp((0.08 - heightRatio) / 0.22, 0, 1);
        tmpCol.copy(flankCol).lerp(bellyCol, k * k);
      } else {
        tmpCol.copy(bellyCol);
      }
      colors.push(tmpCol.r, tmpCol.g, tmpCol.b);
    }
  }

  const stride = segs + 1;
  for (let i = 0; i < BODY_RINGS.length - 1; i++) {
    for (let j = 0; j < segs; j++) {
      const a = i * stride + j;
      const b = a + stride;
      const c = b + 1;
      const d = a + 1;
      indices.push(a, d, b, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function makeFinGeo(points, depth = 0.045, bevel = 0.014) {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) shape.lineTo(points[i][0], points[i][1]);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 4,
  });
  geo.translate(0, 0, -depth * 0.5);
  return geo;
}

function buildSharkMesh() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const skinMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.34,
    metalness: 0.08,
  });
  const dorsalMat = new THREE.MeshStandardMaterial({
    color: 0x263444,
    roughness: 0.38,
    metalness: 0.06,
  });
  const bellyMat = new THREE.MeshStandardMaterial({
    color: 0xd6e0e7,
    roughness: 0.42,
    metalness: 0.04,
  });
  const mawMat = new THREE.MeshStandardMaterial({
    color: 0x5c1118,
    roughness: 0.45,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  const toothMat = new THREE.MeshStandardMaterial({
    color: 0xf7f5ef,
    roughness: 0.22,
    metalness: 0.05,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0x05070b,
    roughness: 0.08,
    metalness: 0.2,
  });
  const gillMat = new THREE.MeshStandardMaterial({
    color: 0x17202a,
    roughness: 0.65,
    metalness: 0.02,
  });

  // 1. Torso principal (cabeza en +Z ~ +1.51, pedúnculo en -Z ~ -2.69)
  const torso = new THREE.Mesh(buildTorsoGeometry(4.2), skinMat);
  torso.castShadow = true;
  body.add(torso);

  // 2. Aleta dorsal icónica (alta, falcada hacia atrás)
  const dorsalGeo = makeFinGeo([
    [0.42, -0.02],
    [0.06, 0.56],
    [-0.18, 0.94],
    [-0.24, 0.88],
    [-0.12, 0.42],
    [-0.22, -0.02],
  ], 0.055, 0.018);
  dorsalGeo.rotateY(-Math.PI / 2);
  const dorsalFin = new THREE.Mesh(dorsalGeo, dorsalMat);
  dorsalFin.position.set(0, 0.40, 0.08);
  dorsalFin.castShadow = true;
  body.add(dorsalFin);

  // Segunda aleta dorsal pequeña
  const dorsal2Geo = makeFinGeo([
    [0.16, 0.00],
    [-0.08, 0.24],
    [-0.14, 0.00],
  ], 0.025, 0.008);
  dorsal2Geo.rotateY(-Math.PI / 2);
  const dorsal2 = new THREE.Mesh(dorsal2Geo, dorsalMat);
  dorsal2.position.set(0, 0.18, -1.78);
  body.add(dorsal2);

  // 3. Aletas pectorales largas y afiladas
  const pecGeo = makeFinGeo([
    [0.0, 0.0],
    [0.92, -0.44],
    [1.06, -0.78],
    [0.44, -0.48],
    [0.0, -0.26],
  ], 0.038, 0.012);
  pecGeo.rotateX(Math.PI / 2);
  for (const side of [-1, 1]) {
    const fin = new THREE.Mesh(pecGeo, dorsalMat);
    fin.position.set(side * 0.40, -0.14, 0.48);
    fin.rotation.z = side * -0.28;
    fin.rotation.y = side * 0.08;
    if (side < 0) fin.scale.x = -1;
    body.add(fin);
  }

  // Aletas pélvicas pequeñas
  const pelvGeo = makeFinGeo([
    [0.0, 0.0],
    [0.32, -0.18],
    [0.34, -0.32],
    [0.04, -0.16],
  ], 0.022, 0.008);
  pelvGeo.rotateX(Math.PI / 2);
  for (const side of [-1, 1]) {
    const fin = new THREE.Mesh(pelvGeo, bellyMat);
    fin.position.set(side * 0.24, -0.26, -0.95);
    fin.rotation.z = side * -0.45;
    if (side < 0) fin.scale.x = -1;
    body.add(fin);
  }

  // 4. Ojos fríos oscuros y 5 branquias por cada costado
  const eyeGeo = new THREE.SphereGeometry(0.056, 10, 8);
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(side * 0.25, 0.09, 1.12);
    eye.scale.set(0.65, 1, 1.1);
    body.add(eye);

    for (let g = 0; g < 5; g++) {
      const slit = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.28 - g * 0.02, 0.024), gillMat);
      slit.position.set(side * (0.37 + g * 0.015), -0.02, 0.80 - g * 0.085);
      slit.rotation.x = 0.14;
      slit.rotation.z = side * -0.18;
      body.add(slit);
    }
  }

  // 5. Fauces internas, dientes superiores y mandíbula inferior articulada
  const mawBack = new THREE.Mesh(new THREE.SphereGeometry(0.27, 12, 10), mawMat);
  mawBack.scale.set(0.98, 0.82, 1.25);
  mawBack.position.set(0, -0.06, 0.96);
  body.add(mawBack);

  const toothGeo = new THREE.ConeGeometry(0.026, 0.082, 4);
  // Arco superior de dientes afilados (apuntando hacia abajo y ligeramente hacia atrás)
  for (let i = -5; i <= 5; i++) {
    const ang = (i / 5) * 1.15;
    const tx = Math.sin(ang) * 0.23;
    const tz = 1.04 + Math.cos(ang) * 0.30;
    const sc = 1 - Math.abs(i) * 0.07;
    const tooth = new THREE.Mesh(toothGeo, toothMat);
    tooth.position.set(tx, -0.05, tz);
    tooth.rotation.x = Math.PI - 0.18;
    tooth.rotation.z = -ang * 0.18;
    tooth.scale.set(sc, sc * 1.12, sc);
    body.add(tooth);
  }

  // Mandíbula inferior articulada
  const jawPivot = new THREE.Group();
  jawPivot.position.set(0, -0.12, 0.84);
  body.add(jawPivot);

  const jawGeo = new THREE.CylinderGeometry(0.22, 0.27, 0.56, 12, 1, false, -Math.PI * 0.5, Math.PI);
  jawGeo.rotateX(Math.PI * 0.5);
  jawGeo.rotateZ(Math.PI);
  const lowerJaw = new THREE.Mesh(jawGeo, bellyMat);
  lowerJaw.scale.set(1.06, 0.64, 1.0);
  lowerJaw.position.set(0, -0.03, 0.26);
  jawPivot.add(lowerJaw);

  const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.42), mawMat);
  tongue.position.set(0, 0.02, 0.22);
  jawPivot.add(tongue);

  for (let i = -5; i <= 5; i++) {
    const ang = (i / 5) * 1.12;
    const tx = Math.sin(ang) * 0.20;
    const tz = 0.21 + Math.cos(ang) * 0.28;
    const sc = 0.92 - Math.abs(i) * 0.06;
    const tooth = new THREE.Mesh(toothGeo, toothMat);
    tooth.position.set(tx, 0.035, tz);
    tooth.rotation.x = -0.22;
    tooth.scale.set(sc, sc, sc);
    jawPivot.add(tooth);
  }

  // 6. Cola articulada con aleta caudal heterocerca en media luna
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0, -2.55);
  body.add(tailPivot);

  const caudalGeo = makeFinGeo([
    [0.08, 0.08],
    [-0.22, 0.48],
    [-0.56, 0.96],
    [-0.64, 0.88],
    [-0.36, 0.16],
    [-0.34, -0.10],
    [-0.52, -0.68],
    [-0.42, -0.74],
    [-0.14, -0.26],
    [0.08, -0.08],
  ], 0.04, 0.012);
  caudalGeo.rotateY(-Math.PI / 2);
  const caudalFin = new THREE.Mesh(caudalGeo, dorsalMat);
  caudalFin.position.set(0, 0.02, -0.08);
  tailPivot.add(caudalFin);

  root.visible = false;
  return { root, body, jawPivot, tailPivot };
}

export function createSharkNightmare({ app, scene, camera }) {
  const shark = buildSharkMesh();
  scene.add(shark.root);

  const overlay = document.getElementById('shark-overlay');
  const flashEl = document.getElementById('shark-flash');
  const jawsEl = document.getElementById('shark-jaws');
  const lidsEl = document.getElementById('wake-lids');

  const tmpVec = new THREE.Vector3();
  const targetVec = new THREE.Vector3();

  let active = false;
  let t = 0;
  let savedFov = 55;
  let blackoutDone = false;
  let breachFired = false;
  let biteFired = false;
  let wakeFired = false;
  let splashAccum = 0;
  let originX = 0, originZ = 0, forwardX = 0, forwardZ = -1, rightX = 1, rightZ = 0;
  let baseCamPos = new THREE.Vector3();
  let callbacks = {};

  function setBlur(px) {
    if (px > 0.05) {
      document.body.classList.add('shark-blur');
      document.body.style.setProperty('--wake-blur', `${px.toFixed(2)}px`);
    } else {
      document.body.classList.remove('shark-blur');
      document.body.style.removeProperty('--wake-blur');
    }
  }

  function setLids(closedRatio) {
    if (!lidsEl) return;
    lidsEl.style.setProperty('--lid-close', clamp(closedRatio, 0, 1).toFixed(3));
  }

  function resetVisuals() {
    setBlur(0);
    setLids(0);
    overlay?.classList.remove('on', 'blackout', 'waking');
    flashEl?.classList.remove('on');
    jawsEl?.classList.remove('bite');
    lidsEl?.classList.remove('on');
    shark.root.visible = false;
  }

  function cleanup() {
    if (!active) return;
    active = false;
    resetVisuals();
    if (camera.fov !== savedFov) {
      camera.fov = savedFov;
      camera.updateProjectionMatrix();
    }
  }

  function start({ onBlackout, onDone } = {}) {
    if (active) return;
    active = true;
    t = 0;
    blackoutDone = false;
    breachFired = false;
    biteFired = false;
    wakeFired = false;
    splashAccum = 0;
    savedFov = camera.fov || 55;
    callbacks = { onBlackout, onDone };

    const bp = app.boat?.pose?.() ?? { x: camera.position.x, z: camera.position.z, heading: 0 };
    originX = bp.x;
    originZ = bp.z;
    const h = bp.heading ?? 0;
    forwardX = -Math.sin(h);
    forwardZ = -Math.cos(h);
    rightX = Math.cos(h);
    rightZ = -Math.sin(h);

    const seat = app.boat?.seatPose?.() ?? { x: camera.position.x, y: camera.position.y, z: camera.position.z };
    baseCamPos.set(seat.x, seat.y, seat.z);

    resetVisuals();
    overlay?.classList.add('on');
    shark.root.visible = true;
    shark.jawPivot.rotation.x = 0.06;

    app.audio?.play('sharkApproach');
  }

  function cancel() {
    if (!active) {
      resetVisuals();
      app.audio?.muffle?.(0, 0.15);
      app.audio?.stopTinnitus?.();
      return;
    }
    cleanup();
    app.audio?.muffle?.(0, 0.15);
    app.audio?.stopTinnitus?.();
    callbacks = {};
  }

  // Coordenadas dentro de la choza de madera junto a la cama (sin traspasar paredes)
  const BED_EYE = { x: 5.42, y: 1.88, z: 23.76 };
  const BED_LOOK_SLEEP = { x: 2.15, y: 2.65, z: 22.15 };
  const BED_SIT = { x: 4.86, y: 2.28, z: 23.12 };
  const BED_STAND = { x: WORLD.bed.x, y: 1.2 + WORLD.eye, z: 22.9 };
  const BED_LOOK_WAKE = { x: 2.65, y: 2.38, z: 22.10 };

  function update(dt, worldT) {
    if (!active) return;
    t += dt;

    // FASE 1 (0.00 - 0.90s): La aleta dorsal corta el agua a toda velocidad rodeando la proa
    if (t < 0.90) {
      const k = smooth(t / 0.90);
      const sideOff = lerp(-8.5, 0.85, k);
      const fwdOff = lerp(16.5, 5.2, k);
      const sx = originX + forwardX * fwdOff + rightX * sideOff;
      const sz = originZ + forwardZ * fwdOff + rightZ * sideOff;
      const wh = waveHeight(sx, sz, worldT);
      const sy = wh - 0.42 + Math.sin(k * Math.PI) * 0.14;

      shark.root.position.set(sx, sy, sz);
      // Apunta hacia el punto delante de la barca mientras gira para encarar al jugador
      const tx = originX + forwardX * lerp(7.0, 0.2, k) + rightX * lerp(-0.5, 0, k);
      const tz = originZ + forwardZ * lerp(7.0, 0.2, k) + rightZ * lerp(-0.5, 0, k);
      shark.root.lookAt(tx, wh - 0.35, tz);
      shark.body.rotation.z = lerp(-0.28, -0.06, k);
      shark.jawPivot.rotation.x = lerp(0.05, 0.22, k);
      shark.tailPivot.rotation.y = Math.sin(t * 24) * 0.42;

      splashAccum += dt;
      if (splashAccum >= 0.085) {
        splashAccum = 0;
        app.particles?.splash?.(sx, wh + 0.05, sz, 4);
      }

      // La cámara siente la tensión y un temblor creciente mirando hacia la aleta
      const shake = (0.015 + k * 0.045);
      camera.position.set(
        baseCamPos.x + Math.sin(t * 37) * shake,
        baseCamPos.y + Math.cos(t * 29) * shake * 0.6,
        baseCamPos.z + Math.sin(t * 43) * shake
      );
      targetVec.set(lerp(originX + forwardX * 10, sx, 0.65), wh + 0.55, lerp(originZ + forwardZ * 10, sz, 0.65));
      camera.lookAt(targetVec);
      camera.fov = lerp(savedFov, 49, k);
      camera.updateProjectionMatrix();
      return;
    }

    // FASE 2 (0.90 - 1.72s): Salto feroz fuera del agua directo hacia el jugador con fauces abiertas
    if (t < 1.72) {
      if (!breachFired) {
        breachFired = true;
        app.audio?.play('sharkBreach');
        const ex = originX + forwardX * 4.8;
        const ez = originZ + forwardZ * 4.8;
        const ewh = waveHeight(ex, ez, worldT);
        app.particles?.splash?.(ex, ewh + 0.25, ez, 24);
      }
      const k = clamp((t - 0.90) / 0.82, 0, 1);
      const lunge = Math.pow(k, 0.78);
      const fwdOff = lerp(5.0, 0.68, lunge);
      const sideOff = lerp(0.55, 0.0, lunge);
      const sx = originX + forwardX * fwdOff + rightX * sideOff;
      const sz = originZ + forwardZ * fwdOff + rightZ * sideOff;
      const wh = waveHeight(sx, sz, worldT);
      // Arco explosivo por encima de la superficie directo a la altura de los ojos
      const arcY = wh - 0.45 + Math.sin(Math.min(1, k * 1.12) * Math.PI * 0.78) * 1.65;
      const sy = lerp(arcY, baseCamPos.y - 0.14, smooth(clamp((k - 0.35) / 0.65, 0, 1)));

      shark.root.position.set(sx, sy, sz);
      // Mira directo a la cámara con giro depredador y mandíbula desencajada
      camera.position.set(
        baseCamPos.x - forwardX * k * 0.28 + Math.sin(t * 58) * 0.06,
        baseCamPos.y - k * 0.14 + Math.cos(t * 47) * 0.05,
        baseCamPos.z - forwardZ * k * 0.28
      );
      shark.root.lookAt(camera.position.x, camera.position.y - 0.06, camera.position.z);
      shark.body.rotation.z = lerp(-0.18, 0.22, k);
      // Abre las fauces por completo al abalanzarse y empieza a cerrar en el último instante
      const jawOpen = k < 0.84 ? lerp(0.22, 0.94, smooth(k / 0.45)) : lerp(0.94, 0.25, (k - 0.84) / 0.16);
      shark.jawPivot.rotation.x = jawOpen;
      shark.tailPivot.rotation.y = Math.sin(t * 36) * 0.56;

      splashAccum += dt;
      if (splashAccum >= 0.07 && k < 0.55) {
        splashAccum = 0;
        app.particles?.splash?.(sx, wh + 0.12, sz, 10);
      }

      targetVec.set(sx, sy + 0.06, sz);
      camera.lookAt(targetVec);
      camera.rotation.z = Math.sin(t * 42) * 0.06 + k * -0.05;
      camera.fov = lerp(49, 68, smooth(k));
      camera.updateProjectionMatrix();
      return;
    }

    // FASE 3 (1.72 - 2.34s): Dentellada mortal, fauces en pantalla, flash rojo y negro absoluto
    if (t < 2.34) {
      if (!biteFired) {
        biteFired = true;
        app.audio?.play('sharkBite');
        app.audio?.muffle?.(0.95, 0.06);
        flashEl?.classList.add('on');
        jawsEl?.classList.add('bite');
        lidsEl?.classList.add('on');
        setLids(1);
        shark.jawPivot.rotation.x = 0.02;
        overlay?.classList.add('blackout');
      }
      if (t >= 1.96 && !blackoutDone) {
        blackoutDone = true;
        shark.root.visible = false;
        jawsEl?.classList.remove('bite');
        flashEl?.classList.remove('on');
        camera.fov = savedFov;
        camera.updateProjectionMatrix();
        callbacks.onBlackout?.();
        camera.position.set(BED_EYE.x, BED_EYE.y, BED_EYE.z);
        camera.lookAt(BED_LOOK_SLEEP.x, BED_LOOK_SLEEP.y, BED_LOOK_SLEEP.z);
        camera.rotation.z = 0.24;
      }
      return;
    }

    // FASE 4 (2.34 - 5.90s): Despertar sobresaltado en la cama con pitido y vista borrosa
    if (!wakeFired) {
      wakeFired = true;
      overlay?.classList.remove('blackout');
      overlay?.classList.add('waking');
      app.audio?.play('tinnitusWake');
      // El sonido del entorno permanece amortiguado al principio y va volviendo poco a poco
      app.audio?.muffle?.(0.88, 0.05);
      app.audio?.muffle?.(0, 3.0);
    }

    const wt = clamp((t - 2.34) / 3.56, 0, 1);

    // Parpadeo agitado de despertar: abre de golpe aturdido, vuelve a entrecerrar al parpadear y abre del todo
    let lidClose;
    if (wt < 0.16) lidClose = lerp(1.0, 0.34, smooth(wt / 0.16));
    else if (wt < 0.28) lidClose = lerp(0.34, 0.88, smooth((wt - 0.16) / 0.12));
    else if (wt < 0.44) lidClose = lerp(0.88, 0.16, smooth((wt - 0.28) / 0.16));
    else lidClose = lerp(0.16, 0.0, smooth((wt - 0.44) / 0.30));
    setLids(lidClose);

    // Desenfoque intenso que late levemente con la respiración y se aclara poco a poco
    const baseBlur = lerp(15.5, 0.0, Math.pow(wt, 0.72));
    const pulseBlur = wt < 0.7 ? Math.sin(wt * 18) * 1.4 * (1 - wt) : 0;
    setBlur(Math.max(0, baseBlur + pulseBlur));

    // Movimiento físico de levantarse de la cama mirando alrededor sobresaltado
    if (wt < 0.35) {
      const k = smooth(wt / 0.35);
      camera.position.set(
        lerp(BED_EYE.x, BED_SIT.x, k),
        lerp(BED_EYE.y, BED_SIT.y, k) + Math.sin(wt * 26) * 0.015,
        lerp(BED_EYE.z, BED_SIT.z, k)
      );
      tmpVec.set(
        lerp(BED_LOOK_SLEEP.x, BED_LOOK_WAKE.x, k) + Math.sin(wt * 11) * 0.16,
        lerp(BED_LOOK_SLEEP.y, BED_LOOK_WAKE.y, k),
        lerp(BED_LOOK_SLEEP.z, BED_LOOK_WAKE.z, k)
      );
      camera.lookAt(tmpVec);
      camera.rotation.z = lerp(0.24, -0.05, k);
    } else {
      const k = smooth((wt - 0.35) / 0.65);
      camera.position.set(
        lerp(BED_SIT.x, BED_STAND.x, k),
        lerp(BED_SIT.y, BED_STAND.y, k) + Math.sin(k * Math.PI) * 0.04,
        lerp(BED_SIT.z, BED_STAND.z, k)
      );
      tmpVec.set(
        BED_LOOK_WAKE.x + Math.sin(wt * 5.5) * 0.12 * (1 - k),
        BED_LOOK_WAKE.y - k * 0.18,
        BED_LOOK_WAKE.z
      );
      camera.lookAt(tmpVec);
      camera.rotation.z = lerp(-0.05, 0.0, k);
    }

    if (wt >= 1) {
      camera.rotation.z = 0;
      const endPos = camera.position.clone();
      const endYaw = camera.rotation.y;
      const endPitch = camera.rotation.x;
      const done = callbacks.onDone;
      cleanup();
      done?.({ x: endPos.x, y: 1.2, z: endPos.z, yaw: endYaw, pitch: endPitch });
    }
  }

  return {
    get active() { return active; },
    start,
    cancel,
    update,
  };
}
