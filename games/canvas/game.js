// Kanvas Ajaib: menggambar bebas. Gambar terakhir tersimpan otomatis di perangkat.
import { el, ICON, iconButton } from '../../shared/ui.js';
import { load, save } from '../../shared/store.js';
import { WORDS, pick } from '../../shared/words.js';

const PAPER = '#fffdf6';
const COLORS = ['#2b2a4c', '#e2354f', '#ff8a1f', '#ffd02e', '#2fae6b', '#1f8fe0', '#7c4fe0', '#ff8fb8', '#8b5a35', '#ffffff'];
const SIZES = [8, 18, 38];
const STAMPS = ['⭐', '❤️', '🌸', '🦋', '🐱', '🚗'];
const MAX_UNDO = 5;

const TOOLS = [
  ['pen', { id: 'Spidol', en: 'Marker' }, '<path d="m10 38 3-11L32 8l8 8-19 19z" fill="#fff"/><path d="m10 38 3-11 8 8z" fill="currentColor"/>'],
  ['rainbow', { id: 'Kuas pelangi', en: 'Rainbow brush' }, '<path d="M6 36a18 18 0 0 1 36 0" stroke="#e2354f"/><path d="M12 36a12 12 0 0 1 24 0" stroke="#ffc22e"/><path d="M18 36a6 6 0 0 1 12 0" stroke="#1f8fe0"/>'],
  ['sparkle', { id: 'Kuas bintang', en: 'Star brush' }, '<path d="m20 8 4 11 11 4-11 4-4 11-4-11-11-4 11-4z" fill="#ffc22e" stroke="#e08a00" stroke-width="3"/><path d="M38 32v9M33.5 36.5h9" stroke="#e08a00" stroke-width="4"/>'],
  ['eraser', { id: 'Penghapus', en: 'Eraser' }, '<path d="m8 30 18-19 14 13-15 16H16z" fill="#ff9fb2"/><path d="m17 21 14 13"/>'],
];
const icon = (body) => `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;

export function mount(ctx) {
  let tool = 'pen';
  let stamp = null;
  let color = COLORS[5];
  let size = SIZES[1];
  let mirror = false;
  let hue = 0;
  let w = 0;
  let h = 0;
  let dirty = false;
  const undo = [];
  const pointers = new Map();

  const canvas = el('canvas', { class: 'cv-paper' });
  const g = canvas.getContext('2d');
  const wrap = el('div', { class: 'cv-wrap' }, canvas, el('div', { class: 'cv-axis', 'aria-hidden': 'true' }));
  const tools = el('div', { class: 'cv-tools' });
  const palette = el('div', { class: 'cv-palette' });
  ctx.root.append(tools, wrap, palette);

  const press = (button, on) => button.setAttribute('aria-pressed', String(on));
  const toolButtons = TOOLS.map(([key, label, body]) => {
    const b = el('button', { type: 'button', class: 'cv-tool', html: icon(body), onclick: () => { ctx.sfx.tap(); tool = key; stamp = null; ctx.say(label); sync(); } });
    b.label = label;
    b.isOn = () => !stamp && tool === key;
    return b;
  });
  const mirrorButton = el('button', { type: 'button', class: 'cv-tool', html: icon('<path d="M24 6v36" stroke-dasharray="1 8"/><path d="M17 13v22L6 30V18zM31 13v22l11-5V18z" fill="#c9b0ff"/>'), onclick: () => { mirror = !mirror; ctx.sfx.tap(); ctx.say(mirrorButton.label); sync(); } });
  mirrorButton.label = { id: 'Cermin ajaib', en: 'Magic mirror' };
  mirrorButton.isOn = () => mirror;
  const stampButtons = STAMPS.map((s) => {
    const b = el('button', { type: 'button', class: 'cv-tool cv-stamp', onclick: () => { ctx.sfx.tap(); stamp = s; sync(); } }, s);
    b.label = { id: `Stempel ${s}`, en: `Stamp ${s}` };
    b.isOn = () => stamp === s;
    return b;
  });
  const undoButton = iconButton('undo', 'Undo', () => {
    const snap = undo.pop();
    if (!snap) return ctx.sfx.oops();
    ctx.sfx.flip();
    paint(snap);
    changed();
  });
  const newButton = el('button', { type: 'button', class: 'round', 'aria-label': 'Kertas baru / New paper', html: icon('<path d="M11 6h18l9 9v27H11z" fill="#fff"/><path d="M29 6v9h9M24 22v12M18 28h12"/>'), onclick: () => {
    ctx.sfx.pop();
    remember(); // kertas baru masih bisa dibatalkan
    blank();
    changed();
  } });
  tools.append(...toolButtons, mirrorButton, ...stampButtons);

  const colorButtons = COLORS.map((c) => {
    const b = el('button', { type: 'button', class: 'cv-color', style: `background:${c}`, 'aria-label': c, onclick: () => {
      ctx.sfx.tap();
      color = c;
      if (stamp || tool !== 'sparkle') { tool = 'pen'; stamp = null; }
      sync();
    } });
    b.isOn = () => color === c && !stamp && (tool === 'pen' || tool === 'sparkle');
    return b;
  });
  const sizeButtons = SIZES.map((s, i) => {
    const b = el('button', { type: 'button', class: 'cv-size', 'aria-label': `Ukuran / Size ${i + 1}`, onclick: () => { ctx.sfx.tap(); size = s; sync(); } }, el('i', { style: `width:${12 + i * 11}px;height:${12 + i * 11}px` }));
    b.isOn = () => size === s;
    return b;
  });
  const ideaButton = el('button', { type: 'button', class: 'round cv-idea', 'aria-label': 'Ide / Idea', onclick: idea }, '💡');
  palette.append(ideaButton, ...sizeButtons, el('div', { class: 'cv-colors' }, ...colorButtons), undoButton, newButton);

  function sync() {
    for (const b of [...toolButtons, mirrorButton, ...stampButtons, ...colorButtons, ...sizeButtons]) {
      press(b, b.isOn());
      if (b.label) b.setAttribute('aria-label', ctx.t(b.label));
    }
    wrap.classList.toggle('mirror', mirror);
  }
  function idea() {
    ctx.sfx.good();
    const word = pick(WORDS);
    ctx.setPrompt({
      id: `Yuk, gambar ${word.id}! ${word.emoji}`, en: `Let's draw: ${word.en}! ${word.emoji}`,
      speech: { id: `Yuk, gambar ${word.id}!`, en: `Let's draw: ${word.en}!` },
    });
  }

  function blank() {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.fillStyle = PAPER;
    g.fillRect(0, 0, canvas.width, canvas.height);
    scale();
  }
  const scale = () => g.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
  // Gambar ulang tanpa mengubah proporsi, misalnya setelah iPad diputar.
  function paint(source) {
    blank();
    const sw = source.naturalWidth || source.width;
    const sh = source.naturalHeight || source.height;
    const k = Math.min(w / sw, h / sh);
    g.drawImage(source, (w - sw * k) / 2, (h - sh * k) / 2, sw * k, sh * k);
  }
  function snapshot() {
    const copy = document.createElement('canvas');
    copy.width = canvas.width;
    copy.height = canvas.height;
    copy.getContext('2d').drawImage(canvas, 0, 0);
    return copy;
  }
  const free = (c) => { if (c) c.width = c.height = 0; }; // Safari lambat melepas memori kanvas
  function remember() {
    undo.push(snapshot());
    if (undo.length > MAX_UNDO) free(undo.shift());
  }
  let saveTimer = 0;
  function changed() {
    dirty = true;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(store, 900);
  }
  function store() {
    clearTimeout(saveTimer);
    if (!dirty) return;
    dirty = false;
    save('drawing', canvas.toDataURL('image/jpeg', 0.82));
  }

  function resize() {
    const r = wrap.getBoundingClientRect();
    if (!r.width || !r.height || (r.width === w && r.height === h)) return;
    const old = w ? snapshot() : null;
    w = r.width;
    h = r.height;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    if (old) { paint(old); free(old); } else blank();
  }

  function line(a, b) {
    const draw = (p, q) => {
      g.beginPath();
      g.moveTo(p.x, p.y);
      g.lineTo(q.x + 0.01, q.y);
      g.stroke();
    };
    g.lineCap = 'round';
    g.lineWidth = tool === 'eraser' ? size * 1.8 : size;
    if (tool === 'rainbow') {
      hue = (hue + Math.hypot(b.x - a.x, b.y - a.y) * 0.9 + 1) % 360;
      g.strokeStyle = `hsl(${hue} 90% 58%)`;
    } else g.strokeStyle = tool === 'eraser' ? PAPER : color;
    draw(a, b);
    if (mirror) draw({ x: w - a.x, y: a.y }, { x: w - b.x, y: b.y });
  }
  function star(x, y, r, turn) {
    g.save();
    g.translate(x, y);
    g.rotate(turn);
    g.beginPath();
    for (let i = 0; i < 8; i++) {
      const d = i % 2 ? r * 0.38 : r;
      g.lineTo(Math.cos((i * Math.PI) / 4) * d, Math.sin((i * Math.PI) / 4) * d);
    }
    g.closePath();
    g.fillStyle = color;
    g.fill();
    g.restore();
  }
  function sparkle(p, state) {
    const gap = size * 0.9 + 6;
    let d = Math.hypot(p.x - state.x, p.y - state.y);
    while (d >= gap || state.first) {
      state.first = false;
      const k = d ? Math.min(1, gap / d) : 0;
      state.x += (p.x - state.x) * k;
      state.y += (p.y - state.y) * k;
      const x = state.x + (Math.random() - 0.5) * size;
      const y = state.y + (Math.random() - 0.5) * size;
      const r = size * (0.45 + Math.random() * 0.6) + 3;
      const turn = Math.random() * 3;
      star(x, y, r, turn);
      if (mirror) star(w - x, y, r, -turn);
      d = Math.hypot(p.x - state.x, p.y - state.y);
    }
  }
  function putStamp(p) {
    g.font = `${50 + size * 3}px serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#000';
    g.fillText(stamp, p.x, p.y);
    if (mirror) {
      g.save();
      g.translate(w - p.x, p.y);
      g.scale(-1, 1);
      g.fillText(stamp, 0, 0);
      g.restore();
    }
    ctx.sfx.pop();
  }
  const at = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    if (!pointers.size) remember();
    const p = at(e);
    if (stamp) { pointers.set(e.pointerId, null); putStamp(p); return; }
    const state = { ...p, first: true };
    pointers.set(e.pointerId, state);
    if (tool === 'sparkle') sparkle(p, state);
    else line(p, p);
  });
  canvas.addEventListener('pointermove', (e) => {
    const state = pointers.get(e.pointerId);
    if (!state) return;
    const events = e.getCoalescedEvents?.() || [];
    for (const ev of events.length ? events : [e]) {
      const p = at(ev);
      if (tool === 'sparkle') sparkle(p, state);
      else { line(state, p); state.x = p.x; state.y = p.y; }
    }
  });
  const up = (e) => { if (pointers.delete(e.pointerId)) changed(); };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);

  const observer = new ResizeObserver(resize);
  observer.observe(wrap);
  resize();
  const saved = load('drawing', null);
  if (saved) {
    const img = new Image();
    img.onload = () => { if (!undo.length) paint(img); };
    img.src = saved;
  }
  const onHide = () => { if (document.hidden) store(); };
  document.addEventListener('visibilitychange', onHide);
  ctx.onLang(sync);
  sync();
  ctx.setPrompt({ id: 'Ayo menggambar!', en: "Let's draw!" });

  return () => {
    store();
    observer.disconnect();
    document.removeEventListener('visibilitychange', onHide);
    undo.forEach(free);
    free(canvas);
  };
}
