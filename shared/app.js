// Kerangka app: berpindah antara halaman utama dan game, plus alat bantu (ctx) untuk tiap game.
import { CHILD_NAME } from './config.js';
import { GAMES } from '../games/registry.js';
import { lang, onLangChange, t } from './i18n.js';
import { load, save } from './store.js';
import { isSpeaking, pauseAudio, say, sfx, stopSpeech, unlockAudio } from './audio.js';
import { confetti, el, ICON, iconButton, langToggle } from './ui.js';
import { setMood, wakeMusic } from './music.js';
import { cheer, SAY } from './phrases.js';
import { mountHome } from './home.js';

const app = document.getElementById('app');
let cleanup = null;
let visit = 0;

document.documentElement.lang = lang();
for (const type of ['pointerdown', 'pointerup', 'touchend', 'click']) {
  document.addEventListener(type, () => { unlockAudio(); wakeMusic(); }, { capture: true, passive: true });
}
// Kunci layar: cegah cubit-zoom, ketuk-dua-kali, dan menu tahan-lama.
// Safari iPad mengabaikan user-scalable=no, jadi gerakannya ditahan langsung di sini.
for (const type of ['gesturestart', 'gesturechange', 'gestureend']) {
  document.addEventListener(type, (e) => e.preventDefault(), { passive: false });
}
document.addEventListener('touchmove', (e) => {
  if (e.touches.length > 1 && e.cancelable) e.preventDefault();
}, { passive: false });
document.addEventListener('wheel', (e) => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });
document.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault());
// Hening total saat app ditinggal atau iPad dikunci, lanjut lagi saat dibuka.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopSpeech();
  pauseAudio(document.hidden);
});

window.addEventListener('hashchange', route);
route();

function clear() {
  cleanup?.();
  cleanup = null;
  stopSpeech();
  app.replaceChildren();
}

function goHome() {
  sfx.tap();
  location.hash = '#/';
}

