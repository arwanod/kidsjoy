// Pop Balon (3D).
// Level 1: warna dan angka 1-10. Level 2: huruf dan angka belasan. Level 3: tambah dan kurang.
import { PRAISE } from '../../shared/i18n.js';
import { pick, rand } from '../../shared/words.js';
import { THREE, createStage, mat, mesh } from '../../shared/stage3d.js';

const TOTAL = 6;
const COUNT = 8;
const R = 0.74;
const COLORS = [
  { hex: 0xe5304a, id: 'merah', en: 'red' },
  { hex: 0x2384e8, id: 'biru', en: 'blue' },
  { hex: 0xffc91f, id: 'kuning', en: 'yellow' },
  { hex: 0x2fa862, id: 'hijau', en: 'green' },
  { hex: 0x8650e6, id: 'ungu', en: 'purple' },
  { hex: 0xff8420, id: 'oranye', en: 'orange' },
];
const same = (s) => ({ id: String(s), en: String(s) });

function newTask(level, turn) {
  if (level === 1 && turn % 2 === 0) {
    const c = pick(COLORS);
    return {
      need: 3, value: c,
      prompt: { id: `Pecahkan 3 balon ${c.id}!`, en: `Pop 3 ${c.en} balloons!` },
      other: () => pick(COLORS.filter((x) => x !== c)), byColor: true,
    };
  }
  if (level === 3) {
    const minus = rand(2) === 1;
    const a = 2 + rand(minus ? 9 : 8);
    const b = 1 + rand(minus ? a - 1 : 10 - a);
    const value = minus ? a - b : a + b;
    return {
      need: 1, value,
      prompt: {
        id: `${a} ${minus ? '−' : '+'} ${b} = ?`, en: `${a} ${minus ? '−' : '+'} ${b} = ?`,
        speech: { id: `Berapa ${a} ${minus ? 'kurang' : 'tambah'} ${b}?`, en: `What is ${a} ${minus ? 'minus' : 'plus'} ${b}?` },
      },
      answer: { id: `${a} ${minus ? 'kurang' : 'tambah'} ${b} sama dengan ${value}`, en: `${a} ${minus ? 'minus' : 'plus'} ${b} equals ${value}` },
      other: () => { let n; do n = 1 + rand(10); while (n === value); return n; },
    };
  }
  const letters = level === 2 && turn % 2 === 0;
  const make = () => (letters ? String.fromCharCode(65 + rand(26)) : level === 1 ? 1 + rand(10) : 10 + rand(11));
  const value = make();
  return {
    need: 2, value,
    prompt: letters
      ? { id: `Pecahkan huruf ${value}!`, en: `Pop the letter ${value}!` }
      : { id: `Pecahkan angka ${value}!`, en: `Pop the number ${value}!` },
    other: () => { let x; do x = make(); while (x === value); return x; },
  };
}

