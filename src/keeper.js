import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paint, box, cyl } from './geometry.js';
import { WORLD, waveHeight } from './config.js';
import { CAMPFIRE, groundAt } from './island/terrain.js';

// ---------- Farero (Tomás), su muelle, su barco, herramientas y tótem ----------
const LX = -24;
const LZ = -30;
const DOOR_ANGLE = 0.42;
const SIN_A = Math.sin(DOOR_ANGLE);
const COS_A = Math.cos(DOOR_ANGLE);

function buildLighthouseDock(scene) {
  const parts = [];
  const WOOD = 0x7c5a3c;
  const WOOD_D = 0x523925;
  const POST = 0x3b2a1c;
  const IRON = 0x31363c;
  const ROPE = 0xb9a072;
  const CRATE = 0x8f6b46;

  // Muelle de madera que sale desde la escalinata del faro hacia el mar (r = 3.6 a 9.4)
  const dockCenterR = 6.5;
  const dockLen = 5.8;
  const dockW = 2.6;
  const deckY = 0.62;

  const group = new THREE.Group();
  group.position.set(LX + SIN_A * dockCenterR, 0, LZ + COS_A * dockCenterR);
  group.rotation.y = DOOR_ANGLE;

  // Tablas de la cubierta
  const plankCount = 16;
  for (let i = 0; i < plankCount; i++) {
    const z = -dockLen / 2 + ((i + 0.5) / plankCount) * dockLen;
    box(parts, dockW, 0.08, dockLen / plankCount - 0.03, i % 2 ? WOOD : WOOD_D, 0, deckY, z);
  }
  // Largueros inferiores
  for (const sx of [-1.05, 1.05]) {
    box(parts, 0.14, 0.16, dockLen + 0.1, POST, sx, deckY - 0.12, 0);
  }
  // Pilotes clavados en el agua
  for (const z of [-2.4, -0.8, 0.8, 2.4]) {
    for (const sx of [-1.12, 1.12]) {
      cyl(parts, 0.11, 0.13, 3.0, POST, sx, deckY - 1.38, z, 7);
    }
  }
  // Barandilla lateral izquierda (la derecha queda abierta hacia el amarre del barco)
  for (const z of [-2.4, -0.6, 1.2, 2.6]) {
    cyl(parts, 0.055, 0.06, 0.92, POST, -1.22, deckY + 0.46, z, 6);
  }
  box(parts, 0.08, 0.07, 5.1, WOOD_D, -1.22, deckY + 0.88, 0.1);

  // Bolardo y cuerda en la punta del muelle
  cyl(parts, 0.11, 0.12, 0.56, POST, 1.1, deckY + 0.28, 2.55, 8);
  const coil = new THREE.TorusGeometry(0.14, 0.03, 6, 12);
  coil.rotateX(Math.PI / 2);
  coil.translate(1.1, deckY + 0.42, 2.55);
  parts.push(paint(coil, ROPE));

  // Cajas de suministros y barril de trabajo
  box(parts, 0.56, 0.44, 0.48, CRATE, -0.82, deckY + 0.26, -0.8);
  box(parts, 0.42, 0.34, 0.38, WOOD_D, -0.78, deckY + 0.65, -0.76);
  cyl(parts, 0.21, 0.19, 0.54, 0x6b4b2e, -0.86, deckY + 0.31, 0.65, 9);
  cyl(parts, 0.218, 0.218, 0.04, IRON, -0.86, deckY + 0.46, 0.65, 9);
  cyl(parts, 0.218, 0.218, 0.04, IRON, -0.86, deckY + 0.16, 0.65, 9);

  // Poste del farol en el extremo del muelle
  cyl(parts, 0.05, 0.065, 2.2, IRON, -1.16, deckY + 1.1, 2.6, 6);
  box(parts, 0.42, 0.05, 0.05, IRON, -0.96, deckY + 2.15, 2.6);
  const cap = new THREE.ConeGeometry(0.15, 0.12, 4);
  cap.rotateY(Math.PI / 4);
  cap.translate(-0.78, deckY + 2.04, 2.6);
  parts.push(paint(cap, IRON));

  const mesh = new THREE.Mesh(
    mergeGeometries(parts, false),
    new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 0, specular: 0x000000 })
  );
  group.add(mesh);

  const dockLampMat = new THREE.MeshLambertMaterial({ color: 0x40311d, emissive: 0xffc86b, emissiveIntensity: 0.4 });
  const dockLamp = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.19, 0.14), dockLampMat);
  dockLamp.position.set(-0.78, deckY + 1.88, 2.6);
  group.add(dockLamp);

  const dockLight = new THREE.PointLight(0xffbe68, 0, 14, 1.5);
  dockLight.position.set(-0.78, deckY + 1.85, 2.6);
  group.add(dockLight);

  scene.add(group);
  return { dockLampMat, dockLight };
}

