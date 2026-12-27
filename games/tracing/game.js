// Jejak Huruf: menebalkan huruf dan angka mengikuti arah goresan.
import { el } from '../../shared/ui.js';
import { PRAISE } from '../../shared/i18n.js';
import { pick } from '../../shared/words.js';
import { SAY, same } from '../../shared/phrases.js';
import { traceGame } from '../../shared/trace.js';
import { LETTER_WORDS, STROKES } from './strokes.js';

export function mount(ctx) {
  const set = (key, text) => ({ key, items: [...text], tab: () => text.slice(0, 3) });
  traceGame(ctx, {
    key: 'tracing',
    first: 'name',
    sets: [
      { key: 'name', items: [...ctx.childName.toUpperCase()].filter((c) => STROKES[c]), tab: () => ctx.childName, resume: false },
      set('ABC', 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'),
      set('abc', 'abcdefghijklmnopqrstuvwxyz'),
      { key: '123', items: [...'0123456789'], tab: () => '123' },
    ],
    strokes: (char) => STROKES[char],
    label: (char) => char,
    prompt(char) {
      const lead = /\d/.test(char) ? SAY.traceNumber : SAY.traceLetter;
      return { id: `${lead.id} ${char}`, en: `${lead.en} ${char}`, speech: [lead, same(char.toUpperCase())] };
    },
    complete(char, { reward }) {
      const up = char.toUpperCase();
      if (/\d/.test(char)) {
        reward.append(el('div', { class: 'tr-count' }, '⭐'.repeat(Number(char)) || '0'));
        return [pick(PRAISE), same(up)];
      }
      const entry = LETTER_WORDS[ctx.lang()][up];
      if (!entry) return [pick(PRAISE), same(up)];
      const cut = entry.indexOf(' ');
      const word = entry.slice(cut + 1);
      reward.append(el('div', { class: 'tr-emoji' }, entry.slice(0, cut)), el('div', { class: 'tr-word' }, word));
      return [pick(PRAISE), same(up), same(word)];
    },
  });
}
