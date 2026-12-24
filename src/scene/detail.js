// ---------- Sombras, grano procedural y viento ----------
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

function patch(mat, sway) {
  const prev = mat.onBeforeCompile.bind(mat);
  const key = `detail-${sway}-${mat.onBeforeCompile.toString()}`;
  mat.onBeforeCompile = (shader, renderer) => {
    prev(shader, renderer);
    shader.uniforms.uWind = wind;
    const move = sway ? `
      #ifdef USE_COLOR
      if (color.g > color.r * 1.2 && color.g > color.b * 1.2) {
        transformed.x += sin(uWind * 1.7 + position.x * 0.9 + position.z * 0.7) * 0.035;
        transformed.z += cos(uWind * 1.3 + position.z * 1.1) * 0.025;
      }
      #endif` : '';
    shader.vertexShader = 'uniform float uWind;\nvarying vec3 vDet;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n vDet = position;${move}`);
    shader.fragmentShader = NOISE + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      {
        float near = 1.0 - smoothstep(8.0, 35.0, length(vViewPosition));
        vec3 c = diffuseColor.rgb;
        float grain = (dn(vDet * 2.2) - 0.5) * 0.24 + (dn(vDet * 14.0) - 0.5) * 0.22 * near;
        if (c.r < 0.35 && c.r > c.g * 1.3 && c.g > c.b * 1.2)
          grain += (dn(vDet * vec3(1.5, 22.0, 22.0)) - 0.5) * 0.45 * near;
        diffuseColor.rgb *= 1.0 + grain;
      }`);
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
    if (m.transparent) {
      if (m.color?.getHex() === 0x081420) fakes.push(o);
      return;
    }
    if (!m.isMeshLambertMaterial && !m.isMeshPhongMaterial) return;
    o.castShadow = m.emissive.getHex() === 0;
    o.receiveShadow = true;
    if (o.isInstancedMesh || done.has(m)) return;
    done.add(m);
    patch(m, m.isMeshPhongMaterial && m.vertexColors && !m.userData.still);
  });
  return fakes;
}