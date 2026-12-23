import * as THREE from 'three';

// ---------- Cinemáticas ----------
// Dos trabajos cortos y nada más: mover la cámara entre dos poses (sentarse y
// levantarse, con barras de cine) y un fundido a negro (dormir). Mientras hay
// un trabajo en marcha, main congela el reloj y la entrada: no se puede pescar
// ni andar a mitad de una transición.

const smoother = (t) => t * t * t * (t * (t * 6 - 15) + 10);

export function createCinema({ camera, ui }) {
  let job = null;
  const fromP = new THREE.Vector3();
  const toP = new THREE.Vector3();
  const fromQ = new THREE.Quaternion();
  const toQ = new THREE.Quaternion();
  const euler = new THREE.Euler(0, 0, 0, 'YXZ');

  return {
    get busy() { return job !== null; },
    move({ pos, pitch = 0, yaw = 0, dur = 2.2, lift = 0.2, onDone }) {
      fromP.copy(camera.position);
      fromQ.copy(camera.quaternion);
      toP.set(pos.x, pos.y, pos.z);
      euler.set(pitch, yaw, 0);
      toQ.setFromEuler(euler);
      job = { type: 'move', t: 0, dur, lift, onDone };
      ui.setCine(true);
    },
    fade({ onBlack, onDone }) {
      job = { type: 'fade', t: 0, out: 0.8, hold: 0.7, in: 0.9, black: false, onBlack, onDone };
    },
    update(dt) {
      if (!job) return;
      job.t += dt;
      if (job.type === 'move') {
        const k = smoother(Math.min(1, job.t / job.dur));
        camera.position.lerpVectors(fromP, toP, k);
        camera.position.y += Math.sin(k * Math.PI) * job.lift;
        camera.quaternion.slerpQuaternions(fromQ, toQ, k);
        if (job.t >= job.dur) {
          camera.position.copy(toP);
          camera.quaternion.copy(toQ);
          const done = job.onDone;
          job = null;
          ui.setCine(false);
          done?.();
        }
      } else {
        const { out, hold, in: fadeIn } = job;
        let a;
        if (job.t < out) a = smoother(job.t / out);
        else if (job.t < out + hold) {
          a = 1;
          if (!job.black) { job.black = true; job.onBlack?.(); }
        } else a = 1 - smoother(Math.min(1, (job.t - out - hold) / fadeIn));
        ui.setFade(a);
        if (job.t >= out + hold + fadeIn) {
          const done = job.onDone;
          job = null;
          ui.setFade(0);
          done?.();
        }
      }
    },
  };
}