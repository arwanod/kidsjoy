import { GAMES } from '../games/registry.js';
import { greeting, onLangChange, t } from './i18n.js';
import { load } from './store.js';
import { say, sfx } from './audio.js';
import { el, ICON, langToggle } from './ui.js';

const HILLS = `<svg class="hills" viewBox="0 0 1200 300" preserveAspectRatio="none" aria-hidden="true">
<path class="h1" d="M0 130C180 20 380 40 560 120S960 200 1200 60V300H0Z"/>
<path class="h2" d="M0 200C240 110 420 150 640 200S1020 210 1200 150V300H0Z"/></svg>`;

const QUESTION = { id: 'Mau main apa hari ini?', en: 'What shall we play today?' };

export function mountHome(app) {
  let now = greeting();
  let dino = null;
  let alive = true;
  const hi = el('strong');
  const part = el('span');
  const ask = el('small');
  const bubble = el('button', { class: 'bubble', type: 'button', onclick: greet }, hi, part, ask);
  const host = el('button', { class: 'home-dino', type: 'button', 'aria-label': 'Dodo', onclick: greet });
  const toggle = langToggle();
  const labels = [];
  const tiles = el('nav', { class: 'tiles' }, ...GAMES.map((g, i) => {
    const label = el('span', { class: 'tile-name' });
    labels.push([label, g.title]);
    return el('a', {
      class: 'tile', href: `#/${g.id}`, draggable: 'false',
      style: `--c:${g.color};animation-delay:${i * 60}ms`, onclick: () => sfx.good(),
    }, el('img', { src: `games/${g.id}/thumb.svg`, alt: '', draggable: 'false' }), label);
  }));
  const home = el('div', { class: 'home' },
    el('div', { class: 'sky', 'aria-hidden': 'true', html: `<i class="orb"></i><i class="cloud a"></i><i class="cloud b"></i>${HILLS}` }),
    el('div', { class: 'home-top' },
      el('div', { class: 'stars' }, el('span', { html: ICON.star }), el('b', {}, String(load('stars', 0)))), toggle),
    el('div', { class: 'home-side' }, bubble, host), tiles);
  app.append(home);

  function paint() {
    now = greeting();
    home.dataset.part = now.part;
    hi.textContent = t(now.hi);
    part.textContent = t(now);
    ask.textContent = t(QUESTION);
    labels.forEach(([node, title]) => { node.textContent = t(title); });
    toggle.sync();
  }
  function greet() {
    sfx.jump();
    dino?.play(Math.random() < 0.5 ? 'jump' : 'wave');
    say([now.hi, now, QUESTION]);
  }
  paint();

  // Maskot 3D dimuat belakangan supaya menu langsung bisa dipakai.
  import('./dino.js').then(({ dinoStage }) => {
    if (!alive) return;
    dino = dinoStage(host);
    dino?.play('wave');
  }).catch((err) => console.warn('Maskot 3D tidak dimuat', err));

  const offLang = onLangChange(() => { paint(); greet(); });
  const tick = setInterval(paint, 60000);
  document.addEventListener('visibilitychange', paint);
  return () => {
    alive = false;
    offLang();
    clearInterval(tick);
    document.removeEventListener('visibilitychange', paint);
    dino?.destroy();
  };
}
