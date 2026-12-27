// Jejak Huruf: menebalkan huruf dan angka mengikuti arah goresan.
import { el } from '../../shared/ui.js';
import { load, save } from '../../shared/store.js';
import { PRAISE, TRY_AGAIN } from '../../shared/i18n.js';
import { pick } from '../../shared/words.js';
import { LETTER_WORDS, STROKES } from './strokes.js';

const NS = 'http://www.w3.org/2000/svg';
const STEP = 2; // jarak antar titik periksa di sepanjang goresan
const INKS = ['#ff5d73', '#1f8fe0', '#2b9f62', '#8a5cf0', '#e8590c'];
const ROUND = 5;

export function mount(ctx) {
  const name = [...ctx.childName.toUpperCase()].filter((c) => STROKES[c]);
  const SETS = {
    name, ABC: [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'], abc: [...'abcdefghijklmnopqrstuvwxyz'], 123: [...'0123456789'],
  };
  const tolerance = [14, 11, 8.5][ctx.level - 1];
  let setName = load('tracing.set', 'name');
  if (!SETS[setName]?.length) setName = 'ABC';
  let index = setName === 'name' ? 0 : load(`tracing.at.${setName}`, 0) % SETS[setName].length;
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
  const chars = () => SETS[setName];
  const goal = () => Math.min(ROUND, chars().length);

  function drawTabs() {
    tabs.replaceChildren(...['name', 'ABC', 'abc', '123'].filter((k) => SETS[k].length).map((key) => el('button', {
      type: 'button', 'aria-pressed': String(key === setName),
      onclick: () => {
        ctx.sfx.tap();
        setName = key;
        save('tracing.set', key);
        index = key === 'name' ? 0 : load(`tracing.at.${key}`, 0) % SETS[key].length;
        done = 0;
        drawTabs();
        drawStrip();
        start();
      },
    }, key === 'name' ? ctx.childName : key)));
  }

  function drawStrip() {
    strip.replaceChildren(...chars().map((c, i) => el('button', {
      type: 'button', onclick: () => { ctx.sfx.tap(); index = i; start(); },
    }, c)));
  }

  let turn = 0;
  function start() {
    turn++;
    busy = false;
    pointer = null;
    current = 0;
    const char = chars()[index];
    if (setName !== 'name') save(`tracing.at.${setName}`, index);
    reward.replaceChildren();
    board.replaceChildren();
    board.classList.remove('yay');
    [...strip.children].forEach((b, i) => b.setAttribute('aria-pressed', String(i === index)));
    strip.children[index].scrollIntoView({ block: 'nearest', inline: 'center' });
    const ink = INKS[index % INKS.length];
    strokes = STROKES[char].map((d) => ({ base: make('path', { d, class: 'tr-base' }) }));
    STROKES[char].forEach((d, i) => {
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
    const isNumber = /\d/.test(char);
    const kind = isNumber ? { id: 'angka', en: 'number' } : { id: 'huruf', en: 'letter' };
    const spoken = char.toUpperCase();
    ctx.setPrompt({
      id: `Tulis ${kind.id} ${char}`, en: `Trace the ${kind.en} ${char}`,
      speech: { id: `Tulis ${kind.id} ${spoken}`, en: `Trace the ${kind.en} ${spoken}` },
    });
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
    else completeChar();
  }

  function completeChar() {
    busy = true;
    guide?.remove();
    board.classList.add('yay');
    done++;
    ctx.addStar();
    ctx.setProgress(done, goal());
    const char = chars()[index];
    const up = char.toUpperCase();
    if (/\d/.test(char)) {
      reward.append(el('div', { class: 'tr-count' }, '⭐'.repeat(Number(char)) || '0'));
      ctx.say([pick(PRAISE), { id: up, en: up }]);
    } else {
      const entry = LETTER_WORDS[ctx.lang()][up];
      if (entry) {
        const cut = entry.indexOf(' ');
        const word = entry.slice(cut + 1);
        reward.append(el('div', { class: 'tr-emoji' }, entry.slice(0, cut)), el('div', { class: 'tr-word' }, word));
        ctx.say([pick(PRAISE), { id: `${up}. ${word}`, en: `${up}. ${word}` }]);
      } else ctx.say([pick(PRAISE), { id: up, en: up }]);
    }
    const mine = turn;
    ctx.later(() => {
      if (mine !== turn) return;
      if (setName !== 'name') save(`tracing.at.${setName}`, (index + 1) % chars().length);
      if (done >= goal()) return ctx.finish({ mistakes: strays, allowed: 4 });
      index = (index + 1) % chars().length;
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
