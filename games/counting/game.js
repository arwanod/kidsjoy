// Hitung Buah: memindahkan buah 3D ke kotak berisi 10 lubang (ten-frame).
// Level 1: 1-5. Level 2: 4-10 dengan buah pengecoh. Level 3: penjumlahan dua buah.
import { el, iconButton } from '../../shared/ui.js';
import { PRAISE } from '../../shared/i18n.js';
import { pick, rand, sample, shuffle } from '../../shared/words.js';
import { THREE, createStage, mat, mesh } from '../../shared/stage3d.js';
import { FRUITS, makeFruit } from './fruit.js';

const TOTAL = 5;
const shelfSpot = (i) => new THREE.Vector3((i % 7 - 3) * 0.95, i < 7 ? 2.35 : 1.05, 0.15);
const boxSpot = (i) => new THREE.Vector3((i % 5 - 2) * 1.04, i < 5 ? -0.72 : -1.76, 0.42);
const amount = (n, f) => ({ id: `${n} ${f.id}`, en: `${n} ${n === 1 ? f.en : f.many}` });

export function mount(ctx) {
  let items = [];
  let wanted = [];
  let done = 0;
  let mistakes = 0;
  let locked = false;
  let lastTotal = 0;

  const stage = createStage(ctx.root, {
    fov: 30,
    onFrame: animate,
    onResize({ camera, w, h }) {
      const half = Math.tan((camera.fov * Math.PI) / 360);
      camera.position.set(0, 0.25, Math.max(2.95 / half, 3.65 / (half * (w / h))));
    },
  });
  stage.canvas.style.touchAction = 'none';
  const { scene } = stage;

  // Rak dan kotak
  const wood = mat(0xd99a57);
  const light = mat(0xf0c088);
  const dent = mat(0xb9793b);
  for (const y of [1.78, 0.48]) scene.add(mesh(new THREE.BoxGeometry(6.9, 0.16, 0.8), wood, 0, y, 0));
  const boxGroup = new THREE.Group();
  boxGroup.add(mesh(new THREE.BoxGeometry(5.6, 2.3, 0.3), light, 0, -1.24, -0.15));
  for (const y of [-0.1, -2.38]) boxGroup.add(mesh(new THREE.BoxGeometry(5.85, 0.17, 0.6), wood, 0, y, 0));
  for (const x of [-2.84, 2.84]) boxGroup.add(mesh(new THREE.BoxGeometry(0.17, 2.4, 0.6), wood, x, -1.24, 0));
  for (let i = 0; i < 10; i++) {
    const p = boxSpot(i);
    const d = mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.04, 32), dent, p.x, p.y, 0.01);
    d.rotation.x = Math.PI / 2;
    boxGroup.add(d);
  }
  scene.add(boxGroup);

  const checkButton = iconButton('check', 'Selesai / Done', check, 'big ct-check');
  ctx.root.append(checkButton);

  const inBox = () => items.filter((f) => f.slot >= 0);
  const have = (kind) => inBox().filter((f) => f.kind === kind).length;

  function ask() {
    items.forEach((f) => scene.remove(f.node));
    locked = false;
    const [a, b] = sample(Object.keys(FRUITS), 2);
    let kinds;
    let total;
    do {
      if (ctx.level === 1) total = 1 + rand(5);
      else if (ctx.level === 2) total = 4 + rand(7);
      else total = 3 + rand(8);
    } while (total === lastTotal);
    lastTotal = total;
    if (ctx.level === 3) {
      const n = 1 + rand(total - 1);
      wanted = [{ kind: a, n }, { kind: b, n: total - n }];
      kinds = [...Array(Math.min(n + 2, 14 - (total - n))).fill(a)];
      kinds.push(...Array(Math.min(total - n + 2, 14 - kinds.length)).fill(b));
    } else {
      wanted = [{ kind: a, n: total }];
      kinds = ctx.level === 1 ? Array(total + 3).fill(a) : [...Array(total + 1).fill(a), ...Array(13 - total).fill(b)];
    }
    items = shuffle(kinds).map((kind, i) => {
      const node = makeFruit(kind);
      const home = shelfSpot(i);
      node.position.copy(home).setY(home.y + 4);
      node.rotation.y = Math.random() * 0.8 - 0.4;
      scene.add(node);
      return { kind, node, home, slot: -1, from: node.position.clone(), to: home, t: -i * 0.06, arc: 0 };
    });
    ctx.setProgress(done, TOTAL);
    const [x, y] = wanted;
    const ax = amount(x.n, FRUITS[x.kind]);
    if (!y) {
      const e = FRUITS[x.kind].emoji;
      ctx.setPrompt({
        id: `Masukkan ${ax.id} ${e} ke kotak`, en: `Put ${ax.en} ${e} in the box`,
        speech: { id: `Masukkan ${ax.id} ke kotak!`, en: `Put ${ax.en} in the box!` },
      });
    } else {
      const ay = amount(y.n, FRUITS[y.kind]);
      ctx.setPrompt({
        id: `${x.n} ${FRUITS[x.kind].emoji} + ${y.n} ${FRUITS[y.kind].emoji}`, en: `${x.n} ${FRUITS[x.kind].emoji} + ${y.n} ${FRUITS[y.kind].emoji}`,
        speech: { id: `Masukkan ${ax.id}, dan ${ay.id}!`, en: `Put in ${ax.en}, and ${ay.en}!` },
      });
    }
  }

  function move(f, to, arc = 1.1) {
    f.from = f.node.position.clone();
    f.to = to;
    f.t = 0;
    f.arc = arc;
  }

  function animate(dt, time) {
    for (const f of items) {
      if (f.t < 1) {
        f.t = Math.min(1, f.t + dt * 2.4);
        const p = Math.max(0, f.t);
        const k = 1 - (1 - p) ** 3;
        f.node.position.lerpVectors(f.from, f.to, k);
        f.node.position.z += Math.sin(Math.PI * k) * f.arc;
      } else if (locked && f.slot >= 0) {
        f.node.position.y = f.to.y + Math.abs(Math.sin(time * 7 + f.slot * 0.5)) * 0.16;
      }
      f.node.rotation.z = Math.sin(time * 1.6 + f.home.x * 2) * 0.05;
    }
  }

  stage.canvas.addEventListener('pointerdown', (e) => {
    if (locked) return;
    const r = stage.canvas.getBoundingClientRect();
    let hit = null;
    let near = 0.56 * stage.unitPx(0.3);
    for (const f of items) {
      const p = stage.toScreen(f.node);
      const d = Math.hypot(p.x - (e.clientX - r.left), p.y - (e.clientY - r.top));
      if (d < near) { near = d; hit = f; }
    }
    if (!hit || hit.t < 0) return;
    if (hit.slot >= 0) {
      hit.slot = -1;
      move(hit, hit.home);
      ctx.sfx.flip();
    } else {
      const slot = Array.from({ length: 10 }, (_, i) => i).find((i) => !items.some((f) => f.slot === i));
      if (slot === undefined) return ctx.sfx.oops();
      hit.slot = slot;
      move(hit, boxSpot(slot));
      ctx.sfx.pop();
    }
    const n = String(have(hit.kind));
    ctx.say({ id: n, en: n });
  });

  function check() {
    if (locked) return;
    if (!inBox().length) return ctx.say({ id: 'Sentuh buahnya, ya!', en: 'Tap the fruit!' });
    const stranger = inBox().find((f) => !wanted.some((w) => w.kind === f.kind));
    if (stranger) {
      const f = FRUITS[stranger.kind];
      return hint({ id: `Ups, ada ${f.id}. Keluarkan dulu, ya!`, en: `Oops, take the ${f.many} out!` });
    }
    for (const w of wanted) {
      const gap = w.n - have(w.kind);
      const a = amount(Math.abs(gap), FRUITS[w.kind]);
      if (gap > 0) return hint({ id: `Kurang ${a.id} lagi!`, en: `We need ${a.en} more!` });
      if (gap < 0) return hint({ id: `Kebanyakan. Keluarkan ${a.id}!`, en: `Too many. Take ${a.en} out!` });
    }
    locked = true;
    done++;
    ctx.sfx.good();
    ctx.addStar();
    ctx.setProgress(done, TOTAL);
    const [x, y] = wanted;
    const result = y
      ? { id: `${x.n} tambah ${y.n} sama dengan ${x.n + y.n}`, en: `${x.n} plus ${y.n} equals ${x.n + y.n}` }
      : amount(x.n, FRUITS[x.kind]);
    if (y) ctx.setPrompt({ id: `${x.n} + ${y.n} = ${x.n + y.n}`, en: `${x.n} + ${y.n} = ${x.n + y.n}`, speech: result }, { speak: false });
    ctx.say([pick(PRAISE), result]);
    ctx.later(() => (done >= TOTAL ? ctx.finish({ mistakes, allowed: 2 }) : ask()), y ? 4000 : 2800);
  }

  function hint(text) {
    mistakes++;
    ctx.sfx.oops();
    ctx.say(text);
    checkButton.classList.remove('wiggle');
    void checkButton.offsetWidth;
    checkButton.classList.add('wiggle');
  }

  ask();
  return () => stage.destroy();
}