function buildCharacter({ coatHex = 0xd6a02c, pantsHex = 0x26384a, hatHex = 0x1e2c3a, beardHex = 0xe8e4dc, seated = false, withLantern = false }) {
  const g = new THREE.Group();
  const parts = [];
  const SKIN = 0xd8a886;
  const BOOT = 0x2b221c;

  if (seated) {
    // Postura sentada en banco
    box(parts, 0.2, 0.16, 0.34, pantsHex, -0.11, 0.50, 0.1);
    box(parts, 0.2, 0.16, 0.34, pantsHex, 0.11, 0.50, 0.1);
    box(parts, 0.16, 0.36, 0.16, pantsHex, -0.11, 0.28, 0.24);
    box(parts, 0.16, 0.36, 0.16, pantsHex, 0.11, 0.28, 0.24);
    box(parts, 0.16, 0.11, 0.22, BOOT, -0.11, 0.08, 0.30);
    box(parts, 0.16, 0.11, 0.22, BOOT, 0.11, 0.08, 0.30);
    box(parts, 0.44, 0.56, 0.28, coatHex, 0, 0.84, 0.0);
    box(parts, 0.14, 0.42, 0.14, coatHex, -0.28, 0.78, 0.08);
    box(parts, 0.14, 0.42, 0.14, coatHex, 0.28, 0.78, 0.08);
    const head = new THREE.SphereGeometry(0.165, 10, 8);
    head.translate(0, 1.29, 0.02);
    parts.push(paint(head, SKIN));
    if (beardHex !== null) {
      box(parts, 0.24, 0.16, 0.14, beardHex, 0, 1.18, 0.11);
    }
    cyl(parts, 0.18, 0.19, 0.09, hatHex, 0, 1.43, 0.01, 9);
    cyl(parts, 0.21, 0.21, 0.03, hatHex, 0, 1.39, 0.06, 9);
  } else {
    // Postura de pie
    box(parts, 0.17, 0.12, 0.24, BOOT, -0.11, 0.06, 0.03);
    box(parts, 0.17, 0.12, 0.24, BOOT, 0.11, 0.06, 0.03);
    box(parts, 0.16, 0.54, 0.17, pantsHex, -0.11, 0.38, 0);
    box(parts, 0.16, 0.54, 0.17, pantsHex, 0.11, 0.38, 0);
    // Impermeable amarillo largo
    const coat = new THREE.CylinderGeometry(0.22, 0.32, 0.86, 8);
    coat.translate(0, 0.96, 0);
    parts.push(paint(coat, coatHex));
    box(parts, 0.44, 0.18, 0.28, coatHex, 0, 1.32, 0);
    box(parts, 0.13, 0.46, 0.13, coatHex, -0.27, 1.08, 0.04);
    box(parts, 0.13, 0.46, 0.13, coatHex, 0.27, 1.08, 0.04);
    const head = new THREE.SphereGeometry(0.17, 10, 8);
    head.translate(0, 1.56, 0.01);
    parts.push(paint(head, SKIN));
    if (beardHex !== null) {
      box(parts, 0.25, 0.18, 0.14, beardHex, 0, 1.44, 0.11);
    }
    cyl(parts, 0.18, 0.195, 0.11, hatHex, 0, 1.71, 0, 9);
    box(parts, 0.28, 0.03, 0.22, hatHex, 0, 1.66, 0.11);
  }

  const bodyMesh = new THREE.Mesh(
    mergeGeometries(parts, false),
    new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 0, specular: 0x000000 })
  );
  g.add(bodyMesh);

  let lanternMat = null;
  let lanternLight = null;
  let lanternPivot = null;
  if (withLantern) {
    lanternPivot = new THREE.Group();
    lanternPivot.position.set(0.32, 0.92, 0.14);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.07, 5), new THREE.MeshBasicMaterial({ color: 0x24282e }));
    cap.position.y = -0.04;
    lanternMat = new THREE.MeshLambertMaterial({ color: 0x4b3b1e, emissive: 0xffd27a, emissiveIntensity: 0.6 });
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.14, 6), lanternMat);
    glass.position.y = -0.13;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.072, 0.03, 6), new THREE.MeshBasicMaterial({ color: 0x8f6f36 }));
    base.position.y = -0.21;
    lanternLight = new THREE.PointLight(0xffcb78, 0, 10, 1.6);
    lanternLight.position.set(0, -0.13, 0);
    lanternPivot.add(cap, glass, base, lanternLight);
    g.add(lanternPivot);
  }

  return { group: g, lanternMat, lanternLight, lanternPivot };
}

