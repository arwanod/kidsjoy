// Kartu Memori.
// Level 1: gambar-gambar. Level 2: gambar-kata. Level 3: gambar-kata dalam bahasa satunya.
import { el } from '../../shared/ui.js';
import { otherLang, PRAISE } from '../../shared/i18n.js';
import { WORDS, pick, sample, shuffle } from '../../shared/words.js';

export function mount(ctx) {
  const pairs = [4, 6, 8][ctx.level - 1];
  let open = [];
  let found = 0;
  let mistakes = 0;
  let locked = false;
  const seen = new Set();

  const words = sample(WORDS.filter((w) => w.id !== w.en), pairs);
  const wordLang = () => (ctx.level === 3 ? otherLang() : ctx.lang());
  const cards = shuffle(words.flatMap((word) => [
    { word, face: 'picture' },
    { word, face: ctx.level === 1 ? 'picture' : 'word' },
  ]));
  const grid = el('div', { class: `mm-grid n${pairs * 2}` });
  cards.forEach((card, i) => {
    card.front = el('span', { class: `mm-front ${card.face}` });
    card.node = el('button', { type: 'button', class: 'mm-card', style: `animation-delay:${i * 40}ms`, onclick: () => flip(card) },
      el('span', { class: 'mm-inner' }, el('span', { class: 'mm-back' }, '?'), card.front));
    grid.append(card.node);
  });
  ctx.root.append(grid);

  function paint() {
    cards.forEach((c, i) => {
      const text = c.face === 'picture' ? c.word.emoji : c.word[wordLang()];
      c.front.textContent = text;
      if (c.face === 'word') c.front.style.setProperty('--len', Math.max(5, text.length));
      c.node.setAttribute('aria-label', c.up ? text : `${ctx.t({ id: 'Kartu', en: 'Card' })} ${i + 1}`);
    });
  }

  function turn(card, up) {
    card.up = up;
    card.node.classList.toggle('up', up);
    paint();
  }

  function flip(card) {
    if (locked || card.up) return;
    ctx.sfx.flip();
    turn(card, true);
    const code = card.face === 'word' ? wordLang() : ctx.lang();
    open.push(card);
    if (open.length < 2) return void ctx.say(card.word, [code]);
    locked = true;
    const [a, b] = open;
    if (a.word === b.word) {
      ctx.later(() => {
        ctx.sfx.good();
        ctx.addStar();
        a.node.classList.add('match');
        b.node.classList.add('match');
        found++;
        ctx.setProgress(found, pairs);
        const both = ctx.lang() === 'id' ? ['id', 'en'] : ['en', 'id'];
        ctx.say([pick(PRAISE), { ...a.word, langs: both }]);
        open = [];
        locked = false;
        if (found === pairs) { locked = true; ctx.later(() => ctx.finish({ mistakes, allowed: pairs }), 3000); }
      }, 550);
    } else {
      ctx.say(card.word, [code]);
      // Hanya dihitung keliru bila pasangannya sudah pernah terlihat.
      if (seen.has(a.word) && seen.has(b.word)) mistakes++;
      ctx.later(() => { turn(a, false); turn(b, false); open = []; locked = false; }, 1500);
    }
    seen.add(a.word);
    seen.add(b.word);
  }

  paint();
  ctx.onLang(paint);
  ctx.setProgress(0, pairs);
  ctx.setPrompt([
    { id: 'Cari dua gambar yang sama!', en: 'Find two matching pictures!' },
    { id: 'Cocokkan gambar dan kata!', en: 'Match the picture and the word!' },
    { id: 'Cocokkan gambar dengan kata Inggris!', en: 'Match the picture and the Indonesian word!' },
  ][ctx.level - 1]);
}
