// Daftar lengkap klip suara, disusun otomatis dari data app.
// Bila sebuah klip salah dibaca: ubah ejaannya di HURUF atau EJAAN, lalu jalankan "ulang <nama-klip>".
import { CHILD_NAME } from '../../shared/config.js';
import { greeting, PRAISE, TRY_AGAIN } from '../../shared/i18n.js';
import { WORDS } from '../../shared/words.js';
import { amount, cheer, COLOR_NAMES, equals, FRUITS, minus, PAINTS, plus, popColor, same, SAY, wrongFruit } from '../../shared/phrases.js';
import { SCENES } from '../../shared/scenes.js';
import { LETTER_WORDS } from '../../games/tracing/strokes.js';
import { LINES, SHAPES, THINGS } from '../../games/shapes/shapes.js';
import { PICTURES } from '../../games/dots/pictures.js';

const HURUF = {
  id: 'A Bé Cé Dé É Èf Gé Ha i Jé Ka Èl Èm Èn O Pé Ki èr Ès Té U Vé Wé Èks Yé Zèt'.split(' '),
  en: 'Ay Bee See Dee Ee Eff Gee Aitch Eye Jay Kay Ell Em En Oh Pee Cue Ar Ess Tee You Vee Double-you Ex Why Zee'.split(' '),
};
const EJAAN = {
  id: {},
  en: { cat: 'Kat.' },
};
// Beberapa ejaan untuk klip yang sulit: buat dengan "coba", dengarkan, lalu pilih dengan "pakai".
export const VARIAN = {
  'id-huruf-g': ['Gé.', 'Géh.', 'Gee.', 'gé'],
  'id-huruf-i': ['I.', 'Í.', 'Ih.', 'i'],
  'id-huruf-r': ['Er.', 'Err.', 'Èrr.', 'èr'],
};
const ANGKA = {
  id: 'nol satu dua tiga empat lima enam tujuh delapan sembilan sepuluh sebelas,dua belas,tiga belas,empat belas,lima belas,enam belas,tujuh belas,delapan belas,sembilan belas,dua puluh',
  en: 'zero one two three four five six seven eight nine ten eleven,twelve,thirteen,fourteen,fifteen,sixteen,seventeen,eighteen,nineteen,twenty',
};
for (const code of ['id', 'en']) {
  const [first, ...rest] = ANGKA[code].split(',');
  ANGKA[code] = [...first.split(' '), ...rest];
}

const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const list = [];
const known = new Set();
function add(group, text, codes = ['id', 'en']) {
  for (const code of codes) {
    const value = text[code];
    if (known.has(`${code}:${value}`)) continue;
    known.add(`${code}:${value}`);
    let ucap = value.replace(/\d+/g, (n) => ANGKA[code][n]);
    if (group === 'huruf') {
      ucap = HURUF[code][value.charCodeAt(0) - 65];
      if (/^[A-ZÀ-Þ]/.test(ucap)) ucap += '.'; // ejaan huruf kecil dikirim apa adanya
    }
    else if (EJAAN[code][value]) ucap = EJAAN[code][value];
    else {
      ucap = ucap[0].toUpperCase() + ucap.slice(1);
      if (/[a-z]$/i.test(ucap)) ucap += '.';
    }
    list.push({ key: `${code}-${group}-${slug(value)}`, lang: code, group, text: value, ucap });
  }
}

for (const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') add('huruf', same(c));
for (const n of range(0, 20)) add('angka', same(n));
for (const w of WORDS) add('kata', w);
for (const code of ['id', 'en']) {
  for (const entry of Object.values(LETTER_WORDS[code])) add('kata', same(entry.slice(entry.indexOf(' ') + 1)), [code]);
}
for (const c of [...COLOR_NAMES, ...PAINTS]) add('kata', c);
for (const w of [...LINES, ...SHAPES, ...THINGS, ...PICTURES.flat(), ...SCENES]) add('kata', w);
for (const hour of [6, 12, 16, 20]) {
  const g = greeting(new Date(2026, 0, 1, hour));
  add('kalimat', g.hi);
  add('kalimat', g);
}
for (const text of [...PRAISE, TRY_AGAIN, cheer(CHILD_NAME), ...Object.values(SAY), ...COLOR_NAMES.map(popColor), ...Object.values(FRUITS).map(wrongFruit)]) add('kalimat', text);
for (const f of Object.values(FRUITS)) for (const n of range(1, 10)) add('jumlah', amount(n, f));
for (const a of range(1, 9)) for (const b of range(1, 10 - a)) add('hitung', plus(a, b));
for (const a of range(2, 10)) for (const b of range(1, a - 1)) add('hitung', minus(a, b));
for (const n of range(1, 10)) add('hitung', equals(n));

export const clips = list;
