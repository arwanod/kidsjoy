import { CHILD_NAME, DEFAULT_LANG } from './config.js';
import { load, save } from './store.js';

let current = load('lang', DEFAULT_LANG);
const listeners = new Set();

export const lang = () => current;
export const otherLang = () => (current === 'id' ? 'en' : 'id');

export function setLang(next) {
  if (next === current) return;
  current = next;
  document.documentElement.lang = next;
  save('lang', next);
  [...listeners].forEach((fn) => fn(next));
}

export function onLangChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

// Teks dwibahasa selalu berbentuk { id: '...', en: '...' }.
export const t = (text) => (typeof text === 'string' ? text : text[current]);

export function greeting(date = new Date()) {
  const h = date.getHours();
  const n = CHILD_NAME;
  if (h >= 4 && h < 11) return { part: 'morning', hi: hi(n), id: 'Selamat pagi!', en: 'Good morning!' };
  if (h >= 11 && h < 15) return { part: 'noon', hi: hi(n), id: 'Selamat siang!', en: 'Good afternoon!' };
  if (h >= 15 && h < 18) return { part: 'sunset', hi: hi(n), id: 'Selamat sore!', en: 'Good afternoon!' };
  return { part: 'night', hi: hi(n), id: 'Selamat malam!', en: 'Good evening!' };
}
const hi = (n) => ({ id: `Hai ${n}!`, en: `Hi ${n}!` });

export const PRAISE = [
  { id: 'Hebat!', en: 'Great!' },
  { id: 'Pintar!', en: 'Well done!' },
  { id: 'Betul!', en: 'That is right!' },
  { id: 'Keren!', en: 'Awesome!' },
  { id: 'Bagus sekali!', en: 'Very good!' },
];
export const TRY_AGAIN = { id: 'Coba lagi, yuk!', en: "Let's try again!" };
