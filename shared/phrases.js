// Semua kalimat yang diucapkan app. Potongan pendek dipakai bersama oleh banyak game,
// supaya jumlah klip suara sedikit dan bunyi tiap huruf selalu sama.
// Setelah mengubah file ini, buat klip barunya: lihat tools/suara/buat-suara.mjs.
export const same = (x) => ({ id: String(x), en: String(x) });

export const SAY = {
  question: { id: 'Mau main apa hari ini?', en: 'What shall we play today?' },
  levelUp: { id: 'Kamu naik level!', en: 'You reached the next level!' },
  thatIs: { id: 'Itu', en: 'That is' },
  // Jejak Huruf
  traceLetter: { id: 'Tulis huruf', en: 'Trace the letter' },
  traceNumber: { id: 'Tulis angka', en: 'Trace the number' },
  // Suara Huruf
  findLetter: { id: 'Cari huruf', en: 'Find the letter' },
  firstLetter: { id: 'Huruf pertamanya apa?', en: 'What is the first letter?' },
  missingLetter: { id: 'Huruf apa yang hilang?', en: 'Which letter is missing?' },
  // Kanvas Ajaib
  letsDraw: { id: 'Ayo menggambar!', en: "Let's draw!" },
  drawThis: { id: 'Yuk, kita gambar', en: "Let's draw this:" },
  marker: { id: 'Spidol', en: 'Marker' },
  rainbow: { id: 'Kuas pelangi', en: 'Rainbow brush' },
  sparkle: { id: 'Kuas bintang', en: 'Star brush' },
  eraser: { id: 'Penghapus', en: 'Eraser' },
  mirror: { id: 'Cermin ajaib', en: 'Magic mirror' },
  // Kartu Memori
  match1: { id: 'Cari dua gambar yang sama!', en: 'Find two matching pictures!' },
  match2: { id: 'Cocokkan gambar dan kata!', en: 'Match the picture and the word!' },
  match3: { id: 'Cocokkan gambar dengan kata Inggris!', en: 'Match the picture and the Indonesian word!' },
  // Hitung Buah
  putIn: { id: 'Masukkan ke kotak', en: 'Put in the box' },
  and: { id: 'dan', en: 'and' },
  needMore: { id: 'Masih kurang', en: 'We still need' },
  tooMany: { id: 'Kebanyakan! Keluarkan', en: 'Too many! Take out' },
  tapFruit: { id: 'Sentuh buahnya, ya!', en: 'Tap the fruit!' },
  // Pop Balon
  popLetter: { id: 'Pecahkan huruf', en: 'Pop the letter' },
  popNumber: { id: 'Pecahkan angka', en: 'Pop the number' },
  howMany: { id: 'Berapa hasilnya?', en: 'What is the answer?' },
};

export const FRUITS = {
  apple: { emoji: '🍎', id: 'apel', en: 'apple', many: 'apples' },
  orange: { emoji: '🍊', id: 'jeruk', en: 'orange', many: 'oranges' },
  strawberry: { emoji: '🍓', id: 'stroberi', en: 'strawberry', many: 'strawberries' },
  banana: { emoji: '🍌', id: 'pisang', en: 'banana', many: 'bananas' },
};
export const amount = (n, f) => ({ id: `${n} ${f.id}`, en: `${n} ${n === 1 ? f.en : f.many}` });
export const wrongFruit = (f) => ({ id: `Ups, ada ${f.id}. Keluarkan dulu, ya!`, en: `Oops, take the ${f.many} out!` });

export const COLOR_NAMES = [
  { id: 'merah', en: 'red' }, { id: 'biru', en: 'blue' }, { id: 'kuning', en: 'yellow' },
  { id: 'hijau', en: 'green' }, { id: 'ungu', en: 'purple' }, { id: 'oranye', en: 'orange' },
];
export const popColor = (c) => ({ id: `Pecahkan 3 balon ${c.id}!`, en: `Pop 3 ${c.en} balloons!` });

export const plus = (a, b) => ({ id: `${a} tambah ${b}`, en: `${a} plus ${b}` });
export const minus = (a, b) => ({ id: `${a} kurang ${b}`, en: `${a} minus ${b}` });
export const equals = (n) => ({ id: `sama dengan ${n}`, en: `equals ${n}` });
export const cheer = (name) => ({ id: `Hebat, ${name}!`, en: `Great job, ${name}!` });
