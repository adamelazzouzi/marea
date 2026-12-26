import * as THREE from 'three';

// ---------- Herramientas de primera persona (hacha y pico) ----------
// Separadas de keeper.js para desacoplar al jugador del PNJ farero.
export function createTools(camera) {
  const group = new THREE.Group();
  group.position.set(0.42, -0.34, -0.58);
  group.rotation.set(0.22, -0.38, 0.14);

  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x7c502b,
    roughness: 0.78,
    metalness: 0.02,
  });
  const gripMat = new THREE.MeshStandardMaterial({
    color: 0x452c1a,
    roughness: 0.9,
    metalness: 0.0,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x8e99a4,
    roughness: 0.34,
    metalness: 0.88,
  });
  const edgeMat = new THREE.MeshStandardMaterial({
    color: 0xcbd4dc,
    roughness: 0.2,
    metalness: 0.95,
  });

  // Hacha de leñador con empuñadura de cuero y filo pulido
  const axe = new THREE.Group();
  const axeHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.027, 0.78, 8), woodMat);
  const axeGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.03, 0.22, 8), gripMat);
  axeGrip.position.y = -0.26;
  const axeCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.028, 0.07, 8), ironMat);
  axeCollar.position.y = 0.24;
  const axeCheek = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.14, 0.17), ironMat);
  axeCheek.position.set(0, 0.26, -0.06);
  const axeEdge = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.19, 0.07), edgeMat);
  axeEdge.position.set(0, 0.26, -0.155);
  const axeBack = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.09, 0.055), ironMat);
  axeBack.position.set(0, 0.26, 0.045);
  axe.add(axeHandle, axeGrip, axeCollar, axeCheek, axeEdge, axeBack);
  axe.visible = false;

  // Pico de cantero con cabezal forjado y doble punta
  const pick = new THREE.Group();
  const pickHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.026, 0.78, 8), woodMat);
  const pickGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.029, 0.2, 8), gripMat);
  pickGrip.position.y = -0.27;
  const pickSocket = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.09, 0.075), ironMat);
  pickSocket.position.set(0, 0.27, 0);
  const pickHeadL = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.24, 6), ironMat);
  pickHeadL.rotation.x = Math.PI / 2 + 0.18;
  pickHeadL.position.set(0, 0.255, 0.13);
  const pickHeadR = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.22, 6), edgeMat);
  pickHeadR.rotation.x = -Math.PI / 2 - 0.18;
  pickHeadR.position.set(0, 0.255, -0.12);
  pick.add(pickHandle, pickGrip, pickSocket, pickHeadL, pickHeadR);
  pick.visible = false;

  group.add(axe, pick);
  camera.add(group);

  let toolKind = null;
  let swingT = 0;
  let pendingHide = false;

  function clearTool() {
    pendingHide = false;
    toolKind = null;
    axe.visible = false;
    pick.visible = false;
    swingT = 0;
    group.rotation.set(0.22, -0.38, 0.14);
    group.position.z = -0.58;
  }

  return {
    setTool(kind) {
      if (!kind) { clearTool(); return; }
      pendingHide = false;
      toolKind = kind;
      axe.visible = kind === 'axe';
      pick.visible = kind === 'pick';
    },
    stowAfterSwing() {
      if (!toolKind) return;
      if (swingT > 0) pendingHide = true;
      else clearTool();
    },
    swing() {
      swingT = 1;
    },
    update(dt, t) {
      if (!toolKind) return;
      if (swingT > 0) {
        swingT = Math.max(0, swingT - dt * 3.4);
        const s = Math.sin(swingT * Math.PI);
        group.rotation.x = 0.22 - s * 1.15;
        group.rotation.z = 0.14 + s * 0.28;
        group.position.z = -0.58 - s * 0.06;
        if (swingT === 0 && pendingHide) clearTool();
      } else {
        const sway = Math.sin(t * 2.2) * 0.015;
        group.rotation.x = 0.22 + sway;
        group.rotation.z = 0.14;
        group.position.z = -0.58;
      }
    },
    dispose() {
      camera.remove(group);
      woodMat.dispose();
      gripMat.dispose();
      ironMat.dispose();
      edgeMat.dispose();
    },
  };
}
