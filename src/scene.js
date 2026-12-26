import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { QUALITY, DEFAULT_QUALITY } from './config.js';
import { initPBR } from './materials.js';
import { createSky } from './scene/sky.js';
import { createWorld } from './scene/world.js';
import { createLights } from './scene/lights.js';
import { createClouds, createBoat } from './scene/ambient.js';
import { applyDetail, wind } from './scene/detail.js';

function detectSoftwareGl() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const str = String(dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /(swiftshader|llvmpipe|softpipe|software|basic render)/i.test(str);
  } catch {
    return false;
  }
}

export function createStage(canvas) {
  const isSoftwareGl = detectSoftwareGl();
  const renderer = new THREE.WebGLRenderer({
    canvas, antialias: !isSoftwareGl, stencil: false, powerPreference: 'high-performance',
  });
  renderer.setClearColor(0x0a1626, 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;   // se refresca cada 3 frames

  // Inicializa la biblioteca PBR compartida usando el anisotrópico real del hardware
  initPBR(renderer, isSoftwareGl);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xc97a6a, 95, 250);

  // Entorno IBL real (RoomEnvironment) para reflejos naturales en latón, hierro y cristal
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.55;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 750);
  camera.rotation.order = 'YXZ';
  camera.position.set(0.45, 2.0, 9.2);
  camera.rotation.x = -0.05;
  scene.add(camera);

  // ---------- Luces ----------
  const hemi = new THREE.HemisphereLight(0x7a9ac8, 0x16222e, 0.95);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffb070, 2.35);
  sun.position.set(-32, 14, -90);
  Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 10, far: 185 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.04;
  sun.target.position.set(0, 0, 18);
  scene.add(sun, sun.target);

  const skyUniforms = createSky(scene);
  createWorld(scene);
  const { lampMat, lightLampMat, glowPier, glowLight, beam } = createLights(scene);
  const { clouds, cloudMat } = createClouds(scene);
  const boat = createBoat(scene);
  const lampLevel = { value: 1.8 };

  // ---------- Post-procesado selectivo (solo GPU real y calidad media/alta) ----------
  let composer = null;
  let bloomPass = null;
  let postEnabled = false;
  if (!isSoftwareGl) {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.16, 0.3, 0.94,
    );
    // Evita que un píxel NaN/Inf se propague por los 5 mips de bloom y vuelva transparente el canvas
    const highMat = bloomPass.materialHighPassFilter;
    highMat.fragmentShader = highMat.fragmentShader.replace(
      'vec4 texel = texture2D( tDiffuse, vUv );',
      `vec4 texel = texture2D( tDiffuse, vUv );
      texel.r = (texel.r >= 0.0 && texel.r <= 64.0) ? texel.r : (texel.r > 64.0 ? 64.0 : 0.0);
      texel.g = (texel.g >= 0.0 && texel.g <= 64.0) ? texel.g : (texel.g > 64.0 ? 64.0 : 0.0);
      texel.b = (texel.b >= 0.0 && texel.b <= 64.0) ? texel.b : (texel.b > 64.0 ? 64.0 : 0.0);
      texel.a = 1.0;`
    );
    highMat.needsUpdate = true;

    const outputPass = new OutputPass();
    // Fuerza alpha = 1.0 y valores finitos para que WebGL (alpha:true por defecto) jamás transparente el canvas
    outputPass.material.fragmentShader = outputPass.material.fragmentShader
      .replace(
        'gl_FragColor = texture2D( tDiffuse, vUv );',
        `gl_FragColor = texture2D( tDiffuse, vUv );
        gl_FragColor.r = (gl_FragColor.r >= 0.0 && gl_FragColor.r <= 64.0) ? gl_FragColor.r : (gl_FragColor.r > 64.0 ? 64.0 : 0.0);
        gl_FragColor.g = (gl_FragColor.g >= 0.0 && gl_FragColor.g <= 64.0) ? gl_FragColor.g : (gl_FragColor.g > 64.0 ? 64.0 : 0.0);
        gl_FragColor.b = (gl_FragColor.b >= 0.0 && gl_FragColor.b <= 64.0) ? gl_FragColor.b : (gl_FragColor.b > 64.0 ? 64.0 : 0.0);
        gl_FragColor.a = 1.0;`
      )
      .replace(/\}\s*$/, '\tgl_FragColor.a = 1.0;\n\t\t}');
    outputPass.material.needsUpdate = true;

    composer.addPass(bloomPass);
    composer.addPass(outputPass);
  }

  // ---------- Calidad, tamaño y resolución adaptable ----------
  let current = QUALITY[DEFAULT_QUALITY];
  let qualityName = DEFAULT_QUALITY;
  let shadowSize = isSoftwareGl ? 0 : 1024;
  let fakes = null;
  let compiled = false;
  let frame = 0;
  let scale = 1;
  let lastW = 0;
  let lastH = 0;
  let lastPr = 0;

  function syncPost() {
    if (!composer || !bloomPass) { postEnabled = false; return; }
    if (qualityName === 'high') {
      postEnabled = true;
      bloomPass.strength = 0.24;
      bloomPass.radius = 0.36;
      bloomPass.threshold = 0.92;
    } else if (qualityName === 'medium') {
      postEnabled = true;
      bloomPass.strength = 0.14;
      bloomPass.radius = 0.28;
      bloomPass.threshold = 0.95;
    } else {
      postEnabled = false;
    }
  }
  syncPost();

  function resize() {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    const pr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, current.pixelRatio) * scale;
    if (w !== lastW || h !== lastH || Math.abs(pr - lastPr) > 1e-4) {
      const prChanged = Math.abs(pr - lastPr) > 1e-4;
      lastW = w;
      lastH = h;
      lastPr = pr;
      renderer.setPixelRatio(pr);
      renderer.setSize(w, h);
      if (composer) {
        if (prChanged) composer.setPixelRatio(pr);
        composer.setSize(w, h);
        bloomPass?.resolution?.set(Math.round(w * pr), Math.round(h * pr));
      }
    }
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  // Baja: sin sombras. Media: 1024. Alta: 2048.
  function applyShadows() {
    sun.castShadow = shadowSize > 0;
    if (shadowSize && sun.shadow.mapSize.x !== shadowSize) {
      sun.shadow.mapSize.set(shadowSize, shadowSize);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    }
    renderer.shadowMap.needsUpdate = true;
    fakes?.forEach((f) => { f.visible = shadowSize === 0; });
  }
  applyShadows();

  function govern() {
    // Evita redimensionar el swapchain del canvas en caliente (causaba borrados de 1 frame al reasignar FBOs)
  }

  return {
    renderer, scene, camera, boat, isSoftwareGl,
    parts: {
      skyUniforms, sun, hemi, lampMat, lightLampMat, lampLevel,
      glowPierMat: glowPier.material,
      glowLightMat: glowLight.material,
      cloudMat, beam,
    },
    getScale() { return scale; },
    setQuality(name) {
      qualityName = QUALITY[name] ? name : DEFAULT_QUALITY;
      current = QUALITY[qualityName];
      shadowSize = isSoftwareGl ? 0 : ({ low: 0, high: 2048 }[qualityName] ?? 1024);
      syncPost();
      applyShadows();
      scale = 1;
      resize();
      return current;
    },
    render() {
      if (postEnabled && composer) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }
    },
    afterDraw(cb) {
      const gl = renderer.getContext();
      if (!gl?.fenceSync) {
        window.setTimeout(() => requestAnimationFrame(cb), 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          window.setTimeout(cb, 80);
        }
      };
      window.setTimeout(poll, 5);
    },
    update(dt, t) {
      govern(dt);
      // En el primer frame la isla ya está montada
      if (!fakes) {
        fakes = applyDetail(scene, camera);
        applyShadows();
        if (!compiled && !isSoftwareGl) {
          compiled = true;
          renderer.compile(scene, camera);
        }
      }
      wind.value = t;
      if (frame++ % 3 === 0) renderer.shadowMap.needsUpdate = true;
      for (const c of clouds) {
        c.position.x += c.userData.speed * dt;
        if (c.position.x > 175) c.position.x = -175;
      }
      glowPier.lookAt(camera.position);
      glowLight.lookAt(camera.position);
      const flicker = 1 + Math.sin(t * 9.3) * 0.07 + Math.sin(t * 23.7) * 0.035;
      lampMat.emissiveIntensity = lampLevel.value * flicker;
      lightLampMat.emissiveIntensity = lampLevel.value * 1.15 * flicker;
    },
  };
}