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
        if (d >= 1.0) discard;
        // Núcleo cálido con corona suave (evita sensación de círculo plano)
        float core = exp(-d * d * 9.0) * 0.65;
        float halo = pow(max(1.0 - d, 0.0), 2.3) * 0.65;
        float a = (core + halo) * uStrength;
        gl_FragColor = vec4(uColor * (1.0 + core * 0.5), a);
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

// ---------- Haz del faro volumétrico (sin bordes duros) ----------
const BEAM_LEN = 76;
function makeBeam() {
  const geo = new THREE.ConeGeometry(6.8, BEAM_LEN, 22, 1, true);
  geo.translate(0, -BEAM_LEN / 2, 0);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(0xffdfa6) },
      uOpacity: { value: 0 },
    },
    vertexShader: `
      varying float vAlong;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      void main(){
        vAlong = clamp(-position.y / ${BEAM_LEN.toFixed(1)}, 0.0, 1.0);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mv.xyz;
        vNormalV = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 uColor; uniform float uOpacity;
      varying float vAlong; varying vec3 vNormalV; varying vec3 vViewPos;
      void main(){
        // Atenuación longitudinal + borde suave Fresnel para ocultar la silueta del cono
        float along = pow(max(1.0 - vAlong, 0.0), 1.75) * smoothstep(0.0, 0.06, vAlong);
        float edge = pow(abs(dot(normalize(vNormalV), normalize(vViewPos))), 1.85);
        float a = along * edge * uOpacity * 2.25;
        if (a <= 0.001) discard;
        vec3 col = mix(vec3(0.95, 0.78, 0.50), vec3(1.0, 0.94, 0.80), pow(1.0 - vAlong, 2.5));
        gl_FragColor = vec4(col * uColor * a, a);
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

  // Haz opuesto más tenue para dar equilibrio clásico de faro costero
  const backMesh = new THREE.Mesh(geo, mat);
  backMesh.rotation.x = -Math.PI / 2;
  backMesh.scale.set(0.72, 0.65, 0.72);
  backMesh.frustumCulled = false;
  backMesh.renderOrder = 4;

  const group = new THREE.Group();
  group.add(mesh, backMesh);
  return { group, mat };
}

export function createLights(scene) {
  // ---------- Lámparas y halos ----------
  const lampMat = new THREE.MeshLambertMaterial({ color: 0xffc86e, emissive: 0xffb347, emissiveIntensity: 1.9 });
  const pierLamp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.16), lampMat);
  pierLamp.position.set(-1.15, 2.36, 5.2);
  scene.add(pierLamp);

  const lightLampMat = lampMat.clone();
  const lightLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.82, 12), lightLampMat);
  lightLamp.position.set(-24, 7.65, -30);
  scene.add(lightLamp);

  const glowPier = makeGlow(0xffb858, 1.8);
  glowPier.position.copy(pierLamp.position);

  // OPTIMIZACIÓN iGPU: FrontSide en vez de DoubleSide.
  const glowLight = makeGlow(0xffcf7a, 8.2);
  glowLight.material.side = THREE.FrontSide;
  glowLight.position.copy(lightLamp.position);
  scene.add(glowPier, glowLight);

  // ---------- Haz ----------
  const beam = makeBeam();
  beam.group.position.copy(lightLamp.position);
  scene.add(beam.group);
  return { lampMat, lightLampMat, glowPier, glowLight, beam };
}