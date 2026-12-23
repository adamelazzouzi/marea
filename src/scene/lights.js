import * as THREE from 'three';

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
        float a = (1.0 - smoothstep(0.0, 1.0, d)) * uStrength;
        gl_FragColor = vec4(uColor, a);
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

// ---------- Haz del faro ----------
const BEAM_LEN = 72;
function makeBeam() {
  const geo = new THREE.ConeGeometry(5.5, BEAM_LEN, 18, 1, true);
  geo.translate(0, -BEAM_LEN / 2, 0);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(0xffd9a0) },
      uOpacity: { value: 0 },
    },
    vertexShader: `
      varying float vAlong;
      void main(){
        vAlong = clamp(-position.y / ${BEAM_LEN.toFixed(1)}, 0.0, 1.0);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 uColor; uniform float uOpacity; varying float vAlong;
      void main(){
        float a = 1.0 - vAlong;
        a *= a;
        a *= uOpacity;
        if (a <= 0.001) discard;
        gl_FragColor = vec4(uColor * a, a);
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
  const group = new THREE.Group();
  group.add(mesh);
  return { group, mat };
}

export function createLights(scene) {
  // ---------- Lámparas y halos ----------
  // OPTIMIZACIÓN: Lambert emisivo en vez de Standard: el farol es una cajita
  // brillante, no necesita PBR.
  const lampMat = new THREE.MeshLambertMaterial({ color: 0xffc46a, emissive: 0xffb347, emissiveIntensity: 1.8 });
  const pierLamp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.16), lampMat);
  pierLamp.position.set(-1.15, 2.36, 5.2);
  scene.add(pierLamp);
  const lightLampMat = lampMat.clone();
  const lightLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.8, 12), lightLampMat);
  lightLamp.position.set(-24, 7.65, -30);
  scene.add(lightLamp);
  const glowPier = makeGlow(0xffb347, 1.4);
  glowPier.position.copy(pierLamp.position);
  // OPTIMIZACIÓN iGPU: FrontSide en vez de DoubleSide. El halo del farol nunca
  // se ve por detrás desde la cámara del jugador: la mitad de fragmentos ahorrados.
  const glowLight = makeGlow(0xffc46a, 6.5);
  glowLight.material.side = THREE.FrontSide;
  glowLight.position.copy(lightLamp.position);
  scene.add(glowPier, glowLight);

  // ---------- Haz ----------
  const beam = makeBeam();
  beam.group.position.copy(lightLamp.position);
  scene.add(beam.group);
  return { lampMat, lightLampMat, glowPier, glowLight, beam };
}