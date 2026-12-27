// Suara Huruf.
// Level 1: dengar nama huruf. Level 2: huruf pertama kata. Level 3: huruf yang hilang.
import { el, ICON } from '../../shared/ui.js';
import { PRAISE, TRY_AGAIN } from '../../shared/i18n.js';
import { WORDS, pick, rand, sample, shuffle } from '../../shared/words.js';

const TOTAL = 8;
const ABC = [...'abcdefghijklmnopqrstuvwxyz'];
// Nama huruf yang bunyinya mirip tidak dijadikan pilihan bersama di level 1.
const RHYME = ['bcdegptvz', 'fmnslx', 'ahjk', 'quw', 'iy'];
// Bentuk yang mudah tertukar sengaja dimunculkan di level 3.
const TWINS = { b: 'dp', d: 'bq', p: 'bq', q: 'pg', m: 'nw', n: 'mu', u: 'nv', a: 'oe', e: 'ac', o: 'ac', i: 'lj', l: 'it', t: 'fl', g: 'qj', k: 'xh', r: 'ns', s: 'zc' };
const COLORS = ['#ff8095', '#ffc94d', '#6fd3a5', '#7db8ff', '#c3a0ff'];

export function mount(ctx) {
  const level = ctx.level;
  let done = 0;
  let mistakes = 0;
  let locked = false;
  let answer = '';
  let word = null;
  let hole = 0;
  let used = [];
  let previous = '';

  const card = el('button', { class: 'lt-card', type: 'button', onclick: repeat });
  const options = el('div', { class: 'lt-options' });
  ctx.root.append(card, options);
  ctx.onLang(() => ask(false));

  function repeat() {
    ctx.sfx.tap();
    if (level === 1) ctx.say({ id: answer.toUpperCase(), en: answer.toUpperCase() });
    else ctx.say(word);
  }

  function chooseWord() {
    let pool = WORDS.filter((w) => !used.includes(w.emoji) && w[ctx.lang()].length <= (level === 3 ? 7 : 12));
    if (!pool.length) { used = []; pool = WORDS; }
    word = pick(pool);
    used.push(word.emoji);
    const text = word[ctx.lang()];
    hole = level === 2 ? 0 : pick([...text].map((c, i) => i).filter((i) => i > 0 && ABC.includes(text[i])));
    answer = text[hole];
  }

  function wrongOnes(count) {
    let near = [];
    let pool = ABC.filter((c) => c !== answer);
    if (level === 1) {
      const group = RHYME.find((g) => g.includes(answer)) || ''; // O dan R tidak punya kembaran bunyi
      pool = pool.filter((c) => !group.includes(c));
    }
    if (level === 3) near = [...(TWINS[answer] || '')].slice(0, 2);
    return [...near, ...sample(pool.filter((c) => !near.includes(c)), count)].slice(0, count);
  }

  function ask(announce = true) {
    locked = false;
    if (level === 1) {
      do answer = ABC[rand(26)]; while (answer === previous);
      previous = answer;
    } else chooseWord();
    const show = (c) => (level === 3 ? c : c.toUpperCase());
    drawCard(false);
    options.replaceChildren(...shuffle([answer, ...wrongOnes(level + 1)]).map((c, i) => {
      const b = el('button', { type: 'button', class: 'lt-option', style: `--b:${COLORS[i % 5]}`, onclick: () => choose(c, b) }, show(c));
      return b;
    }));
    ctx.setProgress(done, TOTAL);
    const up = answer.toUpperCase();
    const w = word || {};
    const prompts = [
      { id: 'Cari huruf yang kamu dengar!', en: 'Find the letter you hear!', speech: { id: `Cari huruf. ${up}`, en: `Find the letter. ${up}` } },
      { id: 'Huruf pertamanya apa?', en: 'What is the first letter?', speech: { id: `${w.id}. Huruf pertamanya apa?`, en: `${w.en}. What is the first letter?` } },
      { id: 'Huruf apa yang hilang?', en: 'Which letter is missing?', speech: { id: `${w.id}. Huruf apa yang hilang?`, en: `${w.en}. Which letter is missing?` } },
    ];
    ctx.setPrompt(prompts[level - 1], { speak: announce });
  }

  function drawCard(solved) {
    if (level === 1) {
      card.className = `lt-card${solved ? ' solved' : ''}`;
      card.replaceChildren(solved
        ? el('span', { class: 'lt-big' }, `${answer.toUpperCase()} ${answer}`)
        : el('span', { class: 'lt-ear', html: ICON.speaker }));
      card.setAttribute('aria-label', ctx.t({ id: 'Dengar lagi', en: 'Listen again' }));
      return;
    }
    const text = word[ctx.lang()];
    card.className = `lt-card${solved ? ' solved' : ''}`;
    card.replaceChildren(
      el('span', { class: 'lt-emoji' }, word.emoji),
      el('span', { class: 'lt-word' }, ...[...text].map((c, i) => (i === hole
        ? el('i', { class: solved ? 'filled' : 'hole' }, solved ? c : ' ')
        : el('i', {}, c)))));
  }

  function choose(c, button) {
    if (locked) return;
    if (c !== answer) {
      mistakes++;
      button.disabled = true;
      button.classList.add('wiggle', 'no');
      ctx.sfx.oops();
      const heard = c.toUpperCase();
      ctx.say([{ id: `Itu ${heard}.`, en: `That is ${heard}.` }, TRY_AGAIN]);
      return;
    }
    locked = true;
    done++;
    button.classList.add('yes');
    drawCard(true);
    ctx.sfx.good();
    ctx.addStar();
    ctx.setProgress(done, TOTAL);
    const up = answer.toUpperCase();
    ctx.say(level === 1 ? [pick(PRAISE), { id: up, en: up }] : [pick(PRAISE), { ...word, langs: ctx.lang() === 'id' ? ['id', 'en'] : ['en', 'id'] }]);
    ctx.later(() => (done >= TOTAL ? ctx.finish({ mistakes, allowed: 2 }) : ask()), level === 1 ? 2200 : 3200);
  }

  ask();
}
