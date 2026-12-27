// Jejak Bentuk: menjejak garis pola, bentuk dasar, dan benda sederhana.
import { el } from '../../shared/ui.js';
import { PRAISE } from '../../shared/i18n.js';
import { pick } from '../../shared/words.js';
import { SAY } from '../../shared/phrases.js';
import { traceGame } from '../../shared/trace.js';
import { LINES, SHAPES, THINGS } from './shapes.js';

const pathOf = (s) => (Array.isArray(s) ? s[0] : s);
const icon = (item) => el('span', { class: 'sh-icon', html: `<svg viewBox="-4 -4 108 108" aria-hidden="true">${item.strokes.map((s) => `<path d="${pathOf(s)}"/>`).join('')}</svg>` });

export function mount(ctx) {
  const set = (key, items, sample) => ({ key, items, tab: () => icon(items[sample]) });
  traceGame(ctx, {
    key: 'shapes',
    first: 'shape',
    sets: [set('line', LINES, 3), set('shape', SHAPES, 2), set('thing', THINGS, 0)],
    strokes: (item) => item.strokes.map(pathOf),
    label: icon,
    prompt: (item) => ({ id: `${SAY.drawThis.id} ${item.id}!`, en: `${SAY.drawThis.en} ${item.en}!`, speech: [SAY.drawThis, item] }),
    complete(item, { board, reward, bases }) {
      item.strokes.forEach((s, i) => { if (Array.isArray(s)) { bases[i].style.fill = s[1]; bases[i].style.stroke = s[1]; } });
      if (item.extra) board.insertAdjacentHTML('beforeend', `<g class="sh-extra">${item.extra}</g>`);
      if (item.emoji) reward.append(el('div', { class: 'tr-emoji' }, item.emoji));
      reward.append(el('div', { class: 'tr-word' }, ctx.t(item)));
      return [pick(PRAISE), item];
    },
  });
}