function buildKeeperBoat(scene) {
  const parts = [];
  const hull = new THREE.BoxGeometry(1.18, 0.42, 2.75);
  hull.translate(0, 0.24, 0);
  parts.push(paint(hull, 0xe8e0cf));
  const stripe = new THREE.BoxGeometry(1.22, 0.12, 2.65);
  stripe.translate(0, 0.34, 0);
  parts.push(paint(stripe, 0xb83c2e));
  const deck = new THREE.BoxGeometry(1.04, 0.06, 2.35);
  deck.translate(0, 0.42, 0.05);
  parts.push(paint(deck, 0x7c5a3c));
  const bow = new THREE.ConeGeometry(0.76, 1.1, 4);
  bow.rotateX(-Math.PI / 2);
  bow.rotateZ(Math.PI / 4);
  bow.scale(0.84, 0.42, 1);
  bow.translate(0, 0.28, -1.78);
  parts.push(paint(bow, 0xe8e0cf));
  // Pequeña cabina delantera
  box(parts, 0.72, 0.62, 0.72, 0xf0eadc, 0, 0.72, -0.45);
  box(parts, 0.80, 0.08, 0.82, 0xb83c2e, 0, 1.05, -0.45);
  box(parts, 0.44, 0.22, 0.76, 0x263b4d, 0, 0.78, -0.45);

  const group = new THREE.Group();
  const mesh = new THREE.Mesh(
    mergeGeometries(parts, false),
    new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 0, specular: 0x000000 })
  );
  group.add(mesh);
  const lamp = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.15, 0.11),
    new THREE.MeshLambertMaterial({ color: 0x3b2c1a, emissive: 0xffc86b, emissiveIntensity: 0.7 })
  );
  lamp.position.set(0, 1.20, -0.45);
  group.add(lamp);
  scene.add(group);
  return { group, lamp };
}

function buildBoatMotor(boatMesh) {
  const g = new THREE.Group();
  const parts = [];
  box(parts, 0.26, 0.22, 0.30, 0x2a3138, 0, 0.68, 1.38);
  box(parts, 0.22, 0.06, 0.26, 0xc29c4a, 0, 0.80, 1.38);
  box(parts, 0.09, 0.56, 0.11, 0x3b444d, 0, 0.36, 1.44);
  box(parts, 0.07, 0.07, 0.46, 0x23282e, -0.05, 0.66, 1.12);
  const body = new THREE.Mesh(
    mergeGeometries(parts, false),
    new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 40, specular: 0x444444 })
  );
  g.add(body);
  const prop = new THREE.Group();
  prop.position.set(0, 0.12, 1.54);
  const bladeMat = new THREE.MeshBasicMaterial({ color: 0xd8b84a });
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.02), bladeMat);
    b.rotation.z = (i * Math.PI * 2) / 3;
    prop.add(b);
  }
  g.add(prop);
  g.visible = false;
  boatMesh.add(g);
  return { group: g, prop };
}

