// Dodo, maskot dinosaurus 3D. Seluruhnya dibentuk dari geometri sederhana.
import { THREE, mat, mesh, createStage } from './stage3d.js';

export function createDino() {
  const group = new THREE.Group(); // posisi di panggung
  const body = new THREE.Group(); // bagian yang bergerak
  group.add(body);
  const green = mat(0x55c98a);
  const cream = mat(0xfff0bf);
  const orange = mat(0xff9440);
  const dark = mat(0x26233f, { roughness: 0.15 });
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const pink = mat(0xff8fa3);
  const ball = (r) => new THREE.SphereGeometry(r, 32, 24);

  const torso = mesh(ball(1), green, 0, 0, 0);
  torso.scale.set(0.95, 1.08, 0.9);
  const belly = mesh(ball(0.8), cream, 0, -0.08, 0.5);
  belly.scale.set(0.8, 1, 0.62);
  body.add(torso, belly);

  const head = new THREE.Group();
  head.position.set(0, 1.55, 0.1);
  const skull = mesh(ball(1.02), green);
  skull.scale.set(1.08, 0.95, 0.98);
  const snout = mesh(ball(0.62), green, 0, -0.26, 0.72);
  snout.scale.set(1.2, 0.72, 0.85);
  head.add(skull, snout);

  const eyes = [];
  for (const s of [-1, 1]) {
    const eye = new THREE.Group();
    eye.position.set(s * 0.45, 0.2, 0.82);
    const iris = mesh(ball(0.2), dark);
    iris.scale.set(0.9, 1.15, 0.6);
    eye.add(iris, mesh(ball(0.065), white, 0.05, 0.09, 0.12), mesh(ball(0.03), white, -0.06, -0.07, 0.12));
    eyes.push(eye);
    const cheek = mesh(ball(0.17), pink, s * 0.8, -0.2, 0.68);
    cheek.scale.set(1, 0.7, 0.4);
    cheek.rotation.y = s * 0.6;
    const nostril = mesh(ball(0.045), dark, s * 0.17, -0.06, 1.21);
    head.add(eye, cheek, nostril);
  }
  // Senyum mengikuti permukaan moncong.
  const lip = Array.from({ length: 13 }, (_, i) => {
    const x = (i / 6 - 1) * 0.36;
    const y = -0.42 + (x / 0.36) ** 2 * 0.13;
    return new THREE.Vector3(x, y, 0.72 + 0.527 * Math.sqrt(1 - (x / 0.744) ** 2 - ((y + 0.26) / 0.446) ** 2));
  });
  const smile = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lip), 32, 0.03, 8), dark);
  head.add(smile);
  [[1.02, 0.12, 0.34], [0.95, -0.38, 0.38], [0.62, -0.78, 0.36]].forEach(([y, z, r]) => {
    const spike = mesh(new THREE.ConeGeometry(r * 0.75, r * 1.7, 20), orange, 0, y, z);
    spike.rotation.x = Math.atan2(z, y);
    head.add(spike);
  });
  body.add(head);

  const arms = [];
  for (const s of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(s * 0.82, 0.38, 0.25);
    arm.add(mesh(new THREE.CapsuleGeometry(0.2, 0.42, 8, 16), green, 0, -0.3, 0));
    arm.rotation.z = s * 0.55;
    arms.push(arm);
    body.add(arm);
  }
  const feet = [];
  for (const s of [-1, 1]) {
    const leg = mesh(new THREE.CapsuleGeometry(0.32, 0.25, 8, 16), green, s * 0.5, -1.05, 0.05);
    const foot = mesh(ball(0.38), green, s * 0.52, -1.36, 0.25);
    foot.scale.set(1, 0.55, 1.3);
    for (const k of [-1, 0, 1]) foot.add(mesh(ball(0.09), cream, k * 0.2, -0.05, 0.32));
    feet.push(foot);
    group.add(foot);
    body.add(leg);
  }
  const tail = new THREE.Group();
  tail.position.set(0.35, -0.55, -0.55);
  for (let i = 0; i < 7; i++) tail.add(mesh(ball(0.5 - i * 0.062), green, i * 0.25, i * i * 0.022, -i * 0.05));
  body.add(tail);

  const shadow = mesh(new THREE.CircleGeometry(1.35, 40), new THREE.MeshBasicMaterial({ color: 0x1d3b2c, transparent: true, opacity: 0.2, depthWrite: false }), 0, -1.6, 0);
  shadow.rotation.x = -Math.PI / 2;
  group.add(shadow);

  let action = null;
  let clock = 0;
  let blinkAt = 2;
  const look = { x: 0, y: 0 };
  const DURATION = { jump: 0.9, wave: 1.8, dance: 1e9 };

  return {
    group,
    lookAt(x, y) { look.x = x; look.y = y; },
    play(name) { action = name; clock = 0; },
    update(dt, t) {
      clock += dt;
      if (action && clock > DURATION[action]) action = null;
      let y = 0;
      let squash = 1 + Math.sin(t * 2.4) * 0.018;
      let turn = 0;
      let left = -0.55;
      let right = 0.55;
      if (action === 'jump') {
        const p = clock / DURATION.jump;
        y = Math.sin(Math.PI * p) * 1.1;
        turn = p * p * (3 - 2 * p) * Math.PI * 2;
        left = -2.4; right = 2.4;
        squash = 1 + Math.sin(Math.PI * p) * 0.08;
      } else if (action === 'wave') {
        right = 2.35 + Math.sin(clock * 13) * 0.35;
      } else if (action === 'dance') {
        const b = clock * 6;
        y = Math.abs(Math.sin(b)) * 0.35;
        turn = Math.sin(b / 2) * 0.5;
        left = -1.8 + Math.sin(b) * 0.7;
        right = 1.8 + Math.sin(b) * 0.7;
      }
      const ease = Math.min(1, dt * 12);
      body.position.y = y;
      feet.forEach((f) => { f.position.y = -1.36 + y; });
      group.rotation.y = turn;
      body.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));
      arms[0].rotation.z += (left - arms[0].rotation.z) * ease;
      arms[1].rotation.z += (right - arms[1].rotation.z) * ease;
      head.rotation.y += (look.x * 0.45 - head.rotation.y) * ease * 0.5;
      head.rotation.x += (look.y * 0.25 - head.rotation.x) * ease * 0.5;
      head.rotation.z = Math.sin(t * 1.3) * 0.035;
      tail.rotation.y = Math.sin(t * 2.2) * 0.25;
      if (t > blinkAt + 0.14) blinkAt = t + 2 + Math.random() * 3;
      const shut = t > blinkAt ? 0.1 : 1;
      eyes.forEach((e) => { e.scale.y = shut; });
      shadow.scale.setScalar(1 - y * 0.25);
    },
  };
}

// Panggung siap pakai berisi Dodo saja. Mengembalikan null bila WebGL tidak tersedia.
export function dinoStage(host) {
  const dino = createDino();
  let stage;
  try {
    stage = createStage(host, {
      fov: 30,
      onFrame: (dt, t) => dino.update(dt, t),
      onResize: ({ camera, w, h }) => {
        const half = Math.tan((camera.fov * Math.PI) / 360);
        camera.position.set(0, 1.5, Math.max(2.85 / half, 1.75 / (half * (w / h))));
        camera.lookAt(0, 0.75, 0);
      },
    });
  } catch (err) {
    console.warn('WebGL tidak tersedia', err);
    return null;
  }
  stage.scene.add(dino.group);
  const onMove = (e) => {
    const r = host.getBoundingClientRect();
    const clamp = (n) => Math.max(-1, Math.min(1, n));
    dino.lookAt(clamp((e.clientX - r.left - r.width / 2) / 400), clamp((e.clientY - r.top - r.height / 3) / 400));
  };
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerdown', onMove);
  return {
    play: dino.play,
    destroy() {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onMove);
      stage.destroy();
    },
  };
}
