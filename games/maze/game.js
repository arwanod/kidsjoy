// Labirin: geser jari untuk mengantar Dodo ke makanannya. Labirin selalu acak.
import { el } from '../../shared/ui.js';
import { PRAISE } from '../../shared/i18n.js';
import { pick, shuffle } from '../../shared/words.js';
import { FRUITS, SAY } from '../../shared/phrases.js';

const NS = 'http://www.w3.org/2000/svg';
const ROUND = 3;
const SIZES = [[6, 4], [8, 6], [11, 8]]; // kolom x baris saat layar mendatar
const FOODS = [...Object.values(FRUITS), { emoji: '🥕', id: 'wortel', en: 'carrot' }, { emoji: '🍉', id: 'semangka', en: 'watermelon' }];
const U = 10; // ukuran satu petak
// Wajah Dodo, maskot yang sama dengan di halaman utama.
const DODO = `<path d="M-1.1 -2.9L0 -4.5L1.1 -2.9Z" fill="#ff9a4d"/><ellipse cy="-.1" rx="3.6" ry="3.3" fill="#4fd08a"/>
<ellipse cy="1.2" rx="3" ry="1.8" fill="#6fe0a2"/><g fill="#2b2a4c"><circle cx="-1.6" cy="-1" r=".62"/><circle cx="1.6" cy="-1" r=".62"/><circle cx="-.5" cy=".5" r=".18"/><circle cx=".5" cy=".5" r=".18"/></g>
<g fill="#fff"><circle cx="-1.4" cy="-1.2" r=".2"/><circle cx="1.8" cy="-1.2" r=".2"/></g><path d="M-1.4 1.5Q0 2.7 1.4 1.5" fill="none" stroke="#2b2a4c" stroke-width=".32" stroke-linecap="round"/>
<g fill="#ff8fa3"><circle cx="-2.9" cy=".6" r=".5"/><circle cx="2.9" cy=".6" r=".5"/></g>`;
const STEPS = [[1, 0], [0, 1], [-1, 0], [0, -1]];

// Penelusuran acak: selalu ada tepat satu jalan di antara dua petak mana pun.
export function buildMaze(cols, rows) {
  const open = Array.from({ length: cols * rows }, () => new Set());
  const visited = new Set([0]);
  const stack = [0];
  while (stack.length) {
    const at = stack[stack.length - 1];
    const x = at % cols;
    const y = Math.floor(at / cols);
    const to = shuffle(STEPS).map(([dx, dy]) => [x + dx, y + dy])
      .filter(([a, b]) => a >= 0 && b >= 0 && a < cols && b < rows).map(([a, b]) => b * cols + a).find((c) => !visited.has(c));
    if (to === undefined) { stack.pop(); continue; }
    open[at].add(to);
    open[to].add(at);
    visited.add(to);
    stack.push(to);
  }
  return open;
}

export function route(open, from, to) {
  const back = new Map([[from, null]]);
  const queue = [from];
  while (queue.length && !back.has(to)) {
    const at = queue.shift();
    for (const c of open[at]) if (!back.has(c)) { back.set(c, at); queue.push(c); }
  }
  const path = [];
  for (let c = to; c !== null; c = back.get(c)) path.unshift(c);
  return path;
}

