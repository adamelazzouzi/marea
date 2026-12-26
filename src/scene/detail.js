// ---------- Sombras, grano procedural y viento explícito ----------
export const wind = { value: 0 };

const NOISE = `
varying vec3 vDet;
float dh(vec3 p){ return fract(sin(dot(p, vec3(12.99, 78.23, 37.72))) * 43758.55); }
float dn(vec3 p){
  vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(dh(i),dh(i+vec3(1,0,0)),f.x), mix(dh(i+vec3(0,1,0)),dh(i+vec3(1,1,0)),f.x), f.y),
             mix(mix(dh(i+vec3(0,0,1)),dh(i+vec3(1,0,1)),f.x), mix(dh(i+vec3(0,1,1)),dh(i+vec3(1,1,1)),f.x), f.y), f.z);
}
`;

function patch(mat, { sway, grain }) {
  const prev = mat.onBeforeCompile.bind(mat);
  const key = `detail-${sway}-${grain}-${mat.onBeforeCompile.toString()}`;
  mat.onBeforeCompile = (shader, renderer) => {
    prev(shader, renderer);
    shader.uniforms.uWind = wind;
    const move = sway ? `
      {
        float h = clamp(position.y, 0.0, 1.5);
        float w = sin(uWind * 1.65 + position.x * 0.9 + position.z * 0.7) * 0.035;
        transformed.x += w * (0.35 + h * 0.65);
        transformed.z += cos(uWind * 1.25 + position.z * 1.1) * 0.025 * (0.35 + h * 0.65);
      }` : '';
    shader.vertexShader = 'uniform float uWind;\nvarying vec3 vDet;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n vDet = position;${move}`);
    if (grain) {
      shader.fragmentShader = NOISE + shader.fragmentShader.replace('#include <color_fragment>', `
        #include <color_fragment>
        {
          float near = 1.0 - smoothstep(8.0, 35.0, length(vViewPosition));
          vec3 c = diffuseColor.rgb;
          float g = (dn(vDet * 2.2) - 0.5) * 0.18 + (dn(vDet * 14.0) - 0.5) * 0.16 * near;
          if (c.r < 0.35 && c.r > c.g * 1.3 && c.g > c.b * 1.2)
            g += (dn(vDet * vec3(1.5, 22.0, 22.0)) - 0.5) * 0.32 * near;
          diffuseColor.rgb *= 1.0 + g;
        }`);
    }
  };
  mat.customProgramCacheKey = () => key;
  mat.needsUpdate = true;
}

// Recorre la escena una vez. Devuelve los discos de sombra falsa.
export function applyDetail(scene, camera) {
  const done = new Set();
  const fakes = [];
  scene.traverse((o) => {
    if (!o.isMesh) return;
    for (let p = o; p; p = p.parent) if (p === camera) return;
    const m = o.material;
    if (!m) return;
    if (m.transparent) {
      if (m.color?.getHex() === 0x081420) fakes.push(o);
      return;
    }
    const isLegacy = m.isMeshLambertMaterial || m.isMeshPhongMaterial;
    const isPbr = m.isMeshStandardMaterial || m.isMeshPhysicalMaterial;
    if (!isLegacy && !isPbr) return;

    const emissiveHex = m.emissive?.getHex?.() ?? 0;
    if (!m.userData.noShadowCast) o.castShadow = emissiveHex === 0;
    o.receiveShadow = true;

    if (done.has(m)) return;
    done.add(m);

    const sway = m.userData.sway === true;
    const wantsGrain = isLegacy && !m.userData.pbr && !m.map && (m.userData.grain === true || !m.userData.still);
    if (sway || wantsGrain) {
      patch(m, { sway, grain: wantsGrain });
    }
  });
  return fakes;
}