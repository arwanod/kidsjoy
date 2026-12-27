// Kosakata bersama. Tambah kata baru cukup di sini.
export const WORDS = [
  ['🐱', 'kucing', 'cat'], ['🐶', 'anjing', 'dog'], ['🐟', 'ikan', 'fish'],
  ['🐦', 'burung', 'bird'], ['🐰', 'kelinci', 'rabbit'], ['🐘', 'gajah', 'elephant'],
  ['🦁', 'singa', 'lion'], ['🐯', 'harimau', 'tiger'], ['🐵', 'monyet', 'monkey'],
  ['🐮', 'sapi', 'cow'], ['🐸', 'katak', 'frog'], ['🦆', 'bebek', 'duck'],
  ['🐢', 'kura-kura', 'turtle'], ['🦋', 'kupu-kupu', 'butterfly'], ['🐝', 'lebah', 'bee'],
  ['🐴', 'kuda', 'horse'], ['🐍', 'ular', 'snake'], ['🦓', 'zebra', 'zebra'],
  ['🐜', 'semut', 'ant'], ['🐙', 'gurita', 'octopus'], ['🐊', 'buaya', 'crocodile'],
  ['🍎', 'apel', 'apple'], ['🍌', 'pisang', 'banana'], ['🍊', 'jeruk', 'orange'],
  ['🍇', 'anggur', 'grapes'], ['🥚', 'telur', 'egg'], ['🍞', 'roti', 'bread'],
  ['🥕', 'wortel', 'carrot'], ['🍉', 'semangka', 'watermelon'], ['🥛', 'susu', 'milk'],
  ['🌙', 'bulan', 'moon'], ['☀️', 'matahari', 'sun'], ['⭐', 'bintang', 'star'],
  ['🌸', 'bunga', 'flower'], ['🌳', 'pohon', 'tree'], ['🔥', 'api', 'fire'],
  ['🏠', 'rumah', 'house'], ['🚗', 'mobil', 'car'], ['🚲', 'sepeda', 'bike'],
  ['✈️', 'pesawat', 'airplane'], ['⚽', 'bola', 'ball'], ['📖', 'buku', 'book'],
  ['🔑', 'kunci', 'key'], ['👑', 'mahkota', 'crown'], ['🎩', 'topi', 'hat'],
  ['☂️', 'payung', 'umbrella'], ['🤖', 'robot', 'robot'], ['🎸', 'gitar', 'guitar'],
  ['🚪', 'pintu', 'door'],
].map(([emoji, id, en]) => ({ emoji, id, en }));

export const rand = (n) => Math.floor(Math.random() * n);
export const pick = (list) => list[rand(list.length)];
export function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export const sample = (list, n) => shuffle(list).slice(0, n);