export function mount(ctx) {
  const board = document.createElementNS(NS, 'svg');
  board.setAttribute('class', 'mz-board');
  ctx.root.append(board);
  const make = (tag, attrs, parent = board) => {
    const node = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    parent.append(node);
    return node;
  };
  const foods = shuffle(FOODS).slice(0, ROUND);
  let round = 0;
  let cols = 0;
  let rows = 0;
  let open = [];
  let trail = [];
  let goal = 0;
  let pointer = null;
  let last = null;
  let busy = false;
  let trailLine = null;
  let hero = null;
  let food = null;
  let turn = 0;

  const spot = (c) => [(c % cols) * U + U / 2, Math.floor(c / cols) * U + U / 2];

  function start() {
    turn++;
    busy = false;
    pointer = null;
    const box = ctx.root.getBoundingClientRect();
    [cols, rows] = SIZES[ctx.level - 1];
    if (box.height > box.width) [cols, rows] = [rows, cols];
    open = buildMaze(cols, rows);
    goal = cols * rows - 1;
    trail = [0];
    draw();
    ctx.setProgress(round, ROUND);
    ctx.setPrompt({ id: `${SAY.mazeGo.id} ${foods[round].emoji}`, en: `${SAY.mazeGo.en} ${foods[round].emoji}`, speech: SAY.mazeGo });
    hint(turn);
  }

  function draw() {
    board.setAttribute('viewBox', `-1.2 -1.2 ${cols * U + 2.4} ${rows * U + 2.4}`);
    board.replaceChildren();
    make('rect', { x: 0, y: 0, width: cols * U, height: rows * U, rx: 2, class: 'mz-floor' });
    let d = `M0 0H${cols * U}V${rows * U}H0Z`;
    for (let c = 0; c < cols * rows; c++) {
      const x = c % cols;
      const y = Math.floor(c / cols);
      if (x < cols - 1 && !open[c].has(c + 1)) d += `M${(x + 1) * U} ${y * U}v${U}`;
      if (y < rows - 1 && !open[c].has(c + cols)) d += `M${x * U} ${(y + 1) * U}h${U}`;
    }
    trailLine = make('polyline', { class: 'mz-trail' });
    make('path', { d, class: 'mz-wall' });
    food = make('g', { class: 'mz-food' });
    const [fx, fy] = spot(goal);
    make('text', { x: fx, y: fy }, food).textContent = foods[round].emoji;
    hero = make('g', { class: 'mz-hero' });
    make('g', { class: 'mz-dodo' }, hero).innerHTML = DODO;
    paint();
  }

  function paint() {
    const [x, y] = spot(trail[trail.length - 1]);
    hero.style.transform = `translate(${x}px, ${y}px)`;
    trailLine.setAttribute('points', trail.map((c) => spot(c).join()).join(' '));
  }

  function cellAt(p) {
    const x = Math.floor(p.x / U);
    const y = Math.floor(p.y / U);
    return x < 0 || y < 0 || x >= cols || y >= rows ? -1 : y * cols + x;
  }

  function follow(p) {
    const cell = cellAt(p);
    const at = trail[trail.length - 1];
    if (cell < 0 || cell === at || busy) return;
    // Jari boleh sedikit memotong sudut, tetapi tidak bisa menembus dinding ke lorong lain.
    const path = route(open, at, cell);
    if (path.length > 3) return;
    for (const c of path.slice(1)) {
      if (trail[trail.length - 2] === c) trail.pop();
      else trail.push(c);
      ctx.sfx.step(trail.length);
      if (c === goal) break;
    }
    paint();
    if (trail[trail.length - 1] === goal) complete();
  }

  function complete() {
    busy = true;
    pointer = null;
    round++;
    ctx.addStar();
    ctx.setProgress(round, ROUND);
    food.classList.add('eaten');
    hero.classList.add('yay');
    ctx.say([SAY.yum, pick(PRAISE), foods[round - 1]]);
    ctx.afterSpeech(() => (round >= ROUND ? ctx.finish() : start()), 2400);
  }

  // Bila lama tidak bergerak, tunjukkan beberapa langkah berikutnya.
  function hint(mine) {
    const before = trail.length + trail[trail.length - 1] * 1000;
    ctx.later(() => {
      if (mine !== turn || busy) return;
      if (pointer === null && before === trail.length + trail[trail.length - 1] * 1000) {
        const path = route(open, trail[trail.length - 1], goal).slice(0, 5);
        const line = make('polyline', { class: 'mz-hint', points: path.map((c) => spot(c).join()).join(' ') });
        board.insertBefore(line, hero);
        ctx.later(() => line.remove(), 2600);
      }
      hint(mine);
    }, 12000);
  }

  const toBoard = (e) => new DOMPoint(e.clientX, e.clientY).matrixTransform(board.getScreenCTM().inverse());
  board.addEventListener('pointerdown', (e) => {
    if (pointer !== null || busy) return;
    e.preventDefault();
    pointer = e.pointerId;
    board.setPointerCapture(e.pointerId);
    last = toBoard(e);
    follow(last);
  });
  board.addEventListener('pointermove', (e) => {
    if (e.pointerId !== pointer) return;
    const to = toBoard(e);
    const n = Math.max(1, Math.ceil(Math.hypot(to.x - last.x, to.y - last.y) / 3));
    for (let i = 1; i <= n && !busy; i++) follow({ x: last.x + ((to.x - last.x) * i) / n, y: last.y + ((to.y - last.y) * i) / n });
    last = to;
  });
  const release = (e) => { if (e.pointerId === pointer) pointer = null; };
  board.addEventListener('pointerup', release);
  board.addEventListener('pointercancel', release);
  start();
}
