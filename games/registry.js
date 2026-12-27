// Daftar game. Menambah game baru:
// 1. buat folder games/<id>/ berisi game.js, style.css, dan thumb.svg
// 2. tambahkan satu baris di sini
// 3. tambahkan ketiga file itu ke daftar FILES di sw.js supaya bisa dimainkan offline
export const GAMES = [
  { id: 'tracing', color: '#ffd45c', title: { id: 'Jejak Huruf', en: 'Letter Trace' } },
  { id: 'letters', color: '#7fd4ff', title: { id: 'Suara Huruf', en: 'Letter Sounds' } },
  { id: 'canvas', color: '#ff9fb2', title: { id: 'Kanvas Ajaib', en: 'Magic Canvas' }, noLevel: true },
  { id: 'counting', color: '#9be08a', title: { id: 'Hitung Buah', en: 'Count the Fruit' } },
  { id: 'memory', color: '#c9b0ff', title: { id: 'Kartu Memori', en: 'Memory Cards' } },
  { id: 'balloons', color: '#ffb27a', title: { id: 'Pop Balon', en: 'Balloon Pop' } },
];
