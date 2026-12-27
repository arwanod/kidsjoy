// Mewarnai: ember mengisi satu bagian, kuas mewarnai dengan jari tanpa keluar garis.
import { el, ICON, iconButton } from '../../shared/ui.js';
import { load, save } from '../../shared/store.js';
import { PRAISE } from '../../shared/i18n.js';
import { pick } from '../../shared/words.js';
import { PAINTS, SAY } from '../../shared/phrases.js';
import { SCENES, sceneSvg } from '../../shared/scenes.js';

const NS = 'http://www.w3.org/2000/svg';
const HEX = ['#f0384f', '#ff8a1f', '#ffd02e', '#37b56c', '#8fd8f5', '#1f7fe0', '#8a5cf0', '#ff9fc4', '#9a6238', '#b3b0c4', '#2b2a4c', '#ffffff'];
const MAX_UNDO = 20;
const MAX_SAVE = 120000; // batas simpan per gambar, supaya penyimpanan iPad tidak penuh

const icon = (body) => `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
const TOOLS = [
  ['fill', SAY.bucket, '<path d="M22 6 6 24l16 16 18-18z" fill="#fff"/><path d="M11 24h27L22 40z" fill="currentColor"/><path d="M42 30c4 6 4 10 0 10s-4-4 0-10z" fill="currentColor"/>'],
  ['brush', SAY.brush, '<path d="M42 6 24 26l-5-5z" fill="#fff"/><path d="M19 23c-8-1-10 6-10 11 0 3-2 5-4 6 10 3 20 0 19-12z" fill="currentColor"/>'],
];

export function mount(ctx) {
  const saved = load('coloring.art', {});
  let at = Math.max(0, SCENES.findIndex((s) => s.id === load('coloring.at', '')));
  let tool = 'fill';
  let color = 0;
  let art = [];
  let undo = [];
  let groups = [];
  let live = null;

  const board = document.createElementNS(NS, 'svg');
  board.setAttribute('viewBox', '0 0 400 300');
  board.setAttribute('class', 'cl-board');
  const wrap = el('div', { class: 'cl-wrap' }, board);
  const pages = el('div', { class: 'cl-pages' });
  const palette = el('div', { class: 'cl-palette' });
  ctx.root.append(pages, wrap, palette);

  const make = (tag, attrs, parent) => {
    const node = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    parent.append(node);
    return node;
  };
  const scene = () => SCENES[at];
  const blank = (s) => s.areas.map(() => ({ fill: '', strokes: [] }));
  const artOf = (s) => {
    const a = saved[s.id];
    return Array.isArray(a) && a.length === s.areas.length ? structuredClone(a) : blank(s);
  };
  // Untuk gambar kecil: bagian yang diwarnai kuas memakai warna goresan terakhirnya.
  const colorsOf = (a) => a.map((r) => r.strokes.at(-1)?.c || r.fill);

  const press = (b, on) => b.setAttribute('aria-pressed', String(on));
  const pageButtons = SCENES.map((s, i) => el('button', { type: 'button', class: 'cl-page', onclick: () => { ctx.sfx.tap(); open(i); } }));
  pages.append(...pageButtons);
  const toolButtons = TOOLS.map(([key, label, body]) => {
    const b = el('button', { type: 'button', class: 'cl-tool', html: icon(body), onclick: () => { ctx.sfx.tap(); tool = key; ctx.say(label); sync(); } });
    b.key = key;
    b.label = label;
    return b;
  });
  const colorButtons = HEX.map((c, i) => el('button', {
    type: 'button', class: 'cl-color', style: `background:${c}`, onclick: () => { ctx.sfx.tap(); color = i; ctx.say(PAINTS[i]); sync(); },
  }));
  const undoButton = el('button', { type: 'button', class: 'round', 'aria-label': 'Undo', html: ICON.undo, onclick: () => {
    if (!undo.length) return ctx.sfx.oops();
    ctx.sfx.flip();
    art = undo.pop();
    draw();
    store();
  } });
  const newButton = iconButton('again', 'Ulangi / Start over', () => {
    ctx.sfx.pop();
    remember(); // masih bisa dibatalkan
    art = blank(scene());
    draw();
    store();
  });
  palette.append(...toolButtons, el('div', { class: 'cl-colors' }, ...colorButtons), undoButton, newButton);

  function sync() {
    toolButtons.forEach((b) => { press(b, b.key === tool); b.setAttribute('aria-label', ctx.t(b.label)); b.style.color = HEX[color] === '#ffffff' ? '#c4c1d6' : HEX[color]; });
    colorButtons.forEach((b, i) => { press(b, i === color); b.setAttribute('aria-label', ctx.t(PAINTS[i])); });
    pageButtons.forEach((b, i) => { press(b, i === at); b.setAttribute('aria-label', ctx.t(SCENES[i])); });
  }
  const thumb = (i) => { pageButtons[i].innerHTML = sceneSvg(SCENES[i], colorsOf(i === at ? art : artOf(SCENES[i]))); };

  function open(i) {
    at = i;
    save('coloring.at', scene().id);
    art = artOf(scene());
    undo = [];
    draw();
    sync();
    ctx.setPrompt({ id: `${SAY.letsColor.id} ${scene().id}!`, en: `${SAY.letsColor.en} ${scene().en}!`, speech: [SAY.letsColor, scene()] });
  }

  function draw() {
    live = null;
    board.replaceChildren();
    const defs = make('defs', {}, board);
    groups = scene().areas.map(([d], i) => {
      make('path', { d }, make('clipPath', { id: `cl-${i}` }, defs));
      const g = make('g', { 'data-i': i }, board);
      const base = make('path', { d, class: 'cl-area' }, g);
      const ink = make('g', { 'clip-path': `url(#cl-${i})`, class: 'cl-ink' }, g);
      make('path', { d, class: 'cl-edge' }, g);
      return { base, ink };
    });
    make('g', { class: 'cl-lines' }, board).innerHTML = scene().lines;
    art.forEach((_, i) => paint(i));
  }
  function paint(i) {
    const { base, ink } = groups[i];
    base.style.fill = art[i].fill || '#fff';
    ink.replaceChildren();
    for (const s of art[i].strokes) make('path', { d: s.d, stroke: s.c }, ink);
  }

  function remember() {
    undo.push(structuredClone(art));
    if (undo.length > MAX_UNDO) undo.shift();
  }
  function store() {
    if (JSON.stringify(art).length < MAX_SAVE) {
      saved[scene().id] = art;
      save('coloring.art', saved);
    }
    thumb(at);
  }

  const full = () => art.every((r) => r.fill || r.strokes.length);
  function changed(wasFull) {
    store();
    if (wasFull || !full()) return;
    ctx.addStar();
    wrap.classList.remove('yay');
    void wrap.offsetWidth;
    wrap.classList.add('yay');
    ctx.sfx.win();
    ctx.say([pick(PRAISE), scene()]);
  }

  const toBoard = (e) => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(board.getScreenCTM().inverse());
    return [Math.round(p.x), Math.round(p.y)];
  };
  board.addEventListener('pointerdown', (e) => {
    const g = e.target.closest?.('[data-i]');
    if (live || !g) return;
    e.preventDefault();
    const i = Number(g.dataset.i);
    const wasFull = full();
    remember();
    if (tool === 'fill') {
      art[i] = { fill: HEX[color], strokes: [] };
      paint(i);
      ctx.sfx.pop();
      changed(wasFull);
      return;
    }
    board.setPointerCapture(e.pointerId);
    const p = toBoard(e);
    const stroke = { c: HEX[color], d: `M${p.join(' ')}l.1 0` };
    art[i].strokes.push(stroke);
    live = { id: e.pointerId, i, stroke, last: p, wasFull, node: make('path', { d: stroke.d, stroke: stroke.c }, groups[i].ink) };
  });
  board.addEventListener('pointermove', (e) => {
    if (e.pointerId !== live?.id) return;
    const events = e.getCoalescedEvents?.() || [];
    for (const ev of events.length ? events : [e]) {
      const p = toBoard(ev);
      if (Math.hypot(p[0] - live.last[0], p[1] - live.last[1]) < 4) continue;
      live.stroke.d += `L${p.join(' ')}`;
      live.last = p;
    }
    live.node.setAttribute('d', live.stroke.d);
  });
  const up = (e) => {
    if (e.pointerId !== live?.id) return;
    const { wasFull } = live;
    live = null;
    changed(wasFull);
  };
  board.addEventListener('pointerup', up);
  board.addEventListener('pointercancel', up);

  ctx.onLang(sync);
  open(at);
  SCENES.forEach((_, i) => thumb(i));
}