export function mount(ctx) {
  let task = null;
  let done = 0;
  let popped = 0;
  let mistakes = 0;
  let locked = false;
  let lanes = 1;
  let halfW = 1;
  let halfH = 1;
  const balloons = [];
  const bits = [];

  const stage = createStage(ctx.root, {
    fov: 36,
    onFrame: animate,
    onResize({ camera, w, h }) {
      // Posisi tegak: kamera mundur supaya tetap muat empat jalur balon.
      const half = Math.tan((camera.fov * Math.PI) / 360);
      camera.position.z = Math.max(10, 3.75 / (half * (w / h)));
      halfH = half * camera.position.z;
      halfW = halfH * (w / h);
      lanes = Math.max(2, Math.min(COUNT, Math.floor((halfW * 2 - 0.4) / 1.75)));
    },
  });
  stage.canvas.style.touchAction = 'none';
  const { scene } = stage;
  const speed = [0.6, 0.72, 0.72][ctx.level - 1];
  const sphere = new THREE.SphereGeometry(R, 32, 24);
  const knot = new THREE.ConeGeometry(0.11, 0.16, 16);
  const bit = new THREE.SphereGeometry(0.09, 10, 8);

  function label(text) {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    const s = String(text);
    g.font = `700 ${s.length > 1 ? 140 : 176}px ui-rounded, "Arial Rounded MT Bold", sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.lineWidth = 26;
    g.strokeStyle = '#2b2a4c';
    g.strokeText(s, 128, 136);
    g.fillStyle = '#fff';
    g.fillText(s, 128, 136);
    if (s === '6' || s === '9') g.fillRect(84, 222, 88, 12); // garis bawah pembeda 6 dan 9
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    return mesh(new THREE.PlaneGeometry(1.15, 1.15), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }), 0, 0, R + 0.03);
  }

  function dress(b) {
    if (b.node) { scene.remove(b.node); b.node.traverse((o) => { if (o.material) { o.material.map?.dispose(); o.material.dispose(); } }); }
    const rights = balloons.filter((x) => x !== b && x.ok && !x.leaving).length;
    b.ok = rights < Math.max(2, task.need - popped) || Math.random() < 0.15;
    b.value = b.ok ? task.value : task.other();
    b.color = task.byColor ? b.value : pick(COLORS);
    b.leaving = false;
    const node = new THREE.Group();
    const skin = mat(b.color.hex, { roughness: 0.22 });
    const body = mesh(sphere, skin);
    body.scale.y = 1.14;
    const shine = mesh(sphere, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 }), -0.33, 0.44, 0.5);
    shine.scale.set(0.12, 0.2, 0.08);
    shine.rotation.z = -0.5;
    const curve = new THREE.CatmullRomCurve3([[0, -0.95, 0], [0.09, -1.25, 0], [-0.08, -1.6, 0], [0.03, -1.95, 0]].map((p) => new THREE.Vector3(...p)));
    node.add(body, shine, mesh(knot, skin, 0, -0.9, 0), mesh(new THREE.TubeGeometry(curve, 16, 0.014, 5), mat(0x2b2a4c)));
    if (!task.byColor) node.add(label(b.value));
    b.node = node;
    scene.add(node);
  }

  function respawn(b) {
    dress(b);
    const lane = b.i % lanes;
    const lowest = Math.min(Infinity, ...balloons.filter((x) => x !== b && x.node && x.i % lanes === lane && !x.leaving).map((x) => x.y));
    b.y = Math.min(-halfH - 1.1 - Math.random() * 5, lowest - 2.7);
    b.shake = 0;
    b.node.position.set(0, b.y, 0);
  }

  function animate(dt, time) {
    if (!task) return;
    const width = (halfW * 2 - 0.4) / lanes;
    for (const b of balloons) {
      const entering = b.y < -halfH * 0.55;
      b.y += dt * (b.leaving ? 8 : speed * (entering ? 2.6 : 1));
      if (!b.leaving) {
        // Jaga jarak dengan balon di atasnya pada jalur yang sama.
        for (const o of balloons) {
          if (o !== b && !o.leaving && o.i % lanes === b.i % lanes && o.y >= b.y) b.y = Math.min(b.y, o.y - 2.7);
        }
      }
      if (b.y > halfH + 1.9) { respawn(b); continue; }
      b.shake = Math.max(0, b.shake - dt * 2);
      const x = -halfW + 0.2 + width * ((b.i % lanes) + 0.5);
      b.node.position.set(x + Math.sin(time * 1.1 + b.i * 1.7) * 0.1 + Math.sin(time * 45) * b.shake * 0.16, b.y, 0);
      b.node.rotation.z = Math.sin(time * 1.3 + b.i) * 0.06;
      b.node.rotation.y = Math.sin(time * 0.8 + b.i) * 0.12;
    }
    for (let i = bits.length - 1; i >= 0; i--) {
      const p = bits[i];
      p.life -= dt * 1.5;
      if (p.life <= 0) { scene.remove(p.node); p.node.material.dispose(); bits.splice(i, 1); continue; }
      p.v.y -= dt * 9;
      p.node.position.addScaledVector(p.v, dt);
      p.node.scale.setScalar(p.life);
    }
  }

  function burst(b) {
    for (let i = 0; i < 16; i++) {
      const node = mesh(bit, mat(i % 4 ? b.color.hex : 0xffffff));
      node.position.copy(b.node.position);
      const a = (i / 16) * Math.PI * 2;
      const f = 2.5 + Math.random() * 2.5;
      scene.add(node);
      bits.push({ node, life: 1, v: new THREE.Vector3(Math.cos(a) * f, Math.sin(a) * f + 1.5, Math.random() * 3) });
    }
  }

  function ask() {
    let next;
    do next = newTask(ctx.level, done); while (task && next.prompt.id === task.prompt.id);
    task = next;
    popped = 0;
    locked = false;
    ctx.setProgress(done, TOTAL);
    ctx.setPrompt(task.prompt);
  }

  stage.canvas.addEventListener('pointerdown', (e) => {
    if (locked) return;
    const r = stage.canvas.getBoundingClientRect();
    let hit = null;
    let near = R * 1.3 * stage.unitPx();
    for (const b of balloons) {
      if (b.leaving) continue;
      const p = stage.toScreen(b.node);
      const d = Math.hypot(p.x - (e.clientX - r.left), p.y - (e.clientY - r.top));
      if (d < near) { near = d; hit = b; }
    }
    if (!hit) return;
    const name = task.byColor ? hit.value : same(hit.value);
    if (!hit.ok && hit.value !== task.value) {
      mistakes++;
      hit.shake = 1;
      ctx.sfx.oops();
      ctx.say({ id: `Itu ${name.id}.`, en: `That is ${name.en}.` });
      return;
    }
    popped++;
    burst(hit);
    ctx.sfx.pop();
    if (popped < task.need) {
      ctx.say(same(popped));
      respawn(hit);
      return;
    }
    locked = true;
    done++;
    ctx.addStar();
    ctx.setProgress(done, TOTAL);
    ctx.say([pick(PRAISE), task.answer || name]);
    hit.node.visible = false;
    for (const b of balloons) { b.leaving = true; b.ok = false; }
    ctx.later(() => (done >= TOTAL ? ctx.finish({ mistakes, allowed: 3 }) : ask()), task.answer ? 3000 : 1700);
  });

  ask();
  for (let i = 0; i < COUNT; i++) balloons.push({ i, y: 0, shake: 0, ok: false, leaving: false, node: null });
  balloons.forEach(respawn);
  return () => {
    stage.destroy();
    [sphere, knot, bit].forEach((x) => x.dispose());
  };
}
