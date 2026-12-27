// Sambung Titik: sentuh atau geser jari ke titik berikutnya sampai gambarnya muncul.
import { el } from '../../shared/ui.js';
import { load, save } from '../../shared/store.js';
import { PRAISE } from '../../shared/i18n.js';
import { pick, shuffle } from '../../shared/words.js';
import { SAY, same } from '../../shared/phrases.js';
import { PICTURES } from './pictures.js';

const NS = 'http://www.w3.org/2000/svg';
const ROUND = 3;
const REACH = 9; // jarak sentuh ke titik, dalam satuan kotak 100 x 100

export function mount(ctx) {
  const board = document.createElementNS(NS, 'svg');
  board.setAttribute('viewBox', '-6 -4 112 112');
  board.setAttribute('class', 'dt-board');
  const reward = el('div', { class: 'dt-reward', 'aria-live': 'polite' });
  ctx.root.append(board, reward);
  const make = (tag, attrs, parent = board) => {
    const node = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    parent.append(node);
    return node;
  };

  // Gambar putaran lalu ditaruh paling belakang supaya tidak langsung terulang.
  const seenKey = `dots.seen.${ctx.level}`;
  const seen = load(seenKey, []);
  const queue = shuffle(PICTURES[ctx.level - 1]).sort((a, b) => seen.includes(a.id) - seen.includes(b.id)).slice(0, ROUND);
  save(seenKey, queue.map((p) => p.id));

  let round = 0;
  let pic = null;
  let next = 0;
  let nodes = [];
  let line = null;
  let pull = null;
  let pointer = null;
  let mistakes = 0;
  let wrongAt = -1;
  let busy = false;
  let useLetters = false;

  const nameOf = (i) => (useLetters ? String.fromCharCode(65 + i) : String(i + 1));

  function start() {
    pic = queue[round];
    next = 0;
    busy = false;
    pointer = null;
    // Level 3 bergantian memakai huruf; angka hanya sampai 20.
    useLetters = ctx.level === 3 && round % 2 === 1;
    board.replaceChildren();
    reward.replaceChildren();
    board.classList.remove('yay');
    line = make('polyline', { class: 'dt-ink' });
    pull = make('line', { class: 'dt-pull', visibility: 'hidden' });
    const mid = pic.points.reduce((s, p) => [s[0] + p[0] / pic.points.length, s[1] + p[1] / pic.points.length], [0, 0]);
    nodes = pic.points.map(([x, y], i) => {
      const g = make('g', { class: 'dt-dot' });
      make('circle', { cx: x, cy: y, r: 2.2 }, g);
      const d = Math.hypot(x - mid[0], y - mid[1]) || 1;
      const label = place(i, x, y, (x - mid[0]) / d, (y - mid[1]) / d);
      make('text', { x: label[0], y: label[1] + 2.2 }, g).textContent = nameOf(i);
      return g;
    });
    mark();
    ctx.setProgress(round, queue.length);
    ctx.setPrompt(useLetters ? SAY.dotsLetters : SAY.dotsNumbers);
  }

  // Cari sisi yang paling lapang supaya angka tidak menimpa titik atau garis.
  function place(i, x, y, dx, dy) {
    const pts = pic.points;
    let best = null;
    for (let k = 0; k < 16; k++) {
      const a = (k * Math.PI) / 8;
      const px = x + Math.cos(a) * 6;
      const py = y + Math.sin(a) * 6;
      let room = 12;
      pts.forEach((p, j) => {
        const q = pts[(j + 1) % pts.length];
        const len2 = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2;
        const t = Math.max(0, Math.min(1, ((px - p[0]) * (q[0] - p[0]) + (py - p[1]) * (q[1] - p[1])) / len2));
        room = Math.min(room, Math.hypot(px - p[0] - t * (q[0] - p[0]), py - p[1] - t * (q[1] - p[1])));
      });
      const score = Math.min(room, 6) + (Math.cos(a) * dx + Math.sin(a) * dy) * 1.2 - (px < -2 || px > 102 || py < 0 || py > 104 ? 9 : 0);
      if (!best || score > best[2]) best = [px, py, score];
    }
    return best;
  }

  function mark() {
    nodes.forEach((n, i) => {
      n.classList.toggle('done', i < next);
      n.classList.toggle('next', i === next || (next === nodes.length && i === 0));
    });
    line.setAttribute('points', pic.points.slice(0, next).map((p) => p.join()).join(' '));
  }

  const toBoard = (e) => new DOMPoint(e.clientX, e.clientY).matrixTransform(board.getScreenCTM().inverse());

  function nearest(p) {
    let best = -1;
    let bestD = REACH;
    pic.points.forEach(([x, y], i) => {
      // Titik tujuan sedikit lebih mudah dikenai daripada tetangganya.
      const d = Math.hypot(p.x - x, p.y - y) - (i === next % pic.points.length ? 1.5 : 0);
      if (d < bestD) { bestD = d; best = i; }
    });
    return best;
  }

  function touch(p, tapped) {
    if (busy) return;
    const i = nearest(p);
    if (i < 0) return;
    if (i === next % pic.points.length && next <= pic.points.length) {
      wrongAt = -1;
      next++;
      if (next > pic.points.length) return complete();
      ctx.sfx.note(i);
      ctx.say(same(nameOf(i)));
      mark();
      if (next === pic.points.length) line.classList.add('closing');
    } else if (tapped && i >= next && i !== wrongAt) {
      wrongAt = i;
      mistakes++;
      ctx.sfx.oops();
      const goal = nodes[next % nodes.length];
      goal.classList.remove('hint');
      void goal.getBoundingClientRect();
      goal.classList.add('hint');
      if (next < pic.points.length) ctx.say(same(nameOf(next)));
    }
  }

  function complete() {
    busy = true;
    pointer = null;
    round++;
    pull.setAttribute('visibility', 'hidden');
    const art = document.createElementNS(NS, 'g');
    art.setAttribute('class', 'dt-art');
    art.innerHTML = `<polygon points="${pic.points.join(' ')}" fill="${pic.color}"/>${pic.extra}<polygon points="${pic.points.join(' ')}" class="dt-edge"/>`;
    board.replaceChildren(art);
    void board.getBoundingClientRect();
    board.classList.add('yay');
    reward.replaceChildren(el('div', { class: 'dt-word' }, ctx.t(pic)));
    ctx.addStar();
    ctx.setProgress(round, queue.length);
    ctx.say([pick(PRAISE), pic]);
    ctx.afterSpeech(() => (round >= queue.length ? ctx.finish({ mistakes, allowed: 3 }) : start()), 2800);
  }

  function drawPull(p) {
    const from = pic.points[next - 1];
    if (!from || busy) return pull.setAttribute('visibility', 'hidden');
    pull.setAttribute('visibility', 'visible');
    for (const [k, v] of Object.entries({ x1: from[0], y1: from[1], x2: p.x, y2: p.y })) pull.setAttribute(k, v);
  }

  let last = null;
  board.addEventListener('pointerdown', (e) => {
    if (pointer !== null || busy) return;
    e.preventDefault();
    pointer = e.pointerId;
    board.setPointerCapture(e.pointerId);
    last = toBoard(e);
    touch(last, true);
    if (!busy) drawPull(last);
  });
  board.addEventListener('pointermove', (e) => {
    if (e.pointerId !== pointer) return;
    const to = toBoard(e);
    const n = Math.max(1, Math.ceil(Math.hypot(to.x - last.x, to.y - last.y) / 3));
    for (let i = 1; i <= n && !busy; i++) touch({ x: last.x + ((to.x - last.x) * i) / n, y: last.y + ((to.y - last.y) * i) / n }, false);
    last = to;
    if (!busy) drawPull(to);
  });
  const release = (e) => {
    if (e.pointerId !== pointer) return;
    pointer = null;
    wrongAt = -1;
    pull.setAttribute('visibility', 'hidden');
  };
  board.addEventListener('pointerup', release);
  board.addEventListener('pointercancel', release);
  start();
}
