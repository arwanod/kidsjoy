// Mesin game menjejak: menebalkan garis mengikuti arah goresan.
// Dipakai Jejak Huruf dan Jejak Bentuk; isi soalnya datang dari masing-masing game.
import { el } from './ui.js';
import { load, save } from './store.js';
import { TRY_AGAIN } from './i18n.js';

const NS = 'http://www.w3.org/2000/svg';
const STEP = 2; // jarak antar titik periksa di sepanjang goresan
const INKS = ['#ff5d73', '#1f8fe0', '#2b9f62', '#8a5cf0', '#e8590c'];
const ROUND = 5;

/**
 * key      : awalan nama penyimpanan
 * sets     : [{ key, items, tab, resume }], urut seperti tampil; `resume: false` selalu mulai dari awal
 * strokes  : (item) => daftar jalur SVG dalam kotak 100 x 100
 * label    : (item) => isi tombol pemilih (teks atau elemen)
 * prompt   : (item) => { id, en, speech }
 * complete : (item, { board, reward, bases }) => ucapan setelah selesai
 */
export function traceGame(ctx, { key: KEY, sets, first, strokes: strokesOf, label, prompt, complete }) {
  const filled = sets.filter((s) => s.items.length);
  const SETS = Object.fromEntries(filled.map((s) => [s.key, s]));
  const tolerance = [14, 11, 8.5][ctx.level - 1];
  let setName = load(`${KEY}.set`, first);
  if (!SETS[setName]) setName = filled[0].key;
  const resumeAt = (k) => (SETS[k].resume === false ? 0 : load(`${KEY}.at.${k}`, 0) % SETS[k].items.length);
  const remember = (i) => { if (SETS[setName].resume !== false) save(`${KEY}.at.${setName}`, i); };
  let index = resumeAt(setName);
  let strokes = [];
  let current = 0;
  let pointer = null;
  let last = null;
  let offPath = false;
  let strays = 0;
  let done = 0;
  let busy = false;

  const tabs = el('div', { class: 'tr-tabs' });
  const board = document.createElementNS(NS, 'svg');
  board.setAttribute('viewBox', '-6 -4 112 112');
  board.setAttribute('class', 'tr-board');
  const reward = el('div', { class: 'tr-reward', 'aria-live': 'polite' });
  const strip = el('div', { class: 'tr-strip' });
  ctx.root.append(tabs, el('div', { class: 'tr-mid' }, board, reward), strip);

  const make = (tag, attrs, parent = board) => {
    const node = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    parent.append(node);
    return node;
  };
  const items = () => SETS[setName].items;
  const goal = () => Math.min(ROUND, items().length);

  function drawTabs() {
    tabs.replaceChildren(...filled.map(({ key, tab }) => el('button', {
      type: 'button', 'aria-pressed': String(key === setName),
      onclick: () => {
        ctx.sfx.tap();
        setName = key;
        save(`${KEY}.set`, key);
        index = resumeAt(key);
        done = 0;
        drawTabs();
        drawStrip();
        start();
      },
    }, tab())));
  }

  function drawStrip() {
    strip.replaceChildren(...items().map((item, i) => el('button', {
      type: 'button', onclick: () => { ctx.sfx.tap(); index = i; start(); },
    }, label(item))));
  }

  let turn = 0;
  function start() {
    turn++;
    busy = false;
    pointer = null;
    current = 0;
    const item = items()[index];
    const paths = strokesOf(item);
    remember(index);
    reward.replaceChildren();
    board.replaceChildren();
    board.classList.remove('yay');
    [...strip.children].forEach((b, i) => b.setAttribute('aria-pressed', String(i === index)));
    strip.children[index].scrollIntoView({ block: 'nearest', inline: 'center' });
    const ink = INKS[index % INKS.length];
    strokes = paths.map((d) => ({ base: make('path', { d, class: 'tr-base' }) }));
    paths.forEach((d, i) => {
      const s = strokes[i];
      s.d = d;
      if (ctx.level < 3) make('path', { d, class: 'tr-dash' });
      s.ink = make('path', { d, class: 'tr-ink', stroke: ink });
      s.len = s.base.getTotalLength();
      const n = Math.max(1, Math.round(s.len / STEP));
      s.pts = Array.from({ length: n + 1 }, (_, k) => s.base.getPointAtLength((s.len * k) / n));
      s.at = -1;
      paintInk(s);
    });
    showGuide();
    ctx.setProgress(done, goal());
    ctx.setPrompt(prompt(item));
  }

  function paintInk(s) {
    const seen = s.at < 0 ? 0 : (s.len * s.at) / (s.pts.length - 1);
    s.ink.style.visibility = s.at < 0 ? 'hidden' : 'visible';
    s.ink.setAttribute('stroke-dasharray', `${seen} ${s.len + 20}`);
  }

  let guide = null;
  function showGuide() {
    guide?.remove();
    const s = strokes[current];
    if (!s) return;
    guide = make('g', { class: 'tr-guide' });
    const from = s.pts[Math.max(0, s.at)];
    if (ctx.level < 3 && s.at < 1 && s.len > 6) {
      const runner = make('circle', { r: 3.4, class: 'tr-runner' }, guide);
      make('animateMotion', { path: s.d, dur: `${Math.max(1.4, s.len / 55)}s`, repeatCount: 'indefinite' }, runner);
    }
    make('circle', { cx: from.x, cy: from.y, r: 6.4, class: 'tr-start' }, guide);
    make('text', { x: from.x, y: from.y + 2.9, class: 'tr-num' }, guide).textContent = current + 1;
  }

  function toBoard(e) {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(board.getScreenCTM().inverse());
    return { x: p.x, y: p.y };
  }

  function visit(p) {
    const s = strokes[current];
    if (!s || busy) return;
    // Cari titik terdekat, hanya sedikit di depan posisi terakhir: huruf tidak bisa dilompati.
    let best = -1;
    let bestD = Infinity;
    const from = Math.max(0, s.at);
    const to = s.at < 0 ? 0 : Math.min(s.pts.length - 1, s.at + 7);
    for (let k = from; k <= to; k++) {
      const d = Math.hypot(p.x - s.pts[k].x, p.y - s.pts[k].y);
      if (d <= bestD) { bestD = d; best = k; }
    }
    if (bestD <= tolerance) {
      offPath = false;
      if (best > s.at) {
        s.at = best;
        paintInk(s);
      }
      if (s.at >= Math.max(0, s.pts.length - 3)) completeStroke(s);
    } else if (!offPath && s.at > 0 && bestD > tolerance * 2) {
      offPath = true;
      strays++;
    }
  }

  function completeStroke(s) {
    s.at = s.pts.length - 1;
    paintInk(s);
    ctx.sfx.note(current);
    current++;
    last = null;
    pointer = null; // goresan berikutnya dimulai dengan sentuhan baru
    if (current < strokes.length) showGuide();
    else completeItem();
  }

  function completeItem() {
    busy = true;
    guide?.remove();
    board.classList.add('yay');
    done++;
    ctx.addStar();
    ctx.setProgress(done, goal());
    ctx.say(complete(items()[index], { board, reward, bases: strokes.map((k) => k.base) }));
    const mine = turn;
    ctx.afterSpeech(() => {
      if (mine !== turn) return;
      remember((index + 1) % items().length);
      if (done >= goal()) return ctx.finish({ mistakes: strays, allowed: 4 });
      index = (index + 1) % items().length;
      start();
    }, 2800);
  }

  board.addEventListener('pointerdown', (e) => {
    if (pointer !== null || busy) return;
    e.preventDefault();
    pointer = e.pointerId;
    board.setPointerCapture(e.pointerId);
    last = toBoard(e);
    offPath = false;
    visit(last);
  });
  board.addEventListener('pointermove', (e) => {
    if (e.pointerId !== pointer) return;
    const to = toBoard(e);
    const from = last || to;
    const n = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / STEP));
    last = to;
    for (let i = 1; i <= n && pointer !== null; i++) {
      visit({ x: from.x + ((to.x - from.x) * i) / n, y: from.y + ((to.y - from.y) * i) / n });
    }
  });
  const release = (e) => {
    if (e.pointerId !== pointer) return;
    pointer = null;
    last = null;
    if (!busy) showGuide(); // tunjukkan tempat melanjutkan
    if (offPath) ctx.say(TRY_AGAIN);
  };
  board.addEventListener('pointerup', release);
  board.addEventListener('pointercancel', release);

  drawTabs();
  drawStrip();
  start();
}