function buildTools(camera) {
  const makeAxe = () => {
    const g = new THREE.Group();
    const parts = [];
    cyl(parts, 0.022, 0.026, 0.68, 0x7c5634, 0, 0, 0, 6);
    box(parts, 0.22, 0.14, 0.045, 0x9aa4ae, 0.09, 0.24, 0);
    box(parts, 0.05, 0.18, 0.02, 0xd8e0e6, 0.21, 0.24, 0);
    const mesh = new THREE.Mesh(mergeGeometries(parts, false), new THREE.MeshPhongMaterial({ vertexColors: true }));
    g.add(mesh);
    g.position.set(0.36, -0.25, -0.52);
    g.rotation.set(0.28, -0.35, 0.18);
    g.visible = false;
    camera.add(g);
    return g;
  };
  const makePick = () => {
    const g = new THREE.Group();
    const parts = [];
    cyl(parts, 0.022, 0.026, 0.72, 0x7c5634, 0, 0, 0, 6);
    box(parts, 0.42, 0.065, 0.06, 0x7c8690, 0, 0.29, 0);
    const p1 = new THREE.ConeGeometry(0.04, 0.16, 4);
    p1.rotateZ(-Math.PI / 2);
    p1.translate(0.26, 0.27, 0);
    parts.push(paint(p1, 0xc2ccd4));
    const p2 = new THREE.ConeGeometry(0.04, 0.16, 4);
    p2.rotateZ(Math.PI / 2);
    p2.translate(-0.26, 0.27, 0);
    parts.push(paint(p2, 0xc2ccd4));
    const mesh = new THREE.Mesh(mergeGeometries(parts, false), new THREE.MeshPhongMaterial({ vertexColors: true }));
    g.add(mesh);
    g.position.set(0.36, -0.25, -0.52);
    g.rotation.set(0.28, -0.35, 0.18);
    g.visible = false;
    camera.add(g);
    return g;
  };
  return { axe: makeAxe(), pick: makePick() };
}

function buildTotem(scene) {
  const g = new THREE.Group();
  const goldMat = new THREE.MeshPhongMaterial({
    color: 0xffd54a, emissive: 0xc27a10, emissiveIntensity: 0.6,
    shininess: 110, specular: 0xfff5c0,
  });
  const s = new THREE.Shape([
    new THREE.Vector2(0.75, 0),
    new THREE.Vector2(0.36, 0.28),
    new THREE.Vector2(-0.08, 0.26),
    new THREE.Vector2(-0.42, 0.12),
    new THREE.Vector2(-0.74, 0.34),
    new THREE.Vector2(-0.56, 0),
    new THREE.Vector2(-0.74, -0.34),
    new THREE.Vector2(-0.42, -0.12),
    new THREE.Vector2(-0.08, -0.26),
    new THREE.Vector2(0.36, -0.28),
  ]);
  const fish = new THREE.Mesh(
    new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2 }),
    goldMat
  );
  fish.position.z = -0.08;
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.16, 8), goldMat);
  plinth.position.y = -0.45;
  const light = new THREE.PointLight(0xffd258, 3.8, 22, 1.4);
  g.add(fish, plinth, light);
  g.visible = false;
  scene.add(g);
  return { group: g, light };
}

function buildAttackGulls(scene) {
  const gulls = [];
  const wingGeo = new THREE.BoxGeometry(0.95, 0.03, 0.26);
  const bodyGeo = new THREE.ConeGeometry(0.11, 0.56, 5);
  bodyGeo.rotateX(Math.PI / 2);
  const whiteMat = new THREE.MeshBasicMaterial({ color: 0xf4f7fa });
  const tipMat = new THREE.MeshBasicMaterial({ color: 0x2a333e });
  for (let i = 0; i < 12; i++) {
    const g = new THREE.Group();
    const b = new THREE.Mesh(bodyGeo, whiteMat);
    const w = new THREE.Mesh(wingGeo, i % 3 === 0 ? tipMat : whiteMat);
    g.add(b, w);
    g.visible = false;
    scene.add(g);
    gulls.push({ group: g, wings: w, angle: (i / 12) * Math.PI * 2, radius: 1.5 + (i % 4) * 0.9, speed: 3.4 + (i % 3) * 0.9, phase: i * 0.7 });
  }
  return gulls;
}

