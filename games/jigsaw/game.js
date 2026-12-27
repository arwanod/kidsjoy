// Jigsaw: pilih gambar, lalu geser tiap keping ke tempatnya.
import { el, ICON } from '../../shared/ui.js';
import { load } from '../../shared/store.js';
import { PRAISE } from '../../shared/i18n.js';
import { pick, rand, shuffle } from '../../shared/words.js';
import { SAY } from '../../shared/phrases.js';
import { SCENES, sceneSvg } from '../../shared/scenes.js';
import { addPhoto, deletePhoto, listPhotos } from './photos.js';

const SIDE = [2, 3, 4]; // keping per sisi: 4, 9, 16
const SNAP = [0.5, 0.42, 0.36]; // jarak menempel, dalam ukuran keping
const ROUND = 2;
const MAX_PHOTOS = 8;
const TAB = 0.24; // tinggi tonjolan
const svgUrl = (svg) => `data:image/svg+xml,${encodeURIComponent(svg)}`;

export function mount(ctx) {
  const side = SIDE[ctx.level - 1];
  let round = 0;
  let misses = 0;
  let puzzle = null;
  let alive = true;
  let visit = 0;

  // --- Memilih gambar -------------------------------------------------------
  async function choose() {
    const mine = ++visit;
    puzzle = null;
    ctx.root.replaceChildren();
    ctx.setProgress(round, ROUND);
    ctx.setPrompt(SAY.choosePicture);
    // Penyimpanan foto kadang lambat terbuka: gambar bawaan tidak perlu menunggunya.
    const reading = listPhotos().catch((err) => { console.warn('Foto tidak bisa dibaca', err); return []; });
    const quick = await Promise.race([reading, new Promise((r) => setTimeout(r, 300, null))]);
    if (!alive || mine !== visit) return;
    showCards(quick || []);
    if (quick) return;
    const late = await reading;
    if (late.length && alive && mine === visit) showCards(late);
  }

  function showCards(photos) {
    const card = (src, onclick, cls = '') => el('button', { type: 'button', class: `jg-card ${cls}`, onclick: () => { ctx.sfx.good(); onclick(); } },
      el('img', { src, alt: '', draggable: 'false' }));
    const cards = SCENES.map((s) => card(svgUrl(sceneSvg(s)), () => start(svgUrl(sceneSvg(s)), s)));
    const drawing = load('drawing', null);
    if (drawing) cards.push(card(drawing, () => start(drawing, null), 'mine'));
    for (const p of photos) cards.push(el('div', { class: 'jg-photo' }, card(p.data, () => start(p.data, null)), removeButton(p.id)));
    if (photos.length < MAX_PHOTOS) {
      const input = el('input', { type: 'file', accept: 'image/*', hidden: '', onchange: async () => {
        const file = input.files[0];
        if (!file) return;
        try {
          await addPhoto(file);
          ctx.sfx.star();
        } catch (err) {
          console.warn('Foto tidak bisa dipakai', err);
          ctx.sfx.oops();
        }
        if (alive && !puzzle) choose();
      } });
      cards.push(el('button', { type: 'button', class: 'jg-card jg-add', 'aria-label': 'Tambah foto / Add a photo', onclick: () => input.click() },
        el('span', {}, '📷'), el('b', {}, '+')), input);
    }
    ctx.root.replaceChildren(el('div', { class: 'jg-pick' }, ...cards));
  }

  // Dua sentuhan supaya foto tidak terhapus tanpa sengaja.
  function removeButton(id) {
    const b = el('button', { type: 'button', class: 'jg-remove', 'aria-label': 'Hapus foto / Delete photo', onclick: async () => {
      ctx.sfx.tap();
      if (!b.classList.contains('sure')) {
        b.classList.add('sure');
        b.textContent = '🗑️';
        ctx.later(() => { b.classList.remove('sure'); b.textContent = '✕'; }, 3000);
        return;
      }
      await deletePhoto(id);
      if (alive && !puzzle) choose();
    } }, '✕');
    return b;
  }

  // --- Menyusun -------------------------------------------------------------
  async function start(src, word) {
    const mine = ++visit;
    const img = new Image();
    img.src = src;
    try { await img.decode(); } catch { await new Promise((r) => { if (img.complete) r(); else img.onload = img.onerror = r; }); }
    if (!alive || mine !== visit) return;
    if (!img.naturalWidth) { ctx.sfx.oops(); return choose(); }

    // Samakan semua gambar menjadi kanvas 4:3.
    const picture = document.createElement('canvas');
    picture.width = 1200;
    picture.height = 900;
    const g = picture.getContext('2d');
    g.fillStyle = '#fffdf6';
    g.fillRect(0, 0, 1200, 900);
    const k = Math.min(1200 / img.naturalWidth, 900 / img.naturalHeight);
    g.drawImage(img, (1200 - img.naturalWidth * k) / 2, (900 - img.naturalHeight * k) / 2, img.naturalWidth * k, img.naturalHeight * k);

    // Arah tonjolan tiap sambungan: +1 atau -1.
    const sign = () => (rand(2) ? 1 : -1);
    const down = Array.from({ length: side * side }, sign); // sambungan ke keping di kanan
    const across = Array.from({ length: side * side }, sign); // sambungan ke keping di bawah
    const stage = el('div', { class: 'jg-stage' });
    const frame = el('div', { class: 'jg-frame' }, el('i', { style: `background-image:url(${picture.toDataURL('image/jpeg', 0.6)})` }));
    const peek = el('button', { type: 'button', class: 'round jg-peek', 'aria-label': 'Lihat gambar / Show picture', html: ICON.eye, onclick: () => {
      ctx.sfx.tap();
      frame.classList.add('show');
      ctx.later(() => frame.classList.remove('show'), 1800);
    } });
    stage.append(frame, peek);
    const order = shuffle(Array.from({ length: side * side }, (_, i) => i));
    const pieces = Array.from({ length: side * side }, (_, i) => {
      const node = el('canvas', { class: 'jg-piece' });
      stage.append(node);
      return { i, node, col: i % side, row: Math.floor(i / side), slot: order.indexOf(i), placed: false };
    });
    puzzle = { word, picture, down, across, stage, frame, pieces, held: null, busy: false };
    ctx.root.replaceChildren(stage);
    stage.addEventListener('pointerdown', grab);
    stage.addEventListener('pointermove', drag);
    stage.addEventListener('pointerup', drop);
    stage.addEventListener('pointercancel', drop);
    layout();
    ctx.setPrompt(SAY.buildPicture);
  }

  function layout() {
    if (!puzzle) return;
    const { stage, frame, pieces } = puzzle;
    const W = stage.clientWidth;
    const H = stage.clientHeight;
    if (!W || !H) return;
    const wide = W > H;
    const bw = Math.min(wide ? W * 0.62 : W, ((wide ? H : H * 0.56) * 4) / 3);
    const bh = bw * 0.75;
    const box = { x: wide ? 0 : (W - bw) / 2, y: wide ? (H - bh) / 2 : 0, w: bw, h: bh };
    // Rak keping, dengan sudut kosong 72px untuk tombol lihat gambar.
    const tray = wide ? { x: bw + 14, y: 0, w: W - bw - 14, h: H - 72 } : { x: 0, y: bh + 14, w: W - 72, h: H - bh - 14 };
    frame.style.cssText = `left:${box.x}px;top:${box.y}px;width:${bw}px;height:${bh}px`;
    const cw = bw / side;
    const ch = bh / side;
    const pad = Math.min(cw, ch) * TAB + 3;
    // Susunan rak yang membuat keping tampil sebesar mungkin.
    let best = { k: 0 };
    for (let cols = 1; cols <= pieces.length; cols++) {
      const rows = Math.ceil(pieces.length / cols);
      const k = Math.min(1, tray.w / cols / (cw + pad * 1.6), tray.h / rows / (ch + pad * 1.6));
      if (k > best.k) best = { k, cols, rows };
    }
    Object.assign(puzzle, { box, cw, ch, pad, small: best.k });
    for (const p of pieces) {
      p.home = [tray.x + (tray.w * ((p.slot % best.cols) + 0.5)) / best.cols, tray.y + (tray.h * (Math.floor(p.slot / best.cols) + 0.5)) / best.rows];
      p.goal = [box.x + (p.col + 0.5) * cw, box.y + (p.row + 0.5) * ch];
      cut(p);
      settle(p);
    }
  }

  // Satu sisi dari (0,0) ke (1,0); tonjolan ke arah `s`.
  function edge(from, to, normal, s, deep) {
    const at = (a, b) => [from[0] + (to[0] - from[0]) * a + normal[0] * b * s * deep, from[1] + (to[1] - from[1]) * a + normal[1] * b * s * deep];
    return s ? [at(0.37, 0), at(0.43, -0.12), at(0.28, 1), at(0.5, 1), at(0.72, 1), at(0.57, -0.12), at(0.63, 0), at(1, 0)] : [at(1, 0)];
  }
  function trace(g, pts) {
    if (pts.length === 1) return g.lineTo(...pts[0]);
    g.lineTo(...pts[0]);
    g.bezierCurveTo(...pts[1], ...pts[2], ...pts[3]);
    g.bezierCurveTo(...pts[4], ...pts[5], ...pts[6]);
    g.lineTo(...pts[7]);
  }

  function cut(p) {
    const { cw, ch, pad, picture, down, across } = puzzle;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = cw + pad * 2;
    const h = ch + pad * 2;
    p.node.width = Math.round(w * dpr);
    p.node.height = Math.round(h * dpr);
    p.node.style.width = `${w}px`;
    p.node.style.height = `${h}px`;
    const g = p.node.getContext('2d');
    g.setTransform(p.node.width / w, 0, 0, p.node.height / h, 0, 0);
    const deep = Math.min(cw, ch) * TAB;
    const [a, b, c, d] = [[pad, pad], [pad + cw, pad], [pad + cw, pad + ch], [pad, pad + ch]];
    const { row, col, i } = p;
    // Tanda + berarti menonjol ke kanan atau ke bawah, jadi dua keping bertetangga memakai garis yang sama.
    g.beginPath();
    g.moveTo(...a);
    trace(g, edge(a, b, [0, 1], row ? across[i - side] : 0, deep));
    trace(g, edge(b, c, [1, 0], col < side - 1 ? down[i] : 0, deep));
    trace(g, edge(c, d, [0, 1], row < side - 1 ? across[i] : 0, deep));
    trace(g, edge(d, a, [1, 0], col ? down[i - 1] : 0, deep));
    g.closePath();
    g.save();
    g.clip();
    g.drawImage(picture, pad - col * cw, pad - row * ch, cw * side, ch * side);
    g.restore();
    g.lineWidth = 5;
    g.strokeStyle = 'rgba(255, 255, 255, .9)';
    g.lineJoin = 'round';
    g.save();
    g.clip();
    g.stroke();
    g.restore();
    g.lineWidth = 1.5;
    g.strokeStyle = 'rgba(43, 42, 76, .55)';
    g.stroke();
  }

  function put(p, [x, y], scale) {
    p.pos = [x, y];
    p.node.style.transform = `translate(${x - puzzle.cw / 2 - puzzle.pad}px, ${y - puzzle.ch / 2 - puzzle.pad}px) scale(${scale})`;
  }
  const settle = (p) => (p.placed ? put(p, p.goal, 1) : put(p, p.home, puzzle.small));

  const at = (e) => {
    const r = puzzle.stage.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  function grab(e) {
    if (!puzzle || puzzle.held || puzzle.busy || e.target.closest('.jg-peek')) return;
    const [x, y] = at(e);
    const { cw, ch, small } = puzzle;
    let best = null;
    let bestD = 0.72; // jarak dari tengah keping, relatif terhadap ukurannya
    for (const p of puzzle.pieces) {
      if (p.placed) continue;
      const d = Math.max(Math.abs(x - p.pos[0]) / (cw * small), Math.abs(y - p.pos[1]) / (ch * small));
      if (d < bestD) { bestD = d; best = p; }
    }
    if (!best) return;
    e.preventDefault();
    puzzle.stage.setPointerCapture(e.pointerId);
    ctx.sfx.flip();
    puzzle.held = { p: best, id: e.pointerId };
    puzzle.stage.append(best.node);
    best.node.classList.add('held');
    put(best, [x, y], 1);
  }
  function drag(e) {
    if (e.pointerId === puzzle?.held?.id) put(puzzle.held.p, at(e), 1);
  }
  function drop(e) {
    if (e.pointerId !== puzzle?.held?.id) return;
    const { p } = puzzle.held;
    const { box, cw, ch, pieces } = puzzle;
    puzzle.held = null;
    p.node.classList.remove('held');
    const near = Math.hypot((p.pos[0] - p.goal[0]) / cw, (p.pos[1] - p.goal[1]) / ch) < SNAP[ctx.level - 1];
    if (near && e.type !== 'pointercancel') {
      p.placed = true;
      p.node.classList.add('placed');
      puzzle.stage.insertBefore(p.node, puzzle.frame.nextSibling);
      settle(p);
      const count = pieces.filter((q) => q.placed).length;
      ctx.sfx.note(count - 1);
      if (count === pieces.length) complete();
      return;
    }
    const [x, y] = p.pos;
    if (x > box.x && y > box.y && x < box.x + box.w && y < box.y + box.h) { misses++; ctx.sfx.oops(); }
    settle(p);
  }

  function complete() {
    puzzle.busy = true;
    round++;
    puzzle.frame.classList.add('done');
    puzzle.stage.classList.add('done');
    ctx.addStar();
    ctx.setProgress(round, ROUND);
    ctx.say(puzzle.word ? [pick(PRAISE), puzzle.word] : pick(PRAISE));
    ctx.afterSpeech(() => {
      if (round >= ROUND) ctx.finish({ mistakes: misses, allowed: side * side });
      else choose();
    }, 2600);
  }

  const observer = new ResizeObserver(() => { if (puzzle && !puzzle.held) layout(); });
  observer.observe(ctx.root);
  choose();
  return () => { alive = false; observer.disconnect(); };
}
