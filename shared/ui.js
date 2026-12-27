// Potongan UI yang dipakai bersama.
import { lang, setLang } from './i18n.js';
import { sfx } from './audio.js';

export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') node.className = v;
    else if (k === 'html') node.innerHTML = v;
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (k === 'style') node.style.cssText = v;
    else node.setAttribute(k, v);
  }
  node.append(...children.filter((c) => c !== null && c !== undefined));
  return node;
}

const svg = (body) => `<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
export const ICON = {
  home: svg('<path d="M7 23 24 8l17 15"/><path d="M12 21v19h24V21"/><path d="M21 40V29h6v11"/>'),
  speaker: svg('<path d="M8 19v10h7l10 8V11l-10 8z" fill="currentColor"/><path d="M32 18c3 3 3 9 0 12M37 12c7 7 7 17 0 24"/>'),
  again: svg('<path d="M39 24a15 15 0 1 1-5-11"/><path d="M36 5v9h-9"/>'),
  check: svg('<path d="m9 25 11 11 20-24"/>'),
  undo: svg('<path d="M16 9 7 18l9 9"/><path d="M8 18h20a11 11 0 0 1 0 22H16"/>'),
  next: svg('<path d="M9 24h29M27 12l12 12-12 12"/>'),
  eye: svg('<path d="M4 24c10-17 30-17 40 0-10 17-30 17-40 0z"/><circle cx="24" cy="24" r="6" fill="currentColor"/>'),
  music: svg('<path d="M18 36V12l20-5v24"/><ellipse cx="13" cy="36" rx="5" ry="4" fill="currentColor"/><ellipse cx="33" cy="31" rx="5" ry="4" fill="currentColor"/>'),
  star: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="m24 4 6.2 12.9 14.2 1.9-10.4 9.8 2.6 14L24 35.7l-12.6 6.9 2.6-14L3.6 18.8l14.2-1.9z" fill="#ffc22e" stroke="#e08a00" stroke-width="2.5" stroke-linejoin="round"/></svg>',
};

export function iconButton(icon, label, onclick, cls = '') {
  return el('button', { class: `round ${cls}`, type: 'button', 'aria-label': label, html: ICON[icon], onclick });
}

export function langToggle() {
  const box = el('div', { class: 'lang', role: 'group', 'aria-label': 'Bahasa / Language' });
  for (const code of ['id', 'en']) {
    box.append(el('button', {
      type: 'button',
      'data-lang': code,
      'aria-label': code === 'id' ? 'Bahasa Indonesia' : 'English',
      onclick: () => { sfx.tap(); setLang(code); },
    }, code.toUpperCase()));
  }
  box.sync = () => [...box.children].forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang())));
  box.sync();
  return box;
}

const COLORS = ['#ff6b81', '#ffc22e', '#4cc9a0', '#4aa8ff', '#a77bff'];
export function confetti(parent, count = 60) {
  const box = el('div', { class: 'confetti', 'aria-hidden': 'true' });
  for (let i = 0; i < count; i++) {
    const s = 8 + Math.random() * 12;
    box.append(el('i', {
      style: `left:${Math.random() * 100}%;width:${s}px;height:${s * 0.6}px;background:${COLORS[i % 5]};animation-delay:${Math.random() * 0.9}s;animation-duration:${2 + Math.random() * 1.8}s`,
    }));
  }
  parent.append(box);
  setTimeout(() => box.remove(), 5000);
}