export function createKeeperSystem(scene, camera, boatMesh) {
  const { dockLampMat, dockLight } = buildLighthouseDock(scene);
  const keeper = buildCharacter({ coatHex: 0xd6a02c, pantsHex: 0x26384a, hatHex: 0x1e2c3a, beardHex: 0xeae6dc, withLantern: true });
  const keeperBoat = buildKeeperBoat(scene);
  const motor = buildBoatMotor(boatMesh);
  const tools = buildTools(camera);
  const totem = buildTotem(scene);
  const attackGulls = buildAttackGulls(scene);

  // Figuras sentadas en los dos bancos de la hoguera SOLO para la outro final
  const outroKeeper = buildCharacter({ coatHex: 0xd6a02c, pantsHex: 0x26384a, hatHex: 0x1e2c3a, beardHex: 0xeae6dc, seated: true });
  const outroPlayer = buildCharacter({ coatHex: 0x3b6e82, pantsHex: 0x2c343d, hatHex: 0x6e5034, beardHex: null, seated: true });
  const fgL = groundAt(-6.65, 19.05);
  const fgR = groundAt(-3.85, 19.35);
  outroKeeper.group.position.set(-6.65, fgL + 0.04, 19.05);
  outroKeeper.group.rotation.y = Math.atan2(CAMPFIRE.x - -6.65, CAMPFIRE.z - 19.05);
  outroPlayer.group.position.set(-3.85, fgR + 0.04, 19.35);
  outroPlayer.group.rotation.y = Math.atan2(CAMPFIRE.x - -3.85, CAMPFIRE.z - 19.35);
  outroKeeper.group.visible = false;
  outroPlayer.group.visible = false;
  scene.add(outroKeeper.group, outroPlayer.group);

  // Posición base del farero en su muelle del faro
  const dockStandR = 8.4;
  const lighthouseKeeperPos = { x: LX + SIN_A * dockStandR, y: 0.66, z: LZ + COS_A * dockStandR };
  const keeperBoatHome = { x: LX + SIN_A * 7.2 + COS_A * 2.1, z: LZ + COS_A * 7.2 - SIN_A * 2.1, yaw: DOOR_ANGLE + 0.1 };
  const keeperBoatPier = { x: WORLD.mooring.x + 2.4, z: WORLD.mooring.z - 2.2, yaw: 0.3 };

  scene.add(keeper.group);

  let atPier = false;
  let activeTool = null; // 'axe' | 'pick' | null
  let swingT = 0;
  let gullsActive = false;
  let gullsT = 0;

  function placeKeeperAt(isAtPier) {
    atPier = isAtPier;
    if (isAtPier) {
      keeper.group.position.set(WORLD.keeperPierPos.x - 1.15, 0.66, WORLD.keeperPierPos.z + 0.85);
      keeper.group.rotation.y = Math.atan2(WORLD.stand.x - keeper.group.position.x, WORLD.stand.z - keeper.group.position.z);
    } else {
      keeper.group.position.set(lighthouseKeeperPos.x, lighthouseKeeperPos.y, lighthouseKeeperPos.z);
      keeper.group.rotation.y = DOOR_ANGLE + 0.25;
    }
  }
  placeKeeperAt(false);

  return {
    lighthouseKeeperPos,
    get atPier() { return atPier; },
    setAtPier: placeKeeperAt,
    setMotorVisible(v) { motor.group.visible = !!v; },
    setOutroSeated(v) {
      outroKeeper.group.visible = !!v;
      outroPlayer.group.visible = !!v;
      keeper.group.visible = !v;
    },
    setTool(kind) {
      activeTool = kind;
      tools.axe.visible = kind === 'axe';
      tools.pick.visible = kind === 'pick';
    },
    swingTool() {
      swingT = 0.42;
    },
    showTotemAt(x, y, z, visible = true) {
      totem.group.visible = visible;
      if (visible) totem.group.position.set(x, y, z);
    },
    setAttackGulls(active) {
      gullsActive = active;
      gullsT = 0;
      for (const ag of attackGulls) ag.group.visible = active;
    },
    nearKeeperPier(p) {
      return atPier && Math.hypot(p.x - keeper.group.position.x, p.z - keeper.group.position.z) < 3.6;
    },
    keeperWorldPos() {
      return keeper.group.position;
    },
    update(dt, t, night, sailing, motorOn, speed) {
      const wantGlow = 0.35 + night * 1.45;
      dockLampMat.emissiveIntensity = wantGlow;
      dockLight.intensity = night * 4.5 + 0.6;
      if (keeper.lanternMat) keeper.lanternMat.emissiveIntensity = 0.5 + night * 1.8;
      if (keeper.lanternLight) keeper.lanternLight.intensity = 0.8 + night * 3.8;
      if (keeper.lanternPivot) keeper.lanternPivot.rotation.z = Math.sin(t * 1.8) * 0.14;

      // Suave movimiento de espera / trabajo del farero
      keeper.group.position.y = (atPier ? 0.66 : lighthouseKeeperPos.y) + Math.sin(t * 1.4) * 0.015;
      if (!atPier && night > 0.45) {
        keeper.group.rotation.y = DOOR_ANGLE + 0.25 + Math.sin(t * 0.45) * 0.35;
      }

      // Barco del farero flotando en su amarre actual
      const kb = atPier ? keeperBoatPier : keeperBoatHome;
      keeperBoat.group.position.set(kb.x, waveHeight(kb.x, kb.z, t) * 0.85 + 0.02, kb.z);
      keeperBoat.group.rotation.set(Math.sin(t * 1.1) * 0.04, kb.yaw, Math.cos(t * 0.9) * 0.05);
      keeperBoat.lamp.material.emissiveIntensity = 0.45 + night * 1.5;

      // Hélice del motor cuando está instalado
      if (motor.group.visible) {
        const spin = sailing && Math.abs(speed) > 0.2 ? (speed * 2.8) : (motorOn ? 2.0 : 0.0);
        motor.prop.rotation.z += dt * spin;
      }

      // Animación de golpe de hacha / pico
      if (swingT > 0) {
        swingT = Math.max(0, swingT - dt);
        const k = Math.sin((1 - swingT / 0.42) * Math.PI);
        const tool = activeTool === 'axe' ? tools.axe : tools.pick;
        if (tool) {
          tool.rotation.x = 0.28 - k * 1.15;
          tool.position.y = -0.25 + k * 0.08;
        }
      } else {
        const tool = activeTool === 'axe' ? tools.axe : tools.pick;
        if (tool && tool.visible) {
          tool.rotation.x = 0.28 + Math.sin(t * 2.4) * 0.03;
          tool.position.y = -0.25 + Math.sin(t * 2.4) * 0.008;
        }
      }

      // Giro brillante del tótem dorado cuando se muestra
      if (totem.group.visible) {
        totem.group.rotation.y += dt * 1.5;
        totem.light.intensity = 3.2 + Math.sin(t * 6.0) * 1.1;
      }

      // Bandada de gaviotas atacando la cámara al alejarse demasiado
      if (gullsActive) {
        gullsT += dt;
        for (const ag of attackGulls) {
          const a = ag.angle + gullsT * ag.speed;
          const r = THREE.MathUtils.lerp(5.5, ag.radius, Math.min(1, gullsT * 1.4));
          const x = camera.position.x + Math.cos(a) * r;
          const z = camera.position.z + Math.sin(a) * r;
          const y = camera.position.y + Math.sin(gullsT * 5.2 + ag.phase) * 0.8 + 0.15;
          ag.group.position.set(x, y, z);
          ag.group.lookAt(camera.position);
          ag.wings.rotation.z = Math.sin(gullsT * 19 + ag.phase) * 0.55;
        }
      }
    },
  };
}