function route() {
  const id = location.hash.replace(/^#\/?/, '');
  const game = GAMES.find((g) => g.id === id);
  clear();
  const mine = ++visit;
  if (game) {
    setMood(game.music ?? null);
    openGame(game, mine);
  } else cleanup = mountHome(app);
}

function loadCss(id) {
  if (document.querySelector(`link[data-game="${id}"]`)) return Promise.resolve();
  return new Promise((done) => {
    const link = el('link', { rel: 'stylesheet', href: `games/${id}/style.css`, 'data-game': id });
    link.onload = link.onerror = done;
    document.head.append(link);
  });
}

async function openGame(game, mine) {
  try {
    const [module] = await Promise.all([import(`../games/${game.id}/game.js`), loadCss(game.id)]);
    if (mine === visit) startGame(game, module.mount);
  } catch (err) {
    console.error(err);
    if (mine !== visit) return;
    app.replaceChildren(el('div', { class: 'broken' },
      el('p', {}, t({ id: 'Game ini belum bisa dibuka.', en: 'This game could not open.' })),
      iconButton('home', 'Home', goHome)));
  }
}

function startGame(game, mount) {
  clear();
  const level = game.noLevel ? 1 : load(`level.${game.id}`, 1);
  const timers = new Set();
  const langFns = [];
  let prompt = null;
  let stars = 0;
  let over = false;
  let endStage = null;
  let alive = true;

  const promptText = el('span');
  const promptBtn = el('button', { class: 'prompt', type: 'button', onclick: () => prompt && say(prompt.speech || prompt) },
    el('span', { class: 'prompt-icon', html: ICON.speaker }), promptText);
  const starCount = el('b', {}, '0');
  const starBox = el('div', { class: 'stars', 'aria-label': 'Bintang / Stars' }, el('span', { html: ICON.star }), starCount);
  const levelBtn = game.noLevel ? null : el('button', {
    class: 'level', type: 'button', 'aria-label': `Level ${level}`,
    onclick: () => { sfx.tap(); save(`level.${game.id}`, (level % 3) + 1); startGame(game, mount); },
  }, ...[1, 2, 3].map((n) => el('i', { class: n <= level ? 'on' : '' })));
  const toggle = langToggle();
  const dots = el('div', { class: 'dots', 'aria-hidden': 'true' });
  const play = el('main', { class: `play play-${game.id}` });
  const frame = el('div', { class: 'game', style: `--c:${game.color}` },
    el('header', { class: 'bar' }, iconButton('home', 'Home', goHome), promptBtn, starBox, levelBtn, toggle), dots, play);
  app.append(frame);

  const ctx = {
    root: play,
    level,
    childName: CHILD_NAME,
    lang,
    t,
    say,
    sfx,
    onLang: (fn) => langFns.push(fn),
    // setTimeout yang otomatis batal ketika game ditutup.
    later(fn, ms) {
      const id = setTimeout(() => { timers.delete(id); fn(); }, ms);
      timers.add(id);
    },
    // Lanjut setelah minimal `ms` dan ucapan selesai, supaya kalimat tidak terpotong.
    afterSpeech(fn, ms) {
      const limit = performance.now() + ms + 6000;
      const check = () => (isSpeaking() && performance.now() < limit ? ctx.later(check, 150) : fn());
      ctx.later(check, ms);
    },
    // text: {id, en}; tambahkan `speech` bila yang diucapkan berbeda dari yang ditulis.
    setPrompt(text, { speak = true, before = [] } = {}) {
      prompt = text;
      promptText.textContent = t(text);
      if (speak) say([...before, text.speech || text]);
    },
    setProgress(done, total) {
      dots.replaceChildren(...Array.from({ length: total }, (_, i) => el('i', { class: i < done ? 'on' : '' })));
    },
    addStar(n = 1) {
      stars += n;
      save('stars', load('stars', 0) + n);
      starCount.textContent = stars;
      starBox.classList.remove('bump');
      void starBox.offsetWidth;
      starBox.classList.add('bump');
      sfx.star();
    },
    finish({ mistakes = 0, allowed = 2 } = {}) {
      if (over) return;
      over = true;
      const up = !game.noLevel && level < 3 && mistakes <= allowed;
      if (up) save(`level.${game.id}`, level + 1);
      showEnd(up);
    },
  };

  function showEnd(up) {
    const bravo = cheer(CHILD_NAME);
    const title = el('h1');
    const sub = el('p');
    const paint = () => {
      title.textContent = t(bravo);
      sub.textContent = up ? t(SAY.levelUp) : '';
      sub.hidden = !up;
    };
    paint();
    langFns.push(paint);
    const host = el('div', { class: 'end-dino' });
    const end = el('section', { class: 'end' }, host, el('div', { class: 'end-card' }, title,
      el('div', { class: 'end-stars' }, el('span', { html: ICON.star }), el('b', {}, `+${stars}`)), sub,
      el('div', { class: 'end-actions' },
        iconButton('home', 'Home', goHome, 'big plain'),
        iconButton(up ? 'next' : 'again', up ? 'Next' : 'Again', () => { sfx.tap(); startGame(game, mount); }, 'big'))));
    frame.append(end);
    confetti(end);
    sfx.win();
    say(up ? [bravo, SAY.levelUp] : bravo);
    import('./dino.js').then(({ dinoStage }) => {
      if (!alive) return;
      endStage = dinoStage(host);
      endStage?.play('dance');
    });
  }

  const offLang = onLangChange(() => {
    toggle.sync();
    langFns.forEach((fn) => fn());
    if (prompt) {
      promptText.textContent = t(prompt);
      if (!over) say(prompt.speech || prompt);
    }
  });

  const destroyGame = mount(ctx);
  cleanup = () => {
    alive = false;
    offLang();
    timers.forEach(clearTimeout);
    destroyGame?.();
    endStage?.destroy();
  };
}

const isLocal = ['localhost', '127.0.0.1'].includes(location.hostname);
if ('serviceWorker' in navigator && (!isLocal || location.search.includes('sw'))) {
  navigator.serviceWorker.register('sw.js').catch((err) => console.warn('Mode offline tidak aktif', err));
}
